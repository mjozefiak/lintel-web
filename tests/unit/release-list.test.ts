import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { readAppcast } from '../../scripts/lib/appcast.mjs';
import { lookup } from './helpers/selection';
import { sparkleFeed } from './helpers/sparkle';

// The list of releases is checked before any release is chosen (BC §2). Every non-draft record is
// ranked (`published_at`) and must have a name (`tag_name`); the newest published release is the one
// the build offers and takes its feed from (L0 decision of 2026-12-18), so everything the build
// reads is checked on that release alone: tag syntax, `prerelease`, the assets (name, `state`,
// `size`), the URLs of the DMG, checksum and feed, and the notes page. If it has a DMG, checksum or
// feed it must have all three, `uploaded`; a record GitHub would not send, or an unfinished upload,
// stops a strict build rather than let an older release win, which would roll the download and the
// update feed back. A draft is skipped (a release with none of the three files is not: it is the
// newest release and an error), and an older release is never read: a typo in its tag gets a message and nothing more.

const feedBytes = (tag: string) => sparkleFeed(tag, { length: 4096 });
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const feedSha = (tag: string) => sha(feedBytes(tag));
/** Feeds a test makes for itself (a DMG of another size or name), by digest, for the fake GitHub. */
const ownFeeds = new Map<string, Buffer>();
/** The appcast.xml asset of `tag` for these feed bytes. */
const feedAssetOf = (tag: string, bytes: Buffer) => {
  ownFeeds.set(sha(bytes), bytes);
  return asset(tag, 'appcast.xml', { size: bytes.length, digest: `sha256:${sha(bytes)}` });
};
const dmgSha = 'c'.repeat(64);
const url = (tag: string, name: string) =>
  `https://github.com/o/r/releases/download/${tag}/${name}`;
const asset = (tag: string, name: string, over: Record<string, unknown> = {}) => ({
  name,
  size: name === 'appcast.xml' ? feedBytes(tag).length : name.endsWith('.sha256') ? 80 : 4096,
  state: 'uploaded',
  digest: name === 'appcast.xml' ? `sha256:${feedSha(tag)}` : null,
  browser_download_url: url(tag, name),
  ...over,
});
const NAMES = ['Lintel.dmg', 'Lintel.dmg.sha256', 'appcast.xml', 'CHANGELOG.md'];
/** A published release as GitHub sends it, with a DMG, its checksum, a feed and a changelog. */
const release = (tag: string, day: string, over: Record<string, unknown> = {}) => ({
  tag_name: tag,
  html_url: `https://github.com/o/r/releases/tag/${tag}`,
  draft: false,
  prerelease: true,
  published_at: `2026-03-${day}T00:00:00Z`,
  assets: NAMES.map((name) => asset(tag, name)),
  ...over,
});

/** A fake GitHub. `pages` are the pages of the list, linked with `rel="next"`. */
function github(pages: unknown[][]) {
  const asked: string[] = [];
  const fetchImpl: ReleaseFetch = async (target: string) => {
    asked.push(target);
    if (target.includes('/releases?')) {
      const page = Number(/[?&]page=(\d+)/.exec(target)?.[1] ?? 1);
      const headers: Record<string, string> =
        page < pages.length
          ? {
              link: `<https://api.github.com/repos/o/r/releases?per_page=100&page=${page + 1}>; rel="next"`,
            }
          : {};
      return new Response(JSON.stringify(pages[page - 1]), { headers });
    }
    const [, tag, escapedName] = target.match(/download\/([^/]+)\/(.+)$/) ?? [];
    const name = escapedName && decodeURIComponent(escapedName);
    if (name === 'appcast.xml') {
      const listed = pages
        .flat()
        .flatMap(
          (r) =>
            (r as { assets?: { browser_download_url?: string; digest?: unknown }[] })?.assets ?? [],
        );
      const digest = listed.find((a) => a.browser_download_url === target)?.digest;
      const own = typeof digest === 'string' ? ownFeeds.get(digest.replace('sha256:', '')) : null;
      return new Response(new Uint8Array(own ?? feedBytes(tag!)));
    }
    if (name?.endsWith('.sha256'))
      return new Response(`${dmgSha}  ${name.replace(/\.sha256$/, '')}\n`);
    throw new Error(`Unexpected request: ${target}`);
  };
  return {
    fetchImpl,
    feedsAsked: () => asked.filter((u) => decodeURIComponent(u).endsWith('/appcast.xml')),
    sumsAsked: () => asked.filter((u) => u.endsWith('.sha256')),
  };
}

