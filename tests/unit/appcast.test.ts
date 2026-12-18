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

// UTF-8 BOM, non-ASCII, a raw 0xFF byte (invalid UTF-8, so a decode/re-encode changes it), CRLF,
// a trailing signature comment and no trailing newline.
const FEED = Buffer.concat([
  Buffer.from([0xef, 0xbb, 0xbf]),
  Buffer.from(
    '<?xml version="1.0" encoding="utf-8"?>\r\n<rss><item><title>Wersja 1.0 \u2013 za\u017c\u00f3\u0142\u0107 \u{1F680}</title>' +
      '<enclosure sparkle:edSignature="abc+/=="/></item></rss>\r\n<!-- sparkle-signatures: edSignature: Zm9v+/== -->',
    'utf8',
  ),
  Buffer.from([0xff]),
]);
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
const rel = (tag: string, over: Partial<Rel> = {}): Rel => ({
  tag_name: tag,
  html_url: `https://github.com/o/r/releases/tag/${tag}`,
  draft: false,
  prerelease: false,
  published_at: '2026-11-01T00:00:00Z',
  ...over,
  assets: [dmgAsset, ...(over.assets ?? [])],
});

describe('update feed', () => {
  const quiet = () => {};
  /** A fake GitHub: `pages` are answered in order through Link headers. */
  const api = (pages: unknown[][], assetBody: Buffer = FEED) =>
    vi.fn(async (url: string) => {
      if (url.includes('/releases')) {
        const n = Number(new URL(url).searchParams.get('page') ?? '1');
        const next =
          n < pages.length
            ? {
                link: `<https://api.github.com/repos/o/r/releases?per_page=100&page=${n + 1}>; rel="next"`,
              }
            : undefined;
        return new Response(JSON.stringify(pages[n - 1]), { headers: next });
      }
      return new Response(new Uint8Array(assetBody));
    });
  /** One lookup, then the reader `postbuild.mjs` uses. */
  const load = async (
    pages: unknown[][],
    over: { fetchImpl?: ReleaseFetch; warn?: (m: string) => void } = {},
  ) => {
    const built = await lookup({ GITHUB_REPO: 'o/r' }, over.fetchImpl ?? api(pages));
    await loadRelease(built, quiet);
    return readAppcast(built, over.warn ?? quiet);
  };

  it('returns the exact bytes of the newest release asset', async () => {
    const found = await load([
      [rel('v2', { published_at: '2026-12-01T00:00:00Z', assets: [feedAsset()] })],
    ]);
    expect(found?.tag).toBe('v2');
    expect(Buffer.compare(found!.bytes, FEED)).toBe(0);
    expect(sha(found!.bytes)).toBe(sha(FEED));
    expect(found!.bytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]));
    expect(found!.bytes.at(-1)).toBe(0xff);
  });

  it('serves the feed of an older release when the newest has none, and warns', async () => {
    const warn = vi.fn();
    const older = rel('v1', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    const newest = rel('v2', { published_at: '2026-02-01T00:00:00Z' });
    const found = await load([[older, newest]], { warn });
    expect(found?.tag).toBe('v1');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('v2'));
  });

  it('ignores an appcast.xml that is not uploaded yet', async () => {
    const pending = rel('v2', {
      published_at: '2026-02-01T00:00:00Z',
      assets: [feedAsset({ state: 'starter' })],
    });
    const older = rel('v1', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    expect((await load([[pending, older]]))?.tag).toBe('v1');
  });

  it('skips drafts and includes pre-releases', async () => {
    const draft = rel('v3', { draft: true, published_at: null, assets: [feedAsset()] });
    const beta = rel('v2-beta', { prerelease: true, assets: [feedAsset()] });
    expect((await load([[draft, beta]]))?.tag).toBe('v2-beta');
  });

  it('finds an older feed on another API page', async () => {
    const empty = rel('v3', { published_at: '2026-03-01T00:00:00Z' });
    const withFeed = rel('v1', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    expect((await load([[empty], [withFeed]]))?.tag).toBe('v1');
  });

  it('never serves a feed newer than the download when a release has no uploaded DMG', async () => {
    const feedOnly = (tag: string, assets: Asset[] = [feedAsset()]) => ({
      ...rel(tag, { published_at: '2026-03-01T00:00:00Z' }),
      assets,
    });
    const download = rel('v2', { published_at: '2026-02-01T00:00:00Z' });
    const old = {
      ...rel('v1', { published_at: '2026-01-01T00:00:00Z' }),
      assets: [feedAsset()],
    };
    for (const newer of [
      feedOnly('v3'),
      feedOnly('v3', [feedAsset(), { ...dmgAsset, state: 'open' }]),
    ]) {
      const pages = [[newer, download], [old]];
      const built = await lookup({ GITHUB_REPO: 'o/r' }, api(pages));
      expect((await loadRelease(built, quiet)).version).toBe('2');
      expect(readAppcast(built, quiet)?.tag).toBe('v1');
      expect(await load([[newer, download]])).toBeNull();
      expect(await load([[newer]])).toBeNull();
    }
  });

  it('orders all fetched API pages by publication date before picking download and feed', async () => {
    const older = rel('v1', { published_at: '2026-01-01T00:00:00Z', assets: [feedAsset()] });
    const newest = rel('v2-beta', {
      prerelease: true,
      published_at: '2026-02-01T00:00:00Z',
      assets: [feedAsset()],
    });
    const pages = [[older], [newest]];
    const built = await lookup({ GITHUB_REPO: 'o/r' }, api(pages));
    expect(await loadRelease(built, quiet)).toMatchObject({
      version: '2-beta',
      prerelease: true,
    });
    expect(readAppcast(built, quiet)?.tag).toBe('v2-beta');
  });

  it('stops after five pages', async () => {
    const pages = Array.from({ length: 8 }, (_, i) => [rel(`v${i}`)]);
    const fetchImpl = api(pages);
    expect(await load(pages, { fetchImpl })).toBeNull();
    const listCalls = fetchImpl.mock.calls.filter(([u]) => u.includes('/releases'));
    expect(listCalls).toHaveLength(5);
  });

  it('returns null with no releases or when none has the asset', async () => {
    expect(await load([[]])).toBeNull();
    expect(await load([[rel('v1')]])).toBeNull();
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
    const wrongSize = rel('v1', { assets: [feedAsset({ size: FEED.length + 1 })] });
    await expect(load([[wrongSize]])).rejects.toThrow(/bytes, GitHub reports/);
    const wrongDigest = rel('v1', { assets: [feedAsset({ digest: `sha256:${'0'.repeat(64)}` })] });
    await expect(load([[wrongDigest]])).rejects.toThrow(/SHA-256/);
    const rightDigest = rel('v1', { assets: [feedAsset({ digest: `sha256:${sha(FEED)}` })] });
    expect((await load([[rightDigest]]))?.tag).toBe('v1');
    const oversize = rel('v1', { assets: [feedAsset({ size: 2 * 1024 * 1024 })] });
    await expect(load([[oversize]])).rejects.toThrow(/limit/);
  });

  it('sends the token to the API only, not to the asset download or an overridden base', async () => {
    const releases = [rel('v2', { assets: [feedAsset()] })];
    const seen: Record<string, string | undefined> = {};
    const fetchImpl = vi.fn(async (url: string, init?: { headers?: Record<string, string> }) => {
      seen[url.includes('/releases') ? 'api' : 'asset'] = init?.headers?.authorization;
      return url.includes('/releases')
        ? new Response(JSON.stringify(releases))
        : new Response(new Uint8Array(FEED));
    });
    await lookup({ GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'T' }, fetchImpl);
    expect(seen.api).toBe('Bearer T');
    expect(seen.asset).toBeUndefined();
    await lookup(
      { GITHUB_REPO: 'o/r', GITHUB_TOKEN: 'T', APPCAST_API_BASE: 'http://127.0.0.1:1' },
      fetchImpl,
    );
    expect(seen.api).toBeUndefined();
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
    const dir = mkdtempSync(join(tmpdir(), 'lintel-feed-'));
    dirs.push(dir);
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
      globalThis.fetch = async (url) => {
        if (url.startsWith(${JSON.stringify(base + '/repos/o/r/releases')}))
          return new Response(${JSON.stringify(JSON.stringify(releases))}, { status: ${status} });
        if (url === ${JSON.stringify(base + '/asset/appcast.xml')})
          return new Response(Uint8Array.from(${JSON.stringify([...FEED])}));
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
    expect(sha(readFileSync(join(dir, 'appcast.xml')))).toBe(sha(FEED));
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
    const run = build(dir, env, published('v1'), 200, (built) =>
      node(mockGitHub(published('v2')), lookupScript, built),
    );
    if (strict) await expect(run).rejects.toThrow(/another release lookup/);
    else {
      expect((await run).stderr).toMatch(/another release lookup.*appcast\.xml is not written/);
      expect(readFileSync(join(dir, '_headers'), 'utf8')).not.toContain('appcast.xml');
    }
    expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
  });

  it('builds without a feed when no release has one, or none exists', async () => {
    for (const releases of [[] as unknown[], [rel('v1')]]) {
      const dir = outDir();
      await build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base }, releases);
      expect(existsSync(join(dir, 'appcast.xml'))).toBe(false);
      expect(existsSync(join(dir, '_headers'))).toBe(true);
      expect(readFileSync(join(dir, '_headers'), 'utf8')).not.toContain('appcast.xml');
    }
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
