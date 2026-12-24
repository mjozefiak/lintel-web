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
import { checkSelected } from '../../scripts/lib/releases.mjs';
import { lookup, selectionFile } from './helpers/selection';

// The update feed of the releases that exist today, with their real metadata from the GitHub API
// (sizes, digests, dates) and their real `appcast.xml` and `.dmg.sha256` bytes in
// `tests/fixtures/releases/`. The rule under test (L0 decision of 2026-12-18, BC §2, which made the
// owner decision of 2026-11-21 stricter): the download and the feed come from the same release, the
// newest published one, and that release must have its DMG, checksum and feed, all uploaded. One that
// has some of them and not all is not finished and stops a strict build; no older release is ever
// offered in its place. Plain synthetic cases are in `appcast.test.ts`; this file pins the bytes
// people's installed apps get.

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

type Over = {
  without?: string[];
  /** The state of the named assets, such as `{ 'Lintel.dmg': 'starter' }` (a failed upload has size 0). */
  state?: Record<string, string>;
  published_at?: string;
  prerelease?: boolean;
};
/** A release as the GitHub API returns it: the real one, or a made-up newer one (`tag` not real). */
function release(
  tag: string,
  { without = [], state = {}, published_at, prerelease = true }: Over = {},
) {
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
      .map(([name, size, digest]) =>
        state[name] && state[name] !== 'uploaded'
          ? {
              name,
              size: state[name] === 'starter' ? 0 : size,
              state: state[name],
              digest: null,
              browser_download_url: `https://github.com/${REPO}/releases/download/${tag}/${name}`,
            }
          : {
              name,
              size,
              state: 'uploaded',
              digest: `sha256:${digest}`,
              browser_download_url: `https://github.com/${REPO}/releases/download/${tag}/${name}`,
            },
      ),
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
/** Every URL asked for except the releases list. */
const requestsForFiles = (fetchImpl: ReturnType<typeof api>) =>
  fetchImpl.mock.calls.map(([url]) => url).filter((url) => !url.includes('/releases?'));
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

  // L0 (2026-12-18), was: "never runs ahead of the download: a newer release with only a feed
  // changes nothing" (the build offered beta.2 and served its feed). A newer release that has a
  // feed and no uploaded DMG is the newest release, not finished: the build fails.
  it('fails on a newer release with a feed and no uploaded DMG, and asks for no feed', async () => {
    const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
    const feedOnly = (over: Over) =>
      release('v0.1.0-beta.3', { ...over, published_at: '2026-12-20T00:00:00Z' });
    for (const [newer, message] of [
      [
        feedOnly({ without: ['Lintel.dmg', 'Lintel.dmg.sha256'] }),
        /release v0\.1\.0-beta\.3: has no DMG asset/,
      ],
      [
        feedOnly({ state: { 'Lintel.dmg': 'open' } }),
        /release v0\.1\.0-beta\.3: assets \("Lintel\.dmg"\) is in state "open", not "uploaded"/,
      ],
    ] as const) {
      const fetchImpl = api([newer, release(BETA2), release(BETA1)]);
      await expect(lookup(strict, fetchImpl)).rejects.toThrow(message);
      expect(feedsAsked(fetchImpl)).toEqual([]);
    }
  });
  // L0 (2026-12-18), was: "serves the older signed feed when the download release has none, and
  // says so" (the feed of beta.1 was served next to the download of beta.2).
  it('fails when the download release has no feed and never serves the older signed one', async () => {
    const fetchImpl = api([release(BETA2, { without: ['appcast.xml'] }), release(BETA1)]);
    await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, fetchImpl)).rejects.toThrow(
      /release v0\.1\.0-beta\.2: has no appcast\.xml asset/,
    );
    expect(feedsAsked(fetchImpl)).toEqual([]);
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

  // L0 (2026-12-18), was: "serves the nearest older feed, beta.2 and not beta.1, when a future
  // release has none" (download beta.3 next to the feed of beta.2).
  it('fails when a newer release has no feed and never serves the feed of beta.2', async () => {
    const future = release('v0.1.0-beta.3', { without: ['appcast.xml'] });
    const fetchImpl = api([release(BETA1), future, release(BETA2)]);
    await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, fetchImpl)).rejects.toThrow(
      /release v0\.1\.0-beta\.3: has no appcast\.xml asset/,
    );
    expect(feedsAsked(fetchImpl)).toEqual([]);
  });
  // L0 (2026-12-18), was: "has no feed when no eligible release has one" (the build went on with
  // no feed at all). Now it stops, in a lax build too (the download is the snapshot).
  it('fails when no release has a feed, in a strict and in a lax build', async () => {
    const releases = [
      release(BETA2, { without: ['appcast.xml'] }),
      release(BETA1, { without: ['appcast.xml'] }),
    ];
    const message = /release v0\.1\.0-beta\.2: has no appcast\.xml asset/;
    await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, api(releases))).rejects.toThrow(
      message,
    );
    const built = await lookup({ GITHUB_REPO: REPO }, api(releases));
    expect((await loadRelease(built, quiet)).source).toBe('snapshot');
    expect(() => readAppcast(built, quiet)).toThrow(message);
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
// date) and assets without a digest (older releases have `null`).
describe('shapes GitHub sends, in a strict build', () => {
  const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
  const draft = { ...release('v0.1.0-beta.3'), draft: true, published_at: null, assets: [] };
  const noDigests = (r: ReturnType<typeof release>) => ({
    ...r,
    assets: r.assets.map((a) => ({ ...a, digest: null })),
  });

  it.each([
    ['a draft', [draft, release(BETA2), release(BETA1)]],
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

// M1 of the review of d072c89, with the real files: a failed or unfinished upload of the newest
// release must not roll the download and the feed back to beta.1 unseen. Each of the three files
// missing, still open or left as a `starter` (size 0) stops a strict build with a message that
// names the release, the file and the state, and beta.1's feed is never requested.
describe('an unfinished upload of the newest release', () => {
  const FILE_NAMES = ['Lintel.dmg', 'Lintel.dmg.sha256', 'appcast.xml'] as const;
  /** How the message names each file when the release has none. */
  const LABEL = {
    'Lintel.dmg': 'DMG',
    'Lintel.dmg.sha256': '\\.dmg\\.sha256',
    'appcast.xml': 'appcast\\.xml',
  } as const;
  const escaped = (name: string) => name.replaceAll('.', '\\.');
  const cases = FILE_NAMES.flatMap((name) =>
    (['missing', 'starter', 'open'] as const).map(
      (how) =>
        [
          `${name} ${how}`,
          how === 'missing'
            ? release(BETA2, { without: [name] })
            : release(BETA2, { state: { [name]: how } }),
          how === 'missing'
            ? new RegExp(`release v0\\.1\\.0-beta\\.2: has no ${LABEL[name]} asset`)
            : new RegExp(
                `release v0\\.1\\.0-beta\\.2: assets \\("${escaped(name)}"\\) is in state "${how}", not "uploaded"`,
              ),
        ] as const,
    ),
  );

  it.each(cases)(
    'fails a strict build on %s, serving nothing of beta.1',
    async (_t, beta2, message) => {
      const fetchImpl = api([beta2, release(BETA1)]);
      await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, fetchImpl)).rejects.toThrow(
        message,
      );
      expect(feedsAsked(fetchImpl)).toEqual([]);
      expect(fetchImpl.mock.calls.map(([url]) => url).filter((url) => url.includes(BETA1))).toEqual(
        [],
      );
    },
  );

  it.each(cases)(
    'keeps the snapshot in a lax build on %s and fails the feed',
    async (_t, beta2, message) => {
      const fetchImpl = api([beta2, release(BETA1)]);
      const built = await lookup({ GITHUB_REPO: REPO }, fetchImpl);
      expect((await loadRelease(built, quiet)).source).toBe('snapshot');
      expect(() => readAppcast(built, quiet)).toThrow(message);
      expect(feedsAsked(fetchImpl)).toEqual([]);
    },
  );

  // The fixture of the test that used to sit in "shapes GitHub sends" ("still serves beta.2 and its
  // feed with a newer release GitHub left half uploaded"): a newer release whose every asset is a
  // `starter` of size 0 with no digest. The build served beta.2 and its feed; now it stops.
  describe('a newer release GitHub left half uploaded', () => {
    const halfUploaded = {
      ...release('v0.1.0-beta.3', { published_at: '2026-12-20T00:00:00Z' }),
      assets: release(BETA2).assets.map((a) => ({ ...a, state: 'starter', size: 0, digest: null })),
    };
    const asked = (fetchImpl: ReturnType<typeof api>) =>
      fetchImpl.mock.calls.map(([url]) => url).filter((url) => !url.includes('/releases?'));
    const message =
      /release v0\.1\.0-beta\.3: assets \("Lintel\.dmg"\) is in state "starter", not "uploaded"/;

    it('fails a strict build naming the release and the state, asking for no file of beta.2 or beta.1', async () => {
      const fetchImpl = api([halfUploaded, release(BETA2), release(BETA1)]);
      await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, fetchImpl)).rejects.toThrow(
        message,
      );
      expect(asked(fetchImpl)).toEqual([]);
    });

    it('keeps the snapshot in a lax build and fails the feed with the same message', async () => {
      const fetchImpl = api([halfUploaded, release(BETA2), release(BETA1)]);
      const built = await lookup({ GITHUB_REPO: REPO }, fetchImpl);
      expect((await loadRelease(built, quiet)).source).toBe('snapshot');
      expect(() => readAppcast(built, quiet)).toThrow(message);
      expect(asked(fetchImpl)).toEqual([]);
    });
  });

  // M3 of the review of bbca97f, was: "passes over a newer release that has no DMG, checksum or
  // feed at all, and says so" (beta.3 with `assets: []` was skipped and beta.2 stayed). The newest
  // published release is validated unconditionally, so a release that lost its files, or never had
  // them, stops the build instead of rolling the download and the feed back to beta.2. A draft is
  // not published and is still passed over (`shapes GitHub sends`).
  it.each([
    ['no asset at all', () => []],
    [
      'only CHANGELOG.md',
      () => release('v0.1.0-beta.3').assets.filter((a) => a.name === 'CHANGELOG.md'),
    ],
  ])(
    'stops on a newer release with %s, strict or not, and asks for no file',
    async (_title, assets) => {
      const sourceOnly = { ...release('v0.1.0-beta.3'), assets: assets() };
      const message = /release v0\.1\.0-beta\.3: has no DMG asset/;
      const strict = api([sourceOnly, release(BETA2), release(BETA1)]);
      await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, strict)).rejects.toThrow(
        message,
      );
      expect(requestsForFiles(strict)).toEqual([]);
      const lax = api([sourceOnly, release(BETA2), release(BETA1)]);
      const built = await lookup({ GITHUB_REPO: REPO }, lax);
      expect((await loadRelease(built, quiet)).source).toBe('snapshot');
      expect(() => readAppcast(built, quiet)).toThrow(message);
      expect(requestsForFiles(lax)).toEqual([]);
    },
  );

  it('has no release, and no feed, only when nothing is published', async () => {
    const draft = { ...release('v0.1.0-beta.3'), draft: true, published_at: null };
    for (const list of [[], [draft]]) {
      const built = await lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, api(list));
      expect((await loadRelease(built, quiet)).source).toBe('snapshot');
      expect(readAppcast(built, quiet)).toBeNull();
    }
  });
});

