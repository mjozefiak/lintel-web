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
  `unsupported test form for ${id}: write it as test("title [${id}]", async () => {...}) directly in the file or inside a plain describe, not in a loop; skip, fixme, todo, only, fail and local imports may not appear anywhere in the evidence file`;
// Three rules: the file never names skip/fixme/todo/only/fail/skipIf/runIf, it imports only packages (a local helper or hook could skip the test), and only statements, blocks and plain describe/test.describe sit between test/it('title', fn) and the file (a loop over an empty list registers nothing).
function siteTestForm(ts, filename, source, title) {
  const ast = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const off = ['skip', 'fixme', 'todo', 'only', 'skipIf', 'runIf', 'fail', 'fails'];
  const literals = [];
  let switchedOff = ts
    .preProcessFile(source)
    .importedFiles.some(({ fileName }) => /^(\.|\/|@\/)/.test(fileName));
  const visit = (node) => {
    if (ts.isIdentifier(node) && off.includes(node.text)) switchedOff = true;
    if (ts.isStringLiteralLike(node) && node.text === title) literals.push(node);
    ts.forEachChild(node, visit);
  };
  visit(ast);
  const plainCall = (node, names) =>
    ts.isCallExpression(node) &&
    names.includes(node.expression.getText(ast)) &&
    node.arguments.length === 2 &&
    (ts.isArrowFunction(node.arguments[1]) || ts.isFunctionExpression(node.arguments[1]));
  const accepted = (literal) => {
    const call = literal.parent;
    if (!plainCall(call, ['test', 'it']) || call.arguments[0] !== literal) return false;
    let node = call.parent;
    while (
      ts.isExpressionStatement(node) ||
      ts.isBlock(node) ||
      ts.isArrowFunction(node) ||
      ts.isFunctionExpression(node) ||
      plainCall(node, ['describe', 'test.describe'])
    )
      node = node.parent;
    return ts.isSourceFile(node);
  };
  if (!literals.length) return 'missing';
  return !switchedOff && literals.every(accepted) ? 'ok' : 'unsupported';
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
