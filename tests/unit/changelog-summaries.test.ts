import { describe, expect, it, vi } from 'vitest';
import { changelog as en } from '@/content/en/changelog';
import {
  checkSummaries,
  missingSummaries,
  publishedVersions,
  wrongDays,
} from '@/scripts/lib/changelog-summaries.mjs';
import type { ReleaseFetch } from '@/scripts/lib/releases.mjs';

const release = (tag_name: string, published_at: string, draft = false) => ({
  tag_name,
  published_at,
  draft,
});
const written = [
  release('v0.1.0-beta.1', '2026-11-23T06:00:00Z'),
  release('v0.1.0-beta.2', '2026-12-13T16:52:09Z'),
];
const github = (releases: object[]) => vi.fn<ReleaseFetch>(async () => Response.json(releases));
const logger = () => ({ log: vi.fn(), error: vi.fn() });

describe('the changelog summaries check', () => {
  it('passes while every published release has a summary in both languages', async () => {
    const log = logger();
    await expect(checkSummaries({}, { fetchImpl: github(written), log })).resolves.toBe(true);
    expect(log.error).not.toHaveBeenCalled();
  });

  it('names each new release without one, by version and language', async () => {
    const log = logger();
    const releases = [...written, release('v0.2.0', '2027-01-05T10:00:00Z')];
    await expect(checkSummaries({}, { fetchImpl: github(releases), log })).resolves.toBe(false);
    expect(log.error).toHaveBeenCalledExactlyOnceWith(
      'No changelog summary: 0.2.0 in content/en/changelog.ts\n' +
        'No changelog summary: 0.2.0 in content/pl/changelog.ts\n' +
        'Changelog release day: 0.2.0 was published on 2027-01-05',
    );
  });

  it('counts a language whose list is missing or empty', () => {
    expect(
      missingSummaries(['0.1.0-beta.2'], { en, pl: { summaries: { '0.1.0-beta.2': [] } } }),
    ).toEqual(['No changelog summary: 0.1.0-beta.2 in content/pl/changelog.ts']);
  });

  it('names a release day that is not written or differs from GitHub', () => {
    const releases = [
      { version: '0.1.0-beta.2', day: '2026-12-13' },
      { version: '0.1.0-beta.1', day: '2026-11-22' },
      { version: '0.2.0', day: '2027-01-05' },
    ];
    expect(wrongDays(releases)).toEqual([
      'Changelog release day: 0.1.0-beta.1 was published on 2026-11-22',
      'Changelog release day: 0.2.0 was published on 2027-01-05',
    ]);
  });

  it('asks the configured app repository, and leaves out drafts and other tags', async () => {
    const fetchImpl = github([
      release('v9.0.0', '2027-02-01T00:00:00Z', true),
      release('nightly', '2027-01-01T00:00:00Z'),
      ...written,
    ]);
    await expect(publishedVersions({ GITHUB_REPO: 'o/r' }, fetchImpl)).resolves.toEqual([
      { version: '0.1.0-beta.2', day: '2026-12-13' },
      { version: '0.1.0-beta.1', day: '2026-11-23' },
    ]);
    expect(fetchImpl.mock.calls[0]![0]).toContain('/repos/o/r/releases');
  });

  it('does not pass when the list cannot be read, and prints no text of the failure', async () => {
    const log = logger();
    const fetchImpl = vi.fn<ReleaseFetch>(async () => {
      throw new TypeError('secret-token in a request');
    });
    await expect(checkSummaries({}, { fetchImpl, log })).resolves.toBe(false);
    expect(log.error).toHaveBeenCalledExactlyOnceWith(
      'Changelog summaries not checked: request-failed (TypeError)',
    );
  });
});
