import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { loadChangelog, MAX_CHANGELOG_BYTES, parseChangelog } from '@/lib/changelog';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { lookup } from './helpers/selection';
import { sparkleFeed } from './helpers/sparkle';

const fixture = readFileSync(new URL('../fixtures/CHANGELOG-beta1.md', import.meta.url), 'utf8');
const env = { GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'test-token', RELEASE_STRICT: '1' };
const changelogUrl = 'https://downloads.test/CHANGELOG.md';
// The release has a feed too, as the newest release must (L0 decision of 2026-12-18); no test here reads it.
const FEED = sparkleFeed('v0.1.0-beta.1', { repo: 'o/r', length: 1024 });
const asset = (name: string, browser_download_url: string) => ({
  name,
  browser_download_url,
  size: 1024,
  state: 'uploaded',
});
const beta = {
  tag_name: 'v0.1.0-beta.1',
  html_url: 'https://github.com/o/r/releases/tag/v0.1.0-beta.1',
  draft: false,
  prerelease: true,
  published_at: '2026-11-23T06:02:21Z',
  assets: [
    asset('Lintel.dmg', 'https://github.com/o/r/releases/download/v0.1.0-beta.1/Lintel.dmg'),
    asset(
      'Lintel.dmg.sha256',
      'https://github.com/o/r/releases/download/v0.1.0-beta.1/Lintel.dmg.sha256',
    ),
    {
      ...asset('appcast.xml', 'https://github.com/o/r/releases/download/v0.1.0-beta.1/appcast.xml'),
      size: FEED.length,
    },
    { ...asset('CHANGELOG.md', changelogUrl), size: Buffer.byteLength(fixture) },
  ],
};

const changelog = beta.assets.find((a) => a.name === 'CHANGELOG.md')!;
const withoutChangelog = beta.assets.filter((a) => a.name !== 'CHANGELOG.md');

function github(notes: () => Response = () => new Response(fixture), releases = [beta]) {
  return vi.fn<ReleaseFetch>(async (url) => {
    if (url.startsWith('https://api.github.com/')) return Response.json(releases);
    if (url === changelogUrl) return notes();
    if (url.endsWith('/appcast.xml')) return new Response(new Uint8Array(FEED));
    if (url.endsWith('.sha256')) return new Response(`${'f'.repeat(64)}  Lintel.dmg\n`);
    throw new Error(`Unexpected request: ${url}`);
  });
}

