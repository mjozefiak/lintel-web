import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Install } from '@/components/sections/Install';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { fromSnapshot, megabytes, parseChecksum } from '@/lib/release';
import { releasePages } from '../../scripts/lib/releases.mjs';
import { buildRelease } from './helpers/selection';

const sha = 'a'.repeat(64);

/** The URL GitHub gives a file of the release `tag` of `o/r`. */
const fileUrl = (tag: string, name: string) =>
  `https://github.com/o/r/releases/download/${tag}/${name}`;

function release(overrides: Record<string, unknown> = {}) {
  const tag = typeof overrides.tag_name === 'string' ? overrides.tag_name : 'v1.2.3';
  return {
    tag_name: tag,
    html_url: `https://github.com/o/r/releases/tag/${tag}`,
    draft: false,
    prerelease: false,
    published_at: '2026-12-01T10:00:00Z',
    assets: [
      {
        name: 'Lintel.dmg',
        size: 9_437_184,
        browser_download_url: fileUrl(tag, 'Lintel.dmg'),
        state: 'uploaded',
      },
      {
        name: 'Lintel.dmg.sha256',
        size: 90,
        browser_download_url: fileUrl(tag, 'Lintel.dmg.sha256'),
        state: 'uploaded',
      },
    ],
    ...overrides,
  };
}

function fakeFetch(map: Record<string, unknown | Error>) {
  return vi.fn(async (url: string) => {
    const hit = map[url];
    if (hit instanceof Error) throw hit;
    if (hit === undefined) return new Response('not found', { status: 404 });
    if (typeof hit === 'string') return new Response(hit);
    return new Response(JSON.stringify(hit));
  });
}

const api = 'https://api.github.com/repos/o/r/releases?per_page=100';
const shaUrl = fileUrl('v1.2.3', 'Lintel.dmg.sha256');
const env = { GITHUB_REPO: 'o/r' };

/** The selected release with the digest GitHub reports for its DMG. */
function withDigest(digest: string) {
  const base = release();
  return release({
    assets: base.assets.map((asset) =>
      asset.name === 'Lintel.dmg' ? { ...asset, digest } : asset,
    ),
  });
}

/** GitHub answers the checksum download with an error status. */
const checksumUnavailable = () =>
  vi.fn(async (url: string) =>
    url === shaUrl
      ? new Response('unavailable', { status: 503 })
      : new Response(JSON.stringify([release()])),
  );

