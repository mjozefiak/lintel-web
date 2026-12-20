import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { APPCAST_CACHE, readAppcast } from '../../scripts/lib/appcast.mjs';
import { probeFeed } from '../../scripts/lib/feed-probe.mjs';
import { buildHeaders, headersFor, parseHeaders } from '../../scripts/lib/headers.mjs';
import { lookup, selectionFile } from './helpers/selection';
import { sitePaths } from '@/content/pages';

const run = promisify(execFile);
const script = new URL('../../scripts/postbuild.mjs', import.meta.url).pathname;
const lookupScript = new URL('../../scripts/lookup-release.mjs', import.meta.url).pathname;

// The feed of a release: a UTF-8 BOM, non-ASCII text, CRLF line ends, a trailing signature comment
// and no trailing newline, so decoding and re-encoding it (which drops the BOM and rewrites the
// line ends) would change it. It must also pass the feed check (BC §2): one Sparkle item that
// names this release, its DMG and the DMG's length. (A raw 0xFF byte used to be here too; a feed
// that is not UTF-8 is now refused, so the check can read it.)
const feedFor = (tag: string) =>
  Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    Buffer.from(
      '<?xml version="1.0" encoding="utf-8"?>\r\n' +
        '<rss version="2.0" xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle"><channel>' +
        `<item><title>Wersja ${tag} \u2013 za\u017c\u00f3\u0142\u0107 \u{1F680}</title>` +
        `<sparkle:version>7</sparkle:version><sparkle:shortVersionString>${tag.replace(/^v/, '')}</sparkle:shortVersionString>` +
        `<enclosure url="https://github.com/o/r/releases/download/${tag}/Lintel.dmg" length="1024" sparkle:edSignature="abc+/=="/></item></channel></rss>\r\n` +
        '<!-- sparkle-signatures: edSignature: Zm9v+/== -->',
      'utf8',
    ),
  ]);
/** The feed of v1.0.0; its length is the size a fixture gives its `appcast.xml`, made right per release by `withOwnUrls`. */
const FEED = feedFor('v1.0.0');
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

type Asset = {
  name: string;
  state?: string;
  size?: number;
  digest?: string;
  browser_download_url: string;
};
type Rel = {
  tag_name: string;
  html_url: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  assets: Asset[];
};
const feedAsset = (over: Partial<Asset> = {}): Asset => ({
  name: 'appcast.xml',
  state: 'uploaded',
  size: FEED.length,
  browser_download_url: 'https://x.test/appcast.xml',
  ...over,
});
const dmgAsset: Asset = {
  name: 'Lintel.dmg',
  size: 1024,
  state: 'uploaded',
  browser_download_url: 'https://github.com/o/r/releases/download/v1/Lintel.dmg',
};
const sumAsset: Asset = {
  name: 'Lintel.dmg.sha256',
  size: 77,
  state: 'uploaded',
  browser_download_url: 'https://github.com/o/r/releases/download/v1/Lintel.dmg.sha256',
};
/** What every fake GitHub below answers for a `.dmg.sha256` URL: a good `shasum` line. */
const SUM_TEXT = `${'a'.repeat(64)}  Lintel.dmg\n`;
const rel = (tag: string, over: Partial<Rel> = {}): Rel => ({
  tag_name: tag,
  html_url: `https://github.com/o/r/releases/tag/${tag}`,
  draft: false,
  prerelease: false,
  published_at: '2026-11-01T00:00:00Z',
  ...over,
  assets: [dmgAsset, sumAsset, ...(over.assets ?? [])],
});

/**
 * The fixtures below give an asset a placeholder URL (`https://x.test/appcast.xml`, the DMG of
 * v1, a mock host). GitHub's URL of a file is always that release's own, which the lookup checks,
 * so the fake GitHub replaces a placeholder with it on the way out.
 */
const PLACEHOLDER = (url: unknown) =>
  typeof url === 'string' &&
  (url === 'https://x.test/appcast.xml' ||
    url === dmgAsset.browser_download_url ||
    url === sumAsset.browser_download_url ||
    url.startsWith('https://mock-github.test/asset/'));
