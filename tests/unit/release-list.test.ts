import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { readAppcast } from '../../scripts/lib/appcast.mjs';
import { lookup } from './helpers/selection';

// The list of releases is checked before any release is chosen (BC §2). The build reads a few
// fields of it: whether a record is a draft, its tag and `published_at` (to rank it), and for the
// release it looks at: `prerelease`, the assets by name, their `state` and `size`, and, for the
// files it takes (DMG, checksum, feed) and the notes page, where they live. A record GitHub would
// not send stops a strict build rather than let an older release win, which would roll the
// download and the update feed back. Fields the build does not read are not checked, a release
// the build never looks at (older than the download, not on the way to a feed) cannot block a
// deploy, and drafts and releases that have no DMG yet are skipped as before.

const feedBytes = (tag: string) => Buffer.from(`<rss><!-- feed of ${tag} --></rss>\n`);
const feedSha = (tag: string) => createHash('sha256').update(feedBytes(tag)).digest('hex');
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
    if (name === 'appcast.xml') return new Response(new Uint8Array(feedBytes(tag!)));
    if (name?.endsWith('.sha256'))
      return new Response(`${dmgSha}  ${name.replace(/\.sha256$/, '')}\n`);
    throw new Error(`Unexpected request: ${target}`);
  };
  return {
    fetchImpl,
    feedsAsked: () => asked.filter((u) => decodeURIComponent(u).endsWith('/appcast.xml')),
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
  ...['', ' v3.0.0', 'v3.0.0 ', 'v3 .0.0', 'latest', 'V3.0.0', 'v3.0', 'v3.0.0/x'].map(
    (tag): Case => [
      `tag_name ${JSON.stringify(tag)}`,
      release('v3.0.0', '03', { tag_name: tag }),
      /tag_name/,
    ],
  ),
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

/** Fields of a release the build looks at: wrong in the newest release, they stop a strict build. */
const faulty: Case[] = [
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

/** Shapes GitHub does send, and skipped releases: the build goes on. */
const legitimate: [string, unknown][] = [
  ['a draft', release('v3.0.0', '03', { draft: true, published_at: null })],
  ['a draft with almost nothing in it', { draft: true, published_at: null, assets: null }],
  ['a release with an empty asset list', release('v3.0.0', '03', { assets: [] })],
  [
    'a release whose DMG is still uploading',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, state: 'open' })),
  ],
  [
    'a DMG GitHub left as an empty starter',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, state: 'starter', size: 0 })),
  ],
  ['a feed that is still open', patch('v3.0.0', 'appcast.xml', (a) => ({ ...a, state: 'open' }))],
  [
    'a release that has a feed and no DMG',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name === 'appcast.xml'),
    }),
  ],
  [
    'a DMG name in another case, so no DMG',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, name: 'Lintel.DMG' })),
  ],
  [
    'digest null on every asset',
    release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.map((a) => ({ ...a, digest: null })),
    }),
  ],
  ['no digest on the DMG', patch('v3.0.0', 'Lintel.dmg', (a) => without(a, 'digest'))],
  [
    'an upper case digest',
    patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, digest: `sha256:${'C'.repeat(64)}` })),
  ],
  ['a DMG size of 0', patch('v3.0.0', 'Lintel.dmg', (a) => ({ ...a, size: 0 }))],
  [
    'the repository in another case in every URL',
    release('v3.0.0', '03', {
      html_url: 'https://github.com/O/R/releases/tag/v3.0.0',
      assets: release('v3.0.0', '03').assets.map((a) => ({
        ...a,
        browser_download_url: `https://github.com/O/R/releases/download/v3.0.0/${a.name}`,
      })),
    }),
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
  ],
  ['fields nobody uses', release('v3.0.0', '03', { body: 5, author: null, extra: [1], name: {} })],
];
const older = [release('v2.0.0', '02'), release('v1.0.0', '01')];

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

  it.each([...faulty, ...badSelected])(
    'stops on %s in the newest release, naming the release and the field',
    async (_title, bad, message) => {
      const fake = github([[bad, ...older]]);
      await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(message);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each([...faulty, ...badSelected])(
    'lets %s go in an old release that is never chosen',
    async (_title, bad) => {
      const old = {
        ...JSON.parse(JSON.stringify(bad)),
        tag_name: 'v0.5.0',
        published_at: '2026-03-01T00:00:00Z',
      };
      const built = await lookup(
        env,
        github([[release('v2.0.0', '02'), old, release('v1.0.0', '01')]]).fetchImpl,
      );
      expect((await loadRelease(built, vi.fn())).version).toBe('2.0.0');
      expect(readAppcast(built, vi.fn())?.tag).toBe('v2.0.0');
    },
  );

  it.each(legitimate)('goes on past %s', async (_title, skipped) => {
    const fake = github([[skipped, ...older]]);
    const built = await lookup(env, fake.fetchImpl);
    const info = await loadRelease(built, vi.fn());
    expect(['2.0.0', '3.0.0']).toContain(info.version);
    expect(fake.feedsAsked()).toHaveLength(1);
  });

  it('stops on a faulty release that the feed falls through to', async () => {
    const noFeed = release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name !== 'appcast.xml'),
    });
    const badOld = {
      ...patch('v2.0.0', 'appcast.xml', (a) => ({
        ...a,
        browser_download_url: url('v1.0.0', 'appcast.xml'),
      })),
      published_at: '2026-03-02T00:00:00Z',
    };
    const fake = github([[noFeed, badOld, release('v1.0.0', '01')]]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(
      /v2.*appcast\.xml.*browser_download_url/,
    );
    expect(fake.feedsAsked()).toEqual([]);
  });

  it('stops on a faulty release between the newest and the download', async () => {
    const feedOnly = (tag: string, day: string, state = 'uploaded') =>
      release(tag, day, {
        assets: [asset(tag, 'appcast.xml', { state })],
      });
    const fake = github([[feedOnly('v4.0.0', '04'), feedOnly('v3.0.0', '03', 'done'), ...older]]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(/v3.*appcast\.xml.*state/);
    expect(fake.feedsAsked()).toEqual([]);
  });

  it('stops on a release with a bad field that the feed passes on its way to an older feed', async () => {
    const noFeed = release('v3.0.0', '03', {
      assets: release('v3.0.0', '03').assets.filter((a) => a.name !== 'appcast.xml'),
    });
    const badOld = patch('v2.0.0', 'CHANGELOG.md', (a) => ({ ...a, size: '4096' }));
    const fake = github([[noFeed, badOld, release('v1.0.0', '01')]]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(/v2.*CHANGELOG\.md.*size/);
    expect(fake.feedsAsked()).toEqual([]);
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
        asset('v3.0.0', 'appcast.xml'),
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

  it.each([...unrankable, ...faulty, ...ofDmg])(
    'keeps the snapshot download and fails the feed step on %s, never serving an older feed',
    async (_title, bad) => {
      const fake = github([[bad, ...older]]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).source).toBe('snapshot');
      expect(() => readAppcast(built, vi.fn())).toThrow(/bad-response/);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each(legitimate)('goes on past %s as before', async (_title, skipped) => {
    const built = await lookup(env, github([[skipped, ...older]]).fetchImpl);
    expect(['2.0.0', '3.0.0']).toContain((await loadRelease(built, vi.fn())).version);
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
