// Pure helpers for the app's update feed (`/appcast.xml`). The feed is a release asset of the app
// repository, signed by the app's release process, so it is copied byte for byte: fetched as bytes,
// never decoded, parsed or re-encoded.

export const APPCAST_ASSET = 'appcast.xml';
export const APPCAST_PATH = '/appcast.xml';
/** Five minutes: a new release reaches users quickly, and the feed is tiny. */
export const APPCAST_CACHE = 'public, max-age=300';
export const APPCAST_CONTENT_TYPE = 'application/xml';
export const REQUEST_TIMEOUT_MS = 15_000;
// Largest page the GitHub API allows; the newest release is always on it.
const PER_PAGE = 100;

/**
 * The newest published release: drafts are excluded, pre-releases are included (so not GitHub's
 * `releases/latest`, which skips them). Ordered by `published_at`; equal or unparsable dates keep
 * the order GitHub returned (newest first). Returns `undefined` when there is none.
 */
export function selectNewestRelease(releases) {
  const published = releases
    .map((release, index) => ({ release, index }))
    .filter(({ release }) => release && release.draft !== true && release.published_at);
  const time = (r) => {
    const t = Date.parse(r.published_at);
    return Number.isNaN(t) ? -Infinity : t;
  };
  published.sort((a, b) => time(b.release) - time(a.release) || a.index - b.index);
  return published[0]?.release;
}

async function get(fetchImpl, url, headers) {
  const response = await fetchImpl(url, {
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response;
}

/**
 * Returns `{ tag, bytes }` for the newest published release that carries `appcast.xml`, or `null`
 * when there is no release or the newest one has no such asset. Throws when GitHub cannot be
 * reached or answers with an error: the caller fails the build instead of deploying a site that
 * silently drops a feed that exists.
 * @param {{ repo: string, token?: string, apiBase?: string, fetchImpl?: typeof fetch }} options
 */
export async function loadAppcast({
  repo,
  token,
  apiBase = 'https://api.github.com',
  fetchImpl = fetch,
}) {
  const headers = { 'user-agent': 'lintel-web-build', accept: 'application/vnd.github+json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const list = await get(
    fetchImpl,
    `${apiBase}/repos/${repo}/releases?per_page=${PER_PAGE}`,
    headers,
  );
  const releases = await list.json();
  if (!Array.isArray(releases)) throw new Error('the GitHub releases list is not an array');
  const newest = selectNewestRelease(releases);
  const asset = newest?.assets?.find((a) => a.name === APPCAST_ASSET);
  if (!newest || !asset) return null;
  // The token goes to the API only, never to the (public) asset download.
  const download = await get(fetchImpl, asset.browser_download_url, {
    'user-agent': 'lintel-web-build',
  });
  const bytes = Buffer.from(await download.arrayBuffer());
  if (bytes.length === 0) throw new Error(`${APPCAST_ASSET} of ${newest.tag_name} is empty`);
  return { tag: newest.tag_name, bytes };
}
