import { describe, expect, it, vi } from 'vitest';
import { changelog as en } from '@/content/en/changelog';
import {
  checkSummaries,
  missingSummaries,
  publishedVersions,
} from '@/scripts/lib/changelog-summaries.mjs';
import type { ReleaseFetch } from '@/scripts/lib/releases.mjs';

const release = (tag_name: string, published_at: string, draft = false) => ({
  tag_name,
  published_at,
  draft,
});
const written = [
  release('v0.1.0-beta.1', '2026-11-23T06:00:00Z'),
  release('v0.1.0-beta.2', '2026-12-10T14:00:00Z'),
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
        'No changelog summary: 0.2.0 in content/pl/changelog.ts',
    );
  });

  it('counts a language whose list is missing or empty', () => {
    expect(
      missingSummaries(['0.1.0-beta.2'], { en, pl: { summaries: { '0.1.0-beta.2': [] } } }),
    ).toEqual(['No changelog summary: 0.1.0-beta.2 in content/pl/changelog.ts']);
  });

  it('asks the configured app repository, and leaves out drafts and other tags', async () => {
    const fetchImpl = github([
      release('v9.0.0', '2027-02-01T00:00:00Z', true),
      release('nightly', '2027-01-01T00:00:00Z'),
      ...written,
    ]);
    await expect(publishedVersions({ GITHUB_REPO: 'o/r' }, fetchImpl)).resolves.toEqual([
      '0.1.0-beta.2',
      '0.1.0-beta.1',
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
