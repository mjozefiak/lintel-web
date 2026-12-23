// The Changelog page writes its own summary of each version (step 3.3, owner decision of 2026-12-23). A new
// release without one never fails a build or a deploy, which carries the app's update feed: the page shows
// its date and the link to its notes. The `Review dates` check reports it (`launch-gate.mjs --freshness`).
import { changelog as en } from '../../content/en/changelog.ts';
import { changelog as pl } from '../../content/pl/changelog.ts';
import { appRepo } from './app-repo.mjs';
import { safeError } from './errors.mjs';
import { publishedNewestFirst, releasePages } from './releases.mjs';

const VERSION_TAG = /^v?(\d+\.\d+\.\d+.*)$/;

/**
 * What is not written yet for these versions, one line per version and language.
 * @param {string[]} versions
 * @param {Record<string, { summaries: Readonly<Record<string, readonly string[]>> }>} [copies]
 */
export function missingSummaries(versions, copies = { en, pl }) {
  return versions.flatMap((version) =>
    Object.entries(copies)
      .filter(([, { summaries }]) => !summaries[version]?.length)
      .map(([locale]) => `No changelog summary: ${version} in content/${locale}/changelog.ts`),
  );
}

/**
 * The versions of the published releases of the app, pre-releases included, newest first.
 * @param {Record<string, string | undefined>} env
 * @param {import('./releases.mjs').ReleaseFetch} [fetchImpl]
 */
export async function publishedVersions(env, fetchImpl = fetch) {
  const releases = [];
  const options = { repo: appRepo(env), token: env.GITHUB_TOKEN, fetchImpl };
  for await (const page of releasePages(options)) releases.push(...page);
  return publishedNewestFirst(releases).flatMap(
    ({ release }) => VERSION_TAG.exec(release.tag_name)?.[1] ?? [],
  );
}

/**
 * Whether every published release has its summaries. A list that cannot be read is not a pass.
 * @param {Record<string, string | undefined>} env
 * @param {{ fetchImpl?: import('./releases.mjs').ReleaseFetch, log?: Pick<Console, 'log' | 'error'> }} [options]
 */
export async function checkSummaries(env, { fetchImpl = fetch, log = console } = {}) {
  try {
    const missing = missingSummaries(await publishedVersions(env, fetchImpl));
    if (missing.length) log.error(missing.join('\n'));
    else log.log('Every published release has its changelog summaries.');
    return missing.length === 0;
  } catch (error) {
    log.error(`Changelog summaries not checked: ${safeError(error).message}`);
    return false;
  }
}
