import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { loadChangelog, MAX_CHANGELOG_BYTES, parseChangelog } from '@/lib/changelog';
import { loadRelease, type ReleaseFetch } from '@/lib/release';

const fixture = readFileSync(new URL('../fixtures/CHANGELOG-beta1.md', import.meta.url), 'utf8');
const env = { GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'test-token', RELEASE_STRICT: '1' };
const changelogUrl = 'https://downloads.test/CHANGELOG.md';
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
    asset('Lintel.dmg', 'https://downloads.test/Lintel.dmg'),
    asset('Lintel.dmg.sha256', 'https://downloads.test/Lintel.dmg.sha256'),
    { ...asset('CHANGELOG.md', changelogUrl), size: Buffer.byteLength(fixture) },
  ],
};

function github(notes: () => Response = () => new Response(fixture), releases = [beta]) {
  return vi.fn<ReleaseFetch>(async (url) => {
    if (url.startsWith('https://api.github.com/')) return Response.json(releases);
    if (url === changelogUrl) return notes();
    if (url.endsWith('.sha256')) return new Response('f'.repeat(64));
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
});

describe('loadChangelog', () => {
  it('loads the selected beta changelog and keeps API credentials off the asset request', async () => {
    const warn = vi.fn();
    const newer = { ...beta, published_at: '2026-11-25T00:00:00Z', assets: [beta.assets[2]!] };
    const fetchImpl = github(undefined, [newer, beta]);
    expect(await loadChangelog(env, fetchImpl, warn)).toEqual(parseChangelog(fixture));
    expect(fetchImpl).toHaveBeenLastCalledWith(changelogUrl, {
      headers: { 'user-agent': 'lintel-web-build' },
      signal: expect.any(AbortSignal),
    });
    expect(warn).not.toHaveBeenCalled();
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
    ['huge body without a length header', () => new Response('x'.repeat(MAX_CHANGELOG_BYTES + 1))],
  ] as const)('warns and returns empty for %s in strict mode', async (_title, notes) => {
    const warn = vi.fn();
    const fetchImpl = github(notes);
    await expect(loadChangelog(env, fetchImpl, warn)).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[changelog]'));
    await expect(loadRelease(env, fetchImpl, warn)).resolves.toMatchObject({ source: 'github' });
  });

  it.each([
    ['missing', beta.assets.slice(0, 2)],
    ['unfinished', [...beta.assets.slice(0, 2), { ...beta.assets[2]!, state: 'open' }]],
    [
      'too large',
      [...beta.assets.slice(0, 2), { ...beta.assets[2]!, size: MAX_CHANGELOG_BYTES + 1 }],
    ],
  ] as const)('warns without requesting a %s changelog', async (_title, assets) => {
    const warn = vi.fn();
    const fetchImpl = github(undefined, [{ ...beta, assets: [...assets] }]);
    expect(await loadChangelog(env, fetchImpl, warn)).toEqual([]);
    expect(fetchImpl.mock.calls.map(([url]) => url)).not.toContain(changelogUrl);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[changelog]'));
  });
});