const withOwnUrls = (releases: unknown): unknown =>
  Array.isArray(releases)
    ? releases.map((r) =>
        r && Array.isArray(r.assets)
          ? {
              ...r,
              assets: r.assets.map((a: Asset) =>
                PLACEHOLDER(a.browser_download_url)
                  ? {
                      ...a,
                      browser_download_url: `https://github.com/o/r/releases/download/${r.tag_name}/${a.name}`,
                      ...(a.name === 'appcast.xml' && a.size === FEED.length
                        ? { size: feedFor(r.tag_name).length }
                        : {}),
                    }
                  : a,
              ),
            }
          : r,
      )
    : releases;

describe('update feed', () => {
  const quiet = () => {};
  /** A fake GitHub: `pages` are answered in order through Link headers. */
  const api = (pages: unknown[][], assetBody?: Buffer) =>
    vi.fn(async (url: string) => {
      if (url.includes('/releases?')) {
        const n = Number(new URL(url).searchParams.get('page') ?? '1');
        const next =
          n < pages.length
            ? {
                link: `<https://api.github.com/repos/o/r/releases?per_page=100&page=${n + 1}>; rel="next"`,
              }
            : undefined;
        return new Response(JSON.stringify(withOwnUrls(pages[n - 1])), { headers: next });
      }
      if (url.endsWith('.sha256')) return new Response(SUM_TEXT);
      const tag = /download\/([^/]+)\//.exec(url)?.[1] ?? 'v1.0.0';
      return new Response(new Uint8Array(assetBody ?? feedFor(tag)));
    });
  /** One lookup, then the reader `postbuild.mjs` uses. */
  const load = async (
    pages: unknown[][],
    over: {
      fetchImpl?: ReleaseFetch;
      warn?: (m: string) => void;
      log?: (m: string) => void;
    } = {},
  ) => {
    const built = await lookup({ GITHUB_REPO: 'o/r' }, over.fetchImpl ?? api(pages), over.log);
    await loadRelease(built, quiet);
    return readAppcast(built, over.warn ?? quiet);
  };

  it('returns the exact bytes of the newest release asset', async () => {
    const found = await load([
      [rel('v2.0.0', { published_at: '2026-12-01T00:00:00Z', assets: [feedAsset()] })],
    ]);
    expect(found?.tag).toBe('v2.0.0');
    expect(Buffer.compare(found!.bytes, feedFor('v2.0.0'))).toBe(0);
    expect(sha(found!.bytes)).toBe(sha(feedFor('v2.0.0')));
    expect(found!.bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]));
    expect(found!.bytes.includes(Buffer.from('\r\n'))).toBe(true);
  });

  // L0 (2026-12-18), was: "serves the feed of an older release when the newest has none, and
  // warns" (the feed of v1.0.0 was served). The feed is the download release's own, never an older one.
  it('fails when the newest release has no feed and never serves an older one', async () => {
    const older = rel('v1.0.0', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    const newest = rel('v2.0.0', { published_at: '2026-02-01T00:00:00Z' });
    const message = /release v2\.0\.0: has no appcast\.xml asset/;
    const strict = api([[older, newest]]);
    await expect(lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, strict)).rejects.toThrow(
      message,
    );
    const lax = api([[older, newest]]);
    await expect(load([[older, newest]], { fetchImpl: lax })).rejects.toThrow(message);
    for (const fake of [strict, lax])
      expect(
        fake.mock.calls.map(([url]) => url).filter((url) => url.endsWith('/appcast.xml')),
      ).toEqual([]);
  });
  // L0 (2026-12-18), was: "ignores an appcast.xml that is not uploaded yet" (v1.0.0's feed was
  // served). An unfinished feed upload of the newest release is an error naming its state.
  it.each(['starter', 'open'])(
    'fails on an appcast.xml of the newest release in state %s, not serving an older one',
    async (state) => {
      const pending = rel('v2.0.0', {
        published_at: '2026-02-01T00:00:00Z',
        assets: [feedAsset({ state })],
      });
      const older = rel('v1.0.0', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
      await expect(load([[pending, older]])).rejects.toThrow(
        new RegExp(
          `release v2\\.0\\.0: assets \\("appcast\\.xml"\\) is in state "${state}", not "uploaded"`,
        ),
      );
    },
  );
  it('skips drafts and includes pre-releases', async () => {
    const draft = rel('v3.0.0', { draft: true, published_at: null, assets: [feedAsset()] });
    const beta = rel('v2.0.0-beta', { prerelease: true, assets: [feedAsset()] });
    expect((await load([[draft, beta]]))?.tag).toBe('v2.0.0-beta');
  });

  // L0 (2026-12-18), was: "finds an older feed on another API page" (a feed-less v3.0.0 on page 1
  // fell through to the feed of v1.0.0 on page 2).
  it('does not look for an older feed on another API page', async () => {
    const empty = rel('v3.0.0', { published_at: '2026-03-01T00:00:00Z' });
    const withFeed = rel('v1.0.0', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    await expect(load([[empty], [withFeed]])).rejects.toThrow(
      /release v3\.0\.0: has no appcast\.xml/,
    );
  });
  // L0 (2026-12-18), was: "never serves a feed newer than the download when a release has no
  // uploaded DMG" (a newer feed-only v3.0.0 was passed over: download v2.0.0, feed v1.0.0). A newer
  // release with a feed and no uploaded DMG is the newest one and is not finished: an error.
  it('fails on a newer release with a feed and no uploaded DMG, serving no older feed', async () => {
    const feedOnly = (assets: Asset[]) => ({
      ...rel('v3.0.0', { published_at: '2026-03-01T00:00:00Z' }),
      assets,
    });
    const download = rel('v2.0.0', { published_at: '2026-02-01T00:00:00Z', assets: [feedAsset()] });
    const old = rel('v1.0.0', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    for (const [newer, message] of [
      [feedOnly([feedAsset()]), /release v3\.0\.0: has no DMG asset/],
      [
        feedOnly([feedAsset(), { ...dmgAsset, state: 'open' }]),
        /release v3\.0\.0: assets \("Lintel\.dmg"\) is in state "open", not "uploaded"/,
      ],
    ] as const) {
      const fake = api([[newer, download], [old]]);
      await expect(lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake)).rejects.toThrow(
        message,
      );
      expect(fake.mock.calls.map(([url]) => url).filter((u) => u.endsWith('/appcast.xml'))).toEqual(
        [],
      );
    }
  });
  it('orders all fetched API pages by publication date before picking download and feed', async () => {
    const older = rel('v1.0.0', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    const newest = rel('v2.0.0-beta', {
      prerelease: true,
      published_at: '2026-02-01T00:00:00Z',
      assets: [feedAsset()],
    });
    const pages = [[older], [newest]];
    const built = await lookup({ GITHUB_REPO: 'o/r' }, api(pages));
    expect(await loadRelease(built, quiet)).toMatchObject({
      version: '2.0.0-beta',
      prerelease: true,
    });
    expect(readAppcast(built, quiet)?.tag).toBe('v2.0.0-beta');
  });

  // Fixture completed for L0: the releases carry a feed (was `null`, as none had one); the five
  // requests for the list are what is asserted.
  it('stops after five pages', async () => {
    const pages = Array.from({ length: 8 }, (_, i) => [
      rel(`v${i}.0.0`, { assets: [feedAsset()] }),
    ]);
    const fetchImpl = api(pages);
    expect((await load(pages, { fetchImpl }))?.tag).toBe('v0.0.0');
    const listCalls = fetchImpl.mock.calls.filter(([u]) => u.includes('/releases?'));
    expect(listCalls).toHaveLength(5);
  });
  // L0 (2026-12-18), was: "returns null with no releases or when none has the asset". M3 of the
  // review of bbca97f: only an empty list of published releases means no feed; a newest release with
  // no files at all (source only) is an error, like one with a DMG and no feed.
  it('returns null with no published release, and fails on a source-only newest release', async () => {
    expect(await load([[]])).toBeNull();
    expect(await load([[{ ...rel('v1.0.0'), draft: true, published_at: null }]])).toBeNull();
    const sourceOnly = { ...rel('v1.0.0'), assets: [] };
    await expect(load([[sourceOnly]])).rejects.toThrow(/release v1\.0\.0: has no DMG asset/);
  });

  it('fails when the only release has a DMG and no feed', async () => {
    await expect(load([[rel('v1.0.0')]])).rejects.toThrow(
      /release v1\.0\.0: has no appcast\.xml asset/,
    );
  });
  it('throws naming the status when GitHub fails, so the build fails', async () => {
    const down = vi.fn(async () => new Response('no', { status: 503 }));
    await expect(load([], { fetchImpl: down })).rejects.toThrow(/503/);
    const boom = vi.fn(async () => {
      throw new Error('offline');
    });
    await expect(load([], { fetchImpl: boom })).rejects.toThrow(/request-failed/);
  });

  it('fails when the download does not match the size or digest GitHub reports', async () => {
    const wrongSize = rel('v1.0.0', { assets: [feedAsset({ size: FEED.length + 1 })] });
    await expect(load([[wrongSize]])).rejects.toThrow(/bytes, GitHub reports/);
    const wrongDigest = rel('v1.0.0', {
      assets: [feedAsset({ digest: `sha256:${'0'.repeat(64)}` })],
    });
    await expect(load([[wrongDigest]])).rejects.toThrow(/SHA-256/);
    const rightDigest = rel('v1.0.0', { assets: [feedAsset({ digest: `sha256:${sha(FEED)}` })] });
    expect((await load([[rightDigest]]))?.tag).toBe('v1.0.0');
    const oversize = rel('v1.0.0', { assets: [feedAsset({ size: 2 * 1024 * 1024 })] });
    await expect(load([[oversize]])).rejects.toThrow(/limit/);
  });

  // T2 of the review of d072c89: the old test gave the fake GitHub a release with placeholder URLs
  // (no `withOwnUrls`), so the lookup refused it before any asset request and the assertion on the
  // asset request held for nothing. Now every request is recorded, the release is complete with
  // its own URLs, and the asset requests that must exist are asserted by URL.
  it('sends the token to the API only, not to the asset download or an overridden base', async () => {
    const releases = withOwnUrls([rel('v2.0.0', { assets: [feedAsset()] })]);
    const seen: { url: string; authorization?: string }[] = [];
    const fetchImpl = vi.fn(async (url: string, init?: { headers?: Record<string, string> }) => {
      seen.push({ url, authorization: init?.headers?.authorization });
      if (url.includes('/releases?')) return new Response(JSON.stringify(releases));
      return new Response(url.endsWith('.sha256') ? SUM_TEXT : new Uint8Array(feedFor('v2.0.0')));
    });
    const assetUrls = [
      'https://github.com/o/r/releases/download/v2.0.0/Lintel.dmg.sha256',
      'https://github.com/o/r/releases/download/v2.0.0/appcast.xml',
    ];

    await lookup({ GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'T' }, fetchImpl);
    expect(seen.map((r) => r.url)).toEqual([
      'https://api.github.com/repos/o/r/releases?per_page=100',
      ...assetUrls,
    ]);
    expect(seen.map((r) => r.authorization)).toEqual(['Bearer T', undefined, undefined]);

    seen.length = 0;
    await lookup(
      { GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'T', APPCAST_API_BASE: 'http://127.0.0.1:1' },
      fetchImpl,
    );
    expect(seen.map((r) => r.url)).toEqual([
      'http://127.0.0.1:1/repos/o/r/releases?per_page=100',
      ...assetUrls,
    ]);
    expect(seen.map((r) => r.authorization)).toEqual([undefined, undefined, undefined]);
  });
});

// Which feed is served, from where, and what happens when the chosen one is damaged. Every release
// has its own feed URL and its own bytes here, so a feed taken from the wrong release shows.
describe('update feed provenance and integrity', () => {
  const quiet = () => {};
  const feedUrl = (tag: string) => `https://github.com/o/r/releases/download/${tag}/appcast.xml`;
  const feedBytes = feedFor;
  const goodFeed = (tag: string) =>
    feedAsset({
      browser_download_url: feedUrl(tag),
      size: feedBytes(tag).length,
      digest: `sha256:${sha(feedBytes(tag))}`,
    });
  const dated = (tag: string, day: string, assets: Asset[] = [goodFeed(tag)]) => ({
    ...rel(tag, { published_at: `2026-02-${day}T00:00:00Z` }),
    assets: [dmgAsset, sumAsset, ...assets],
  });
  /** A fake GitHub; `answers` replaces what a URL gives. Records every URL asked for. */
  const github = (releases: unknown[], answers: Record<string, () => Response> = {}) => {
    const asked: string[] = [];
    const fetchImpl: ReleaseFetch = async (url: string) => {
      asked.push(url);
      if (url.includes('/releases?')) return new Response(JSON.stringify(withOwnUrls(releases)));
      if (answers[url]) return answers[url]!();
      if (url.endsWith('.sha256')) return new Response(SUM_TEXT);
      const tag = url.match(/download\/([^/]+)\/appcast\.xml$/)?.[1];
      if (!tag) throw new Error(`Unexpected request: ${url}`);
      return new Response(new Uint8Array(feedBytes(tag)));
    };
    return { fetchImpl, feedsAsked: () => asked.filter((url) => url.endsWith('/appcast.xml')) };
  };
  const build = async (releases: unknown[], warn: (m: string) => void = quiet) => {
    const { fetchImpl, feedsAsked } = github(releases);
    const built = await lookup({ GITHUB_REPO: 'o/r' }, fetchImpl);
    const download = await loadRelease(built, quiet);
    return { download, feed: readAppcast(built, warn), feedsAsked };
  };
  // v4 is newer than the download but has no uploaded DMG; v3 is the download; v2 and v1 are older.
  const v4 = (): unknown => ({
    ...dated('v4.0.0', '04'),
    assets: [{ ...dmgAsset, state: 'open' }, goodFeed('v4.0.0')],
  });

  // L0 (2026-12-18), was: "serves the nearest older feed, from its own URL, when the download release
  // has none" (v4 had a DMG still uploading, v3 had no feed: download v3, feed of v2). v4 is the newest
  // release and is not finished, so the build fails and asks for no feed at all.
  it('fails on an unfinished newest release instead of serving an older feed', async () => {
    const fake = github([
      v4(),
      dated('v3.0.0', '03', []),
      dated('v2.0.0', '02'),
      dated('v1.0.0', '01'),
    ]);
    await expect(
      lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake.fetchImpl),
    ).rejects.toThrow(
      /release v4\.0\.0: assets \("Lintel\.dmg"\) is in state "open", not "uploaded"/,
    );
    expect(fake.feedsAsked()).toEqual([]);
  });

  it('fails when the download release has no feed and does not ask for an older one', async () => {
    const fake = github([dated('v3.0.0', '03', []), dated('v2.0.0', '02'), dated('v1.0.0', '01')]);
    await expect(
      lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake.fetchImpl),
    ).rejects.toThrow(/release v3\.0\.0: has no appcast\.xml asset/);
    expect(fake.feedsAsked()).toEqual([]);
  });
  // Fixture completed for L0 (v4, newer and unfinished, is no longer in the list: it would be the
  // newest release and an error); the assertions are those of before.
  it('serves the feed of the download release itself, not an older one', async () => {
    const { feed, feedsAsked } = await build([
      dated('v3.0.0', '03'),
      dated('v2.0.0', '02'),
      dated('v1.0.0', '01'),
    ]);
    expect(feed?.tag).toBe('v3.0.0');
    expect(Buffer.compare(feed!.bytes, feedBytes('v3.0.0'))).toBe(0);
    expect(feedsAsked()).toEqual([feedUrl('v3.0.0')]);
  });
  // L0 (2026-12-18), was: "goes on to the oldest release only while the nearer ones have no feed"
  // (the feed of v1.0.0 was served). It never goes on.
  it('never goes on to an older release, however many have a feed', async () => {
    const fake = github([
      dated('v3.0.0', '03', []),
      dated('v2.0.0', '02', []),
      dated('v1.0.0', '01'),
    ]);
    await expect(
      lookup({ GITHUB_REPO: 'o/r' }, fake.fetchImpl).then((built) => readAppcast(built, quiet)),
    ).rejects.toThrow(/release v3\.0\.0: has no appcast\.xml asset/);
    expect(fake.feedsAsked()).toEqual([]);
  });
  describe('a damaged feed on the download release', () => {
    const wrongBytes = Buffer.from('<rss>something else</rss>');
    const damaged: [string, Asset, Record<string, () => Response>, RegExp][] = [
      [
        'a digest of other bytes',
        { ...goodFeed('v3.0.0'), digest: `sha256:${sha(wrongBytes)}` },
        {},
        /does not match its SHA-256 digest/,
      ],
      [
        'a size other than GitHub reports',
        { ...goodFeed('v3.0.0'), size: feedBytes('v3.0.0').length + 1 },
        {},
        /bytes, GitHub reports/,
      ],
      [
        'a digest that is not sha256',
        { ...goodFeed('v3.0.0'), digest: `md5:${'0'.repeat(32)}` },
        {},
        /unsupported digest/,
      ],
      [
        'a download that answers 500',
        goodFeed('v3.0.0'),
        { [feedUrl('v3.0.0')]: () => new Response('no', { status: 500 }) },
        /answered 500/,
      ],
      [
        'an empty download',
        { ...goodFeed('v3.0.0'), size: 0 },
        { [feedUrl('v3.0.0')]: () => new Response('') },
        /is empty/,
      ],
    ];

    it.each(damaged)(
      'with %s fails the build in both modes and never asks for the valid older feed',
      async (_title, asset, answers, message) => {
        const releases = [dated('v3.0.0', '03', [asset]), dated('v2.0.0', '02')];
        // Strict: the lookup itself stops.
        const strict = github(releases, answers);
        await expect(
          lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, strict.fetchImpl),
        ).rejects.toThrow(message);
        expect(strict.feedsAsked()).not.toContain(feedUrl('v2.0.0'));
        // Not strict: the lookup records the failure and postbuild fails when it reads the feed.
        const lax = github(releases, answers);
        const built = await lookup({ GITHUB_REPO: 'o/r' }, lax.fetchImpl);
        expect((await loadRelease(built, quiet)).version).toBe('3.0.0');
        expect(() => readAppcast(built, quiet)).toThrow(message);
        expect(lax.feedsAsked()).not.toContain(feedUrl('v2.0.0'));
      },
    );
  });
});

