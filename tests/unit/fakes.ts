import { vi } from 'vitest';
import type { Clock } from '@/lib/sequence';

/** A clock that only moves when the test says so. */
export function fakeClock() {
  let time = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  const clock: Clock = {
    now: () => time,
    set: (run, ms) => {
      timers.set(nextId, { at: time + ms, run });
      return nextId++;
    },
    clear: (id) => void timers.delete(id),
  };
  return {
    clock,
    scheduled: () => timers.size,
    advance(ms: number) {
      const end = time + ms;
      for (;;) {
        const [next] = [...timers]
          .filter(([, t]) => t.at <= end)
          .sort(([, a], [, b]) => a.at - b.at);
        if (!next) break;
        timers.delete(next[0]);
        time = next[1].at;
        next[1].run();
      }
      time = end;
    },
  };
}

/** Records every observer; `show` reports one element as entering or leaving the viewport. */
export function fakeObservers() {
  const all: FakeObserver[] = [];
  class FakeObserver {
    readonly elements = new Set<Element>();
    constructor(
      readonly callback: (
        entries: { target: Element; isIntersecting: boolean; intersectionRatio: number }[],
      ) => void,
      readonly options?: IntersectionObserverInit,
    ) {
      all.push(this);
    }
    observe(element: Element) {
      this.elements.add(element);
    }
    unobserve(element: Element) {
      this.elements.delete(element);
    }
    disconnect() {
      this.elements.clear();
    }
  }
  vi.stubGlobal('IntersectionObserver', FakeObserver);
  return {
    all,
    watching: (element: Element) => all.filter((o) => o.elements.has(element)).length,
    show(element: Element, isIntersecting: boolean, intersectionRatio = isIntersecting ? 1 : 0) {
      for (const observer of all)
        if (observer.elements.has(element))
          observer.callback([{ target: element, isIntersecting, intersectionRatio }]);
    },
  };
}

/** A document as the head script left it. `set` changes one thing and tells whoever listens. */
export function fakePage(motion: 'on' | 'paused' | 'off') {
  const documentEvents = new EventTarget();
  const systemEvents = new EventTarget();
  const dataset: Record<string, string> = { motion };
  const doc = {
    documentElement: { dataset },
    hidden: false,
    addEventListener: documentEvents.addEventListener.bind(documentEvents),
    removeEventListener: documentEvents.removeEventListener.bind(documentEvents),
  };
  const system = {
    matches: motion === 'off',
    addEventListener: systemEvents.addEventListener.bind(systemEvents),
    removeEventListener: systemEvents.removeEventListener.bind(systemEvents),
  };
  const colorEvents = new EventTarget();
  const colorListeners = new Set<EventListener>();
  const forced = {
    matches: false,
    addEventListener: (type: string, listener: EventListener) => {
      colorListeners.add(listener);
      colorEvents.addEventListener(type, listener);
    },
    removeEventListener: (type: string, listener: EventListener) => {
      colorListeners.delete(listener);
      colorEvents.removeEventListener(type, listener);
    },
  };
  const storage = new Map<string, string>(motion === 'paused' ? [['lintel-motion', 'paused']] : []);
  vi.stubGlobal('document', doc);
  const matchMedia = (query: string) => (query.includes('forced-colors') ? forced : system);
  vi.stubGlobal('window', { matchMedia });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
    removeItem: (key: string) => void storage.delete(key),
  });
  return {
    matchMedia,
    /** How many still listen for forced colours, to catch what was not taken down. */
    colorListeners: () => colorListeners.size,
    setForcedColors(matches: boolean) {
      forced.matches = matches;
      colorEvents.dispatchEvent(new Event('change'));
    },
    setHidden(hidden: boolean) {
      doc.hidden = hidden;
      documentEvents.dispatchEvent(new Event('visibilitychange'));
    },
    setReducedMotion(matches: boolean) {
      system.matches = matches;
      systemEvents.dispatchEvent(Object.assign(new Event('change'), { matches }));
    },
  };
}