const without = (record: Record<string, unknown>, key: string) =>
  Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
/** The release `tag` with the asset `name` changed. */
const patch = (tag: string, name: string, change: (a: Record<string, unknown>) => unknown) =>
  release(tag, '03', {
    assets: release(tag, '03').assets.map((a) => (a.name === name ? change(a) : a)),
  });
const escaped = (name: string) => name.replaceAll('.', '\\.');

type Case = [title: string, record: unknown, message: RegExp];

/** Records that cannot be ranked: an error wherever they are in the list, newest or oldest. */
const unrankable: Case[] = [
  ['draft missing', without(release('v3.0.0', '03'), 'draft'), /v3.*draft/],
  ['draft a string', release('v3.0.0', '03', { draft: 'false' }), /v3.*draft/],
  ['a null entry', null, /release \d of the list/],
  ['a string entry', 'v3.0.0', /release \d of the list/],
  [
    'tag_name missing',
    without(release('v3.0.0', '03'), 'tag_name'),
    /release \d of the list.*tag_name/,
  ],
  ...['', 5, null, {}].map((tag): Case => [
    `tag_name ${JSON.stringify(tag)}`,
    release('v3.0.0', '03', { tag_name: tag }),
    /release \d of the list.*tag_name/,
  ]),
  ['published_at missing', without(release('v3.0.0', '03'), 'published_at'), /v3.*published_at/],
  ['published_at null', release('v3.0.0', '03', { published_at: null }), /v3.*published_at/],
  [
    'published_at a number',
    release('v3.0.0', '03', { published_at: 1_700_000_000 }),
    /published_at/,
  ],
  ...[
    '',
    '0',
    '2026-03-03',
    '2026-03-03T00:00:00',
    '2026-03-03T00:00:00+00:00',
    '2026-03-03 00:00:00Z',
    '2026-03-03t00:00:00z',
    ' 2026-03-03T00:00:00Z',
    '2026-13-45T99:99:99Z',
  ].map((at): Case => [
    `published_at ${JSON.stringify(at)}`,
    release('v3.0.0', '03', { published_at: at }),
    /v3.*published_at/,
  ]),
];

/**
 * A name that is not a version tag. It only matters in the release the build chooses (M2 of the
 * review of d072c89): in an older one it gets a message.
 */
const TAG_TYPOS = [
  ' v3.0.0',
  'v3.0.0 ',
  'v3 .0.0',
  'latest',
  'V3.0.0',
  'v3.0',
  'v3.0.0/x',
  '3.0.0.0',
];

/** Fields of a release the build looks at: wrong in the newest release, they stop a strict build. */
const faulty: Case[] = [
  ...TAG_TYPOS.map((tag): Case => [
    `tag_name ${JSON.stringify(tag)}`,
    release('v3.0.0', '03', { tag_name: tag }),
    /release \d of the list: tag_name/,
  ]),
  ['prerelease missing', without(release('v3.0.0', '03'), 'prerelease'), /v3.*prerelease/],
  ['assets missing', without(release('v3.0.0', '03'), 'assets'), /v3.*assets/],
  ['assets null', release('v3.0.0', '03', { assets: null }), /v3.*assets/],
  ['assets a string', release('v3.0.0', '03', { assets: 'none' }), /v3.*assets/],
  ['a null asset', release('v3.0.0', '03', { assets: [null] }), /v3.*assets\[0\]/],
  [
    'an asset name missing',
    patch('v3.0.0', 'Lintel.dmg', (a) => without(a, 'name')),
    /v3.*assets\[\d\].*name/,
  ],
  ...['', ' Lintel.dmg', 'Lintel.dmg ', 'a/Lintel.dmg', 'a\\Lintel.dmg'].map((name): Case => [
    `an asset named ${JSON.stringify(name)}`,
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, name })),
    /v3.*name/,
  ]),
  ...NAMES.flatMap((name) => [
    ...['', 'Uploaded', 'uploaded ', 'ready', null].map((state): Case => [
      `${name} state ${JSON.stringify(state)}`,
      patch('v3.0.0', name, (a) => ({ ...a, state })),
      new RegExp(`v3.*${escaped(name)}.*state`),
    ]),
    ...[-1, 1.5, '4096', null].map((size): Case => [
      `${name} size ${JSON.stringify(size)}`,
      patch('v3.0.0', name, (a) => ({ ...a, size })),
      new RegExp(`v3.*${escaped(name)}.*size`),
    ]),
  ]),
];

