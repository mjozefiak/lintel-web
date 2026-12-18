import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { loadRelease, type ReleaseFetch } from '@/lib/release';
import { readAppcast } from '../../scripts/lib/appcast.mjs';
import { lookup } from './helpers/selection';

// The list of releases is checked before any release is chosen (BC §2). A record GitHub would
// never send must stop a strict build: choosing an older release instead would roll the download
// and the update feed back, silently. Drafts and releases that have no DMG yet are legitimate and
// are skipped as before.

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
/** A published release as GitHub sends it, with a DMG, its checksum and a feed. */
const release = (tag: string, day: string, over: Record<string, unknown> = {}) => ({
  tag_name: tag,
  html_url: `https://github.com/o/r/releases/tag/${tag}`,
  draft: false,
  prerelease: true,
  published_at: `2026-03-${day}T00:00:00Z`,
  assets: ['Lintel.dmg', 'Lintel.dmg.sha256', 'appcast.xml'].map((name) => asset(tag, name)),
  ...over,
});

function github(releases: unknown[]) {
  const asked: string[] = [];
  const fetchImpl: ReleaseFetch = async (target: string) => {
    asked.push(target);
    if (target.includes('/releases?')) return new Response(JSON.stringify(releases));
    const [, tag, name] = target.match(/download\/([^/]+)\/(.+)$/) ?? [];
    if (name === 'appcast.xml') return new Response(new Uint8Array(feedBytes(tag!)));
    if (name === 'Lintel.dmg.sha256') return new Response(`${dmgSha}  Lintel.dmg\n`);
    throw new Error(`Unexpected request: ${target}`);
  };
  return { fetchImpl, feedsAsked: () => asked.filter((u) => u.endsWith('/appcast.xml')) };
}

const without = (record: Record<string, unknown>, key: string) =>
  Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
const withAsset = (tag: string, change: (a: Record<string, unknown>) => Record<string, unknown>) =>
  release(tag, '03', {
    assets: release(tag, '03').assets.map((a) => (a.name === 'Lintel.dmg' ? change(a) : a)),
  });

/** Releases a strict build must refuse, as the newest of three published ones. */
const malformed: [string, unknown][] = [
  ['no assets field', without(release('v3', '03'), 'assets')],
  ['assets null', release('v3', '03', { assets: null })],
  ['assets a string', release('v3', '03', { assets: 'none' })],
  ['an unparsable published_at', release('v3', '03', { published_at: 'nope' })],
  ['published_at null on a published release', release('v3', '03', { published_at: null })],
  ['no published_at on a published release', without(release('v3', '03'), 'published_at')],
  ['published_at a number', release('v3', '03', { published_at: 1_700_000_000 })],
  ['no tag_name', without(release('v3', '03'), 'tag_name')],
  ['an empty tag_name', release('v3', '03', { tag_name: '' })],
  ['no draft field', without(release('v3', '03'), 'draft')],
  ['draft as a string', release('v3', '03', { draft: 'false' })],
  ['no prerelease field', without(release('v3', '03'), 'prerelease')],
  ['a null entry in the list', null],
  ['a string entry in the list', 'v3'],
  ['a null asset', release('v3', '03', { assets: [null] })],
  ['an asset without a name', withAsset('v3', (a) => without(a, 'name'))],
  ['an asset without a state', withAsset('v3', (a) => without(a, 'state'))],
  ['an asset without a URL', withAsset('v3', (a) => without(a, 'browser_download_url'))],
  ['an asset size that is not a number', withAsset('v3', (a) => ({ ...a, size: '4096' }))],
  ['a negative asset size', withAsset('v3', (a) => ({ ...a, size: -1 }))],
];

/** Releases that are legitimate and skipped: the rule allows them, so the build goes on. */
const legitimate: [string, unknown][] = [
  ['a draft', release('v3', '03', { draft: true, published_at: null })],
  [
    'a draft with almost nothing in it',
    { draft: true, published_at: null, tag_name: 'v3', assets: null },
  ],
  ['a release with an empty asset list', release('v3', '03', { assets: [] })],
  ['a release whose DMG is still uploading', withAsset('v3', (a) => ({ ...a, state: 'open' }))],
  [
    'a release that has a feed and no DMG',
    release('v3', '03', {
      assets: release('v3', '03').assets.filter((a) => a.name === 'appcast.xml'),
    }),
  ],
];
const older = [release('v2', '02'), release('v1', '01')];

describe.each([['strict', { RELEASE_STRICT: '1' }]])('a %s build', (_mode, extra) => {
  const env = { GITHUB_REPO: 'o/r', ...extra };

  it.each(malformed)('stops on %s and asks for no feed', async (_title, bad) => {
    const fake = github([bad, ...older]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(/bad-response/);
    expect(fake.feedsAsked()).toEqual([]);
  });

  it.each(malformed)('stops on %s wherever it is in the list', async (_title, bad) => {
    const fake = github([...older, bad]);
    await expect(lookup(env, fake.fetchImpl)).rejects.toThrow(/bad-response/);
  });

  it.each(legitimate)(
    'goes on past %s, to the next release with a DMG',
    async (_title, skipped) => {
      const fake = github([skipped, ...older]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).version).toBe('2');
      expect(readAppcast(built, vi.fn())?.tag).toBe('v2');
      expect(fake.feedsAsked()).toEqual([url('v2', 'appcast.xml')]);
    },
  );

  it('names the release in the error, never printing what the record holds', async () => {
    const hostile = release('v3', '03', { published_at: 'x'.repeat(5000) });
    const fake = github([hostile, ...older]);
    const error = await lookup(env, fake.fetchImpl).catch((e: Error) => e);
    expect((error as Error).message).toMatch(/v3/);
    expect((error as Error).message.length).toBeLessThan(300);
  });
});

describe('a build that is not strict', () => {
  const env = { GITHUB_REPO: 'o/r' };

  it.each(malformed)(
    'keeps the snapshot download and fails the feed step on %s, never serving an older feed',
    async (_title, bad) => {
      const fake = github([bad, ...older]);
      const built = await lookup(env, fake.fetchImpl);
      expect((await loadRelease(built, vi.fn())).source).toBe('snapshot');
      expect(() => readAppcast(built, vi.fn())).toThrow(/bad-response/);
      expect(fake.feedsAsked()).toEqual([]);
    },
  );

  it.each(legitimate)('goes on past %s as before', async (_title, skipped) => {
    const fake = github([skipped, ...older]);
    const built = await lookup(env, fake.fetchImpl);
    expect((await loadRelease(built, vi.fn())).version).toBe('2');
  });
});

describe('what a good list gives', () => {
  it('serves the newest release with a DMG and its own feed', async () => {
    const fake = github([release('v3', '03'), ...older]);
    const built = await lookup({ GITHUB_REPO: 'o/r', RELEASE_STRICT: '1' }, fake.fetchImpl);
    expect((await loadRelease(built, vi.fn())).version).toBe('3');
    expect(Buffer.compare(readAppcast(built, vi.fn())!.bytes, feedBytes('v3'))).toBe(0);
  });
});