describe('parseChangelog', () => {
  it('parses the actual beta asset, using the date in the release notes', () => {
    const [entry, ...rest] = parseChangelog(fixture);
    expect(rest).toEqual([]);
    expect(entry).toMatchObject({ version: '0.1.0-beta.1', date: '2026-11-22', beta: true });
    expect(entry?.blocks).toMatchObject([
      { type: 'paragraph', inlines: [{ type: 'text', text: 'The first public beta.' }] },
      { type: 'heading', level: 3, inlines: [{ type: 'text', text: 'Added' }] },
      { type: 'list', ordered: false },
      { type: 'heading', level: 3, inlines: [{ type: 'text', text: 'Changed' }] },
      { type: 'list', ordered: false },
    ]);
    const lists = entry?.blocks.filter((block) => block.type === 'list');
    expect(lists?.map((list) => list.items.length)).toEqual([14, 2]);
    expect(lists?.[0]?.items[3]).toContainEqual({ type: 'code', text: '/' });
  });

  it('sorts versions by date, skips Unreleased, and parses bold, code and HTTPS links', () => {
    const text = [
      '## [1.0.0] - 2026-11-24',
      '### Changed',
      '1. **Bold** and `code` with [docs](https://example.test/guide).',
      '\`\`\`',
      '## [9.0.0] - 2026-12-01',
      '\`\`\`',
      '## [2.0.0-beta.1] - 2026-12-02',
      '## [Unreleased]',
      '### Added',
      '- Private work',
    ].join('\n');
    const entries = parseChangelog(text);
    expect(entries.map(({ version, beta: isBeta }) => [version, isBeta])).toEqual([
      ['2.0.0-beta.1', true],
      ['1.0.0', false],
    ]);
    expect(entries[0]?.blocks).toEqual([]);
    expect(entries[1]?.blocks).toEqual([
      { type: 'heading', level: 3, inlines: [{ type: 'text', text: 'Changed' }] },
      {
        type: 'list',
        ordered: true,
        items: [
          [
            { type: 'bold', text: 'Bold' },
            { type: 'text', text: ' and ' },
            { type: 'code', text: 'code' },
            { type: 'text', text: ' with ' },
            { type: 'link', text: 'docs', href: 'https://example.test/guide' },
            { type: 'text', text: '.' },
          ],
        ],
      },
      { type: 'code', text: '## [9.0.0] - 2026-12-01' },
    ]);
  });

  it('keeps HTML, unsafe links, images and deeply nested markup as text', () => {
    const hostile = [
      '<img src=x onerror=alert(1)>',
      '[script](javascript:alert(1))',
      '[insecure](http://example.test)',
      'Image: ![alt](https://example.test/pixel.png)',
      `${' '.repeat(4000)}- [deep](https://example.test/deep)`,
    ];
    const [entry] = parseChangelog(['## [1.0.0] - 2026-11-24', ...hostile].join('\n'));
    const [paragraph] = entry?.blocks ?? [];
    expect(paragraph?.type).toBe('paragraph');
    if (paragraph?.type !== 'paragraph') throw new Error('Expected a paragraph');
    expect(paragraph.inlines.every((inline) => inline.type === 'text')).toBe(true);
    expect(paragraph.inlines.map((inline) => inline.text).join('')).toBe(hostile.join('\n'));
  });

  it('keeps an HTTPS link with credentials as text', () => {
    const link = '[docs](https://user:pass@host/)';
    const [entry] = parseChangelog(`## [1.0.0] - 2026-11-24\n${link}`);
    expect(entry?.blocks).toEqual([{ type: 'paragraph', inlines: [{ type: 'text', text: link }] }]);
  });

  it('parses a YANKED release as its own entry', () => {
    const entries = parseChangelog(
      '## [2.0.0] - 2026-12-02\n- Current\n## [1.9.0] - 2026-12-01 [YANKED]\n- Yanked',
    );
    expect(entries.map(({ version }) => version)).toEqual(['2.0.0', '1.9.0']);
    expect(entries.map(({ blocks }) => blocks)).toEqual(
      ['Current', 'Yanked'].map((text) => [
        { type: 'list', ordered: false, items: [[{ type: 'text', text }]] },
      ]),
    );
  });

  it.each([
    '## 1.9.0 - 2026-12-01',
    '## [1.9.0] – 2026-12-01',
    '## [Unreleased](https://example.test/compare)',
    '## [Unreleased][link]',
  ])('ends the preceding version at %s', (heading) => {
    const entries = parseChangelog(
      `## [2.0.0] - 2026-12-02\n- Current\n${heading}\n- Outside\n## [1.8.0] - 2026-11-30\n- Older`,
    );
    expect(entries.map(({ version }) => version)).toEqual(['2.0.0', '1.8.0']);
    expect(entries.map(({ blocks }) => blocks)).toEqual(
      ['Current', 'Older'].map((text) => [
        { type: 'list', ordered: false, items: [[{ type: 'text', text }]] },
      ]),
    );
  });

  it.each([
    ['spaces + U+2028', '#', ' ', '\u2028'],
    ['spaces + CR', '#', ' ', '\r'],
    ['backticks + U+2028', '', '`', '\u2028'],
    ['backticks + CR', '', '`', '\r'],
  ])('parses 256 KiB with %s in under 200 ms', (_label, marker, fill, terminator) => {
    const prefix = '## [1.0.0] - 2026-11-24\n' + marker;
    const markdown =
      prefix +
      fill.repeat(MAX_CHANGELOG_BYTES - Buffer.byteLength(prefix + terminator)) +
      terminator;
    const start = performance.now();
    const entries = parseChangelog(markdown);
    const elapsed = performance.now() - start;
    expect(entries).toHaveLength(1);
    expect(elapsed).toBeLessThan(200);
  });

  it('rejects parser input over the byte limit', () => {
    const markdown = fixture + 'é'.repeat(MAX_CHANGELOG_BYTES / 2);
    expect(() => parseChangelog(markdown)).toThrow('exceeds the size limit');
  });
});