describe('feed headers', () => {
  it('adds a short-cache XML rule only when the feed exists', () => {
    const base = { csp: "default-src 'self'", live: false, pages: [] };
    const without = parseHeaders(buildHeaders(base));
    expect(headersFor(without, '/appcast.xml')['content-type']).toBeUndefined();
    const withFeed = parseHeaders(buildHeaders({ ...base, appcast: true }));
    const h = headersFor(withFeed, '/appcast.xml');
    expect(h['content-type']).toBe('application/xml');
    expect(h['cache-control']).toBe(APPCAST_CACHE);
    expect(APPCAST_CACHE).toBe('public, max-age=300');
    expect(h['x-content-type-options']).toBe('nosniff');
  });
});

describe('scripts/postbuild.mjs feed', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function outDir() {
    // `out/` sits in a folder of its own: postbuild writes `.next/` next to it, and tests share tmpdir.
    const parent = mkdtempSync(join(tmpdir(), 'lintel-feed-'));
    dirs.push(parent);
    const dir = join(parent, 'out');
    mkdirSync(dir, { recursive: true });
    for (const path of sitePaths) {
      mkdirSync(join(dir, path), { recursive: true });
      writeFileSync(join(dir, path, 'index.html'), '<html><script>a()</script></html>');
    }
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    writeFileSync(join(dir, '404.html'), '<html></html>');
    return dir;
  }

  const base = 'https://mock-github.test';
  const node = (mock: string, file: string, env: Record<string, string>) =>
    run('node', ['--import', `data:text/javascript,${encodeURIComponent(mock)}`, file], {
      env: { ...process.env, SITE_LIVE: '', SITE_URL: '', GITHUB_TOKEN: '', ...env },
    });
  const mockGitHub = (releases: unknown, status = 200) => `
      const feeds = ${JSON.stringify(
        Object.fromEntries(
          (Array.isArray(releases) ? releases : []).map((r: Rel) => [
            r.tag_name,
            [...feedFor(r.tag_name)],
          ]),
        ),
      )};
      globalThis.fetch = async (url) => {
        if (url.startsWith(${JSON.stringify(base + '/repos/o/r/releases')}))
          return new Response(${JSON.stringify(JSON.stringify(withOwnUrls(releases)))}, { status: ${status} });
        if (url.startsWith('https://github.com/o/r/releases/download/') && url.endsWith('/appcast.xml'))
          return new Response(Uint8Array.from(feeds[/download\\/([^/]+)\\//.exec(url)[1]]));
        if (url.startsWith('https://github.com/o/r/releases/download/') && url.endsWith('.sha256'))
          return new Response(${JSON.stringify(SUM_TEXT)});
        throw new Error('Unexpected request: ' + url);
      };
    `;
  /**
   * As `pnpm build` does: the lookup, the pages (the download reader stands in for `next build`),
   * then postbuild, which may not make any request. `meanwhile` runs before postbuild.
   */
  const build = async (
    dir: string,
    env: Record<string, string>,
    releases: unknown = [],
    status = 200,
    meanwhile: (built: Record<string, string>) => Promise<unknown> = async () => {},
  ) => {
    const built = { OUT_DIR: dir, RELEASE_SELECTION_FILE: selectionFile(), ...env };
    await node(mockGitHub(releases, status), lookupScript, built);
    await loadRelease(built, () => {});
    await meanwhile(built);
    const offline = `globalThis.fetch = async (url) => { throw new Error('postbuild fetched ' + url); };`;
    return node(offline, script, built);
  };

  it('writes the identical bytes and the feed headers', async () => {
    const releases = [
      rel('v1.0.0-beta.1', {
        prerelease: true,
        assets: [feedAsset({ browser_download_url: `${base}/asset/appcast.xml` })],
      }),
    ];
    const dir = outDir();
    await build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base }, releases);
    expect(sha(readFileSync(join(dir, 'appcast.xml')))).toBe(sha(feedFor('v1.0.0-beta.1')));
    const h = headersFor(parseHeaders(readFileSync(join(dir, '_headers'), 'utf8')), '/appcast.xml');
    expect(h['content-type']).toBe('application/xml');
    expect(h['cache-control']).toBe('public, max-age=300');
  });

  it.each([
    ['1', 'stops a strict build'],
    ['', 'writes no feed without strict mode'],
  ])('%s: %s when the file was replaced between the render and postbuild', async (strict) => {
    const published = (tag: string) => [
      rel(tag, {
        assets: [feedAsset({ browser_download_url: `${base}/asset/appcast.xml` })],
      }),
    ];
    const env = { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base, RELEASE_STRICT: strict };
    const dir = outDir();
    const run = build(dir, env, published('v1.0.0'), 200, (built) =>
      node(mockGitHub(published('v2.0.0')), lookupScript, built),
    );
    if (strict) await expect(run).rejects.toThrow(/another release lookup/);
    else {
      expect((await run).stderr).toMatch(/another release lookup.*appcast\.xml is not written/);
      expect(readFileSync(join(dir, '_headers'), 'utf8')).not.toContain('appcast.xml');
    }
    expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
  });

  // L0 (2026-12-18), was: "builds without a feed when no release has one, or none exists". With no
  // release there is still no feed; a release with a DMG and no feed stops the build.
  it('builds without a feed when no release exists', async () => {
    const dir = outDir();
    await build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base }, []);
    expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
    expect(existsSync(join(dir, '_headers'))).toBe(true);
    expect(readFileSync(join(dir, '_headers'), 'utf8')).not.toContain('appcast.xml');
  });

  it('stops the build when the newest release has a DMG and no feed', async () => {
    const dir = outDir();
    await expect(
      build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base }, [rel('v1.0.0')]),
    ).rejects.toThrow(/release v1\.0\.0: has no appcast\.xml asset/);
    expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
  });
  it('builds without a feed when GITHUB_REPO is not set', async () => {
    const dir = outDir();
    await build(dir, { GITHUB_REPO: '' });
    expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
  });

  it('fails the build when the GitHub API fails', async () => {
    await expect(
      build(
        outDir(),
        { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base },
        { message: 'rate limited' },
        403,
      ),
    ).rejects.toThrow(/403/);
  });
});

