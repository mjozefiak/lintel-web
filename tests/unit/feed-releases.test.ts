import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sitePaths } from '@/content/pages';
import { loadRelease, parseChecksum } from '@/lib/release';
import { readAppcast } from '../../scripts/lib/appcast.mjs';
import { lookup, selectionFile } from './helpers/selection';

// The update feed of the releases that exist today, with their real metadata from the GitHub API
// (sizes, digests, dates) and their real `appcast.xml` and `.dmg.sha256` bytes in
// `tests/fixtures/releases/`. The rule under test (owner decision of 2026-11-21, BC §2): the feed
// starts at the release chosen for the download, never runs ahead of it, and when that release has
// no feed an older signed one is served. Plain synthetic cases are in `appcast.test.ts`; this file
// pins the bytes people's installed apps get.

const run = promisify(execFile);
const fixtures = new URL('../fixtures/releases/', import.meta.url);
const bytesOf = (tag: string, name: string) => readFileSync(new URL(`${tag}/${name}`, fixtures));
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

const REPO = 'mjozefiak/lintel';
const BETA1 = 'v0.1.0-beta.1';
const BETA2 = 'v0.1.0-beta.2';
/** SHA-256 and size of the `appcast.xml` assets of the two releases, as GitHub reports them. */
const FEED = {
  [BETA1]: {
    sha256: '236c7d5f538ad83ba09507b92a17d07df0a1bed43aa64c01b9ebaa535b66ef8b',
    size: 3994,
  },
  [BETA2]: {
    sha256: '388df2326f6806d607c57912b8d5c7af09cdccd40ab96811b7c2588b9f462f35',
    size: 10390,
  },
} as const;
const REAL = {
  [BETA1]: {
    published_at: '2026-11-23T06:02:21Z',
    assets: [
      ['appcast.xml', 3994, FEED[BETA1].sha256],
      ['CHANGELOG.md', 3070, '417b70100946a20e13e3d8f1e60564489746b53dac2975c848f407aac24d59cc'],
      ['Lintel.dmg', 18791971, 'fbb8b96da352dc7f31f2752a849175a24c28cafb882b3ea910c2a673e67d6097'],
      ['Lintel.dmg.sha256', 77, 'f68ff545b760cdecafb63cfef80a7898a2dd03e1b9c67ae85446e4552237ffd6'],
    ],
  },
  [BETA2]: {
    published_at: '2026-12-13T16:52:09Z',
    assets: [
      ['appcast.xml', 10390, FEED[BETA2].sha256],
      ['CHANGELOG.md', 12064, '4f2aec28d8b561db9ec29e99ad14fc3a0997d998696d140526772be10b3fcb73'],
      ['Lintel.dmg', 19046100, '1cf65f84b50c3476ae613bbbf63b6bfa152c855ffda417d20d9aabb943ef0ba2'],
      ['Lintel.dmg.sha256', 77, '2f18b46a5ab3f6f5f9261def45d77916ea6705804287968f7334ae1b691875db'],
    ],
  },
} as const;

type Over = { without?: string[]; published_at?: string; prerelease?: boolean };
/** A release as the GitHub API returns it: the real one, or a made-up newer one (`tag` not real). */
function release(tag: string, { without = [], published_at, prerelease = true }: Over = {}) {
  const real = REAL[tag as keyof typeof REAL];
  const names = real
    ? real.assets
    : REAL[BETA2].assets.map(([name, size, digest]) => [name, size, digest] as const);
  return {
    tag_name: tag,
    html_url: `https://github.com/${REPO}/releases/tag/${tag}`,
    draft: false,
    prerelease,
    published_at: published_at ?? real?.published_at ?? '2026-12-20T00:00:00Z',
    assets: names
      .filter(([name]) => !without.includes(name))
      .map(([name, size, digest]) => ({
        name,
        size,
        state: 'uploaded',
        digest: `sha256:${digest}`,
        browser_download_url: `https://github.com/${REPO}/releases/download/${tag}/${name}`,
      })),
  };
}

/** The bytes behind an asset URL: the real file for a real tag, the beta.2 file for a made-up one. */
function assetBytes(url: string): Buffer {
  const [, tag, name] = url.match(/\/releases\/download\/([^/]+)\/([^/]+)$/) ?? [];
  if (!tag || !name) throw new Error(`Unexpected request: ${url}`);
  return bytesOf(tag in REAL ? tag : BETA2, name);
}

