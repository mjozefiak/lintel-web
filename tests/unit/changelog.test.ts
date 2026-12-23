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
  it('reads the actual beta asset, using the date in the release notes', () => {
    expect(parseChangelog(fixture)).toEqual([{ version: '0.1.0-beta.1', date: '2026-11-22' }]);
  });

  it('sorts versions by date and skips Unreleased, code blocks and other headings', () => {
    const text = [
      '## [1.0.0] - 2026-11-24',
      '- Notes are not read: <script>alert(1)</script>',
      '```',
      '## [9.0.0] - 2026-12-01',
      '```',
      '## [v2.0.0-beta.1] - 2026-12-02',
      '## [1.9.0] - 2026-12-01 [YANKED]',
      '## [Unreleased]',
      '## 3.0.0 - 2026-12-03',
      '## [3.1.0] – 2026-12-03',
      '## [3.2.0] - 2026-19-03',
      '~~~~',
      '## [8.0.0] - 2026-12-01',
    ].join('\n');
    expect(parseChangelog(text)).toEqual([
      { version: '2.0.0-beta.1', date: '2026-12-02' },
      { version: '1.9.0', date: '2026-12-01' },
      { version: '1.0.0', date: '2026-11-24' },
    ]);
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
