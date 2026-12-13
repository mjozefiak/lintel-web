// What the download showed on the pages of this build, so that `postbuild` can refuse a feed that
// does not belong to it. `lib/release.ts` writes, `appcast.mjs` checks.
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { downloadLinks, selectionPath } from './selection.mjs';

/**
 * Inside Next's build directory: `next build` takes a lock on it and empties it before rendering, so
 * the file holds what this build rendered and nothing else.
 */
export const RENDERED_FILE = '.next/release-rendered.jsonl';

/** @typedef {{ buildId: string | null, source: 'github' | 'snapshot', version: string, dmgUrl: string }} Rendered */

/**
 * A moved selection file (tests) takes this one with it.
 * @param {Record<string, string | undefined>} env
 */
function renderedPath(env) {
  return env.RELEASE_SELECTION_FILE ? `${selectionPath(env)}.rendered` : resolve(RENDERED_FILE);
}

/**
 * One line per load, never replaced: build workers that read different lookups all stay visible.
 * @param {Record<string, string | undefined>} env
 * @param {Rendered} rendered
 */
export function recordRendered(env, { buildId, source, version, dmgUrl }) {
  const path = renderedPath(env);
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, `${JSON.stringify({ buildId, source, version, dmgUrl })}\n`);
}

/** @returns {Rendered[]} */
function readRendered(env) {
  try {
    const lines = readFileSync(renderedPath(env), 'utf8').split('\n').filter(Boolean);
    return lines.map((line) => JSON.parse(line));
  } catch {
    return [];
  }
}

/**
 * Why the feed of `record` must not be published next to the rendered download, or `undefined`.
 * @param {Record<string, string | undefined>} env
 * @param {import('./selection.mjs').Selection} record
 */
export function renderedMismatch(env, record) {
  const rendered = readRendered(env);
  if (rendered.length === 0) return 'the build recorded no rendered release';
  if (rendered.some((page) => page.buildId !== record.buildId))
    return 'the pages were rendered from another release lookup than the selection file holds (another build or `pnpm dev` replaced it)';
  if (!record.selection) {
    if (rendered.every((page) => page.source === 'snapshot')) return undefined;
    return 'the pages offer a GitHub release and the selection file has none';
  }
  const { release, dmg } = record.selection;
  if (rendered.some((page) => page.source !== 'github'))
    return `the download is on the committed snapshot while the selection names ${release.tag_name}`;
  const version = release.tag_name.replace(/^v/, '');
  const { dmgUrl } = downloadLinks(release, dmg);
  const other = rendered.find((page) => page.version !== version || page.dmgUrl !== dmgUrl);
  if (other)
    return `the pages offer ${other.version} (${other.dmgUrl}), the selection names ${version} (${dmgUrl})`;
}
