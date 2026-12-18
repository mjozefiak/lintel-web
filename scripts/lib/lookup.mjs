// Every request for release data that the download and the update feed need, made once per build.
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { APPCAST_ASSET, MAX_FEED_BYTES } from './appcast.mjs';
import { readChecksum } from './checksum.mjs';
import { ReleaseError, safeError } from './errors.mjs';
import {
  REQUEST_TIMEOUT_MS,
  checkAssetUrl,
  checkRelease,
  isValidRepo,
  loadDownloadSelection,
  uploadedAsset,
} from './releases.mjs';
import { downloadLinks, selectionPath } from './selection.mjs';

const CHECKSUM_TIMEOUT_MS = 10_000;
// Asset URLs are public: no token.
const ASSET_HEADERS = { 'user-agent': 'lintel-web-build' };

/**
 * Looks the releases of `env.GITHUB_REPO` up once and writes what the build needs to the selection
 * file, replacing any earlier one. Without a usable repository it makes no request and writes
 * nothing. With `RELEASE_STRICT=1` any failure throws; otherwise it is written to the file, and the
 * reader it concerns decides: the download uses the snapshot, the feed fails the build. Only the
 * message `safeError` makes of a failure is thrown, printed or written.
 * @param {Record<string, string | undefined>} env
 * @param {{ fetchImpl?: import('./releases.mjs').ReleaseFetch, log?: (m: string) => void }} [options]
 */
export async function writeSelection(env, { fetchImpl = fetch, log = console.log } = {}) {
  const path = selectionPath(env);
  rmSync(path, { force: true });
  const repo = env.GITHUB_REPO;
  if (!isValidRepo(repo)) {
    log('[release] GITHUB_REPO is not set to owner/name: no release lookup.');
    return;
  }
  const attempt = async (work) => {
    try {
      return await work();
    } catch (failure) {
      const error = safeError(failure);
      if (env.RELEASE_STRICT === '1') throw error;
      log(`[release] ${error.message}`);
      return { error: error.message };
    }
  };

  const listing = await attempt(async () => ({
    found: await loadDownloadSelection({
      repo,
      token: env.GITHUB_TOKEN,
      apiBase: env.APPCAST_API_BASE || undefined,
      fetchImpl,
    }),
  }));
  /** @type {import('./selection.mjs').Selection} */
  const record = { repo, buildId: randomUUID() };
  if (listing.error !== undefined) record.error = listing.error;
  else if (!listing.found) record.selection = null;
  else {
    const { release, dmg, feedCandidates } = listing.found;
    const checksum = await attempt(async () => {
      downloadLinks(release, dmg);
      return downloadChecksum(release, dmg, repo, env, fetchImpl, log);
    });
    const feed = await attempt(() => downloadFeed(feedCandidates, repo, fetchImpl));
    record.selection = { release, dmg, checksum, feed };
  }

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(record));
  const { selection } = record;
  log(
    `[release] looked up ${repo} once: download ${selection?.release.tag_name ?? 'none'}, feed ${selection?.feed?.tag ?? 'none'}.`,
  );
}

/** The hex SHA-256 of a GitHub asset `digest`, or `null` when the asset has none. */
function assetDigest(asset) {
  const digest =
    typeof asset.digest === 'string' ? asset.digest.match(/^sha256:([0-9a-f]{64})$/i) : null;
  return digest?.[1]?.toLowerCase() ?? null;
}

/**
 * The text of the `.dmg.sha256` asset, or `null` when the release has none to read. An HTTP error
 * on the checksum file throws, so a strict build fails instead of publishing no SHA line. When the
 * digest GitHub reports for the DMG is present and differs from the checksum, a strict build
 * throws; otherwise the SHA line is hidden, with a warning, rather than shown as a mismatch.
 */
