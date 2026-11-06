import { describe, expect, it, vi } from 'vitest';
import { fromSnapshot, loadRelease, megabytes, parseChecksum } from '@/lib/release';

const sha = 'a'.repeat(64);

function release(overrides: Record<string, unknown> = {}) {
  return {
    tag_name: 'v1.2.3',
    draft: false,
    prerelease: false,
    published_at: '2026-12-01T10:00:00Z',
    assets: [
      {
        name: 'Lintel.dmg',
        size: 9_437_184,
        browser_download_url: 'https://example.test/Lintel.dmg',
      },
      {
        name: 'Lintel.dmg.sha256',
        size: 90,
        browser_download_url: 'https://example.test/Lintel.dmg.sha256',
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

const api = 'https://api.github.com/repos/o/r/releases/latest';
const env = { GITHUB_REPO: 'o/r' };

describe('loadRelease', () => {
  it('reads version, size and checksum from the latest release', async () => {
    const warn = vi.fn();
    const info = await loadRelease(
      env,
      fakeFetch({
        [api]: release(),
        'https://example.test/Lintel.dmg.sha256': `${sha}  Lintel.dmg\n`,
      }),
      warn,
    );
    expect(info).toMatchObject({
      repo: 'o/r',
      version: '1.2.3',
      dmgSizeBytes: 9_437_184,
      sha256: sha,
      source: 'github',
    });
    expect(info.dmgUrl).toBe('https://example.test/Lintel.dmg');
    expect(warn).not.toHaveBeenCalled();
  });

  it('matches assets by pattern, not by name', async () => {
    const odd = release({
      assets: [
        {
          name: 'Whatever-2.dmg',
          size: 1_048_576,
          browser_download_url: 'https://example.test/x.dmg',
        },
        {
          name: 'Whatever-2.dmg.sha256',
          size: 90,
          browser_download_url: 'https://example.test/x.sha',
        },
      ],
    });
    const info = await loadRelease(
      env,
      fakeFetch({ [api]: odd, 'https://example.test/x.sha': `${sha} x.dmg` }),
      vi.fn(),
    );
    expect(info.dmgUrl).toBe('https://example.test/x.dmg');
    expect(info.sha256).toBe(sha);
  });

  it('hides the checksum and warns when the checksum asset is missing', async () => {
    const warn = vi.fn();
    const noSum = release({
      assets: [
        {
          name: 'Lintel.dmg',
          size: 1_048_576,
          browser_download_url: 'https://example.test/Lintel.dmg',
        },
      ],
    });
    const info = await loadRelease(env, fakeFetch({ [api]: noSum }), warn);
    expect(info.sha256).toBeNull();
    expect(info.source).toBe('github');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('does not trust a malformed checksum file', async () => {
    const info = await loadRelease(
      env,
      fakeFetch({
        [api]: release(),
        'https://example.test/Lintel.dmg.sha256': '<html>error</html>',
      }),
      vi.fn(),
    );
    expect(info.sha256).toBeNull();
  });

  it('falls back to the snapshot when the API fails', async () => {
    const warn = vi.fn();
    const info = await loadRelease(env, fakeFetch({ [api]: new Error('network down') }), warn);
    expect(info.source).toBe('snapshot');
    expect(info.repo).toBe('o/r');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('network down'));
  });

  it('falls back when GitHub answers with an error status', async () => {
    const info = await loadRelease(env, fakeFetch({}), vi.fn());
    expect(info.source).toBe('snapshot');
  });

  it('never publishes a draft or a prerelease', async () => {
    for (const bad of [{ draft: true }, { prerelease: true }]) {
      const info = await loadRelease(env, fakeFetch({ [api]: release(bad) }), vi.fn());
      expect(info.source, JSON.stringify(bad)).toBe('snapshot');
    }
  });

  it('uses the snapshot without any request when no repository is configured', async () => {
    const fetchSpy = vi.fn();
    const warn = vi.fn();
    const info = await loadRelease({}, fetchSpy, warn);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(info).toEqual(fromSnapshot({}));
    expect(warn).toHaveBeenCalledOnce();
  });

  it('sends the token only as an Authorization header', async () => {
    const spy = fakeFetch({ [api]: release() });
    await loadRelease({ ...env, GITHUB_TOKEN: 'secret-token' }, spy, vi.fn());
    const call = spy.mock.calls[0] as unknown as [string, { headers: Record<string, string> }];
    expect(call[0]).not.toContain('secret-token');
    expect(call[1].headers.authorization).toBe('Bearer secret-token');
  });
});

describe('hardening', () => {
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
      const info = await loadRelease({ GITHUB_REPO: bad }, fetchSpy, warn);
      expect(fetchSpy, bad).not.toHaveBeenCalled();
      expect(info.source).toBe('snapshot');
      expect(info.repo, `${bad} must not reach links`).toBe(fromSnapshot({}).repo);
      expect(warn).toHaveBeenCalledOnce();
    }
  });

  it('never sends the token to the asset download', async () => {
    const spy = fakeFetch({
      [api]: release(),
      'https://example.test/Lintel.dmg.sha256': `${sha} f`,
    });
    await loadRelease({ ...env, GITHUB_TOKEN: 'secret-token' }, spy, vi.fn());
    const calls = spy.mock.calls as unknown as Array<[string, { headers: Record<string, string> }]>;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[1].headers.authorization).toBe('Bearer secret-token');
    expect(calls[1]?.[1].headers.authorization).toBeUndefined();
  });

  it('gives every request a timeout so a hung GitHub cannot stall the build', async () => {
    const spy = fakeFetch({
      [api]: release(),
      'https://example.test/Lintel.dmg.sha256': `${sha} f`,
    });
    await loadRelease(env, spy, vi.fn());
    const calls = spy.mock.calls as unknown as Array<[string, { signal?: AbortSignal }]>;
    for (const call of calls) expect(call[1].signal).toBeInstanceOf(AbortSignal);
  });
});

describe('helpers', () => {
  it('parses shasum output only', () => {
    expect(parseChecksum(`${sha.toUpperCase()}  file`)).toBe(sha);
    expect(parseChecksum('nope')).toBeNull();
    expect(parseChecksum('')).toBeNull();
  });

  it('rounds sizes to whole megabytes, never to zero', () => {
    expect(megabytes(8_388_608)).toBe(8);
    expect(megabytes(100)).toBe(1);
  });

  it('marks the committed snapshot as placeholder data', async () => {
    const raw = (await import('../../release.snapshot.json')).default as { placeholder?: boolean };
    expect(raw.placeholder).toBe(true);
  });
});
