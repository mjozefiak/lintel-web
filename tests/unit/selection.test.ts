import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { inspect, promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadChangelog } from '@/lib/changelog';
import { fromSnapshot, loadRelease, type ReleaseFetch } from '@/lib/release';
import { readAppcast } from '../../scripts/lib/appcast.mjs';
import { writeSelection } from '../../scripts/lib/lookup.mjs';
import { lookup, selectionFile } from './helpers/selection';
import { sparkleFeed } from './helpers/sparkle';

afterEach(() => vi.unstubAllGlobals());

const sha = 'a'.repeat(64);
/** The feed of a release: a byte order mark and a non-ASCII character make the bytes worth keeping as they are. */
const feedOf = (version: string) =>
  Buffer.concat([
    Buffer.from([0xef, 0xbb, 0xbf]),
    sparkleFeed(`v${version}`, { repo: 'o/r', length: 1024, note: ' \u00e9' }),
  ]);
/** The feed the fake GitHub serves for an asset URL. */
const feedAt = (url: string) =>
  new Response(new Uint8Array(feedOf(/download\/v([^/]+)\//.exec(url)![1]!)));
const emptySha = createHash('sha256').digest('hex');
const asset = (name: string, url: string, size = 90) => ({
  name,
  size,
  state: 'uploaded',
  browser_download_url: url,
});
const release = (version: string) => ({
  tag_name: `v${version}`,
  html_url: `https://github.com/o/r/releases/tag/v${version}`,
  draft: false,
  prerelease: false,
  published_at: '2026-12-01T10:00:00Z',
  assets: [
    asset('Lintel.dmg', `https://github.com/o/r/releases/download/v${version}/Lintel.dmg`, 1024),
    asset(
      'Lintel.dmg.sha256',
      `https://github.com/o/r/releases/download/v${version}/Lintel.dmg.sha256`,
    ),
    asset(
      'appcast.xml',
      `https://github.com/o/r/releases/download/v${version}/appcast.xml`,
      feedOf(version).length,
    ),
  ],
});

/** GitHub as it looks when a new release is published right after the first listing. */
function movingGitHub() {
  let listings = 0;
  return vi.fn<ReleaseFetch>(async (url) => {
    if (url.startsWith('https://api.github.com/'))
      return Response.json([release(listings++ === 0 ? '1.0.0' : '2.0.0')]);
    if (url.endsWith('/Lintel.dmg.sha256')) return new Response(`${sha}  Lintel.dmg\n`);
    return feedAt(url);
  });
}
const down: ReleaseFetch = async () => {
  throw new Error('network down');
};
const env = { GITHUB_REPO: 'o/r' };
const strict = { ...env, RELEASE_STRICT: '1' };

describe('one release lookup per build', () => {
  it('gives the download and the feed the same release, from one listing', async () => {
    const github = movingGitHub();
    const built = await lookup(env, github);
    const none = vi.fn<ReleaseFetch>();
    vi.stubGlobal('fetch', none);
    const warn = vi.fn();
    // Read twice each: Next may load the data once per build worker.
    for (let i = 0; i < 2; i++) {
      expect(await loadRelease(built, warn)).toMatchObject({
        version: '1.0.0',
        sha256: sha,
        source: 'github',
      });
      const feed = readAppcast(built, warn);
      expect(feed?.tag).toBe('v1.0.0');
      expect(Buffer.compare(feed!.bytes, feedOf('1.0.0'))).toBe(0);
    }
    expect(none).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    const listings = github.mock.calls.filter(([url]) => url.includes('api.github.com'));
    expect(listings).toHaveLength(1);
  });

  it('never writes the token into the file', async () => {
    const built = await lookup({ ...env, GITHUB_TOKEN: 'secret-token' }, movingGitHub());
    expect(readFileSync(built.RELEASE_SELECTION_FILE!, 'utf8')).not.toContain('secret-token');
  });

  it('gives the changelog reader the selected release without another listing', async () => {
    const built = await lookup(env, movingGitHub());
    const fetchImpl = vi.fn<ReleaseFetch>();
    const warn = vi.fn();
    await expect(loadChangelog(built, fetchImpl, warn)).resolves.toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[changelog]'));
  });

  it('makes no request and leaves no earlier file without a usable GITHUB_REPO', async () => {
    for (const GITHUB_REPO of [undefined, '', 'o/..']) {
      const RELEASE_SELECTION_FILE = selectionFile();
      writeFileSync(RELEASE_SELECTION_FILE, '{}');
      const fetchImpl = vi.fn<ReleaseFetch>();
      await writeSelection(
        { GITHUB_REPO, RELEASE_STRICT: '1', RELEASE_SELECTION_FILE },
        { fetchImpl, log: () => {} },
      );
      expect(fetchImpl).not.toHaveBeenCalled();
      expect(existsSync(RELEASE_SELECTION_FILE)).toBe(false);
    }
  });
});

describe('checksum asset', () => {
  const withoutChecksum = () => ({
    ...release('1.0.0'),
    assets: release('1.0.0').assets.filter((asset) => !asset.name.endsWith('.sha256')),
  });

  // L0 (2026-12-18): the newest release must have its checksum, so this is an error of the lookup,
  // not a `null` checksum (was: `record.selection.checksum` was `null` and the SHA line was hidden).
  it('is an error of the lookup when the release has no checksum asset', async () => {
    const built = await lookup(env, async () => Response.json([withoutChecksum()]));
    const record = JSON.parse(readFileSync(built.RELEASE_SELECTION_FILE!, 'utf8'));
    expect(record.selection).toBeUndefined();
    expect(record.error).toMatch(/v1\.0\.0.*has no \.dmg\.sha256 asset/);
    await expect(lookup(strict, async () => Response.json([withoutChecksum()]))).rejects.toThrow(
      /v1\.0\.0.*has no \.dmg\.sha256 asset/,
    );
  });
});

describe('failed lookup', () => {
  const failing: [string, ReleaseFetch][] = [
    ['the listing', down],
    [
      'the checksum download',
      async (url) => {
        if (url.endsWith('/Lintel.dmg.sha256')) throw new Error('network down');
        return Response.json([release('1.0.0')]);
      },
    ],
    [
      'the feed download',
      async (url) => {
        if (url.endsWith('/appcast.xml')) throw new Error('network down');
        if (url.endsWith('/Lintel.dmg.sha256')) return new Response(`${sha}  Lintel.dmg\n`);
        return Response.json([release('1.0.0')]);
      },
    ],
  ];

  it.each(failing)('stops a strict build when %s fails', async (_what, fetchImpl) => {
    await expect(lookup(strict, fetchImpl)).rejects.toThrow('request-failed (Error)');
  });

  it('stops a strict build at the lookup on a release it cannot offer', async () => {
    const offGitHub = { ...release('1.0.0'), html_url: 'https://example.test/notes' };
    await expect(lookup(strict, async () => Response.json([offGitHub]))).rejects.toThrow(
      /release v1\.0\.0: html_url .* is not the page of v1\.0\.0 in o\/r/,
    );
  });

  it('without strict mode falls back to the snapshot and still fails the feed', async () => {
    const built = await lookup(env, down);
    const warn = vi.fn();
    expect(await loadRelease(built, warn)).toEqual(fromSnapshot(env));
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      '[release] request-failed (Error): using release.snapshot.json.',
    );
    expect(() => readAppcast(built, warn)).toThrow('request-failed (Error)');
  });

  it('keeps a feed failure to the feed', async () => {
    const feed = await lookup(env, failing[2]![1]);
    expect((await loadRelease(feed, vi.fn())).source).toBe('github');
    expect(() => readAppcast(feed, vi.fn())).toThrow('request-failed (Error)');
  });
});

describe('the feed matches the download the pages rendered', () => {
  const only = (version: string): ReleaseFetch => {
    return async (url) => {
      if (url.endsWith('/Lintel.dmg.sha256')) return new Response(`${sha}  Lintel.dmg\n`);
      if (url.endsWith('/appcast.xml')) return feedAt(url);
      return Response.json([release(version)]);
    };
  };
  /** The lookup of build A, then its pages. */
  const rendered = async (fetchImpl: ReleaseFetch = only('1.0.0')) => {
    const built = await lookup(env, fetchImpl);
    await loadRelease(built, () => {});
    return built;
  };
  /** Another build or `pnpm dev` writes the same file. */
  const replace = (built: Record<string, string | undefined>, version: string) =>
    writeSelection(built, { fetchImpl: only(version), log: () => {} });

  function expectRefused(built: Record<string, string | undefined>, reason: RegExp) {
    expect(() => readAppcast({ ...built, RELEASE_STRICT: '1' }, vi.fn())).toThrow(reason);
    const warn = vi.fn();
    expect(readAppcast(built, warn)).toBeUndefined();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(reason));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('/appcast.xml is not written'));
  }

  it('is refused when the file was replaced with a newer release after the render', async () => {
    const built = await rendered();
    expect(readAppcast(built)?.tag).toBe('v1.0.0');
    await replace(built, '2.0.0');
    expectRefused(built, /another release lookup/);
  });

  it('is refused for a file of the same repository and release from another lookup', async () => {
    const built = await rendered();
    await replace(built, '1.0.0');
    expectRefused(built, /another release lookup/);
  });

  it('is refused when some pages were rendered from another lookup', async () => {
    const built = await rendered();
    await replace(built, '2.0.0');
    await loadRelease(built, () => {});
    expectRefused(built, /another release lookup/);
  });

  it('is refused when pages were rendered before the file existed', async () => {
    const built = { ...env, RELEASE_SELECTION_FILE: selectionFile() };
    await loadRelease(built, () => {});
    await replace(built, '2.0.0');
    await loadRelease(built, () => {});
    expectRefused(built, /another release lookup/);
  });

  it.each([
    [
      'the checksum download fails',
      (async (url) => {
        if (url.endsWith('/Lintel.dmg.sha256')) throw new Error('network down');
        if (url.endsWith('/appcast.xml')) return feedAt(url);
        return Response.json([release('1.0.0')]);
      }) as ReleaseFetch,
    ],
  ])('is refused when %s and the download is on the snapshot', async (_what, fetchImpl) => {
    const built = await rendered(fetchImpl);
    expectRefused(built, /committed snapshot/);
  });

  it('is refused, in both modes, when the release cannot be offered: the list itself is refused', async () => {
    const offGitHub = { ...release('1.0.0'), html_url: 'https://example.test/notes' };
    const built = await rendered(async () => Response.json([offGitHub]));
    expect(() => readAppcast(built, vi.fn())).toThrow(/html_url/);
    expect(() => readAppcast({ ...built, RELEASE_STRICT: '1' }, vi.fn())).toThrow(/html_url/);
  });

  it.each([
    ['version', 'tag_name', 'v1.0.1'],
    ['download URL', 'dmg', 'https://github.com/o/r/releases/download/v1.0.1/Lintel.dmg'],
  ])('is refused when the pages show another %s', async (_what, field, value) => {
    const built = await rendered();
    const record = JSON.parse(readFileSync(built.RELEASE_SELECTION_FILE!, 'utf8'));
    if (field === 'dmg') record.selection.dmg.browser_download_url = value;
    else record.selection.release.tag_name = value;
    writeFileSync(built.RELEASE_SELECTION_FILE!, JSON.stringify(record));
    expectRefused(built, /the pages offer 1\.0\.0/);
  });

  it('is refused when no build rendered the download, and `next dev` does not count', async () => {
    const built = await lookup(env, only('1.0.0'));
    await loadRelease({ ...built, NODE_ENV: 'development' }, () => {});
    expectRefused(built, /recorded no rendered release/);
  });

  it('has nothing to refuse when no release has a DMG', async () => {
    const built = await rendered(async () => Response.json([]));
    const warn = vi.fn();
    expect(readAppcast({ ...built, RELEASE_STRICT: '1' }, warn)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('secrets and request errors', () => {
  // Synthetic. The newline makes Node quote the whole header value in its exception.
  const token = 'ghp_SYNTHETIC0000\nSECRETTAIL1111';
  const parts = ['SYNTHETIC0000', 'SECRETTAIL1111'];
  const expectNoToken = (text: string) => {
    for (const part of parts) expect(text).not.toContain(part);
  };
  it.each([
    ['a newline', token],
    ['a space', 'ghp_SYNTHETIC0000 SECRETTAIL1111'],
    ['a control character', 'ghp_SYNTHETIC0000\u0001SECRETTAIL1111'],
    ['a non-ASCII character', 'ghp_SYNTHETIC0000€SECRETTAIL1111'],
    ['an absurd length', `ghp_SYNTHETIC0000${'x'.repeat(5000)}SECRETTAIL1111`],
  ])('refuses a token with %s before any request, without echoing it', async (_what, bad) => {
    const fetchImpl = vi.fn<ReleaseFetch>();
    const output: string[] = [];
    const log = (message: string) => output.push(message);
    const built = { ...env, GITHUB_TOKEN: bad, RELEASE_SELECTION_FILE: selectionFile() };
    await writeSelection(built, { fetchImpl, log });
    await loadRelease(built, log);
    expect(() => readAppcast(built, log)).toThrow('bad-token');
    const thrown = await writeSelection(
      { ...built, RELEASE_STRICT: '1' },
      { fetchImpl, log },
    ).catch((error: Error) => error);
    expect(thrown).toMatchObject({ message: expect.stringContaining('bad-token') });
    expectNoToken(inspect(thrown, { depth: 5 }));
    await writeSelection(built, { fetchImpl, log });
    expectNoToken(output.join('\n'));
    expectNoToken(readFileSync(built.RELEASE_SELECTION_FILE, 'utf8'));
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('uses a token with surrounding white space, as a secret pasted with a newline has', async () => {
    const fetchImpl = vi.fn<ReleaseFetch>(async () => Response.json([]));
    await lookup({ ...env, GITHUB_TOKEN: ' ghp_padded\n' }, fetchImpl);
    expect(fetchImpl.mock.calls[0]?.[1]?.headers?.authorization).toBe('Bearer ghp_padded');
  });

  it.each(['', '1'])(
    'keeps the token out of the script output and file (RELEASE_STRICT=%j)',
    async (mode) => {
      const mock = `globalThis.fetch = async (url, init) => { new Request(url, init); return Response.json([]); };`;
      const RELEASE_SELECTION_FILE = selectionFile();
      const result = await promisify(execFile)(
        'node',
        [
          '--import',
          `data:text/javascript,${encodeURIComponent(mock)}`,
          'scripts/lookup-release.mjs',
        ],
        {
          env: {
            ...process.env,
            ...env,
            GITHUB_TOKEN: token,
            RELEASE_STRICT: mode,
            RELEASE_SELECTION_FILE,
          },
        },
      ).then(
        ({ stdout, stderr }) => ({ code: 0, stdout, stderr }),
        (error: { code: number; stdout: string; stderr: string }) => error,
      );
      expect(result.code).toBe(mode ? 1 : 0);
      expect(result.stdout + result.stderr).toContain('bad-token');
      expectNoToken(result.stdout + result.stderr);
      if (!mode) expectNoToken(readFileSync(RELEASE_SELECTION_FILE, 'utf8'));
    },
  );

  const quoting = () =>
    Object.assign(new TypeError(`bad header Bearer ${parts.join(' ')}`), {
      cause: Object.assign(new Error(parts.join(' ')), { code: 'ECONNRESET' }),
    });
  const answers: ReleaseFetch = async (url) =>
    url.endsWith('/Lintel.dmg.sha256')
      ? new Response(`${sha}  Lintel.dmg\n`)
      : Response.json([release('1.0.0')]);
  const throwingAt = (target: string): ReleaseFetch => {
    return async (url) => {
      if (url.includes(target)) throw quoting();
      return answers(url);
    };
  };
  it.each([
    ['the listing', throwingAt('api.github.com')],
    ['the checksum download', throwingAt('/Lintel.dmg.sha256')],
    ['the feed download', throwingAt('/appcast.xml')],
    ['the listing body', (async () => new Response(`<${parts[0]}`)) as ReleaseFetch],
  ])('never passes on the exception text of %s', async (_what, fetchImpl) => {
    const output: string[] = [];
    const built = { ...env, RELEASE_SELECTION_FILE: selectionFile() };
    await writeSelection(built, { fetchImpl, log: (message) => output.push(message) });
    const thrown = await writeSelection(
      { ...built, RELEASE_STRICT: '1' },
      { fetchImpl, log: () => {} },
    ).catch((error: Error) => error);
    await writeSelection(built, { fetchImpl, log: () => {} });
    expect(thrown).toMatchObject({ message: expect.stringMatching(/^request-failed \(/) });
    expectNoToken(inspect(thrown, { depth: 5 }));
    expectNoToken(output.join('\n'));
    expectNoToken(readFileSync(built.RELEASE_SELECTION_FILE, 'utf8'));
  });

  it('keeps the system error code of a failed request', async () => {
    await expect(lookup(strict, throwingAt('api.github.com'))).rejects.toThrow(
      'request-failed (TypeError, ECONNRESET)',
    );
  });
});

describe('missing or invalid selection file', () => {
  const missing = () => ({ ...env, RELEASE_SELECTION_FILE: selectionFile() });
  const broken: [string, () => Promise<Record<string, string | undefined>>][] = [
    ['is absent', async () => missing()],
    [
      'is not JSON',
      async () => {
        const built = missing();
        writeFileSync(built.RELEASE_SELECTION_FILE, '{"repo":');
        return built;
      },
    ],
    [
      'belongs to another repository',
      async () => ({ ...(await lookup(env, movingGitHub())), GITHUB_REPO: 'o/other' }),
    ],
    ...(
      [
        ['holds only the repository', () => ({ repo: 'o/r' })],
        ['is not an object', () => null],
        ['has no build id', (r) => ({ ...r, buildId: undefined })],
        ['has neither a selection nor an error', (r) => ({ ...r, selection: undefined })],
        ['has both a selection and an error', (r) => ({ ...r, error: 'request-failed (Error)' })],
        ['has no release', (r) => void (r.selection.release = undefined)],
        ['has release assets that are no list', (r) => void (r.selection.release.assets = {})],
        ['has a DMG size that is no number', (r) => void (r.selection.dmg.size = '1024')],
        ['has no notes URL', (r) => void delete r.selection.release.html_url],
        ['has an empty checksum entry', (r) => void (r.selection.checksum = {})],
        ['has no feed entry', (r) => void delete r.selection.feed],
        ['has no feed tag', (r) => void delete r.selection.feed.tag],
        [
          'has an empty feed',
          (r) => void Object.assign(r.selection.feed, { bytes: '', size: 0, sha256: emptySha }),
        ],
        [
          'has feed text that decodes to no bytes',
          (r) => void Object.assign(r.selection.feed, { bytes: '!!', size: 0, sha256: emptySha }),
        ],
        ['has a feed of another size', (r) => void r.selection.feed.size++],
        [
          'has other feed bytes of the same size',
          (r) =>
            void (r.selection.feed.bytes = Buffer.alloc(feedOf('1.0.0').length).toString('base64')),
        ],
      ] as [string, (record: ReturnType<typeof JSON.parse>) => unknown][]
    ).map(
      ([what, change]) =>
        [
          what,
          async () => {
            const built = await lookup(env, movingGitHub());
            const record = JSON.parse(readFileSync(built.RELEASE_SELECTION_FILE!, 'utf8'));
            const changed = change(record);
            writeFileSync(
              built.RELEASE_SELECTION_FILE!,
              JSON.stringify(changed === undefined ? record : changed),
            );
            return built;
          },
        ] as (typeof broken)[number],
    ),
  ];

  it.each(broken)('fails a strict build when the file %s', async (_what, make) => {
    const built = { ...(await make()), RELEASE_STRICT: '1' };
    await expect(loadRelease(built, vi.fn())).rejects.toThrow(/selection\.json.*lookup-release/);
    expect(() => readAppcast(built, vi.fn())).toThrow(/selection\.json.*lookup-release/);
  });

  it.each(broken)('is no release data without strict mode when the file %s', async (_w, make) => {
    const built = await make();
    const warn = vi.fn();
    expect(await loadRelease(built, warn)).toEqual(fromSnapshot(built));
    expect(readAppcast(built, warn)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(2);
    for (const [message] of warn.mock.calls) expect(message).toContain('lookup-release');
  });
});

describe('build scripts', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));

  it('look the release up before Next reads it', () => {
    expect(scripts.build).toBe(
      'node scripts/lookup-release.mjs && next build && node scripts/postbuild.mjs',
    );
    expect(scripts.dev).toBe('node scripts/lookup-release.mjs --dev && next dev');
  });

  it.each([
    ['.env.local reaches a build', { '.env.local': 'o/local' }, [], 'o/local'],
    [
      '.env.production wins in a build',
      { '.env.production': 'o/prod', '.env.development': 'o/dev' },
      [],
      'o/prod',
    ],
    [
      '.env.development wins in dev',
      { '.env.production': 'o/prod', '.env.development': 'o/dev' },
      ['--dev'],
      'o/dev',
    ],
  ])('load env files as Next does: %s', async (_what, files, args, repo) => {
    const project = dirname(selectionFile());
    for (const [name, value] of Object.entries(files))
      writeFileSync(join(project, name), `GITHUB_REPO=${value}\n`);
    const mock = `globalThis.fetch = async () => Response.json([]);`;
    const file = join(project, 'selection.json');
    const built: Record<string, string | undefined> = {
      ...process.env,
      RELEASE_SELECTION_FILE: file,
    };
    // Vitest sets NODE_ENV=test, under which Next reads other files.
    for (const name of ['GITHUB_REPO', 'NODE_ENV', 'RELEASE_STRICT']) delete built[name];
    await promisify(execFile)(
      'node',
      [
        '--import',
        `data:text/javascript,${encodeURIComponent(mock)}`,
        resolve('scripts/lookup-release.mjs'),
        ...args,
      ],
      { cwd: project, env: built as NodeJS.ProcessEnv },
    );
    expect(JSON.parse(readFileSync(file, 'utf8')).repo).toBe(repo);
  });

  it('exit non-zero with the reason when a strict lookup fails', async () => {
    const mock = `globalThis.fetch = async () => new Response('no', { status: 503 });`;
    const run = promisify(execFile)(
      'node',
      [
        '--import',
        `data:text/javascript,${encodeURIComponent(mock)}`,
        'scripts/lookup-release.mjs',
      ],
      { env: { ...process.env, ...strict, RELEASE_SELECTION_FILE: selectionFile() } },
    );
    await expect(run).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(/^\[release\] .*503.*RELEASE_STRICT/),
    });
  });
});
