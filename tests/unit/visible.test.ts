import { afterEach, describe, expect, it, vi } from 'vitest';
import { pageShown, watch, watchPage } from '@/lib/visible';
import { fakeObservers, fakePage } from './fakes';

const element = {} as Element;

describe('watch', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reports entering and leaving until it is stopped', () => {
    const observers = fakeObservers();
    const seen: boolean[] = [];
    const stop = watch(element, (visible) => seen.push(visible));
    observers.show(element, true);
    observers.show(element, false);
    expect(seen).toEqual([true, false]);
    stop();
    expect(observers.watching(element)).toBe(0);
  });

  it('counts an element as visible from a quarter of it, unless told otherwise', () => {
    const observers = fakeObservers();
    watch(element, () => {});
    watch(element, () => {}, { rootMargin: '300px 0px' });
    expect(observers.all.map((o) => o.options)).toEqual([
      { threshold: 0.25 },
      { rootMargin: '300px 0px' },
    ]);
  });

  it('says nothing after it is stopped, also for entries that were already queued', () => {
    const observers = fakeObservers();
    const onChange = vi.fn();
    const stop = watch(element, onChange);
    stop();
    observers.all[0]?.callback([{ target: element, isIntersecting: true, intersectionRatio: 1 }]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('compares the ratio with the threshold, in both directions', () => {
    const observers = fakeObservers();
    const seen: boolean[] = [];
    watch(element, (visible) => seen.push(visible));
    // The first report of an observer says `isIntersecting` for any part in view.
    for (const ratio of [0.01, 0.25, 0.1, 0.9]) observers.show(element, true, ratio);
    observers.show(element, false);
    expect(seen).toEqual([false, true, false, true, false]);
  });

  it('counts any part without a threshold', () => {
    const observers = fakeObservers();
    const seen: boolean[] = [];
    watch(element, (visible) => seen.push(visible), { rootMargin: '300px 0px' });
    observers.show(element, true, 0.01);
    expect(seen).toEqual([true]);
  });

  it('never reports anything without IntersectionObserver, so the final state stays', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const onChange = vi.fn();
    expect(() => watch(element, onChange)()).not.toThrow();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('watchPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reports a hidden tab and a shown one until it is stopped', () => {
    const page = fakePage('on');
    const states: boolean[] = [];
    const stop = watchPage(() => states.push(pageShown()));
    page.setHidden(true);
    page.setHidden(false);
    stop();
    page.setHidden(true);
    expect(states).toEqual([false, true]);
  });
});
