// Release listing and selection shared by the update feed (`appcast.mjs`) and the download button
// (`lib/release.ts`). Owner decision of 2026-11-21: both follow the same rule, the newest PUBLISHED
// release, drafts excluded and pre-releases INCLUDED (GitHub's `releases/latest` skips them), so a
// downloaded copy is never older than what the feed offers.

export const DEFAULT_API_BASE = 'https://api.github.com';
export const REQUEST_TIMEOUT_MS = 15_000;
// The largest page the GitHub API allows.
const PER_PAGE = 100;

// GitHub names never are "." or "..", and those would walk out of /repos/ in the API URL.
const REPO_PATTERN = /^(?!\.{1,2}\/)[A-Za-z0-9_.-]+\/(?!\.{1,2}$)[A-Za-z0-9_.-]+$/;

/** @param {unknown} value */
export function isValidRepo(value) {
  return typeof value === 'string' && REPO_PATTERN.test(value);
}

/**
 * Published (non-draft, dated) releases, newest first by `published_at`. Equal or unparsable dates
 * keep the order GitHub returned.
 * @param {any[]} releases
 */
export function publishedNewestFirst(releases) {
  const time = (r) => {
    const t = Date.parse(r.published_at);
    return Number.isNaN(t) ? -Infinity : t;
  };
  return releases
    .map((release, index) => ({ release, index }))
    .filter(({ release }) => release && release.draft !== true && release.published_at)
    .sort((a, b) => time(b.release) - time(a.release) || a.index - b.index)
    .map(({ release }) => release);
}

/** The newest published release, or `undefined`. */
export function selectNewestRelease(releases) {
  return publishedNewestFirst(releases)[0];
}

/** `rel="next"` target of a GitHub `Link` header, or `null`. */
export function nextLink(header) {
  for (const part of (header ?? '').split(',')) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

/**
 * Yields the release pages of a repository (at most `maxPages`), following the `Link` header only
 * to the same origin as the API. Throws on any error status or malformed answer.
 * @param {{ repo: string, token?: string, apiBase?: string, fetchImpl?: typeof fetch, maxPages?: number }} options
 */
export async function* releasePages({
  repo,
  token,
  apiBase = DEFAULT_API_BASE,
  fetchImpl = fetch,
  maxPages = 1,
}) {
  const headers = { 'user-agent': 'lintel-web-build', accept: 'application/vnd.github+json' };
  // The token goes to the real GitHub API only (never to a test or override base, never to assets).
  if (token && apiBase === DEFAULT_API_BASE) headers.authorization = `Bearer ${token}`;
  let url = `${apiBase}/repos/${repo}/releases?per_page=${PER_PAGE}`;
  for (let page = 0; page < maxPages && url; page++) {
    const response = await fetchImpl(url, {
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    const releases = await response.json();
    if (!Array.isArray(releases)) throw new Error('the GitHub releases list is not an array');
    yield releases;
    const next = nextLink(response.headers.get('link'));
    url = next && new URL(next).origin === new URL(apiBase).origin ? next : '';
  }
}
