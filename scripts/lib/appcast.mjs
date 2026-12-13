// The app's update feed (`/appcast.xml`). The feed is a release asset of the app repository, signed
// by the app's release process, so it is copied byte for byte: fetched as bytes by `lookup.mjs`,
// never decoded, parsed or re-encoded.
import { renderedMismatch } from './rendered.mjs';
import { readSelection } from './selection.mjs';

export const APPCAST_ASSET = 'appcast.xml';
export const APPCAST_PATH = '/appcast.xml';
/** Five minutes: a new release reaches users quickly, and the feed is tiny. */
export const APPCAST_CACHE = 'public, max-age=300';
export const APPCAST_CONTENT_TYPE = 'application/xml';
/** A real feed is a few KB; anything above this is not a feed. */
export const MAX_FEED_BYTES = 1024 * 1024;

/**
 * The feed of this build's lookup, which starts at the download release: `{ tag, bytes }`, `null`
 * when no eligible release has a feed, `undefined` when there is no feed to trust: no lookup to
 * read, or pages that show another download than the lookup names (`RELEASE_STRICT=1` throws for
 * both). Throws what made the lookup or the download of the feed fail, so the build fails.
 * @param {Record<string, string | undefined>} env
 * @param {(m: string) => void} [warn]
 */
export function readAppcast(env, warn = (m) => console.warn(m)) {
  const { record, problem } = readSelection(env);
  if (!record) {
    warn(`postbuild: ${problem}; /appcast.xml is not written.`);
    return undefined;
  }
  const feed = record.selection?.feed;
  const error = record.error ?? feed?.error;
  if (error !== undefined) throw new Error(error);
  const mismatch = renderedMismatch(env, record);
  if (mismatch) {
    const message = `${mismatch}; /appcast.xml is not written`;
    if (env.RELEASE_STRICT === '1') throw new Error(`${message} and the build stops`);
    warn(`postbuild: ${message}.`);
    return undefined;
  }
  if (!feed) return null;
  if (feed.skipped.length > 0)
    warn(
      `postbuild: newer release(s) ${feed.skipped.join(', ')} have no uploaded ${APPCAST_ASSET}; serving the feed of ${feed.tag}.`,
    );
  return { tag: feed.tag, bytes: Buffer.from(feed.bytes, 'base64') };
}
