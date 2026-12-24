import { ReleaseError, safeError } from '../scripts/lib/errors.mjs';
import type { ReleaseFetch } from '../scripts/lib/releases.mjs';
import { getReleaseData, loadReleaseData } from './release';

export type ChangelogEntry = { version: string; date: string };

export const MAX_CHANGELOG_BYTES = 256 * 1024;
/** Network calls must not be able to stall a build: Next gives static generation 60 seconds. */
const REQUEST_TIMEOUT_MS = 10_000;

const RELEASE_HEADING =
  /^##[ \t]+\[v?(\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?)\][ \t]+-[ \t]+(\d{4}-\d{2}-\d{2})(?:[ \t]+\[YANKED\])?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/**
 * The versions of the app's Keep a Changelog file with their dates, newest first. The notes under a heading
 * are not read: the Changelog page writes its own summaries (owner decision of 2026-12-23).
 */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  if (Buffer.byteLength(markdown, 'utf8') > MAX_CHANGELOG_BYTES)
    throw new ReleaseError('bad-response', 'CHANGELOG.md exceeds the size limit');

  const entries: ChangelogEntry[] = [];
  let fence: string | undefined;

  // Split on every regex line terminator so the patterns never match across one.
  for (const line of markdown.replace(/^\uFEFF/, '').split(/\r\n|[\n\r\u2028\u2029]/)) {
    const [, marker, rest] = line.match(FENCE) ?? [];
    if (fence) {
      // A heading inside a code block names no version.
      if (marker?.startsWith(fence) && rest?.trim() === '') fence = undefined;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const [, version, date] = line.match(RELEASE_HEADING) ?? [];
    if (version && date && Number.isFinite(Date.parse(date))) entries.push({ version, date });
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

async function readMarkdown(response: Response): Promise<string> {
  if (Number(response.headers.get('content-length')) > MAX_CHANGELOG_BYTES || !response.body)
    throw new ReleaseError(
      'bad-response',
      'CHANGELOG.md has no readable body within the size limit',
    );
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let markdown = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return markdown + decoder.decode();
      bytes += value.byteLength;
      if (bytes > MAX_CHANGELOG_BYTES)
        throw new ReleaseError('bad-response', 'CHANGELOG.md exceeds the size limit');
      markdown += decoder.decode(value, { stream: true });
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

async function readChangelog(
  releaseData: ReturnType<typeof loadReleaseData>,
  fetchImpl: ReleaseFetch,
  warn: (message: string) => void,
): Promise<ChangelogEntry[]> {
  try {
    const { changelogAsset } = await releaseData;
    if (!changelogAsset)
      throw new ReleaseError('bad-release', 'the selected release has no uploaded CHANGELOG.md');
    if (changelogAsset.size > MAX_CHANGELOG_BYTES)
      throw new ReleaseError('bad-response', 'CHANGELOG.md exceeds the size limit');
    const response = await fetchImpl(changelogAsset.browser_download_url, {
      headers: { 'user-agent': 'lintel-web-build' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok)
      throw new ReleaseError('http-status', `CHANGELOG.md answered ${response.status}`);
    const entries = parseChangelog(await readMarkdown(response));
    if (entries.length === 0)
      throw new ReleaseError('bad-response', 'CHANGELOG.md has no published version headings');
    return entries;
  } catch (error) {
    warn(`[changelog] ${safeError(error).message}`);
    return [];
  }
}

const warnChangelog = (message: string) => console.warn(message);

export function loadChangelog(
  env: Parameters<typeof loadReleaseData>[0],
  fetchImpl: ReleaseFetch = fetch,
  warn = warnChangelog,
): Promise<ChangelogEntry[]> {
  return readChangelog(loadReleaseData(env, warn), fetchImpl, warn);
}

export function getChangelog(): Promise<ChangelogEntry[]> {
  return readChangelog(getReleaseData(), fetch, warnChangelog);
}
