// Release listing and selection shared by the update feed (`appcast.mjs`) and the download button
// (`lib/release.ts`), run once per build by `lookup.mjs`. Rule (owner decision of 2026-11-21, made
// stricter by the L0 decision of 2026-12-18): both come from the SAME release, the newest PUBLISHED
// one (by `published_at`, pre-releases included, drafts excluded), and that release must be
// complete: see `chooseRelease`.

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

// What the build reads from the GitHub releases list (BC §2). Fields it does not read are ignored,
// and `digest` is compared only when GitHub sends one. The shapes are those of GitHub's API: an
// asset `state` is `uploaded`, `open` or, after a failed upload, `starter` (the REST docs), and
// `published_at` is `YYYY-MM-DDTHH:MM:SSZ`.
const TAG_PATTERN = /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?$/;
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const ASSET_STATES = ['uploaded', 'open', 'starter'];
const DIGEST_PATTERN = /^sha256:[0-9a-fA-F]{64}$/;
// The names the build looks for: the DMG, its checksum, the feed and the changelog.
const isUsedAsset = (name) =>
  name.endsWith('.dmg') ||
  name.endsWith('.dmg.sha256') ||
  name === 'appcast.xml' ||
  name === 'CHANGELOG.md';

const isObject = (value) => typeof value === 'object' && value !== null;
/** A short, escaped form of a value for an error message, never a whole record. */
const shown = (value) => JSON.stringify(value)?.slice(0, 60) ?? 'missing';

/**
 * What is wrong with the tag of a release, or `null`.
 * @param {Record<string, any>} release
 */
function tagProblem(release) {
  return typeof release.tag_name === 'string' && TAG_PATTERN.test(release.tag_name)
    ? null
    : `tag_name ${shown(release.tag_name)} is not a version tag such as v1.2.3`;
}

/**
 * @param {unknown} release
 * @param {number} index
 */
function releaseLabel(release, index) {
  const tag = isObject(release) ? release.tag_name : undefined;
  return typeof tag === 'string' && TAG_PATTERN.test(tag)
    ? `release ${tag}`
    : `release ${index + 1} of the list`;
}

/**
 * What stops a record from being ranked and named, or `null`: whether it is a draft, when it was
 * published, and that it has a tag at all. A record that cannot be ranked could be the newest one,
 * so it is an error wherever it is in the list. Whether the tag is a version tag is not part of
 * this: that matters only for the release the build chooses (`chooseRelease`).
 * @param {unknown} release
 */
function rankProblem(release) {
  if (!isObject(release)) return 'is not an object';
  if (typeof release.draft !== 'boolean')
    return `draft ${shown(release.draft)} is not true or false`;
  if (release.draft) return null;
  if (typeof release.tag_name !== 'string' || release.tag_name === '')
    return `tag_name ${shown(release.tag_name)} is not a name`;
  const at = release.published_at;
  if (typeof at !== 'string' || !TIMESTAMP_PATTERN.test(at) || Number.isNaN(Date.parse(at)))
    return `published_at ${shown(at)} is not a time like 2026-12-13T16:52:09Z`;
  return null;
}

/**
 * Throws on the first record that cannot be ranked, so no older release is chosen in its place.
 * @param {unknown[]} releases
 */
export function checkRanking(releases) {
  for (const [index, release] of releases.entries()) {
    const problem = rankProblem(release);
    if (problem)
      throw new ReleaseError('bad-response', `${releaseLabel(release, index)}: ${problem}`);
  }
}

/**
 * What is wrong with an asset the build reads, or `null`. Every asset needs a plain name, because
 * the build finds files by name; the ones it uses also need a state GitHub documents and a size.
 * Only an asset the build picks (its URL, see `checkAssetUrl`) must also be `uploaded`.
 * @param {unknown} asset
 */
function assetProblem(asset) {
  if (!isObject(asset)) return 'is not an object';
  const { name } = asset;
  if (typeof name !== 'string' || name === '' || name !== name.trim() || /[/\\]/.test(name))
    return `name ${shown(name)} is not a plain file name`;
  if (!isUsedAsset(name)) return null;
  if (!ASSET_STATES.includes(asset.state))
    return `state ${shown(asset.state)} is not "uploaded", "open" or "starter"`;
  if (!Number.isInteger(asset.size) || asset.size < 0)
    return `size ${shown(asset.size)} is not a whole number of bytes`;
  return null;
}

/**
 * Whether `url` is `https://github.com/<repo>/releases/<kind>/<tag>[/<name>]`, after decoding the
 * percent escapes, with the repository compared without regard to case (GitHub answers to any
 * case and writes the real one into URLs) and the tag and the name exactly.
 * @param {unknown} url
 * @param {string} repo
 * @param {string} kind `download` or `tag`
 * @param {string} tag
 * @param {string} [name]
 */
