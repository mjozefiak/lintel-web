import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APPCAST_CACHE, loadAppcast, selectNewestRelease } from '../../scripts/lib/appcast.mjs';
import { buildHeaders, headersFor, parseHeaders } from '../../scripts/lib/headers.mjs';

const run = promisify(execFile);
const script = new URL('../../scripts/postbuild.mjs', import.meta.url).pathname;

// Non-ASCII, CRLF, a BOM-free signature-like line and no trailing newline.
const FEED = Buffer.from(
  '<?xml version="1.0" encoding="utf-8"?>\r\n<rss><item><title>Wersja 1.0 – zażółć gęślą jaźń \u{1F680}</title>' +
    '<enclosure sparkle:edSignature="abc+/=="/></item></rss>',
  'utf8',
);
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

type Rel = {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  assets: { name: string; browser_download_url: string }[];
};
const rel = (tag: string, over: Partial<Rel> = {}): Rel => ({
  tag_name: tag,
  draft: false,
  prerelease: false,
  published_at: '2026-11-01T00:00:00Z',
  assets: [],
  ...over,
});

describe('selectNewestRelease', () => {
  it('skips drafts and includes pre-releases', () => {
    const pick = selectNewestRelease([
      rel('v3', { draft: true, published_at: null }),
      rel('v2-beta', { prerelease: true, published_at: '2026-11-03T00:00:00Z' }),
      rel('v1', { published_at: '2026-11-02T00:00:00Z' }),
    ]);
    expect(pick?.tag_name).toBe('v2-beta');
  });

  it('orders by published_at, not by list position', () => {
    const pick = selectNewestRelease([
      rel('old', { published_at: '2026-01-01T00:00:00Z' }),
      rel('new', { published_at: '2026-12-01T00:00:00Z' }),
      rel('mid', { published_at: '2026-06-01T00:00:00Z' }),
    ]);
    expect(pick?.tag_name).toBe('new');
  });

  it('ignores a draft even when it has a date, and returns undefined for none', () => {
    expect(selectNewestRelease([rel('d', { draft: true })])).toBeUndefined();
    expect(selectNewestRelease([])).toBeUndefined();
  });
});

describe('loadAppcast', () => {
  const api = (releases: unknown, assetBody: Buffer = FEED) =>
    vi.fn(async (url: string) => {
      if (url.includes('/releases')) return new Response(JSON.stringify(releases));
      return new Response(new Uint8Array(assetBody));
    });

  it('returns the exact bytes of the newest release asset', async () => {
    const releases = [
      rel('v2', {
        published_at: '2026-12-01T00:00:00Z',
        assets: [{ name: 'appcast.xml', browser_download_url: 'https://x.test/appcast.xml' }],
      }),
    ];
    const found = await loadAppcast({ repo: 'o/r', fetchImpl: api(releases) as never });
    expect(found?.tag).toBe('v2');
    expect(sha(found!.bytes)).toBe(sha(FEED));
    expect(found!.bytes.at(-1)).toBe('>'.charCodeAt(0));
  });

  it('returns null with no releases, or when the newest has no appcast.xml', async () => {
    expect(await loadAppcast({ repo: 'o/r', fetchImpl: api([]) as never })).toBeNull();
    const older = rel('v1', {
      published_at: '2026-01-01T00:00:00Z',
      assets: [{ name: 'appcast.xml', browser_download_url: 'https://x.test/a' }],
    });
    const newest = rel('v2', { published_at: '2026-02-01T00:00:00Z' });
    expect(await loadAppcast({ repo: 'o/r', fetchImpl: api([older, newest]) as never })).toBeNull();
  });

  it('throws when GitHub fails, so the build fails', async () => {
    const down = vi.fn(async () => new Response('no', { status: 503 }));
    await expect(loadAppcast({ repo: 'o/r', fetchImpl: down as never })).rejects.toThrow(/503/);
    const boom = vi.fn(async () => {
      throw new Error('offline');
    });
    await expect(loadAppcast({ repo: 'o/r', fetchImpl: boom as never })).rejects.toThrow(/offline/);
  });

  it('sends the token to the API only, not to the asset download', async () => {
    const releases = [
      rel('v2', { assets: [{ name: 'appcast.xml', browser_download_url: 'https://x.test/a' }] }),
    ];
    const seen: Record<string, string | undefined> = {};
    const fetchImpl = vi.fn(async (url: string, init?: { headers?: Record<string, string> }) => {
      seen[url.includes('/releases') ? 'api' : 'asset'] = init?.headers?.authorization;
      return url.includes('/releases')
        ? new Response(JSON.stringify(releases))
        : new Response(new Uint8Array(FEED));
    });
    await loadAppcast({ repo: 'o/r', token: 'T', fetchImpl: fetchImpl as never });
    expect(seen.api).toBe('Bearer T');
    expect(seen.asset).toBeUndefined();
  });
});

describe('feed headers', () => {
  it('adds a short-cache XML rule only when the feed exists', () => {
    const base = { csp: "default-src 'self'", live: false, htmlPaths: ['/en/'] };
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
  const servers: Server[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
    for (const s of servers.splice(0)) s.close();
  });

  function outDir() {
    const dir = mkdtempSync(join(tmpdir(), 'lintel-feed-'));
    dirs.push(dir);
    mkdirSync(join(dir, 'en'), { recursive: true });
    writeFileSync(join(dir, 'en', 'index.html'), '<html><script>a()</script></html>');
    return dir;
  }

  async function github(releases: (base: string) => unknown, status = 200) {
    const server = createServer((req, res) => {
      const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      if (req.url?.startsWith('/repos/o/r/releases')) {
        res.statusCode = status;
        res.end(JSON.stringify(releases(base)));
      } else if (req.url === '/asset/appcast.xml') res.end(FEED);
      else res.writeHead(404).end();
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    servers.push(server);
    return `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  }

  const build = (dir: string, env: Record<string, string>) =>
    run('node', [script], {
      env: { ...process.env, SITE_LIVE: '', GITHUB_TOKEN: '', OUT_DIR: dir, ...env },
    });

  it('writes the identical bytes and the feed headers', async () => {
    const base = await github((b) => [
      rel('v1.0.0-beta.1', {
        prerelease: true,
        assets: [{ name: 'appcast.xml', browser_download_url: `${b}/asset/appcast.xml` }],
      }),
    ]);
    const dir = outDir();
    await build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base });
    expect(sha(readFileSync(join(dir, 'appcast.xml')))).toBe(sha(FEED));
    const h = headersFor(parseHeaders(readFileSync(join(dir, '_headers'), 'utf8')), '/appcast.xml');
    expect(h['content-type']).toBe('application/xml');
    expect(h['cache-control']).toBe('public, max-age=300');
  });

  it('builds without a feed when no release has one, or none exists', async () => {
    for (const releases of [[] as unknown[], [rel('v1')]]) {
      const base = await github(() => releases);
      const dir = outDir();
      await build(dir, { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base });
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
    const base = await github(() => ({ message: 'rate limited' }), 403);
    await expect(build(outDir(), { GITHUB_REPO: 'o/r', APPCAST_API_BASE: base })).rejects.toThrow();
  });
});
