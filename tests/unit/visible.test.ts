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
