// The one release lookup of a build, as a file: `lookup.mjs` writes it before `next build`, and the
// download (`lib/release.ts`) and the update feed (`appcast.mjs`) only read it. No network here.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ReleaseError } from './errors.mjs';

export const SELECTION_FILE = '.release/selection.json';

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
 *     feed: null | { tag?: string, skipped?: string[], bytes?: string, error?: string },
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

/**
 * The file the lookup wrote for `env.GITHUB_REPO`. A missing or unreadable file, or one for another
 * repository, throws with `RELEASE_STRICT=1` and is otherwise reported as `problem`.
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
  if (record && record.repo === env.GITHUB_REPO) return { record };
  const problem = `${selectionPath(env)} has no release lookup for ${env.GITHUB_REPO} (run node scripts/lookup-release.mjs first)`;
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
