// The deploy guard "never drop a live update feed", as a testable function. `scripts/check-feed.mjs`
// runs it in `deploy.yml` before the upload.

export const FEED_URL = 'https://lintelapp.com/appcast.xml';

/**
 * Decides whether a deploy may go ahead. A feed counts as live only when production answers 200 AND
 * the body starts with `<?xml` (after an optional BOM) or the content type is XML, so a 200 HTML page
 * does not count; a 404 means there is no live feed. The probe is inconclusive when the request throws
 * (timeout, network) or production answers any status other than 200 or 404; it fails closed: an
 * unknown answer counts as a possibly live feed. `ok: false` stops the deploy, and happens only when
 * this build has no `out/appcast.xml`, there is no explicit override (`allowRemoval`), and the feed is
 * live or could not be checked. With a feed in the build (it replaces whatever is live) or with the
 * override, an inconclusive probe is a warning.
 * @param {{ url?: string, feedInBuild: boolean, allowRemoval?: boolean, fetchImpl?: typeof fetch }} options
 * @returns {Promise<{ ok: boolean, level: 'notice' | 'warning' | 'error', message: string }>}
 */
export async function probeFeed({
  url = FEED_URL,
  feedInBuild,
  allowRemoval = false,
  fetchImpl = fetch,
}) {
  let response;
  let head = '';
  try {
    response = await fetchImpl(url, { signal: AbortSignal.timeout(20_000) });
    if (response.status === 200) head = (await response.text()).replace(/^﻿/, '').slice(0, 64);
  } catch (error) {
    return inconclusive(`could not reach ${url} (${error?.message ?? error})`, {
      feedInBuild,
      allowRemoval,
    });
  }
  const { status } = response;
  if (status === 404)
    return { ok: true, level: 'notice', message: `${url} answers 404: no live feed.` };
  if (status !== 200)
    return inconclusive(`${url} answered ${status}`, { feedInBuild, allowRemoval });
  const xml = head.startsWith('<?xml') || /xml/i.test(response.headers.get('content-type') ?? '');
  if (!xml)
    return {
      ok: true,
      level: 'notice',
      message: `${url} answers 200 but is not XML: no live feed.`,
    };
  if (feedInBuild)
    return { ok: true, level: 'notice', message: 'A live feed exists and this build has one.' };
  if (allowRemoval)
    return {
      ok: true,
      level: 'warning',
      message: `${url} is live and this build has no feed: removal allowed by allow_feed_removal.`,
    };
  return {
    ok: false,
    level: 'error',
    message: `${url} answers 200 with a feed but this build has no out/appcast.xml. Not deploying (run manually with allow_feed_removal if the feed must disappear).`,
  };
}

/** The live feed could not be checked (`problem` says why). Stops the deploy unless the build has a feed or removal is allowed. */
function inconclusive(problem, { feedInBuild, allowRemoval }) {
  const lead = `The live feed could not be checked: ${problem}.`;
  if (feedInBuild)
    return {
      ok: true,
      level: 'warning',
      message: `${lead} This build has a feed, so the deploy replaces whatever is live.`,
    };
  if (allowRemoval)
    return {
      ok: true,
      level: 'warning',
      message: `${lead} This build has no feed; deploying anyway because allow_feed_removal is set.`,
    };
  return {
    ok: false,
    level: 'error',
    message: `${lead} This build has no out/appcast.xml, so the deploy could remove a live feed. Not deploying: retry the deploy, or run it manually with allow_feed_removal if the feed must disappear.`,
  };
}