const quiet = () => {};
const feedUrl = (tag: string) => `https://github.com/${REPO}/releases/download/${tag}/appcast.xml`;
const api = (releases: unknown[], answers: Record<string, () => Response> = {}) =>
  vi.fn(async (url: string) =>
    url.includes('/releases?')
      ? new Response(JSON.stringify(releases))
      : (answers[url]?.() ?? new Response(new Uint8Array(assetBytes(url)))),
  );
/** The `appcast.xml` URLs a fake GitHub was asked for. */
const feedsAsked = (fetchImpl: ReturnType<typeof api>) =>
  fetchImpl.mock.calls.map(([url]) => url).filter((url) => url.endsWith('/appcast.xml'));
/** What a build does: one lookup, then the download reader and the feed reader. */
async function build(releases: unknown[], warn: (m: string) => void = quiet) {
  const fetchImpl = api(releases);
  const built = await lookup({ GITHUB_REPO: REPO }, fetchImpl);
  const download = await loadRelease(built, quiet);
  return { download, feed: readAppcast(built, warn), asked: feedsAsked(fetchImpl) };
}

describe('the update feed of the releases that exist today', () => {
  it('fixtures are the real files: sizes and SHA-256 equal what GitHub reports', () => {
    for (const tag of [BETA1, BETA2] as const) {
      const feed = bytesOf(tag, 'appcast.xml');
      expect(feed.length, tag).toBe(FEED[tag].size);
      expect(sha(feed), tag).toBe(FEED[tag].sha256);
    }
  });

  it.each([
    ['newest first, as GitHub lists them', [BETA2, BETA1]],
    ['oldest first, so the build has to sort', [BETA1, BETA2]],
  ])('offers v0.1.0-beta.2 and serves its appcast.xml byte for byte (%s)', async (_title, tags) => {
    const { download, feed, asked } = await build(tags.map((tag) => release(tag)));
    expect(download).toMatchObject({ version: '0.1.0-beta.2', prerelease: true });
    expect(asked).toEqual([feedUrl(BETA2)]);
    expect(feed?.tag).toBe(BETA2);
    expect(feed?.bytes.length).toBe(FEED[BETA2].size);
    expect(sha(feed!.bytes)).toBe(FEED[BETA2].sha256);
    expect(Buffer.compare(feed!.bytes, bytesOf(BETA2, 'appcast.xml'))).toBe(0);
  });

  it('never runs ahead of the download: a newer release with only a feed changes nothing', async () => {
    const feedOnly = (without: string[]) =>
      release('v0.1.0-beta.3', { without, published_at: '2026-12-20T00:00:00Z' });
    for (const newer of [
      feedOnly(['Lintel.dmg', 'Lintel.dmg.sha256']),
      {
        ...feedOnly([]),
        assets: feedOnly([]).assets.map((a) => ({
          ...a,
          state: a.name === 'Lintel.dmg' ? 'open' : a.state,
        })),
      },
    ]) {
      const { download, feed } = await build([newer, release(BETA2), release(BETA1)]);
      expect(download.version).toBe('0.1.0-beta.2');
      expect(feed?.tag).toBe(BETA2);
      expect(sha(feed!.bytes)).toBe(FEED[BETA2].sha256);
    }
  });

  it('serves the older signed feed when the download release has none, and says so', async () => {
    const warn = vi.fn();
    const { download, feed, asked } = await build(
      [release(BETA2, { without: ['appcast.xml'] }), release(BETA1)],
      warn,
    );
    expect(download.version).toBe('0.1.0-beta.2');
    expect(feed?.tag).toBe(BETA1);
    expect(asked).toEqual([feedUrl(BETA1)]);
    expect(sha(feed!.bytes)).toBe(FEED[BETA1].sha256);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(BETA2));
  });

  it.each([
    [
      'a truncated download',
      () => new Response(new Uint8Array(bytesOf(BETA2, 'appcast.xml').subarray(1))),
    ],
    ['a download that answers 503', () => new Response('unavailable', { status: 503 })],
  ])(
    'stops the build on %s of the beta.2 feed and never asks for the valid beta.1 feed',
    async (_title, answer) => {
      const releases = [release(BETA2), release(BETA1)];
      const answers = { [feedUrl(BETA2)]: answer };
      // Strict: the lookup stops.
      const strict = api(releases, answers);
      await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, strict)).rejects.toThrow(
        /bytes, GitHub reports|answered 503/,
      );
      expect(feedsAsked(strict)).toEqual([feedUrl(BETA2)]);
      // Not strict: postbuild's read of the feed throws.
      const lax = api(releases, answers);
      const built = await lookup({ GITHUB_REPO: REPO }, lax);
      expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.2');
      expect(() => readAppcast(built, quiet)).toThrow(/bytes, GitHub reports|answered 503/);
      expect(feedsAsked(lax)).toEqual([feedUrl(BETA2)]);
    },
  );

  it('serves the nearest older feed, beta.2 and not beta.1, when a future release has none', async () => {
    const future = release('v0.1.0-beta.3', { without: ['appcast.xml'] });
    const { download, feed, asked } = await build([release(BETA1), future, release(BETA2)]);
    expect(download.version).toBe('0.1.0-beta.3');
    expect(feed?.tag).toBe(BETA2);
    expect(sha(feed!.bytes)).toBe(FEED[BETA2].sha256);
    expect(asked).toEqual([feedUrl(BETA2)]);
  });

  it('has no feed when no eligible release has one', async () => {
    const { feed } = await build([
      release(BETA2, { without: ['appcast.xml'] }),
      release(BETA1, { without: ['appcast.xml'] }),
    ]);
    expect(feed).toBeNull();
  });
});

