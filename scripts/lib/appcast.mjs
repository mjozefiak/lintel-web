// Pure helpers for the app's update feed (`/appcast.xml`). The feed is a release asset of the app
// repository, signed by the app's release process, so it is copied byte for byte: fetched as bytes,
// never decoded, parsed or re-encoded.
import { createHash } from 'node:crypto';
import {
  DEFAULT_API_BASE,
  REQUEST_TIMEOUT_MS,
  publishedNewestFirst,
  releasePages,
} from './releases.mjs';

export { selectNewestRelease } from './releases.mjs';

export const APPCAST_ASSET = 'appcast.xml';
export const APPCAST_PATH = '/appcast.xml';
/** Five minutes: a new release reaches users quickly, and the feed is tiny. */
export const APPCAST_CACHE = 'public, max-age=300';
export const APPCAST_CONTENT_TYPE = 'application/xml';
/** A real feed is a few KB; anything above this is not a feed. */
export const MAX_FEED_BYTES = 1024 * 1024;
export const MAX_PAGES = 5;

const usable = (release) =>
  release.assets?.find((a) => a.name === APPCAST_ASSET && a.state === 'uploaded');

/**
 * Returns `{ tag, bytes }` for the newest published release (pre-releases included, drafts not)
 * that carries an uploaded `appcast.xml`, or `null` when no release does. An older, still validly
 * signed feed is safe to serve while a 404 would stop updates for every installed app, so a newer
 * release without the asset is skipped with a warning. Throws when GitHub cannot be reached, the
 * download is not the size or SHA-256 GitHub reports, or the file is over 1 MB: the caller fails the
 * build instead of deploying a site that silently drops or corrupts the feed.
 * @param {{ repo: string, token?: string, apiBase?: string, fetchImpl?: typeof fetch, warn?: (m: string) => void }} options
 */
export async function loadAppcast({
  repo,
  token,
  apiBase = DEFAULT_API_BASE,
  fetchImpl = fetch,
  warn = (m) => console.warn(m),
}) {
  const skipped = [];
  for await (const page of releasePages({ repo, token, apiBase, fetchImpl, maxPages: MAX_PAGES })) {
    for (const release of publishedNewestFirst(page)) {
      const asset = usable(release);
      if (!asset) {
        skipped.push(release.tag_name);
        continue;
      }
      if (skipped.length > 0)
        warn(
          `postbuild: newer release(s) ${skipped.join(', ')} have no uploaded ${APPCAST_ASSET}; serving the feed of ${release.tag_name}.`,
        );
      return { tag: release.tag_name, bytes: await download(release, asset, fetchImpl) };
    }
  }
  return null;
}

async function download(release, asset, fetchImpl) {
  if (typeof asset.size === 'number' && asset.size > MAX_FEED_BYTES)
    throw new Error(
      `${APPCAST_ASSET} of ${release.tag_name} is ${asset.size} bytes (limit ${MAX_FEED_BYTES})`,
    );
  // No token: the asset URL is public.
  const response = await fetchImpl(asset.browser_download_url, {
    headers: { 'user-agent': 'lintel-web-build' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${asset.browser_download_url} answered ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0) throw new Error(`${APPCAST_ASSET} of ${release.tag_name} is empty`);
  if (bytes.length > MAX_FEED_BYTES)
    throw new Error(`${APPCAST_ASSET} of ${release.tag_name} is over ${MAX_FEED_BYTES} bytes`);
  if (typeof asset.size === 'number' && bytes.length !== asset.size)
    throw new Error(
      `${APPCAST_ASSET} of ${release.tag_name} is ${bytes.length} bytes, GitHub reports ${asset.size}`,
    );
  const digest =
    typeof asset.digest === 'string' ? asset.digest.match(/^sha256:([0-9a-f]{64})$/i) : null;
  if (typeof asset.digest === 'string' && !digest)
    throw new Error(`${APPCAST_ASSET} of ${release.tag_name} has an unsupported digest`);
  if (digest && createHash('sha256').update(bytes).digest('hex') !== digest[1]?.toLowerCase())
    throw new Error(`${APPCAST_ASSET} of ${release.tag_name} does not match its SHA-256 digest`);
  return bytes;
}
