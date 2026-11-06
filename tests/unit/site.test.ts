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