// `deploy.yml` builds with RELEASE_STRICT=1, so a parser that refused the real checksum files would
// block every deploy. They are `shasum -a 256 Lintel.dmg` output, exactly what the app's release
// workflow writes.
describe('the real checksum files in a strict build', () => {
  const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
  const HASH = {
    [BETA1]: 'fbb8b96da352dc7f31f2752a849175a24c28cafb882b3ea910c2a673e67d6097',
    [BETA2]: '1cf65f84b50c3476ae613bbbf63b6bfa152c855ffda417d20d9aabb943ef0ba2',
  } as const;

  it.each([BETA1, BETA2] as const)('%s: the parser reads %s', (tag) => {
    const text = bytesOf(tag, 'Lintel.dmg.sha256').toString('utf8');
    expect(text).toBe(`${HASH[tag]}  Lintel.dmg\n`);
    expect(parseChecksum(text, 'Lintel.dmg')).toBe(HASH[tag]);
  });

  it.each([BETA1, BETA2] as const)('%s is the download and shows its hash', async (tag) => {
    const built = await lookup(strict, api([release(tag)]));
    const info = await loadRelease(built, quiet);
    expect(info).toMatchObject({ source: 'github', sha256: HASH[tag] });
  });

  it('shows the hash of beta.2 when both releases are listed', async () => {
    const built = await lookup(strict, api([release(BETA1), release(BETA2)]));
    expect((await loadRelease(built, quiet)).sha256).toBe(HASH[BETA2]);
  });
});