describe('loadChangelog', () => {
  it('loads the selected beta changelog and keeps API credentials off the asset request', async () => {
    const warn = vi.fn();
    // M3 (review of bbca97f), was: a newer release with only CHANGELOG.md was passed over and this
    // beta served. The newest release is now validated unconditionally: see the test below.
    const fetchImpl = github(undefined, [beta]);
    const built = await lookup(env, fetchImpl);
    expect(await loadChangelog(built, fetchImpl, warn)).toEqual(parseChangelog(fixture));
    expect(fetchImpl).toHaveBeenLastCalledWith(changelogUrl, {
      headers: { 'user-agent': 'lintel-web-build' },
      signal: expect.any(AbortSignal),
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not pass over a newer release that has only a changelog: it stops a strict build', async () => {
    const newer = { ...beta, published_at: '2026-11-25T00:00:00Z', assets: [changelog] };
    await expect(lookup(env, github(undefined, [newer, beta]))).rejects.toThrow(
      /release v0\.1\.0-beta\.1: has no DMG asset/,
    );
  });

  it.each([
    ['HTTP error', () => new Response(null, { status: 404 })],
    [
      'network failure',
      () => {
        throw new Error('offline');
      },
    ],
    ['invalid UTF-8', () => new Response(Uint8Array.of(0xff))],
    ['no release headings', () => new Response('<html>error</html>')],
  ] as const)('warns and returns empty for %s in strict mode', async (_title, notes) => {
    const warn = vi.fn();
    const fetchImpl = github(notes);
    const built = await lookup(env, fetchImpl);
    await expect(loadChangelog(built, fetchImpl, warn)).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[changelog]'));
    await expect(loadRelease(built, warn)).resolves.toMatchObject({ source: 'github' });
  });

  it.each([
    ['missing', withoutChangelog],
    ['unfinished', [...withoutChangelog, { ...changelog, state: 'open' }]],
  ] as const)('warns without requesting a %s changelog', async (_title, assets) => {
    const warn = vi.fn();
    const fetchImpl = github(undefined, [{ ...beta, assets: [...assets] }]);
    const built = await lookup(env, fetchImpl);
    expect(await loadChangelog(built, fetchImpl, warn)).toEqual([]);
    expect(fetchImpl.mock.calls.map(([url]) => url)).not.toContain(changelogUrl);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[changelog]'));
  });

  it('rejects a changelog whose declared asset size exceeds the limit before fetching it', async () => {
    const warn = vi.fn();
    const assets = [...withoutChangelog, { ...changelog, size: MAX_CHANGELOG_BYTES + 1 }];
    const fetchImpl = github(undefined, [{ ...beta, assets }]);
    const built = await lookup(env, fetchImpl);
    await expect(loadChangelog(built, fetchImpl, warn)).resolves.toEqual([]);
    expect(fetchImpl.mock.calls.map(([url]) => url)).not.toContain(changelogUrl);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('size limit'));
  });

  it('rejects an oversized Content-Length before reading a valid changelog', async () => {
    const warn = vi.fn();
    const response = new Response(fixture, {
      headers: { 'content-length': String(MAX_CHANGELOG_BYTES + 1) },
    });
    const getReader = vi.spyOn(response.body!, 'getReader');
    const fetchImpl = github(() => response);
    const built = await lookup(env, fetchImpl);
    await expect(loadChangelog(built, fetchImpl, warn)).resolves.toEqual([]);
    expect(getReader).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('size limit'));
  });

  it('cancels a changelog stream without Content-Length as soon as its bytes exceed the limit', async () => {
    const warn = vi.fn();
    const cancel = vi.fn();
    const encoder = new TextEncoder();
    const chunks = [encoder.encode(fixture), encoder.encode('é'.repeat(MAX_CHANGELOG_BYTES / 2))];
    const pull = vi.fn((controller: ReadableStreamDefaultController<Uint8Array>) => {
      const chunk = chunks.shift();
      if (chunk) controller.enqueue(chunk);
      else controller.close();
    });
    const body = new ReadableStream({ pull, cancel }, { highWaterMark: 0 });
    const fetchImpl = github(() => new Response(body));
    const built = await lookup(env, fetchImpl);
    await expect(loadChangelog(built, fetchImpl, warn)).resolves.toEqual([]);
    expect(cancel).toHaveBeenCalledOnce();
    expect(pull).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('size limit'));
  });
});