describe('loadRelease', () => {
  it('reads version, notes URL, size and checksum from the latest stable release', async () => {
    const warn = vi.fn();
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [release()],
        [shaUrl]: `${sha}  Lintel.dmg\n`,
      }),
      warn,
    );
    expect(info).toMatchObject({
      repo: 'o/r',
      version: '1.2.3',
      prerelease: false,
      notesUrl: 'https://github.com/o/r/releases/tag/v1.2.3',
      dmgSizeBytes: 9_437_184,
      sha256: sha,
      source: 'github',
    });
    expect(info.dmgUrl).toBe('https://github.com/o/r/releases/download/v1.2.3/Lintel.dmg');
    expect(warn).not.toHaveBeenCalled();
  });

  it('matches assets by pattern, not by name', async () => {
    const odd = release({
      assets: [
        {
          name: 'Whatever-2.dmg',
          size: 1_048_576,
          browser_download_url: fileUrl('v1.2.3', 'Whatever-2.dmg'),
          state: 'uploaded',
        },
        {
          name: 'Whatever-2.dmg.sha256',
          size: 90,
          browser_download_url: fileUrl('v1.2.3', 'Whatever-2.dmg.sha256'),
          state: 'uploaded',
        },
      ],
    });
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [odd],
        [fileUrl('v1.2.3', 'Whatever-2.dmg.sha256')]: `${sha}  Whatever-2.dmg\n`,
      }),
      vi.fn(),
    );
    expect(info.dmgUrl).toBe(fileUrl('v1.2.3', 'Whatever-2.dmg'));
    expect(info.sha256).toBe(sha);
  });

  it('hides the checksum and warns when the checksum asset is missing', async () => {
    const warn = vi.fn();
    const noSum = release({
      assets: [
        {
          name: 'Lintel.dmg',
          size: 1_048_576,
          browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/Lintel.dmg',
          state: 'uploaded',
        },
      ],
    });
    const info = await buildRelease(env, fakeFetch({ [api]: [noSum] }), warn);
    expect(info.sha256).toBeNull();
    expect(info.source).toBe('github');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('does not trust a malformed checksum file', async () => {
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [release()],
        [shaUrl]: '<html>error</html>',
      }),
      vi.fn(),
    );
    expect(info.sha256).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['only white space', '  \n'],
    ['an HTML error page', '<html>error</html>'],
    ['a hex string that is too short', 'abc123  Lintel.dmg'],
  ])('fails a strict build when the uploaded checksum file is %s', async (_title, body) => {
    const fetchImpl = fakeFetch({ [api]: [release()], [shaUrl]: body });
    await expect(buildRelease({ ...env, RELEASE_STRICT: '1' }, fetchImpl, vi.fn())).rejects.toThrow(
      /bad-response.*\.dmg\.sha256 of v1\.2\.3 is not usable/,
    );
  });

  it.each([
    ['empty', ''],
    ['an HTML error page', '<html>error</html>'],
  ])(
    'still hides the SHA line and warns, without failing, when the checksum file is %s outside strict mode',
    async (_title, body) => {
      const warn = vi.fn();
      const info = await buildRelease(env, fakeFetch({ [api]: [release()], [shaUrl]: body }), warn);
      expect(info).toMatchObject({ source: 'github', sha256: null });
      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('hide the SHA line'));
    },
  );

  it('still accepts a release with no checksum asset in strict mode', async () => {
    const noSum = release({ assets: [release().assets[0]] });
    const info = await buildRelease(
      { ...env, RELEASE_STRICT: '1' },
      fakeFetch({ [api]: [noSum] }),
      vi.fn(),
    );
    expect(info).toMatchObject({ source: 'github', sha256: null });
  });

  it('fails a strict build when the checksum file answers with an HTTP error', async () => {
    await expect(
      buildRelease({ ...env, RELEASE_STRICT: '1' }, checksumUnavailable(), vi.fn()),
    ).rejects.toThrow(/http-status.*answered 503/);
  });

  it('falls back to the snapshot and warns when the checksum file answers with an HTTP error', async () => {
    const warn = vi.fn();
    const info = await buildRelease(env, checksumUnavailable(), warn);
    expect(info).toEqual(fromSnapshot(env));
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('answered 503'));
  });

  it('accepts a checksum that matches the DMG digest GitHub reports', async () => {
    const warn = vi.fn();
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [withDigest(`sha256:${sha}`)],
        [shaUrl]: `${sha}  Lintel.dmg\n`,
      }),
      warn,
    );
    expect(info).toMatchObject({ source: 'github', sha256: sha });
    expect(warn).not.toHaveBeenCalled();
  });

  it('fails a strict build when the checksum differs from the DMG digest', async () => {
    const fetchImpl = fakeFetch({
      [api]: [withDigest(`sha256:${'b'.repeat(64)}`)],
      [shaUrl]: `${sha}  Lintel.dmg\n`,
    });
    await expect(buildRelease({ ...env, RELEASE_STRICT: '1' }, fetchImpl, vi.fn())).rejects.toThrow(
      'does not match the DMG digest',
    );
  });

  it('hides the checksum and warns when it differs from the DMG digest', async () => {
    const warn = vi.fn();
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [withDigest(`sha256:${'b'.repeat(64)}`)],
        [shaUrl]: `${sha}  Lintel.dmg\n`,
      }),
      warn,
    );
    expect(info).toMatchObject({ source: 'github', version: '1.2.3', sha256: null });
    expect(warn).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('hide the SHA line'));
  });

  it('accepts a checksum when the listing has no digest to compare it with', async () => {
    const warn = vi.fn();
    const info = await buildRelease(
      env,
      fakeFetch({ [api]: [release()], [shaUrl]: `${sha}  Lintel.dmg\n` }),
      warn,
    );
    expect(info).toMatchObject({ source: 'github', sha256: sha });
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps the checksum null when the release has a digest but no checksum asset', async () => {
    const noSum = release({
      assets: [
        {
          name: 'Lintel.dmg',
          size: 1_048_576,
          browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/Lintel.dmg',
          state: 'uploaded',
          digest: `sha256:${sha}`,
        },
      ],
    });
    const warn = vi.fn();
    const spy = fakeFetch({ [api]: [noSum] });
    const info = await buildRelease(env, spy, warn);
    expect(info).toMatchObject({ source: 'github', sha256: null });
    expect(spy).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('falls back to the snapshot when the API fails', async () => {
    const warn = vi.fn();
    const info = await buildRelease(env, fakeFetch({ [api]: new Error('network down') }), warn);
    expect(info.source).toBe('snapshot');
    expect(info.repo).toBe('o/r');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('request-failed (Error)'));
  });

  it('falls back when GitHub answers with an error status', async () => {
    const info = await buildRelease(env, fakeFetch({}), vi.fn());
    expect(info.source).toBe('snapshot');
  });

  it('offers the newest published pre-release with the flag used for the Beta label', async () => {
    const beta = release({
      tag_name: 'v0.1.0-beta.1',
      html_url: 'https://github.com/o/r/releases/tag/v0.1.0-beta.1',
      prerelease: true,
      published_at: '2026-12-02T10:00:00Z',
    });
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [release(), beta],
        [fileUrl('v0.1.0-beta.1', 'Lintel.dmg.sha256')]: `${sha}  Lintel.dmg\n`,
      }),
      vi.fn(),
    );
    expect(info.source).toBe('github');
    expect(info).toMatchObject({
      version: '0.1.0-beta.1',
      prerelease: true,
      notesUrl: 'https://github.com/o/r/releases/tag/v0.1.0-beta.1',
    });
  });

  it('skips a draft even when it is the newest', async () => {
    const draft = release({ tag_name: 'v9.0.0', draft: true, published_at: null });
    const info = await buildRelease(
      env,
      fakeFetch({ [api]: [draft, release()], [shaUrl]: sha }),
      vi.fn(),
    );
    expect(info.version).toBe('1.2.3');
  });

  it('has a download button when every release is a pre-release', async () => {
    const only = release({ tag_name: 'v0.1.0-beta.2', prerelease: true });
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [only],
        [fileUrl('v0.1.0-beta.2', 'Lintel.dmg.sha256')]: `${sha}  Lintel.dmg\n`,
      }),
      vi.fn(),
    );
    expect(info.source).toBe('github');
    expect(info.dmgUrl).toBe(fileUrl('v0.1.0-beta.2', 'Lintel.dmg'));
  });

  it('prefers the newest release that has a .dmg when the newest has none', async () => {
    const noDmg = release({
      tag_name: 'v2.0.0',
      published_at: '2026-12-09T00:00:00Z',
      assets: [
        {
          name: 'notes.txt',
          size: 1,
          state: 'uploaded',
          browser_download_url: 'https://example.test/n',
        },
      ],
    });
    const info = await buildRelease(
      env,
      fakeFetch({ [api]: [noDmg, release()], [shaUrl]: `${sha}  Lintel.dmg\n` }),
      vi.fn(),
    );
    expect(info.version).toBe('1.2.3');
  });

  it('skips a newer release whose .dmg is not uploaded yet', async () => {
    const pending = release({
      tag_name: 'v2.0.0',
      published_at: '2026-12-09T00:00:00Z',
      assets: [
        {
          name: 'Lintel.dmg',
          size: 1,
          browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/pending.dmg',
          state: 'open',
        },
        {
          name: 'Lintel.dmg.sha256',
          size: 90,
          browser_download_url: 'https://example.test/pending.dmg.sha256',
          state: 'uploaded',
        },
      ],
    });
    const info = await buildRelease(
      env,
      fakeFetch({
        [api]: [pending, release()],
        'https://example.test/pending.dmg.sha256': `${'b'.repeat(64)}  Lintel.dmg\n`,
        [shaUrl]: `${sha}  Lintel.dmg\n`,
      }),
      vi.fn(),
    );
    expect(info).toMatchObject({
      version: '1.2.3',
      dmgUrl: 'https://github.com/o/r/releases/download/v1.2.3/Lintel.dmg',
      dmgSizeBytes: 9_437_184,
      sha256: sha,
      source: 'github',
    });
  });

  it('leaves sha256 null when the checksum asset is not uploaded', async () => {
    const warn = vi.fn();
    const openSum = release({
      assets: [
        {
          name: 'Lintel.dmg',
          size: 1_048_576,
          browser_download_url: 'https://github.com/o/r/releases/download/v1.2.3/Lintel.dmg',
          state: 'uploaded',
        },
        {
          name: 'Lintel.dmg.sha256',
          size: 90,
          browser_download_url: shaUrl,
          state: 'open',
        },
      ],
    });
    const spy = fakeFetch({
      [api]: [openSum],
      [shaUrl]: `${sha}  Lintel.dmg\n`,
    });
    const info = await buildRelease(env, spy, warn);
    expect(info).toMatchObject({ source: 'github', sha256: null });
    // The unfinished checksum is never downloaded.
    expect(spy).toHaveBeenCalledOnce();
    expect(warn).toHaveBeenCalledOnce();
  });

  it('falls back to the snapshot when no release has a .dmg or none exists', async () => {
    for (const list of [[], [release({ draft: true })]]) {
      const info = await buildRelease(env, fakeFetch({ [api]: list }), vi.fn());
      expect(info.source).toBe('snapshot');
    }
  });

  it('uses the snapshot without any request when no repository is configured', async () => {
    const fetchSpy = vi.fn();
    const warn = vi.fn();
    const info = await buildRelease({}, fetchSpy, warn);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(info).toEqual(fromSnapshot({}));
    expect(warn).toHaveBeenCalledOnce();
  });

  it('sends the token only as an Authorization header', async () => {
    const spy = fakeFetch({ [api]: [release()] });
    await buildRelease({ ...env, GITHUB_TOKEN: 'secret-token' }, spy, vi.fn());
    const call = spy.mock.calls[0] as unknown as [string, { headers: Record<string, string> }];
    expect(call[0]).not.toContain('secret-token');
    expect(call[1].headers.authorization).toBe('Bearer secret-token');
  });
});