// Shapes GitHub sends that a strict schema must not refuse, next to the real releases: a draft (no
// date), a release left half uploaded (`starter`, size 0), and assets without a digest (older
// releases have `null`).
describe('shapes GitHub sends, in a strict build', () => {
  const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
  const draft = { ...release('v0.1.0-beta.3'), draft: true, published_at: null, assets: [] };
  const halfUploaded = {
    ...release('v0.1.0-beta.3', { published_at: '2026-12-20T00:00:00Z' }),
    assets: release(BETA2).assets.map((a) => ({
      ...a,
      state: 'starter',
      size: 0,
      digest: null,
    })),
  };
  const noDigests = (r: ReturnType<typeof release>) => ({
    ...r,
    assets: r.assets.map((a) => ({ ...a, digest: null })),
  });

  it.each([
    ['a draft', [draft, release(BETA2), release(BETA1)]],
    ['a newer release GitHub left half uploaded', [halfUploaded, release(BETA2), release(BETA1)]],
    ['no digest on any asset of beta.2', [noDigests(release(BETA2)), release(BETA1)]],
  ])('still serves beta.2 and its feed with %s', async (_title, releases) => {
    const built = await lookup(strict, api(releases));
    expect(await loadRelease(built, quiet)).toMatchObject({
      version: '0.1.0-beta.2',
      source: 'github',
      sha256: '1cf65f84b50c3476ae613bbbf63b6bfa152c855ffda417d20d9aabb943ef0ba2',
    });
    const feed = readAppcast(built, quiet)!;
    expect(feed.tag).toBe(BETA2);
    expect(sha(feed.bytes)).toBe(FEED[BETA2].sha256);
  });

  it('serves beta.1 and its feed when it is the only release, without digests', async () => {
    const built = await lookup(strict, api([noDigests(release(BETA1))]));
    expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.1');
    expect(sha(readAppcast(built, quiet)!.bytes)).toBe(FEED[BETA1].sha256);
  });

  it('refuses beta.2 handing out the feed of beta.1, even without digests', async () => {
    const beta2 = noDigests(release(BETA2));
    const ownedByBeta1 = {
      ...beta2,
      assets: beta2.assets.map((a) =>
        a.name === 'appcast.xml'
          ? { ...a, size: FEED[BETA1].size, browser_download_url: feedUrl(BETA1) }
          : a,
      ),
    };
    await expect(lookup(strict, api([ownedByBeta1, release(BETA1)]))).rejects.toThrow(
      /v0\.1\.0-beta\.2.*appcast\.xml.*browser_download_url/,
    );
  });
});

describe('scripts/postbuild.mjs writes the feed of the releases that exist today', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });
  const script = new URL('../../scripts/postbuild.mjs', import.meta.url).pathname;
  const lookupScript = new URL('../../scripts/lookup-release.mjs', import.meta.url).pathname;
  const base = 'https://mock-github.test';

  function outDir() {
    const dir = mkdtempSync(join(tmpdir(), 'lintel-real-feed-'));
    dirs.push(dir);
    for (const path of sitePaths) {
      mkdirSync(join(dir, path), { recursive: true });
      writeFileSync(join(dir, path, 'index.html'), '<html><script>a()</script></html>');
    }
    writeFileSync(join(dir, 'index.html'), '<html></html>');
    writeFileSync(join(dir, '404.html'), '<html></html>');
    return dir;
  }
  const node = (mock: string, file: string, env: Record<string, string>) =>
    run('node', ['--import', `data:text/javascript,${encodeURIComponent(mock)}`, file], {
      env: { ...process.env, SITE_LIVE: '', SITE_URL: '', GITHUB_TOKEN: '', ...env },
    });
  // The same files the in-process tests use, read inside the child process from the fixtures.
  const mockGitHub = (releases: unknown[]) => `
    import { readFileSync } from 'node:fs';
    const fixtures = ${JSON.stringify(fixtures.pathname)};
    globalThis.fetch = async (url) => {
      if (url.startsWith(${JSON.stringify(`${base}/repos/${REPO}/releases`)}))
        return new Response(${JSON.stringify(JSON.stringify(releases))});
      const hit = url.match(/\\/releases\\/download\\/([^/]+)\\/([^/]+)$/);
      if (hit) return new Response(readFileSync(fixtures + hit[1] + '/' + hit[2]));
      throw new Error('Unexpected request: ' + url);
    };`;

  it('copies the appcast.xml of v0.1.0-beta.2 without changing a byte', async () => {
    const dir = outDir();
    const built = {
      OUT_DIR: dir,
      RELEASE_SELECTION_FILE: selectionFile(),
      GITHUB_REPO: REPO,
      APPCAST_API_BASE: base,
      RELEASE_STRICT: '1',
    };
    await node(mockGitHub([release(BETA2), release(BETA1)]), lookupScript, built);
    await loadRelease(built, quiet);
    const offline = `globalThis.fetch = async (url) => { throw new Error('postbuild fetched ' + url); };`;
    await node(offline, script, built);
    const written = readFileSync(join(dir, 'appcast.xml'));
    expect(written.length).toBe(FEED[BETA2].size);
    expect(sha(written)).toBe(FEED[BETA2].sha256);
  });
});
