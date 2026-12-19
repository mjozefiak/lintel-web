import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join, sep, matchesGlob } from 'node:path';
import { catalog } from '../../content/catalog.ts';
import { productClaims } from '../../content/claims.ts';
import { evidenceReferences, manualTrialEntries, validDate } from '../../content/evidence.ts';
import { routeFacts } from '../../content/facts.ts';
import { appRepo, configuredAppRepo } from './app-repo.mjs';
import { e2eTestDir, e2eTestMatch, unitTestInclude } from './site-test-paths.mjs';
import { readSelection } from './selection.mjs';

const fileKey = (tag, file) => `${tag}:${file}`;

function git(checkout, args) {
  return spawnSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
}

function checkoutMatches(checkout, repo) {
  const result = git(checkout, ['config', '--get', 'remote.origin.url']);
  const origin = result.stdout
    ?.trim()
    .match(
      /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)(.+?)(?:\.git)?$/,
    );
  return origin?.[1]?.toLowerCase() === repo.toLowerCase();
}

function checkoutFile(checkout, tag, file, readContents) {
  const ref = `refs/tags/${tag}`;
  if (git(checkout, ['rev-parse', '--verify', `${ref}^{commit}`]).status !== 0) return undefined;
  const result = git(checkout, ['ls-tree', '-r', ref, '--', file]);
  if (result.status !== 0) return undefined;
  if (!/^100[0-7]{3} blob [0-9a-f]+\t/.test(result.stdout)) return false;
  if (!readContents) return true;
  const blob = git(checkout, ['show', `${ref}:${file}`]);
  return blob.status === 0 ? blob.stdout : undefined;
}

function readSiteFile(root, file) {
  try {
    const path = realpathSync(join(root, file));
    if (path.startsWith(`${root}${sep}`)) return readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') return undefined;
  }
  return false;
}

async function siteReferences(root, references) {
  const ts = references.some(({ ref }) => ref.kind === 'site-test')
    ? await import('typescript')
    : undefined;
  const results = new Map();
  for (const { ref, id } of references) {
    const { kind, value, fragment } = ref;
    const source = readSiteFile(root, value);
    let valid = source;
    if (typeof source === 'string') {
      if (kind === 'site-content') {
        // Mark the exact excerpt to bind it to its claim even if the same words occur elsewhere.
        valid = source.includes(`<!-- claim: ${id} -->\n${fragment}`);
      } else {
        const included =
          matchesGlob(value, unitTestInclude) ||
          matchesGlob(value, `${e2eTestDir}/${e2eTestMatch}`);
        const form =
          included && fragment.endsWith(` [${id}]`) && siteTestForm(ts, value, source, fragment);
        valid = form === 'ok' ? true : form === 'unsupported' ? unsupportedTestForm(id) : false;
      }
    }
    results.set(JSON.stringify([kind, value, fragment, id]), valid);
  }
  return (ref, id) => results.get(JSON.stringify([ref.kind, ref.value, ref.fragment, id]));
}

const unsupportedTestForm = (id) =>
  `unsupported test form for ${id}: write it as test("title [${id}]", async () => {...}) directly in the file or inside a plain describe, with no options object, alias or skip/fixme/todo call`;
// The one allowed form: test/it('title', fn) at file level or in a plain describe/test.describe.
function siteTestForm(ts, filename, source, title) {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const fn = (node) => ts.isArrowFunction(node) || ts.isFunctionExpression(node);
  const roots = ['test', 'it', 'describe', 'testInfo', 'xit', 'xdescribe', 'fit', 'fdescribe'];
  const path = (node) => {
    const parts = [];
    for (; ts.isPropertyAccessExpression(node) || ts.isCallExpression(node); node = node.expression)
      if (ts.isPropertyAccessExpression(node)) parts.unshift(node.name.text);
    return ts.isIdentifier(node) ? [node.text, ...parts].join('.') : '';
  };
  const kind = (c, names) =>
    ts.isCallExpression(c) &&
    names.includes(path(c.expression)) &&
    c.arguments.length === 2 &&
    fn(c.arguments[1]);
  const group = (call) => kind(call, ['describe', 'test.describe']);
  const testCase = (c) => kind(c, ['test', 'it']) && ts.isStringLiteralLike(c.arguments[0]);
  const clean = (node, groups) => {
    let ok = true;
    const scan = (child) => {
      if (!ok) return;
      if (ts.isCallExpression(child)) {
        const name = path(child.expression);
        if (roots.includes(name.split('.')[0])) {
          if (name === 'test.slow') return;
          if (groups && (group(child) || testCase(child))) return scan(child.arguments[1]);
          ok = false;
          return;
        }
      }
      ts.forEachChild(child, scan);
    };
    scan(node);
    return ok;
  };
  const literals = [];
  const collect = (node) => {
    if (ts.isStringLiteralLike(node) && node.text === title) literals.push(node);
    ts.forEachChild(node, collect);
  };
  collect(ast);
  const accepted = (literal) => {
    let call = literal.parent;
    while (call && !(ts.isCallExpression(call) && call.arguments.includes(literal)))
      call = call.parent;
    if (
      !call ||
      !testCase(call) ||
      call.arguments[0] !== literal ||
      !clean(call.arguments[1], false)
    )
      return false;
    for (let node = call; node.parent;) {
      const parent = node.parent;
      if (!ts.isFunctionLike(parent)) {
        node = parent;
        continue;
      }
      const holder = parent.parent;
      if (!holder || !group(holder) || holder.arguments[1] !== parent || !clean(parent, true))
        return false;
      node = holder;
    }
    return true;
  };
  return !literals.length ? 'missing' : literals.every(accepted) ? 'ok' : 'unsupported';
}