/**
 * The chosen release must hand out its own files: the DMG, its checksum and the feed by URL, and
 * its notes page. A URL that names another release, repository or file is refused.
 */
const FILES = ['Lintel.dmg', 'Lintel.dmg.sha256', 'appcast.xml'];
const badSelected: Case[] = [
  ...FILES.flatMap((name) =>
    (
      [
        ['another tag', url('v2.0.0', name)],
        ['another repository', `https://github.com/x/y/releases/download/v3.0.0/${name}`],
        ['http', `http://github.com/o/r/releases/download/v3.0.0/${name}`],
        ['another host', `https://github.com.evil.test/o/r/releases/download/v3.0.0/${name}`],
        ['another file', url('v3.0.0', 'other.bin')],
        [
          'another file of the release',
          url(
            'v3.0.0',
            FILES.find((f) => f !== name)!,
          ),
        ],
        ['a case of the tag', url('V3.0.0', name)],
        ['a case of the file', url('v3.0.0', name.toUpperCase())],
        ['a trailing slash', `${url('v3.0.0', name)}/`],
        ['a query', `${url('v3.0.0', name)}?x=1`],
        ['an extra path segment', url('v3.0.0', `x/${name}`)],
        ['an escape that does not decode', url('v3.0.0', `${name}%zz`)],
        ['empty', ''],
        ['missing', undefined],
      ] as [string, string | undefined][]
    ).map(([why, browser_download_url]): Case => [
      `${name} URL of ${why}`,
      patch('v3.0.0', name, (a) => ({ ...a, browser_download_url })),
      new RegExp(`v3.*${escaped(name)}.*browser_download_url`),
    ]),
  ),
  ...['', 'sha256:abc', `sha256:${'a'.repeat(65)}`, `md5:${'a'.repeat(32)}`, 5].map(
    (digest): Case => [
      `a DMG digest of ${JSON.stringify(digest)}`,
      patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, digest })),
      /v3.*Lintel\.dmg.*digest/,
    ],
  ),
  ...(
    [
      ['another tag', 'https://github.com/o/r/releases/tag/v2.0.0'],
      ['another repository', 'https://github.com/x/y/releases/tag/v3.0.0'],
      ['http', 'http://github.com/o/r/releases/tag/v3.0.0'],
      ['the download page', 'https://github.com/o/r/releases/download/v3.0.0'],
      ['empty', ''],
      ['missing', undefined],
    ] as [string, string | undefined][]
  ).map(([why, html_url]): Case => [
    `a notes page of ${why}`,
    release('v3.0.0', '03', { html_url }),
    /v3.*html_url/,
  ]),
];

/** What a good build gives: the release and the tag and URL of the feed it asked for. */
type Gives = { version: string; feedTag: string; feedUrl?: string };
const gives = (tag: string, feedUrl?: string): Gives => ({
  version: tag.replace(/^v/, ''),
  feedTag: tag,
  feedUrl,
});

/**
 * Shapes GitHub does send, with the exact release and feed each gives (T1 of the review of
 * d072c89: one expected value per row, not "2.0.0 or 3.0.0").
 */