describe('deploy feed probe', () => {
  const reply = (status: number, body = '', type = 'text/html') =>
    (async () => new Response(body, { status, headers: { 'content-type': type } })) as never;
  const feed = '﻿<?xml version="1.0"?><rss/>';

  it('stops only for a live XML feed that this build would drop', async () => {
    const r = await probeFeed({
      feedInBuild: false,
      fetchImpl: reply(200, feed, 'application/xml'),
    });
    expect(r).toMatchObject({ ok: false, level: 'error' });
    const byBody = await probeFeed({ feedInBuild: false, fetchImpl: reply(200, '<?xml?>') });
    expect(byBody.ok).toBe(false);
    const byType = await probeFeed({
      feedInBuild: false,
      fetchImpl: reply(200, 'x', 'application/rss+xml'),
    });
    expect(byType.ok).toBe(false);
  });

  it('lets the deploy go on when the build has the feed, or on an explicit override with a warning', async () => {
    expect((await probeFeed({ feedInBuild: true, fetchImpl: reply(200, feed) })).ok).toBe(true);
    const r = await probeFeed({
      feedInBuild: false,
      allowRemoval: true,
      fetchImpl: reply(200, feed),
    });
    expect(r).toMatchObject({ ok: true, level: 'warning' });
  });

  it('does not count a 200 HTML page or a 404 as a live feed', async () => {
    expect(await probeFeed({ feedInBuild: false, fetchImpl: reply(200, '<html>') })).toMatchObject({
      ok: true,
      level: 'notice',
    });
    expect(await probeFeed({ feedInBuild: false, fetchImpl: reply(404) })).toMatchObject({
      ok: true,
      level: 'notice',
    });
  });

  // An inconclusive probe: an odd status, or the request itself fails (timeout, network).
  const boom = (async () => {
    throw new Error('offline');
  }) as never;
  const inconclusive: [string, never][] = [
    ['500', reply(500)],
    ['503', reply(503)],
    ['403', reply(403)],
    ['a throwing fetch', boom],
  ];

  it('stops the deploy when the live feed cannot be checked and this build has no feed', async () => {
    for (const [why, fetchImpl] of inconclusive) {
      const r = await probeFeed({ feedInBuild: false, fetchImpl });
      expect({ why, ...r }).toMatchObject({ why, ok: false, level: 'error' });
      expect(r.message).toMatch(/could not be checked/);
      expect(r.message).toMatch(/retry/);
      expect(r.message).toMatch(/allow_feed_removal/);
    }
  });

  it('only warns about an inconclusive probe when this build has a feed', async () => {
    for (const [why, fetchImpl] of inconclusive)
      expect({ why, ...(await probeFeed({ feedInBuild: true, fetchImpl })) }).toMatchObject({
        why,
        ok: true,
        level: 'warning',
      });
  });

  it('only warns about an inconclusive probe when removal is allowed', async () => {
    for (const [why, fetchImpl] of inconclusive)
      expect({
        why,
        ...(await probeFeed({ feedInBuild: false, allowRemoval: true, fetchImpl })),
      }).toMatchObject({ why, ok: true, level: 'warning' });
  });
});
