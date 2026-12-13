import { ReleaseError, safeError } from '../scripts/lib/errors.mjs';
import type { ReleaseFetch } from '../scripts/lib/releases.mjs';
import { getReleaseData, loadReleaseData } from './release';

export type Inline =
  { type: 'text' | 'bold' | 'code'; text: string } | { type: 'link'; text: string; href: string };

export type Block =
  | { type: 'heading'; level: number; inlines: Inline[] }
  | { type: 'paragraph'; inlines: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'code'; text: string };

export type ChangelogEntry = { version: string; date: string; beta: boolean; blocks: Block[] };

export const MAX_CHANGELOG_BYTES = 256 * 1024;
/** Network calls must not be able to stall a build: Next gives static generation 60 seconds. */
const REQUEST_TIMEOUT_MS = 10_000;

const RELEASE_HEADING =
  /^##[ \t]+\[v?(\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?)\][ \t]+-[ \t]+(\d{4}-\d{2}-\d{2})(?:[ \t]+\[YANKED\])?[ \t]*$/;
const LEVEL_TWO_HEADING = /^ {0,3}##(?:[ \t]|$)/;
const HEADING = /^(#{1,6})[ \t]+(.+)$/;
const LIST_ITEM = /^ {0,3}([-+*]|\d{1,9}[.)])[ \t]+(.+)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const INLINE =
  /<[^<>]*>|(?<image>!)?\[(?<label>[^\[\]]+)\]\((?<href>[^()[\]]*(?:\([^()[\]]*\)[^()[\]]*)*)\)|\*\*(?<bold>[^*]+)\*\*|__(?<underscore>[^_]+)__|`(?<code>[^`]+)`/g;

function httpsUrl(value: string): string | undefined {
  if (!/^https:\/\/[^\s<>"\\]+$/i.test(value)) return;
  const url = URL.parse(value);
  if (url?.protocol === 'https:' && !url.username && !url.password) return url.href;
}

function parseInline(line: string): Inline[] {
  const inlines: Inline[] = [];
  let end = 0;
  for (const match of line.matchAll(INLINE)) {
    const { image, label, href, bold, underscore, code } = match.groups ?? {};
    const link = href && httpsUrl(href);
    if (match.index > end) inlines.push({ type: 'text', text: line.slice(end, match.index) });
    if (!image && link && label) inlines.push({ type: 'link', text: label, href: link });
    else if (bold || underscore) inlines.push({ type: 'bold', text: bold || underscore || '' });
    else if (code) inlines.push({ type: 'code', text: code });
    else inlines.push({ type: 'text', text: match[0] });
    end = match.index + match[0].length;
  }
  if (end < line.length) inlines.push({ type: 'text', text: line.slice(end) });
  return inlines;
}

/** Parse the app's Keep a Changelog format into data for React text nodes and HTTPS anchors. */
export function parseChangelog(markdown: string): ChangelogEntry[] {
  if (Buffer.byteLength(markdown, 'utf8') > MAX_CHANGELOG_BYTES)
    throw new ReleaseError('bad-response', 'CHANGELOG.md exceeds the size limit');

  const entries: ChangelogEntry[] = [];
  let current: ChangelogEntry | undefined;
  let previous: Block | undefined;
  let fence: { marker: string; opener: string; lines: string[] } | undefined;

  // Split on every regex line terminator so block patterns never match across one.
  for (const line of markdown.replace(/^\uFEFF/, '').split(/\r\n|[\n\r\u2028\u2029]/)) {
    const fenceLine = line.match(FENCE);
    if (fence) {
      const [, marker, rest] = fenceLine ?? [];
      if (marker?.startsWith(fence.marker) && rest?.trim() === '') {
        current?.blocks.push({ type: 'code', text: fence.lines.join('\n') });
        fence = undefined;
      } else {
        fence.lines.push(line);
      }
      continue;
    }
    if (fenceLine?.[1]) {
      fence = { marker: fenceLine[1], opener: line, lines: [] };
      previous = undefined;
      continue;
    }

    const [, version, date] = line.match(RELEASE_HEADING) ?? [];
    if (version && date && Number.isFinite(Date.parse(date))) {
      current = {
        version,
        date,
        beta: /-beta(?:[.-]|$)/i.test(version.split('+')[0] ?? ''),
        blocks: [],
      };
      entries.push(current);
      previous = undefined;
      continue;
    }
    if (LEVEL_TWO_HEADING.test(line)) current = undefined;
    if (!current) continue;
    if (!line.trim()) {
      previous = undefined;
      continue;
    }

    const [, hashes, title] = line.match(HEADING) ?? [];
    const [, bullet, item] = line.match(LIST_ITEM) ?? [];
    let block: Block;
    if (hashes && title) {
      block = { type: 'heading', level: hashes.length, inlines: parseInline(title) };
    } else if (bullet && item) {
      const ordered = /^\d/.test(bullet);
      const inlines = parseInline(item);
      if (previous?.type === 'list' && previous.ordered === ordered) {
        previous.items.push(inlines);
        continue;
      }
      block = { type: 'list', ordered, items: [inlines] };
    } else {
      const inlines: Inline[] = /^(?: {4}|\t|>|!\[)/.test(line)
        ? [{ type: 'text', text: line }]
        : parseInline(line);
      if (previous?.type === 'paragraph') {
        previous.inlines.push({ type: 'text', text: '\n' });
        for (const inline of inlines) previous.inlines.push(inline);
        continue;
      }
      block = { type: 'paragraph', inlines };
    }
    current.blocks.push(block);
    previous = block;
  }
  if (fence && current) {
    current.blocks.push({
      type: 'paragraph',
      inlines: [{ type: 'text', text: [fence.opener, ...fence.lines].join('\n') }],
    });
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