export function isReleaseUrl(url, repo, kind, tag, name) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.host !== 'github.com') return false;
    if (parsed.search !== '' || parsed.hash !== '') return false;
    const parts = parsed.pathname.split('/').slice(1).map(decodeURIComponent);
    const expected = name === undefined ? [tag] : [tag, name];
    return (
      parts.length === 4 + expected.length &&
      `${parts[0]}/${parts[1]}`.toLowerCase() === repo.toLowerCase() &&
      parts[2] === 'releases' &&
      parts[3] === kind &&
      expected.every((part, i) => parts[4 + i] === part)
    );
  } catch {
    return false;
  }
}

/**
 * Throws when the release has more than one DMG or more than one `.dmg.sha256`, in any state: a
 * release carries exactly one of each (BC §2, and the app's release workflow enforces it), so a
 * forgotten `Lintel-old.dmg` must stop the build instead of winning or losing by file order. (None
 * at all is not decided here: a release without a DMG is not offered, and a missing checksum is the
 * business of whoever reads it.)
 * @param {Record<string, any>} release
 * @param {string} label
 */
function checkOneOfEach(release, label) {
  for (const [kind, matches] of [
    ['DMG', (name) => name.endsWith('.dmg')],
    ['.dmg.sha256', (name) => name.endsWith('.dmg.sha256')],
  ]) {
    const names = release.assets.filter((asset) => matches(asset.name)).map((a) => a.name);
    if (names.length > 1)
      throw new ReleaseError(
        'bad-response',
        `${label}: has ${names.length} ${kind} assets (${names.map(shown).join(', ')}), but a release carries exactly one`,
      );
  }
}

/**
 * Throws unless the notes page of the chosen release and the download URL of its DMG belong to
 * `repo` and to this release's tag, and the DMG's `digest`, when GitHub sends one, has the form
 * `sha256:<64 hex>`. Without this a release could point at another release's file and the page
 * would show that file with this release's name and checksum.
 * @param {Record<string, any>} release
 * @param {Record<string, any>} dmg
 * @param {string} repo
 */
export function checkSelected(release, dmg, repo) {
  const label = `release ${release.tag_name}`;
  checkOneOfEach(release, label);
  if (!isReleaseUrl(release.html_url, repo, 'tag', release.tag_name))
    throw new ReleaseError(
      'bad-response',
      `${label}: html_url ${shown(release.html_url)} is not the page of ${release.tag_name} in ${repo}`,
    );
  checkAssetUrl(release, dmg, repo);
  if (dmg.digest != null && !(typeof dmg.digest === 'string' && DIGEST_PATTERN.test(dmg.digest)))
    throw new ReleaseError(
      'bad-response',
      `${label}: assets (${shown(dmg.name)}) digest ${shown(dmg.digest)} is not sha256:<64 hex>`,
    );
}

/**
 * Throws unless the asset the build is about to download (the DMG, its checksum or the feed) has
 * the URL of that file in this release of `repo`.
 * @param {Record<string, any>} release
 * @param {Record<string, any>} asset
 * @param {string} repo
 */
export function checkAssetUrl(release, asset, repo) {
  if (!isReleaseUrl(asset.browser_download_url, repo, 'download', release.tag_name, asset.name))
    throw new ReleaseError(
      'bad-response',
      `release ${release.tag_name}: assets (${shown(asset.name)}) browser_download_url ${shown(asset.browser_download_url)} is not the ${asset.name} of ${release.tag_name} in ${repo}`,
    );
}

/**
 * The files the build takes from a release, found by name. All three must be `uploaded` in the
 * release it chooses (L0 decision of 2026-12-18); `CHANGELOG.md` is optional and read elsewhere.
 */
const FILES = {
  dmg: { label: 'DMG', matches: (name) => name.endsWith('.dmg') },
  sum: { label: '.dmg.sha256', matches: (name) => name.endsWith('.dmg.sha256') },
  feed: { label: 'appcast.xml', matches: (name) => name === 'appcast.xml' },
};

/**
 * Whether the release carries anything the build takes: a DMG, a checksum or a feed, in any state.
 * One without any (source only) is not an app release and is skipped. This is the one place to
 * change if such a release should count as the newest too.
 * @param {Record<string, any>} release
 */
const isAppRelease = (release) =>
  release.assets.some((asset) => Object.values(FILES).some((file) => file.matches(asset.name)));

/**
 * The asset of `kind` of `release`, or a `ReleaseError` that names the release, the file and its
 * state (or says there is none). Every asset that matches must be `uploaded`: a file that is
 * missing or still uploading is a release that is not finished, never a reason to look at another
 * one. The first match is returned, which for the one-DMG contract of BC §2 is the only one.
 * @param {Record<string, any>} release
 * @param {keyof typeof FILES} kind
 */
