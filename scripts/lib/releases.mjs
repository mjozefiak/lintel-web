// Release listing and selection shared by the update feed (`appcast.mjs`) and the download button
// (`lib/release.ts`), run once per build by `lookup.mjs`. Owner decision of 2026-11-21: both follow the same rule, the newest PUBLISHED
// release with an uploaded DMG, including pre-releases and excluding drafts.

import { ReleaseError } from './errors.mjs';

export const DEFAULT_API_BASE = 'https://api.github.com';
export const REQUEST_TIMEOUT_MS = 15_000;
// The largest page the GitHub API allows.
const PER_PAGE = 100;
const MAX_PAGES = 5;
// Printable ASCII without white space, far longer than any GitHub token. Anything else would make
// Node quote the whole header value in an exception.
const TOKEN_PATTERN = /^[!-~]{1,4096}$/;

/** @typedef {{ name: string, size: number, browser_download_url: string, state: string, digest?: string }} GitHubAsset */
/** @typedef {{ tag_name: string, html_url: string, draft: boolean, prerelease: boolean, published_at: string | null, assets: GitHubAsset[] }} GitHubRelease */
/** @typedef {(url: string, init?: { headers?: Record<string, string>, signal?: AbortSignal }) => Promise<Response>} ReleaseFetch */

// GitHub names never are "." or "..", and those would walk out of /repos/ in the API URL.
const REPO_PATTERN = /^(?!\.{1,2}\/)[A-Za-z0-9_.-]+\/(?!\.{1,2}$)[A-Za-z0-9_.-]+$/;

/** @param {unknown} value */
export function isValidRepo(value) {
  return typeof value === 'string' && REPO_PATTERN.test(value);
}

/**
 * The token without surrounding white space, or `undefined` when none is set. The message of the
 * error for an unusable one never echoes it.
 * @param {string | undefined} value
 */
function checkedToken(value) {
  const token = value?.trim();
  if (!token) return undefined;
  if (!TOKEN_PATTERN.test(token))
    throw new ReleaseError(
      'bad-token',
      'GITHUB_TOKEN has white space, control or non-ASCII characters, or is too long',
    );
  return token;
}

const isObject = (value) => typeof value === 'object' && value !== null;

/**
 * What is wrong with one record of the GitHub releases list, or `null`. A draft is only read for
 * `draft`, because GitHub gives drafts no date and perhaps no files. Everything else must have what
 * the selection and the readers use: a tag, `prerelease`, a date that parses, and a list of assets
 * that each have a name, a state, a URL and a size. A release with no DMG, or one still uploading,
 * is not malformed; `digest` is optional (GitHub sends `null` for older assets).
 * @param {unknown} release
 */
function recordProblem(release) {
  if (!isObject(release)) return 'is not an object';
  if (typeof release.draft !== 'boolean') return 'has no draft flag';
  if (release.draft) return null;
  if (typeof release.tag_name !== 'string' || release.tag_name === '') return 'has no tag';
  if (typeof release.prerelease !== 'boolean') return 'has no prerelease flag';
  if (typeof release.published_at !== 'string' || Number.isNaN(Date.parse(release.published_at)))
    return 'has no valid publication date';
  if (!Array.isArray(release.assets)) return 'has no list of assets';
  for (const asset of release.assets) {
    if (
      !isObject(asset) ||
      typeof asset.name !== 'string' ||
      typeof asset.state !== 'string' ||
      typeof asset.browser_download_url !== 'string' ||
      typeof asset.size !== 'number' ||
      !(asset.size >= 0)
    )
      return 'has an asset without a name, state, URL or size';
  }
  return null;
}

/**
 * Throws on the first record of the list that GitHub would not send, so no older release is chosen
 * in its place: the build fails and the previous site stays. Every mode fails here; a build that is
 * not strict records the error and its download falls back to the snapshot, as for any other
 * unreadable list. The message names the position and a tag that is safe to print, nothing else.
 * @param {unknown[]} releases
 */
export function checkReleases(releases) {
  for (const [index, release] of releases.entries()) {
    const problem = recordProblem(release);
    if (!problem) continue;
    const tag = isObject(release) ? release.tag_name : undefined;
    const label = typeof tag === 'string' && /^[\w.+-]{1,64}$/.test(tag) ? ` (${tag})` : '';
    throw new ReleaseError('bad-response', `release ${index + 1} of the list${label} ${problem}`);
  }
}

/**
 * Published (non-draft, dated) releases, newest first by `published_at`. Equal or unparsable dates
 * keep the order GitHub returned.
 * @param {GitHubRelease[]} releases
 */
export function publishedNewestFirst(releases) {
  const time = (r) => {
    const t = Date.parse(r.published_at ?? '');
    return Number.isNaN(t) ? -Infinity : t;
  };
  return releases
    .map((release, index) => ({ release, index }))
    .filter(({ release }) => release && release.draft !== true && release.published_at)
    .sort((a, b) => time(b.release) - time(a.release) || a.index - b.index)
    .map(({ release }) => release);
}

/**
 * @param {GitHubRelease} release
 * @param {(name: string) => boolean} matches
 */
export function uploadedAsset(release, matches) {
  return release.assets?.find((asset) => asset.state === 'uploaded' && matches(asset.name));
}

/**
 * Select once across all fetched pages. The feed can use this release or fall back through the
 * older part of the same list, including releases that no longer have a DMG.
 * @param {Parameters<typeof releasePages>[0]} options
 */
export async function loadDownloadSelection(options) {
  const releases = [];
  for await (const page of releasePages(options)) releases.push(...page);
  checkReleases(releases);
  const published = publishedNewestFirst(releases);
  for (const [index, release] of published.entries()) {
    const dmg = uploadedAsset(release, (name) => name.endsWith('.dmg'));
    if (dmg) return { release, dmg, feedCandidates: published.slice(index) };
  }
  return undefined;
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
 * Yields up to five release pages, following the `Link` header only
 * to the same origin as the API. Throws on any error status or malformed answer.
 * @param {{ repo: string, token?: string, apiBase?: string, fetchImpl?: ReleaseFetch }} options
 * @returns {AsyncGenerator<GitHubRelease[]>}
 */
export async function* releasePages({
  repo,
  token,
  apiBase = DEFAULT_API_BASE,
  fetchImpl = fetch,
}) {
  const headers = { 'user-agent': 'lintel-web-build', accept: 'application/vnd.github+json' };
  const checked = checkedToken(token);
  // The token goes to the real GitHub API only (never to a test or override base, never to assets).
  if (checked && apiBase === DEFAULT_API_BASE) headers.authorization = `Bearer ${checked}`;
  let url = `${apiBase}/repos/${repo}/releases?per_page=${PER_PAGE}`;
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  for (let page = 0; page < MAX_PAGES && url; page++) {
    const response = await fetchImpl(url, { headers, signal });
    if (!response.ok) throw new ReleaseError('http-status', `${url} answered ${response.status}`);
    const releases = await response.json();
    if (!Array.isArray(releases))
      throw new ReleaseError('bad-response', 'the GitHub releases list is not an array');
    yield releases;
    const next = nextLink(response.headers.get('link'));
    url = next && new URL(next).origin === new URL(apiBase).origin ? next : '';
  }
}
