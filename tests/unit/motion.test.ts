import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentMotion, MOTION_KEY, subscribeMotion } from '@/lib/motion';

/** A page as the head script left it, and the system setting as it is now. */
function page({ motion, reduced, stored }: { motion?: string; reduced: boolean; stored?: string }) {
  const dataset: Record<string, string> = motion === undefined ? {} : { motion };
  vi.stubGlobal('document', { documentElement: { dataset } });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === MOTION_KEY ? (stored ?? null) : null),
  });
  vi.stubGlobal('window', {
    matchMedia: () => ({
      matches: reduced,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

/** The state after the first subscriber arrives, and how often it was told about a change. */
function subscribed() {
  const listener = vi.fn();
  const unsubscribe = subscribeMotion(listener);
  const result = { motion: currentMotion(), calls: listener.mock.calls.length };
  unsubscribe();
  return result;
}

describe('a system setting that changed before anything listened', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stops motion when less motion is now asked for', () => {
    page({ motion: 'on', reduced: true });
    expect(subscribed()).toEqual({ motion: 'off', calls: 1 });
  });

  it('starts motion again, or keeps the pause the visitor chose', () => {
    page({ motion: 'off', reduced: false });
    expect(subscribed()).toEqual({ motion: 'on', calls: 1 });
    page({ motion: 'off', reduced: false, stored: 'paused' });
    expect(subscribed()).toEqual({ motion: 'paused', calls: 1 });
  });

  it('changes nothing when the page already agrees', () => {
    page({ motion: 'paused', reduced: false });
    expect(subscribed()).toEqual({ motion: 'paused', calls: 0 });
    page({ motion: 'off', reduced: true });
    expect(subscribed()).toEqual({ motion: 'off', calls: 0 });
  });

  it('leaves a page without the attribute alone', () => {
    page({ reduced: false });
    expect(subscribed()).toEqual({ motion: 'off', calls: 0 });
  });
});