describe('strict mode (RELEASE_STRICT=1)', () => {
  const strict = { ...env, RELEASE_STRICT: '1' };

  it('throws on an API, network or format error instead of using the snapshot', async () => {
    await expect(buildRelease(strict, fakeFetch({}), vi.fn())).rejects.toThrow(/404|answered/);
    await expect(
      buildRelease(strict, fakeFetch({ [api]: new Error('network down') }), vi.fn()),
    ).rejects.toThrow(/request-failed/);
    await expect(
      buildRelease(strict, fakeFetch({ [api]: { not: 'an array' } }), vi.fn()),
    ).rejects.toThrow(/not an array/);
  });

  it('throws when the selected release has no html_url', async () => {
    const fetchImpl = fakeFetch({ [api]: [release({ html_url: undefined })] });
    await expect(buildRelease(strict, fetchImpl, vi.fn())).rejects.toThrow(
      'release v1.2.3: html_url missing is not the page of v1.2.3 in o/r',
    );
  });

  it('keeps the snapshot when no published release has a .dmg yet', async () => {
    for (const list of [[], [release({ draft: true })]]) {
      const info = await buildRelease(strict, fakeFetch({ [api]: list }), vi.fn());
      expect(info.source).toBe('snapshot');
    }
  });

  it('still reads a real release, and non-strict mode is unchanged', async () => {
    const info = await buildRelease(
      strict,
      fakeFetch({ [api]: [release()], [shaUrl]: `${sha}  Lintel.dmg\n` }),
      vi.fn(),
    );
    expect(info.source).toBe('github');
    const lax = await buildRelease(env, fakeFetch({}), vi.fn());
    expect(lax.source).toBe('snapshot');
  });
});

