import { describe, expect, it } from 'vitest';
import { isLive, robotsFor } from '@/lib/site';

describe('SITE_LIVE flag', () => {
  it('is not live by default', () => {
    expect(isLive({})).toBe(false);
    expect(robotsFor({})).toEqual({ index: false, follow: false });
  });

  it('is live only for the exact value 1', () => {
    expect(isLive({ SITE_LIVE: '1' })).toBe(true);
    expect(robotsFor({ SITE_LIVE: '1' })).toEqual({ index: true, follow: true });
    for (const value of ['0', 'true', 'yes', '']) {
      expect(isLive({ SITE_LIVE: value }), value).toBe(false);
    }
  });
});

describe('site URL', () => {
  it('defaults to the production origin and accepts only http(s) origins', async () => {
    const { siteUrl, DEFAULT_SITE_URL } = await import('@/lib/site');
    expect(siteUrl({})).toBe(DEFAULT_SITE_URL);
    expect(siteUrl({ SITE_URL: 'https://preview.example.dev/path/' })).toBe(
      'https://preview.example.dev',
    );
    for (const bad of ['javascript:alert(1)', 'not a url', 'ftp://x.test', '']) {
      expect(siteUrl({ SITE_URL: bad }), bad).toBe(DEFAULT_SITE_URL);
    }
  });
});