async function downloadChecksum(release, dmg, repo, env, fetchImpl, log) {
  const asset = uploadedAsset(release, (name) => name.endsWith('.dmg.sha256'));
  if (!asset) return null;
  checkAssetUrl(release, asset, repo);
  const response = await fetchImpl(asset.browser_download_url, {
    headers: ASSET_HEADERS,
    signal: AbortSignal.timeout(CHECKSUM_TIMEOUT_MS),
  });
  if (!response.ok)
    throw new ReleaseError(
      'http-status',
      `${asset.browser_download_url} answered ${response.status}`,
    );
  const text = await response.text();
  const checked = readChecksum(text, dmg.name);
  const published = 'sha256' in checked ? checked.sha256 : null;
  // An uploaded file that gives no SHA-256 for the DMG is a format error (BC §2): strict builds
  // stop, others keep going and the reader hides the SHA line with a warning. A missing asset is
  // not an error and returned `null` above.
  if ('problem' in checked && env.RELEASE_STRICT === '1')
    throw new ReleaseError(
      'bad-response',
      `.dmg.sha256 of ${release.tag_name} is not usable: ${checked.problem}`,
    );
  const digest = assetDigest(dmg);
  if (published && digest && published !== digest) {
    const reason = `.dmg.sha256 of ${release.tag_name} does not match the DMG digest GitHub reports`;
    if (env.RELEASE_STRICT === '1') throw new ReleaseError('bad-response', reason);
    log(`[release] ${reason}: the install section will hide the SHA line.`);
    return null;
  }
  return { text };
}

/**
 * The first uploaded `appcast.xml` among the download release and the older ones, or `null`. An
 * older, still validly signed feed is safe to serve while a 404 would stop updates for every
 * installed app. Throws when the download is not the size or SHA-256 GitHub reports, or is over
 * 1 MB: the build fails instead of deploying a site that silently drops or corrupts the feed.
 */
async function downloadFeed(candidates, repo, fetchImpl) {
  const skipped = [];
  for (const release of candidates) {
    // Older releases the feed passes on its way are read too, so they must be well formed.
    checkRelease(release);
    const asset = uploadedAsset(release, (name) => name === APPCAST_ASSET);
    if (!asset) {
      skipped.push(release.tag_name);
      continue;
    }
    checkAssetUrl(release, asset, repo);
    const bytes = await download(release, asset, fetchImpl);
    return {
      tag: release.tag_name,
      skipped,
      bytes: bytes.toString('base64'),
      size: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    };
  }
  return null;
}

async function download(release, asset, fetchImpl) {
  if (typeof asset.size === 'number' && asset.size > MAX_FEED_BYTES)
    throw new ReleaseError(
      'bad-feed',
      `${APPCAST_ASSET} of ${release.tag_name} is ${asset.size} bytes (limit ${MAX_FEED_BYTES})`,
    );
  // No token: the asset URL is public.
  const response = await fetchImpl(asset.browser_download_url, {
    headers: { 'user-agent': 'lintel-web-build' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok)
    throw new ReleaseError(
      'http-status',
      `${asset.browser_download_url} answered ${response.status}`,
    );
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0)
    throw new ReleaseError('bad-feed', `${APPCAST_ASSET} of ${release.tag_name} is empty`);
  if (bytes.length > MAX_FEED_BYTES)
    throw new ReleaseError(
      'bad-feed',
      `${APPCAST_ASSET} of ${release.tag_name} is over ${MAX_FEED_BYTES} bytes`,
    );
  if (typeof asset.size === 'number' && bytes.length !== asset.size)
    throw new ReleaseError(
      'bad-feed',
      `${APPCAST_ASSET} of ${release.tag_name} is ${bytes.length} bytes, GitHub reports ${asset.size}`,
    );
  const digest = assetDigest(asset);
  if (typeof asset.digest === 'string' && !digest)
    throw new ReleaseError(
      'bad-feed',
      `${APPCAST_ASSET} of ${release.tag_name} has an unsupported digest`,
    );
  if (digest && createHash('sha256').update(bytes).digest('hex') !== digest)
    throw new ReleaseError(
      'bad-feed',
      `${APPCAST_ASSET} of ${release.tag_name} does not match its SHA-256 digest`,
    );
  return bytes;
}