describe('the snapshot fallback shows no SHA line (BC §2)', () => {
  it.each([
    ['GITHUB_REPO unset', async () => buildRelease({}, fakeFetch({}), vi.fn())],
    [
      'no release has a DMG',
      async () => buildRelease(env, fakeFetch({ [api]: [release({ draft: true })] }), vi.fn()),
    ],
    [
      'the checksum download answers 503',
      async () => buildRelease(env, checksumUnavailable(), vi.fn()),
    ],
  ])('%s', async (_title, load) => {
    const info = await load();
    expect(info.source).toBe('snapshot');
    expect(info.sha256).toBeNull();
    for (const messages of [en, pl]) {
      const html = renderToStaticMarkup(
        createElement(Install, { messages, release: info, notarized: true }),
      );
      expect(html).not.toContain('class="sha"');
      expect(html).not.toMatch(/[0-9a-f]{64}/);
    }
  });
});

describe('install release label', () => {
  it.each([
    ['EN', en],
    ['PL', pl],
  ] as const)('renders the release notes link and labels only betas in %s', (_locale, messages) => {
    const notesUrl = 'https://github.com/o/r/releases/tag/v1.2.3';
    const render = (prerelease: boolean) =>
      renderToStaticMarkup(
        createElement(Install, {
          messages,
          release: { ...fromSnapshot(), version: '1.2.3', notesUrl, prerelease },
          notarized: true,
        }),
      );
    const beta = render(true);
    const stable = render(false);
    const notesLink = `<a href="${notesUrl}" rel="noopener">1.2.3</a>`;
    expect(beta).toContain(`${messages.install.download} · Beta`);
    expect(beta).toContain(`${notesLink} · Beta`);
    expect(stable).toContain(notesLink);
    expect(stable).not.toContain('Beta');
  });
});