// M2 of the review of d072c89: a typo in the tag of an older release (`V0.1.0-beta.1`, with URLs that
// agree with it) is not read by the build, so it only gets a message; in the newest release it stops
// a strict build.
describe('the tag of a release with a typo', () => {
  const retag = (tag: string, real: string) => {
    const r = release(real);
    return {
      ...r,
      tag_name: tag,
      html_url: r.html_url.replace(real, tag),
      assets: r.assets.map((a) => ({
        ...a,
        browser_download_url: a.browser_download_url.replace(real, tag),
      })),
    };
  };

  it('is passed over, with a message, in an older release that is not chosen', async () => {
    const log = vi.fn();
    const built = await lookup(
      { GITHUB_REPO: REPO, RELEASE_STRICT: '1' },
      api([release(BETA2), retag('V0.1.0-beta.1', BETA1)]),
      log,
    );
    expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.2');
    const feed = readAppcast(built, quiet)!;
    expect(feed.tag).toBe(BETA2);
    expect(sha(feed.bytes)).toBe(FEED[BETA2].sha256);
    const messages = log.mock.calls.map(([m]) => m).filter((m) => m.includes('tag_name'));
    expect(messages).toEqual([
      expect.stringMatching(
        /release 2 of the list: tag_name "V0\.1\.0-beta\.1" is not a version tag.*passed over/,
      ),
    ]);
  });

  it('stops a strict build in the newest release', async () => {
    const fetchImpl = api([retag('V0.1.0-beta.2', BETA2), release(BETA1)]);
    await expect(lookup({ GITHUB_REPO: REPO, RELEASE_STRICT: '1' }, fetchImpl)).rejects.toThrow(
      /release 1 of the list: tag_name "V0\.1\.0-beta\.2" is not a version tag/,
    );
    expect(feedsAsked(fetchImpl)).toEqual([]);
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
    // `out` has a parent of its own: postbuild writes `.next/` next to it.
    const parent = mkdtempSync(join(tmpdir(), 'lintel-real-feed-'));
    dirs.push(parent);
    const dir = join(parent, 'out');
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

// M4 and M5 of the review of bbca97f (BC §2). Neither depends on which release the build chooses:
// the feed must announce the release it was downloaded from and carry that release's own DMG, and a
// release carries exactly one DMG and one checksum, whatever else is true of the list.
describe("a feed that is not the release's own (M4)", () => {
  const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
  /** `tag` with the feed asset listed as `bytes` (size, and the digest when `digest` is true). */
  function feedAs(tag: string, bytes: Buffer, digest = true) {
    const base = release(tag);
    return {
      ...base,
      assets: base.assets.map((asset) =>
        asset.name === 'appcast.xml'
          ? { ...asset, size: bytes.length, digest: digest ? `sha256:${sha(bytes)}` : null }
          : asset,
      ),
    };
  }
  const served = (tag: string, bytes: Buffer) => ({
    [feedUrl(tag)]: () => new Response(new Uint8Array(bytes)),
  });
  const text = (tag: string) => bytesOf(tag, 'appcast.xml').toString('utf8');

  it.each([
    ['with the digest GitHub reports', true],
    ['with no digest, and the size matching', false],
  ])('stops on the feed of beta.1 uploaded to beta.2 (%s)', async (_title, digest) => {
    const bytes = bytesOf(BETA1, 'appcast.xml');
    const releases = [feedAs(BETA2, bytes, digest), release(BETA1)];
    const message =
      /appcast\.xml of v0\.1\.0-beta\.2 has 0 items for 0\.1\.0-beta\.2, not 1 \(the feed has: 0\.1\.0-beta\.1\)/;
    await expect(lookup(strict, api(releases, served(BETA2, bytes)))).rejects.toThrow(message);
    // Not strict: the page uses the snapshot and the build stops where the feed is read.
    const built = await lookup({ GITHUB_REPO: REPO }, api(releases, served(BETA2, bytes)));
    expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.2');
    expect(() => readAppcast(built, quiet)).toThrow(message);
  });

  it('stops on the feed of beta.2 uploaded to beta.1', async () => {
    const bytes = bytesOf(BETA2, 'appcast.xml');
    const releases = [release(BETA1)].map((r) => ({
      ...feedAs(BETA1, bytes),
      published_at: r.published_at,
    }));
    await expect(lookup(strict, api(releases, served(BETA1, bytes)))).rejects.toThrow(
      /appcast\.xml of v0\.1\.0-beta\.1 has 0 items for 0\.1\.0-beta\.1/,
    );
  });

  it.each([
    [
      'enclosure url of the other release',
      (t: string) =>
        t.replace('download/v0.1.0-beta.2/Lintel.dmg', 'download/v0.1.0-beta.1/Lintel.dmg'),
      /enclosure url ".*v0\.1\.0-beta\.1\/Lintel\.dmg" is not the DMG of v0\.1\.0-beta\.2/,
    ],
    [
      'length of the other release',
      (t: string) => t.replace('length="19046100"', 'length="18791971"'),
      /length "18791971", but Lintel\.dmg is 19046100 bytes/,
    ],
    [
      'version string of the other release',
      (t: string) =>
        t.replace(
          '<sparkle:shortVersionString>0.1.0-beta.2<',
          '<sparkle:shortVersionString>0.1.0-beta.1<',
        ),
      /has 0 items for 0\.1\.0-beta\.2/,
    ],
  ])('stops on a beta.2 feed with the %s', async (_title, change, message) => {
    const bytes = Buffer.from(change(text(BETA2)));
    expect(bytes.equals(bytesOf(BETA2, 'appcast.xml'))).toBe(false);
    const releases = [feedAs(BETA2, bytes), release(BETA1)];
    await expect(lookup(strict, api(releases, served(BETA2, bytes)))).rejects.toThrow(message);
  });

  it('stops on a feed that is not a feed, even with a matching size and digest', async () => {
    const bytes = Buffer.from('<html>not a feed</html>');
    const releases = [feedAs(BETA2, bytes), release(BETA1)];
    await expect(lookup(strict, api(releases, served(BETA2, bytes)))).rejects.toThrow(
      /appcast\.xml of v0\.1\.0-beta\.2 cannot be read: it is not an <rss> feed/,
    );
  });

  it('serves the real feeds untouched: the check reads a copy and the stored bytes are the downloaded ones', async () => {
    for (const tag of [BETA1, BETA2] as const) {
      const built = await lookup(strict, api([release(tag)]));
      await loadRelease(built, quiet);
      const stored = readAppcast(built, quiet);
      expect(Buffer.compare(stored!.bytes, bytesOf(tag, 'appcast.xml')), tag).toBe(0);
      expect(sha(stored!.bytes), tag).toBe(FEED[tag].sha256);
    }
  });
});

describe('more than one DMG or checksum in the chosen release (M5)', () => {
  const strict = { GITHUB_REPO: REPO, RELEASE_STRICT: '1' };
  const extra = (tag: string, name: string, state = 'uploaded') => ({
    name,
    size: 18791971,
    state,
    digest: null,
    browser_download_url: `https://github.com/${REPO}/releases/download/${tag}/${name}`,
  });
  const withExtra = (tag: string, ...names: [string, string?][]) => {
    const base = release(tag);
    return { ...base, assets: [...base.assets, ...names.map(([n, s]) => extra(tag, n, s))] };
  };

  it.each([
    [
      'a forgotten second DMG',
      [['Lintel-old.dmg']],
      /release v0\.1\.0-beta\.2: has 2 DMG assets \("Lintel\.dmg", "Lintel-old\.dmg"\), but a release carries exactly one/,
    ],
    [
      'a second checksum',
      [['Lintel-old.dmg.sha256']],
      /release v0\.1\.0-beta\.2: has 2 \.dmg\.sha256 assets \("Lintel\.dmg\.sha256", "Lintel-old\.dmg\.sha256"\), but a release carries exactly one/,
    ],
    [
      'a second DMG with its checksum',
      [['Lintel-old.dmg'], ['Lintel-old.dmg.sha256']],
      /has 2 DMG assets/,
    ],
  ] as [string, [string, string?][], RegExp][])(
    'stops on %s, with no request for any file',
    async (_title, names, message) => {
      const fetchImpl = api([withExtra(BETA2, ...names), release(BETA1)]);
      await expect(lookup(strict, fetchImpl)).rejects.toThrow(message);
      expect(
        fetchImpl.mock.calls.map(([url]) => url).filter((url) => !url.includes('/releases?')),
      ).toEqual([]);
      // Not strict: the page uses the snapshot, and the feed step fails the build.
      const built = await lookup(
        { GITHUB_REPO: REPO },
        api([withExtra(BETA2, ...names), release(BETA1)]),
      );
      expect((await loadRelease(built, quiet)).source).toBe('snapshot');
      expect(() => readAppcast(built, quiet)).toThrow(message);
    },
  );

  it('counts a second DMG in any state, in the check of the selected release itself', () => {
    for (const state of ['uploaded', 'open', 'starter']) {
      const chosen = withExtra(BETA2, ['Lintel-old.dmg', state]);
      const dmg = chosen.assets.find((asset) => asset.name === 'Lintel.dmg')!;
      expect(() => checkSelected(chosen, dmg, REPO), state).toThrow(
        /release v0\.1\.0-beta\.2: has 2 DMG assets \("Lintel\.dmg", "Lintel-old\.dmg"\)/,
      );
    }
    const one = release(BETA2);
    expect(() =>
      checkSelected(
        one,
        one.assets.find((asset) => asset.name === 'Lintel.dmg')!,
        REPO,
      ),
    ).not.toThrow();
  });

  it('lets an older release have more files: only the chosen release is read', async () => {
    const fetchImpl = api([
      release(BETA2),
      withExtra(BETA1, ['Lintel-old.dmg'], ['Lintel-old.dmg.sha256']),
    ]);
    const built = await lookup(strict, fetchImpl);
    expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.2');
  });

  it('counts by name: a file that merely mentions .dmg is not a second DMG', async () => {
    const fetchImpl = api([
      withExtra(BETA2, ['Lintel.dmg.blockmap'], ['notes-dmg.txt']),
      release(BETA1),
    ]);
    const built = await lookup(strict, fetchImpl);
    expect((await loadRelease(built, quiet)).version).toBe('0.1.0-beta.2');
  });
});
