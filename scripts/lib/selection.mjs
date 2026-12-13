// The one release lookup of a build, as a file: `lookup.mjs` writes it before `next build`, and the
// download (`lib/release.ts`) and the update feed (`appcast.mjs`) only read it. No network here.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ReleaseError } from './errors.mjs';

export const SELECTION_FILE = '.release/selection.json';
/** A real feed is a few KB; anything above this is not a feed. */
export const MAX_FEED_BYTES = 1024 * 1024;

/**
 * Exactly one of `error` (the releases could not be listed) and `selection` is set; `selection` is
 * `null` when no published release has a DMG. `repo` says whose releases these are, `buildId` which
 * lookup wrote the file.
 * @typedef {{
 *   repo: string,
 *   buildId: string,
 *   error?: string,
 *   selection?: null | {
 *     release: import('./releases.mjs').GitHubRelease,
 *     dmg: import('./releases.mjs').GitHubAsset,
 *     checksum: null | { text?: string, error?: string },
 *     feed: null | { tag?: string, skipped?: string[], bytes?: string, size?: number, sha256?: string, error?: string },
 *   },
 * }} Selection
 */

/**
 * `RELEASE_SELECTION_FILE` moves the file, so that tests never touch the one of a real build.
 * @param {Record<string, string | undefined>} env
 */
export function selectionPath(env) {
  return resolve(env.RELEASE_SELECTION_FILE || SELECTION_FILE);
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value !== '';

function validChecksum(checksum) {
  if (checksum === null) return true;
  if (!isObject(checksum)) return false;
  if (checksum.error !== undefined) return isText(checksum.error) && checksum.text === undefined;
  return typeof checksum.text === 'string';
}

/** The feed bytes are published as they are, so they must still be the ones the lookup checked. */
function validFeed(feed) {
  if (feed === null) return true;
  if (!isObject(feed)) return false;
  if (feed.error !== undefined) return isText(feed.error) && feed.bytes === undefined;
  const { tag, skipped, bytes, size, sha256 } = feed;
  if (!isText(tag) || !isText(bytes) || !Array.isArray(skipped) || !skipped.every(isText))
    return false;
  const decoded = Buffer.from(bytes, 'base64');
  return (
    decoded.length > 0 &&
    decoded.length <= MAX_FEED_BYTES &&
    decoded.length === size &&
    createHash('sha256').update(decoded).digest('hex') === sha256
  );
}

function validSelected(selection) {
  if (selection === null) return true;
  if (!isObject(selection)) return false;
  const { release, dmg, checksum, feed } = selection;
  if (!isObject(release) || !isObject(dmg) || !Number.isInteger(dmg.size) || dmg.size < 0)
    return false;
  const { assets } = release;
  if (!Array.isArray(assets) || !assets.every((a) => isObject(a) && isText(a.name))) return false;
  if (!validChecksum(checksum) || !validFeed(feed)) return false;
  // A release that cannot be offered is recorded with the reason in place of its checksum.
  if (checksum?.error !== undefined) return true;
  return (
    [release.tag_name, release.html_url, release.published_at, dmg.browser_download_url].every(
      isText,
    ) && typeof release.prerelease === 'boolean'
  );
}

/** The shape of `Selection`, checked field by field. */
function validRecord(record) {
  if (!isObject(record) || !isText(record.repo) || !isText(record.buildId)) return false;
  if (record.error !== undefined) return isText(record.error) && record.selection === undefined;
  return validSelected(record.selection);
}

/**
 * The file the lookup wrote for `env.GITHUB_REPO`. A missing, unreadable or invalid file, or one for
 * another repository, throws with `RELEASE_STRICT=1` and is otherwise reported as `problem`.
 * @param {Record<string, string | undefined>} env
 * @returns {{ record: Selection, problem?: undefined } | { record?: undefined, problem: string }}
 */
export function readSelection(env) {
  let record;
  try {
    record = JSON.parse(readFileSync(selectionPath(env), 'utf8'));
  } catch {
    record = undefined;
  }
  if (validRecord(record) && record.repo === env.GITHUB_REPO) return { record };
  const problem = `${selectionPath(env)} has no valid release lookup for ${env.GITHUB_REPO} (run node scripts/lookup-release.mjs first)`;
  if (env.RELEASE_STRICT === '1') throw new Error(problem);
  return { problem };
}

function githubUrl(value) {
  if (typeof value !== 'string') return;
  const url = URL.parse(value);
  if (url?.protocol === 'https:' && url.host === 'github.com') return url.href;
}

/**
 * The links the download shows. Throws when the selected release cannot be offered.
 * @param {import('./releases.mjs').GitHubRelease} release
 * @param {import('./releases.mjs').GitHubAsset} dmg
 */
export function downloadLinks(release, dmg) {
  if (!release.tag_name || !release.html_url || typeof release.prerelease !== 'boolean')
    throw new ReleaseError(
      'bad-release',
      'the selected release is missing tag, notes URL or pre-release status',
    );
  const notesUrl = githubUrl(release.html_url);
  const dmgUrl = githubUrl(dmg.browser_download_url);
  if (!notesUrl || !dmgUrl)
    throw new ReleaseError(
      'bad-release',
      'the selected release notes and download URLs must use https://github.com',
    );
  return { notesUrl, dmgUrl };
}