describe('hardening', () => {
  it.each([
    ['notes URL over HTTP', 'html_url', 'http://github.com/o/r/releases/tag/v1.2.3'],
    ['notes URL off GitHub', 'html_url', 'https://github.com.example.test/notes'],
    ['DMG URL over HTTP', 'browser_download_url', 'http://github.com/o/r/Lintel.dmg'],
    ['DMG URL off GitHub', 'browser_download_url', 'https://github.com.example.test/Lintel.dmg'],
  ])('treats a %s as a format error in strict and fallback modes', async (_title, field, url) => {
    const original = release();
    const candidate =
      field === 'html_url'
        ? release({ html_url: url })
        : release({
            assets: original.assets.map((asset) =>
              asset.name.endsWith('.dmg') ? { ...asset, browser_download_url: url } : asset,
            ),
          });
    const fetchImpl = fakeFetch({ [api]: [candidate] });
    const error = field === 'html_url' ? 'html_url' : 'browser_download_url';
    await expect(buildRelease({ ...env, RELEASE_STRICT: '1' }, fetchImpl, vi.fn())).rejects.toThrow(
      `release v1.2.3: ${field === 'html_url' ? '' : 'assets ("Lintel.dmg") '}${error}`,
    );
    const warn = vi.fn();
    await expect(buildRelease(env, fetchImpl, warn)).resolves.toEqual(fromSnapshot(env));
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(error));
  });

  it('never requests a cross-origin next page from the releases Link header', async () => {
    const fetchImpl = vi.fn(async (url: string) =>
      url === api
        ? Response.json([release()], {
            headers: { link: '<https://other.example.test/releases?page=2>; rel="next"' },
          })
        : Response.json([]),
    );
    const pages = await Array.fromAsync(
      releasePages({ repo: 'o/r', token: 'test-token', fetchImpl }),
    );
    expect(pages).toEqual([[release()]]);
    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([api]);
  });

  it('rejects a repository value that is not owner/name, without any request', async () => {
    for (const bad of [
      'o',
      'o/r/extra',
      '../x',
      'o/..',
      './x',
      'o/.',
      'o/r?x=1',
      'o/r#frag',
      'o r/x',
    ]) {
      const fetchSpy = vi.fn();
      const warn = vi.fn();
      const info = await buildRelease({ GITHUB_REPO: bad }, fetchSpy, warn);
      expect(fetchSpy, bad).not.toHaveBeenCalled();
      expect(info.source).toBe('snapshot');
      expect(info.repo, `${bad} must not reach links`).toBe(fromSnapshot({}).repo);
      expect(warn).toHaveBeenCalledOnce();
    }
  });

  it('never sends the token to the asset download', async () => {
    const spy = fakeFetch({
      [api]: [release()],
      [shaUrl]: `${sha}  Lintel.dmg\n`,
    });
    await buildRelease({ ...env, GITHUB_TOKEN: 'secret-token' }, spy, vi.fn());
    const calls = spy.mock.calls as unknown as Array<[string, { headers: Record<string, string> }]>;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[1].headers.authorization).toBe('Bearer secret-token');
    expect(calls[1]?.[1].headers.authorization).toBeUndefined();
  });

  it('gives every request a timeout so a hung GitHub cannot stall the build', async () => {
    const spy = fakeFetch({
      [api]: [release()],
      [shaUrl]: `${sha}  Lintel.dmg\n`,
    });
    await buildRelease(env, spy, vi.fn());
    const calls = spy.mock.calls as unknown as Array<[string, { signal?: AbortSignal }]>;
    for (const call of calls) expect(call[1].signal).toBeInstanceOf(AbortSignal);
  });
});

