import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { catalog } from '../../content/catalog.ts';
import { productClaims } from '../../content/claims.ts';
import { evidenceReferences, manualTrialEntries } from '../../content/evidence.ts';
import { routeFacts } from '../../content/facts.ts';
import snapshot from '../../release.snapshot.json' with { type: 'json' };
import { isValidRepo } from './releases.mjs';
import { readSelection } from './selection.mjs';

const fileKey = (tag, file) => `${tag}:${file}`;

function checkoutFile(checkout, tag, file) {
  const git = (args) => spawnSync('git', ['-C', checkout, ...args], { encoding: 'utf8' });
  const ref = `refs/tags/${tag}`;
  if (git(['rev-parse', '--verify', `${ref}^{commit}`]).status !== 0) return undefined;
  const result = git(['ls-tree', '-r', ref, '--', file]);
  if (result.status !== 0) return undefined;
  return /^100[0-7]{3} blob [0-9a-f]+\t/.test(result.stdout);
}

/**
 * Load authoritative lookups once for the verifier. Offline checkout verifies paths, not publication.
 * @param {Record<string, string | undefined>} env
 * @param {{ remote?: boolean, useSelection?: boolean, fetchImpl?: typeof fetch, records?: readonly ({ verifiedIn?: string, subject?: 'site' } | undefined)[] }} [options]
 */
export async function loadClaimEvidence(
  env,
  {
    remote = false,
    useSelection = false,
    fetchImpl = fetch,
    records = [...productClaims, ...catalog.map(({ native }) => native), ...routeFacts],
  } = {},
) {
  const root = process.cwd();
  const repo = env.GITHUB_REPO ?? env.RELEASE_REPO ?? snapshot.repo;
  const byTag = new Map();
  for (const entry of records) {
    const record = evidenceReferences(entry?.verifiedIn, entry?.subject);
    if (!record || record.tag === 'site') continue;
    const files = byTag.get(record.tag) ?? new Set();
    for (const ref of record.references) if (ref.kind === 'test') files.add(ref.value);
    byTag.set(record.tag, files);
  }

  const publishedTags = new Set();
  const unknownTags = new Set();
  const paths = new Map();
  let manualEntries;
  try {
    manualEntries = manualTrialEntries(
      readFileSync(join(root, 'docs/launch/manual-trial.md'), 'utf8'),
    );
  } catch {
    // An unreadable record is reported as unavailable by verifyEvidence.
  }
  const get = async (path) => {
    if (!remote || !isValidRepo(repo)) return undefined;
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
    useSelection && env.GITHUB_REPO
      ? readSelection({ ...env, RELEASE_STRICT: undefined }).record?.selection?.release
      : undefined;
  await Promise.all(
    [...byTag].map(async ([tag, files]) => {
      if (selected?.tag_name === tag && selected.draft === false && selected.published_at) {
        publishedTags.add(tag);
      } else {
        const response = await get(`releases/tags/${encodeURIComponent(tag)}`);
        const release = response?.ok ? await response.json().catch(() => undefined) : undefined;
        if (
          release?.tag_name === tag &&
          release.draft === false &&
          typeof release.published_at === 'string' &&
          Number.isFinite(Date.parse(release.published_at))
        ) {
          publishedTags.add(tag);
        } else if (response?.status !== 404) {
          unknownTags.add(tag);
        }
      }
      if (!publishedTags.has(tag)) return;
      await Promise.all(
        [...files].map(async (file) => {
          const found = env.LINTEL_APP_CHECKOUT
            ? checkoutFile(env.LINTEL_APP_CHECKOUT, tag, file)
            : undefined;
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
            if (body) paths.set(fileKey(tag, file), body.type === 'file' && body.path === file);
          }
        }),
      );
    }),
  );
  return {
    publishedTags,
    unknownTags,
    manualEntries,
    pathExists: (tag, file) => paths.get(fileKey(tag, file)),
    sitePathExists(file) {
      try {
        return statSync(join(root, file), { throwIfNoEntry: false })?.isFile() ?? false;
      } catch {
        return undefined;
      }
    },
  };
}

let evidence;
export function getClaimEvidence() {
  evidence ??= loadClaimEvidence(process.env, {
    remote: Boolean(process.env.GITHUB_REPO),
    useSelection: true,
  });
  return evidence;
}