export function requiredFile(release, kind) {
  const { label, matches } = FILES[kind];
  const found = release.assets.filter((asset) => matches(asset.name));
  const unfinished = found.find((asset) => asset.state !== 'uploaded');
  if (found[0] && !unfinished) return found[0];
  throw new ReleaseError(
    'bad-response',
    unfinished
      ? `release ${release.tag_name}: assets (${shown(unfinished.name)}) is in state ${shown(unfinished.state)}, not "uploaded": the ${label} is not finished uploading`
      : `release ${release.tag_name}: has no ${label} asset`,
  );
}

/**
 * What is wrong with the asset list of a release, or `null`: the list itself, then each asset (see
 * `assetProblem`). Run on every release newer than the one chosen, because that is how a source
 * only release is told from one that is not finished.
 * @param {Record<string, any>} release
 */
function assetsProblem(release) {
  if (!Array.isArray(release.assets)) return `assets ${shown(release.assets)} is not a list`;
  for (const [index, asset] of release.assets.entries()) {
    const problem = assetProblem(asset);
    if (problem) {
      const name =
        isObject(asset) && typeof asset.name === 'string' ? ` (${shown(asset.name)})` : '';
      return `assets[${index}]${name} ${problem}`;
    }
  }
  return null;
}

/**
 * The release the build offers and takes the feed from: the newest published one, with its DMG,
 * checksum and feed (the L0 rule of 2026-12-18; BC §2).
 *
 * "Newest" is the latest `published_at` among the published (non-draft) records. A newest release
 * that has a DMG, checksum or feed but not all three `uploaded`, or whose tag, `prerelease`,
 * assets, URLs or notes page are not what GitHub would send, is an error that names the release,
 * the field and the state: the build never goes on to an older release, so the download and the
 * feed cannot come from different ones and a failed upload cannot roll them back unseen. A newer
 * record with none of the three files (source only) is skipped with a message. Releases older than
 * the one chosen are never read; one whose tag is not a version tag gets a message and is passed.
 * Only the fields needed to rank every record are checked for all of them (`checkRanking`).
 * Returns `undefined` when no published release carries any of the three files.
 * @param {unknown[]} releases
 * @param {string} repo
 * @param {(message: string) => void} [log]
 */
export function chooseRelease(releases, repo, log = () => {}) {
  checkRanking(releases);
  const ranked = publishedNewestFirst(releases);
  for (const [rank, { release, index }] of ranked.entries()) {
    const label = releaseLabel(release, index);
    const assets = assetsProblem(release);
    if (assets) throw new ReleaseError('bad-response', `${label}: ${assets}`);
    if (!isAppRelease(release)) {
      log(`${label} has no DMG, checksum or feed asset: skipped.`);
      continue;
    }
    const tag = tagProblem(release);
    if (tag) throw new ReleaseError('bad-response', `${label}: ${tag}`);
    if (typeof release.prerelease !== 'boolean')
      throw new ReleaseError(
        'bad-response',
        `${label}: prerelease ${shown(release.prerelease)} is not true or false`,
      );
    const dmg = requiredFile(release, 'dmg');
    const sum = requiredFile(release, 'sum');
    const feed = requiredFile(release, 'feed');
    checkSelected(release, dmg, repo);
    for (const { release: older, index: at } of ranked.slice(rank + 1)) {
      const problem = tagProblem(older);
      if (problem) log(`${releaseLabel(older, at)}: ${problem}; not the newest, so passed over.`);
    }
    return { release, dmg, sum, feed };
  }
  return undefined;
}

/**
 * Published (non-draft, dated) records with their position in the list, newest first by
 * `published_at`. Equal dates keep the order GitHub returned.
 * @param {GitHubRelease[]} releases
 */
export function publishedNewestFirst(releases) {
  return releases
    .map((release, index) => ({ release, index }))
    .filter(({ release }) => release.draft !== true)
    .sort(
      (a, b) =>
        Date.parse(b.release.published_at) - Date.parse(a.release.published_at) ||
        a.index - b.index,
    );
}

/**
 * @param {GitHubRelease} release
 * @param {(name: string) => boolean} matches
 */
export function uploadedAsset(release, matches) {
  return release.assets?.find((asset) => asset.state === 'uploaded' && matches(asset.name));
}

/**
 * Lists up to five pages of releases and chooses one (`chooseRelease`).
 * @param {Parameters<typeof releasePages>[0] & { log?: (message: string) => void }} options
 */
export async function loadDownloadSelection(options) {
  const releases = [];
  for await (const page of releasePages(options)) releases.push(...page);
  return chooseRelease(releases, options.repo, options.log);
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