// One parser reads the `.dmg.sha256` file for the lookup and for the install section (BC §2): the
// SHA-256 of the DMG by its exact name, exactly one entry for that name, every line readable.
describe('the checksum file of the DMG', () => {
  const A = 'a'.repeat(64);
  const B = 'b'.repeat(64);
  const name = 'Lintel.dmg';
  const cases: [string, string, string | null][] = [
    ['one entry', `${A}  Lintel.dmg\n`, A],
    ['one entry, no newline at the end', `${A}  Lintel.dmg`, A],
    ['CRLF line ends', `${A}  Lintel.dmg\r\n`, A],
    ['binary mode marker', `${A} *Lintel.dmg\n`, A],
    ['upper case hex', `${A.toUpperCase()}  Lintel.dmg\n`, A],
    ['blank lines around the entry', `\n\n${A}  Lintel.dmg\n\n`, A],
    ['an entry for another file before the right one', `${B}  Other.zip\n${A}  Lintel.dmg\n`, A],
    ['an entry for another file after the right one', `${A}  Lintel.dmg\n${B}  Other.zip\n`, A],
    ['empty file', '', null],
    ['white space only', ' \n\t\n', null],
    ['HTML', '<html>error</html>', null],
    ['no entry for the DMG', `${A}  Other.dmg\n`, null],
    ['a bare hash without a name', `${A}\n`, null],
    ['two entries for the DMG, different hashes', `${A}  Lintel.dmg\n${B}  Lintel.dmg\n`, null],
    ['two entries for the DMG, the same hash', `${A}  Lintel.dmg\n${A}  Lintel.dmg\n`, null],
    ['63 hex characters', `${A.slice(1)}  Lintel.dmg\n`, null],
    ['65 hex characters', `${A}a  Lintel.dmg\n`, null],
    ['a non-hex character', `${A.slice(1)}g  Lintel.dmg\n`, null],
    ['one space between hash and name', `${A} Lintel.dmg\n`, null],
    ['a tab between hash and name', `${A}\tLintel.dmg\n`, null],
    ['a different case of the name', `${A}  lintel.dmg\n`, null],
    ['a path in front of the name', `${A}  ./Lintel.dmg\n`, null],
    ['a trailing space in the name', `${A}  Lintel.dmg \n`, null],
    ['a good entry and then a line nobody can read', `${A}  Lintel.dmg\ngarbage\n`, null],
    ['an unreadable line and then a good entry', `garbage\n${A}  Lintel.dmg\n`, null],
  ];

  it.each(cases)('parses %s', (_title, text, expected) => {
    expect(parseChecksum(text, name)).toBe(expected);
  });

  // `Response.text()` drops a byte order mark, so only a direct call can still meet one.
  it('does not read past a byte order mark', () => {
    expect(parseChecksum(`\uFEFF${A}  Lintel.dmg\n`, name)).toBeNull();
  });

  it('takes the name of the DMG asset, whatever it is', () => {
    expect(parseChecksum(`${A}  Lintel-1.0.dmg\n`, 'Lintel-1.0.dmg')).toBe(A);
    expect(parseChecksum(`${A}  Lintel-1.0.dmg\n`, 'Lintel.dmg')).toBeNull();
  });

  // Without a digest from GitHub the checksum file is the only source of the SHA line.
  const failing = cases.filter(([, , expected]) => expected === null);
  describe.each([
    ['without a DMG digest', undefined],
    ['with a DMG digest equal to the first hash', `sha256:${A}`],
  ])('a strict build %s', (_title, digest) => {
    const listing = () => [digest ? withDigest(digest) : release()];
    const strict = { ...env, RELEASE_STRICT: '1' };

    it.each(failing)('stops on %s', async (_t, text) => {
      await expect(
        buildRelease(strict, fakeFetch({ [api]: listing(), [shaUrl]: text }), vi.fn()),
      ).rejects.toThrow(/\.dmg\.sha256 of v1\.2\.3/);
    });

    it('shows the hash of the DMG, not of the file before it', async () => {
      const info = await buildRelease(
        strict,
        fakeFetch({ [api]: listing(), [shaUrl]: `${B}  Other.zip\n${A}  Lintel.dmg\n` }),
        vi.fn(),
      );
      expect(info.sha256).toBe(A);
    });
  });

  it.each(failing)('a build that is not strict hides the SHA line on %s', async (_t, text) => {
    const warn = vi.fn();
    const info = await buildRelease(env, fakeFetch({ [api]: [release()], [shaUrl]: text }), warn);
    expect(info.source).toBe('github');
    expect(info.sha256).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('.dmg.sha256'));
  });

  it('lets a strict build go on when there is no checksum file at all', async () => {
    const strict = { ...env, RELEASE_STRICT: '1' };
    const noChecksum = release({
      assets: release().assets.filter((asset) => asset.name === 'Lintel.dmg'),
    });
    const info = await buildRelease(strict, fakeFetch({ [api]: [noChecksum] }), vi.fn());
    expect(info.sha256).toBeNull();
  });
});

describe('helpers', () => {
  it('rounds sizes to whole megabytes, never to zero', () => {
    expect(megabytes(8_388_608)).toBe(8);
    expect(megabytes(100)).toBe(1);
  });

  it('uses the verified beta for offline download data', () => {
    expect(fromSnapshot()).toEqual({
      repo: 'mjozefiak/lintel',
      version: '0.1.0-beta.1',
      publishedAt: '2026-11-23T06:02:21Z',
      dmgUrl: 'https://github.com/mjozefiak/lintel/releases/download/v0.1.0-beta.1/Lintel.dmg',
      dmgSizeBytes: 18_791_971,
      sha256: null,
      prerelease: true,
      notesUrl: 'https://github.com/mjozefiak/lintel/releases/tag/v0.1.0-beta.1',
      source: 'snapshot',
    });
  });
});