const passing: [title: string, record: unknown, gives: Gives][] = [
  ['a draft', release('v3.0.0', '03', { draft: true, published_at: null }), gives('v2.0.0')],
  [
    'a draft with almost nothing in it',
    { draft: true, published_at: null, assets: null },
    gives('v2.0.0'),
  ],
  [
    'digest null on every asset',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.map((a) => ({ ...a, digest: null })),
    }),
    gives('v3.0.0'),
  ],
  [
    'no digest on the DMG',
    patch('v3.0.0', 'Lintel.dmg', (a) => without(a, 'digest')),
    gives('v3.0.0'),
  ],
  [
    'an upper case digest',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, digest: `sha256:${'C'.repeat(64)}` })),
    gives('v3.0.0'),
  ],
  [
    'a DMG size of 0 (its feed says 0 too)',
    release('v3.0.0', '03', {
      assets: [
        asset('v3.0.0', 'Lintel.dmg', { size: 0 }),
        asset('v3.0.0', 'Lintel.dmg.sha256'),
        feedAssetOf('v3.0.0', sparkleFeed('v3.0.0', { length: 0 })),
      ],
    }),
    gives('v3.0.0'),
  ],
  [
    'a changelog that is still uploading',
    patch('v3.0.0', 'CHANGELOG.md', (a) => ({ ...a, state: 'starter', size: 0 })),
    gives('v3.0.0'),
  ],
  [
    'the repository in another case in every URL',
    release('v3.0.0', '03', {
      html_url: 'https://github.com/O/R/releases/tag/v3.0.0',
      assets: release('v3.0.0', '03').assets.map((a) => ({
        ...a,
        browser_download_url: `https://github.com/O/R/releases/download/v3.0.0/${a.name}`,
      })),
    }),
    gives('v3.0.0', 'https://github.com/O/R/releases/download/v3.0.0/appcast.xml'),
  ],
  [
    'percent escapes in the URLs',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.map((a) => ({
        ...a,
        browser_download_url:
          a.name === 'Lintel.dmg'
            ? url('v3.0.0', 'Lintel%2Edmg')
            : a.name === 'appcast.xml'
              ? url('v3.0.0', 'app%63ast.xml')
              : a.browser_download_url,
      })),
    }),
    gives('v3.0.0', url('v3.0.0', 'app%63ast.xml')),
  ],
  [
    'an unrelated asset with odd fields',
    release('v3.0.0', '03', {
      assets: [
        ...release('v3.0.0', '03').assets,
        {
          name: 'notes.zip',
          state: 'weird',
          size: '?',
          browser_download_url: 'ftp://x',
          digest: 7,
        },
      ],
    }),
    gives('v3.0.0'),
  ],
  [
    'fields nobody uses',
    release('v3.0.0', '03', { body: 5, author: null, extra: [1], name: {} }),
    gives('v3.0.0'),
  ],
];

/**
 * A newest release that has some of the DMG, checksum and feed but not all `uploaded` is not
 * finished: an error naming the release, the file and its state, in place of the older release the
 * build used to fall back to (L0 decision of 2026-12-18; was `legitimate`, "goes on past").
 */
const unfinished: Case[] = [
  // M3 of the review of bbca97f, was in `passing`: "a release with no asset at all (source only)" and
  // "a release with only a changelog" were skipped and v2.0.0 was chosen. The newest published
  // release is validated unconditionally now.
  [
    'a release with no asset at all (source only)',
    release('v3.0.0', '03', { assets: [] }),
    /release v3\.0\.0: has no DMG asset/,
  ],
  [
    'a release with only a changelog (source only)',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name === 'CHANGELOG.md'),
    }),
    /release v3\.0\.0: has no DMG asset/,
  ],
  [
    'a DMG that is still uploading',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, state: 'open' })),
    /release v3\.0\.0: assets \("Lintel\.dmg"\) is in state "open", not "uploaded"/,
  ],
  [
    'a DMG GitHub left as an empty starter',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, state: 'starter', size: 0 })),
    /release v3\.0\.0: assets \("Lintel\.dmg"\) is in state "starter", not "uploaded"/,
  ],
  [
    'a checksum that is still uploading',
    patch('v3.0.0', 'Lintel.dmg.sha256', (a) => ({ ...a, state: 'open' })),
    /release v3\.0\.0: assets \("Lintel\.dmg\.sha256"\) is in state "open", not "uploaded"/,
  ],
  [
    'a feed that is still open',
    patch('v3.0.0', 'appcast.xml', (a) => ({ ...a, state: 'open' })),
    /release v3\.0\.0: assets \("appcast\.xml"\) is in state "open", not "uploaded"/,
  ],
  [
    'a release that has a feed and no DMG',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name === 'appcast.xml'),
    }),
    /release v3\.0\.0: has no DMG asset/,
  ],
  [
    'a DMG name in another case, so no DMG',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, name: 'Lintel.DMG' })),
    /release v3\.0\.0: has no DMG asset/,
  ],
  [
    'a second DMG that is still uploading next to an uploaded one',
    release('v3.0.0', '03', {
      assets: [
        ...release('v3.0.0', '03').assets,
        asset('v3.0.0', 'Lintel-2.dmg', { state: 'open' }),
      ],
    }),
    /release v3\.0\.0: assets \("Lintel-2\.dmg"\) is in state "open", not "uploaded"/,
  ],
  [
    'a DMG with no checksum',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name !== 'Lintel.dmg.sha256'),
    }),
    /release v3\.0\.0: has no \.dmg\.sha256 asset/,
  ],
  [
    'a DMG with no feed',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name !== 'appcast.xml'),
    }),
    /release v3\.0\.0: has no appcast\.xml asset/,
  ],
];
const older = [release('v2.0.0', '02'), release('v1.0.0', '01')];
const feedOf = (tag: string) => url(tag, 'appcast.xml');