function published(release, tag, now) {
  const date = release?.published_at;
  return (
    release?.tag_name === tag &&
    release.draft === false &&
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(date) &&
    validDate(date.slice(0, 10), now.toISOString().slice(0, 10)) &&
    Date.parse(date) <= +now
  );
}

/**
 * Load authoritative lookups once for the verifier. Offline checkout verifies paths, not publication.
 * @param {Record<string, string | undefined>} env
 * @param {{ remote?: boolean, useSelection?: boolean, fetchImpl?: typeof fetch, records?: readonly ((import('../../content/evidence.ts').EvidenceSubject & { verifiedIn?: string }) | undefined)[], now?: Date }} [options]
 */
export async function loadClaimEvidence(
  env,
  {
    remote = false,
    useSelection = false,
    fetchImpl = fetch,
    now = new Date(),
    records = [...productClaims, ...catalog.map(({ native }) => native), ...routeFacts],
  } = {},
) {
  const root = realpathSync(process.cwd());
  const repo = appRepo(env);
  const local =
    env.LINTEL_APP_CHECKOUT && checkoutMatches(env.LINTEL_APP_CHECKOUT, repo)
      ? env.LINTEL_APP_CHECKOUT
      : undefined;
  const byTag = new Map();
  const site = [];
  for (const entry of records) {
    const record = evidenceReferences(entry?.verifiedIn, entry);
    if (!record) continue;
    if (record.tag === 'site') {
      if (entry?.id) for (const ref of record.references) site.push({ ref, id: entry.id });
      continue;
    }
    const files = byTag.get(record.tag) ?? new Map();
    for (const ref of record.references) {
      if (ref.kind === 'test' || ref.kind === 'file')
        files.set(ref.value, ref.kind === 'file' || files.get(ref.value) === true);
    }
    byTag.set(record.tag, files);
  }

  const publishedTags = new Set();
  const unknownTags = new Set();
  const paths = new Map();
  let manualEntries;
  try {
    manualEntries = manualTrialEntries(
      readFileSync(join(root, 'docs/launch/manual-trial.md'), 'utf8'),
      now.toISOString().slice(0, 10),
    );
  } catch {
    // An unreadable record is reported as unavailable by verifyEvidence.
  }
  const get = async (path) => {
    if (!remote) return undefined;
    try {
      return await fetchImpl(`https://api.github.com/repos/${repo}/${path}`, {
        headers: {
          accept: 'application/vnd.github+json',
          ...(env.GITHUB_TOKEN ? { authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}),
        },
        redirect: 'error',
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      return undefined;
    }
  };
  const selected =
    useSelection && configuredAppRepo(env)
      ? readSelection({ ...env, RELEASE_STRICT: undefined }).record?.selection?.release
      : undefined;
  await Promise.all(
    [...byTag].map(async ([tag, files]) => {
      if (published(selected, tag, now)) {
        publishedTags.add(tag);
      } else {
        const response = await get(`releases/tags/${encodeURIComponent(tag)}`);
        const release = response?.ok ? await response.json().catch(() => undefined) : undefined;
        if (published(release, tag, now)) publishedTags.add(tag);
        else if (response?.status !== 404) unknownTags.add(tag);
      }
      if (!publishedTags.has(tag)) return;
      await Promise.all(
        [...files].map(async ([file, readContents]) => {
          const found = local ? checkoutFile(local, tag, file, readContents) : undefined;
          if (found !== undefined) {
            paths.set(fileKey(tag, file), found);
            return;
          }
          const path = file.split('/').map(encodeURIComponent).join('/');
          const response = await get(
            `contents/${path}?ref=${encodeURIComponent(`refs/tags/${tag}`)}`,
          );
          if (response?.status === 404) paths.set(fileKey(tag, file), false);
          if (response?.ok) {
            const body = await response.json().catch(() => undefined);
            if (!body) return;
            if (body.type !== 'file' || body.path !== file) paths.set(fileKey(tag, file), false);
            else if (!readContents) paths.set(fileKey(tag, file), true);
            else if (body.encoding === 'base64' && typeof body.content === 'string')
              paths.set(fileKey(tag, file), Buffer.from(body.content, 'base64').toString('utf8'));
          }
        }),
      );
    }),
  );
  return {
    repository: repo,
    publishedTags,
    unknownTags,
    manualEntries,
    pathExists: (tag, file) => {
      const result = paths.get(fileKey(tag, file));
      return typeof result === 'string' ? true : result;
    },
    fileContains: (tag, file, fragment) => {
      const result = paths.get(fileKey(tag, file));
      return typeof result === 'string'
        ? result.includes(fragment)
        : result === false
          ? false
          : undefined;
    },
    siteReferenceExists: await siteReferences(root, site),
  };
}

let evidence;
export function getClaimEvidence() {
  evidence ??= loadClaimEvidence(process.env, {
    remote: Boolean(configuredAppRepo(process.env)),
    useSelection: true,
  });
  return evidence;
}