describe('a strict build', () => {
  const env = { GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' };

  describe.each([
    ['newest', (bad: unknown) => [bad, ...older]],
    ['oldest', (bad: unknown) => [...older, bad]],
  ])('with the record %s in the list', (_where, order) => {
    it.each(unrankable)('stops on %s and asks for no feed', async (_title, bad, message) => {
      const fake = github([order(bad)]);
      await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(message);
      expect(fake.feedsAsked()).toEqual([]);
    });
  });

  it.each([...faulty, ...badSelected, ...unfinished])(
    'stops on %s in the newest release, naming the release and the field',
    async (_title, bad, message) => {
      const fake = github([[bad, ...older]]);
      await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(message);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each([...faulty, ...badSelected, ...unfinished])(
    'lets %s go in an old release that is never chosen',
    async (_title, bad) => {
      const old = {
        ...JSON.parse(JSON.stringify(bad)),
        tag_name: 'v0.5.0',
        published_at: '2026-03-01T00:00:00Z',
      };
      const fake = github([[release('v2.0.0', '02'), old, release('v1.0.0', '01')]]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).version).toBe('2.0.0');
      expect(readAppcast(built, vi.fn())?.tag).toBe('v2.0.0');
      expect(fake.feedsAsked()).toEqual([feedOf('v2.0.0')]);
    },
  );

  it.each(passing)('goes on with %s', async (_title, record, expected) => {
    const fake = github([[record, ...older]]);
    const built = await lookup(env, fake.fetchImpl);
    const info = await loadRelease(built, vi.fn());
    expect(info.version).toBe(expected.version);
    expect(readAppcast(built, vi.fn())?.tag).toBe(expected.feedTag);
    expect(fake.feedsAsked()).toEqual([expected.feedUrl ?? feedOf(expected.feedTag)]);
  });

  it('never reads a release below the newest: its files are not asked for', async () => {
    const fake = github([[release('v3.0.0', '03'), ...older]]);
    await lookup(env, fake.fetchImpl);
    expect(fake.feedsAsked()).toEqual([feedOf('v3.0.0')]);
    expect(fake.sumsAsked()).toEqual([url('v3.0.0', 'Lintel.dmg.sha256')]);
  });

  it('stops on a record on a later page of the list, and it never serves an older feed', async () => {
    const bad = release('v3.0.0', '03', { published_at: '0' });
    const fake = github([[release('v2.0.0', '02')], [bad, release('v1.0.0', '01')]]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(/v3.*published_at/);
    expect(fake.feedsAsked()).toEqual([]);
  });

  it('serves a DMG that is not called Lintel.dmg, with its own checksum file', async () => {
    const renamed = release('v3.0.0', '03', {
      assets: [
        asset('v3.0.0', 'Lintel-3.dmg'),
        asset('v3.0.0', 'Lintel-3.dmg.sha256'),
        feedAssetOf('v3.0.0', sparkleFeed('v3.0.0', { dmg: 'Lintel-3.dmg' })),
      ],
    });
    const built = await lookup(env, github([[renamed, ...older]]).fetchImpl);
    expect(await loadRelease(built, vi.fn())).toMatchObject({ version: '3.0.0', sha256: dmgSha });
  });

  it('prints a short, escaped value, never a whole hostile record', async () => {
    const hostile = release('v3.0.0', '03', { published_at: `x\n${'y'.repeat(5000)}` });
    const error = (await lookup(env, github([[hostile, ...older]]).fetchImpl).catch(
      (e: Error) => e,
    )) as Error;
    expect(error.message).toMatch(/v3.*published_at/);
    expect(error.message).not.toContain('\n');
    expect(error.message.length).toBeLessThan(300);
  });
});

// M2 of the review of d072c89: the syntax of a tag is checked in the release the build chooses and
// not in an older one, which only gets a message, so a typo in an old tag (`V0.1.0-beta.1`, with
// URLs that agree with it) cannot stop a deploy of a complete newest release.
describe('a tag that is not a version tag', () => {
  const typo = (tag: string) => ({
    ...release('v1.0.0', '01'),
    tag_name: tag,
    html_url: `https://github.com/o/r/releases/tag/${tag}`,
    assets: release('v1.0.0', '01').assets.map((a) => ({
      ...a,
      browser_download_url: url(tag, a.name),
    })),
  });

  describe.each([
    ['strict', { GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }],
    ['lax', { GITHUB_REPO: 'o/r' }],
  ])('in a %s build', (_mode, env) => {
    it.each(TAG_TYPOS)('passes over %j in an older release, with a message', async (tag) => {
      const log = vi.fn();
      const fake = github([[release('v2.0.0', '02'), typo(tag)]]);
      const built = await lookup(env, fake.fetchImpl, log);
      expect((await loadRelease(built, vi.fn())).version).toBe('2.0.0');
      expect(readAppcast(built, vi.fn())?.tag).toBe('v2.0.0');
      expect(fake.feedsAsked()).toEqual([feedOf('v2.0.0')]);
      const said = log.mock.calls.map(([m]) => m).filter((m) => m.includes('tag_name'));
      expect(said).toEqual([
        `[release] release 2 of the list: tag_name ${JSON.stringify(tag)} is not a version tag such as v1.2.3; not the newest, so passed over.`,
      ]);
    });
  });

  it.each(TAG_TYPOS)('stops a strict build on %j in the newest release', async (tag) => {
    const fake = github([[typo(tag), release('v0.5.0', '01')]]);
    await expect(
      lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake.fetchImpl),
    ).rejects.toThrow(/release 1 of the list: tag_name .* is not a version tag/);
    expect(fake.feedsAsked()).toEqual([]);
  });
});

describe('a build that is not strict', () => {
  const env = { GITHUB_REPO: 'o/r' };

  const ofDmg = badSelected.filter(
    ([title]) => !title.startsWith('Lintel.dmg.sha256 URL') && !title.startsWith('appcast.xml URL'),
  );
  const ofSum = badSelected.filter(([title]) => title.startsWith('Lintel.dmg.sha256 URL'));
  const ofFeed = badSelected.filter(([title]) => title.startsWith('appcast.xml URL'));

  it.each(ofSum)('hides nothing and serves the download, then fails on %s', async (_title, bad) => {
    const built = await lookup(env, github([[bad, ...older]]).fetchImpl);
    expect((await loadRelease(built, vi.fn())).source).toBe('snapshot');
  });

  it.each(ofFeed)(
    'serves the download and fails the feed step on %s, never an older feed',
    async (_title, bad) => {
      const fake = github([[bad, ...older]]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).version).toBe('3.0.0');
      expect(() => readAppcast(built, vi.fn())).toThrow(/bad-response/);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each([...unrankable, ...faulty, ...ofDmg, ...unfinished])(
    'keeps the snapshot download and fails the feed step on %s, never serving an older feed',
    async (_title, bad, message) => {
      const fake = github([[bad, ...older]]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).source).toBe('snapshot');
      expect(() => readAppcast(built, vi.fn())).toThrow(message);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each(passing)('goes on with %s as before', async (_title, record, expected) => {
    const fake = github([[record, ...older]]);
    const built = await lookup(env, fake.fetchImpl);
    expect((await loadRelease(built, vi.fn())).version).toBe(expected.version);
    expect(readAppcast(built, vi.fn())?.tag).toBe(expected.feedTag);
  });
});

describe('what a good list gives', () => {
  it('serves the newest release with a DMG and its own feed', async () => {
    const fake = github([[release('v3.0.0', '03'), ...older]]);
    const built = await lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake.fetchImpl);
    expect((await loadRelease(built, vi.fn())).version).toBe('3.0.0');
    expect(Buffer.compare(readAppcast(built, vi.fn())!.bytes, feedBytes('v3.0.0'))).toBe(0);
  });
});
