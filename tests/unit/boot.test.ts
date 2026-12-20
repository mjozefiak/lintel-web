import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeObservers, fakePage } from './fakes';

type Boot = typeof import('@/components/islands/Boot');

/** Each test gets its own copy, because the order and the gate are module state. */
async function load(setting: 'on' | 'paused' | 'off' = 'on') {
  vi.resetModules();
  const page = fakePage(setting);
  const callbacks = new Map<number, () => void>();
  let nextId = 1;
  vi.stubGlobal('window', {
    matchMedia: page.matchMedia,
    requestIdleCallback: (run: () => void) => {
      callbacks.set(nextId, run);
      return nextId++;
    },
    cancelIdleCallback: (id: number) => void callbacks.delete(id),
  });
  const boot: Boot = await import('@/components/islands/Boot');
  const { chooseMotion } = await import('@/lib/motion');
  const idle = () => {
    const [next] = callbacks;
    if (!next) return;
    callbacks.delete(next[0]);
    next[1]();
  };
  return { boot, page, chooseMotion, idle, waiting: () => callbacks.size };
}

describe('the start order', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it('is Hum, the band, then the demos, one idle moment each, whatever registered first', async () => {
    const { boot, idle, waiting } = await load();
    const log: string[] = [];
    boot.startInOrder('demos', () => log.push('demo 1'));
    boot.startInOrder('band', () => log.push('band'));
    boot.startInOrder('demos', () => log.push('demo 2'));
    boot.startInOrder('hum', () => log.push('hum'));
    expect(waiting()).toBe(0);
    boot.openStart();
    for (const expected of ['hum', 'band', 'demo 1', 'demo 2']) {
      expect(waiting()).toBe(1);
      idle();
      expect(log.at(-1)).toBe(expected);
    }
    expect(waiting()).toBe(0);
  });

  it('starts a late part in the next idle moment', async () => {
    const { boot, idle, waiting } = await load();
    boot.openStart();
    expect(waiting()).toBe(0);
    const run = vi.fn();
    boot.startInOrder('demos', run);
    idle();
    expect(run).toHaveBeenCalledOnce();
  });

  it('forgets a part that left the page before its turn', async () => {
    const { boot, idle } = await load();
    const run = vi.fn();
    boot.startInOrder('hum', run)();
    boot.openStart();
    idle();
    expect(run).not.toHaveBeenCalled();
  });

  it('a part that fails does not hold up the ones after it', async () => {
    const { boot, idle } = await load();
    const run = vi.fn();
    boot.startInOrder('hum', () => {
      throw new Error('no Hum');
    });
    boot.startInOrder('band', run);
    boot.openStart();
    expect(idle).toThrow('no Hum');
    idle();
    expect(run).toHaveBeenCalledOnce();
  });
});

describe('the start order and motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  for (const setting of ['off', 'paused'] as const)
    it(`schedules nothing while motion is ${setting}`, async () => {
      const { boot, waiting } = await load(setting);
      boot.startInOrder('demos', () => {});
      boot.openStart();
      boot.startInOrder('hum', () => {});
      expect(waiting()).toBe(0);
      boot.closeStart();
    });

  it('starts what waits once motion is on, and cancels the idle moment when it goes off', async () => {
    const { boot, page, chooseMotion, idle, waiting } = await load('paused');
    const run = vi.fn();
    boot.startInOrder('demos', run);
    boot.openStart();
    chooseMotion('on');
    expect(waiting()).toBe(1);
    chooseMotion('paused');
    expect(waiting()).toBe(0);
    chooseMotion('on');
    page.setReducedMotion(true);
    expect(waiting()).toBe(0);
    page.setReducedMotion(false);
    idle();
    expect(run).toHaveBeenCalledOnce();
    boot.closeStart();
  });

  it('forced colours hold the start back', async () => {
    const { boot, page, waiting } = await load();
    page.setForcedColors(true);
    boot.startInOrder('demos', () => {});
    boot.openStart();
    expect(waiting()).toBe(0);
    page.setForcedColors(false);
    expect(waiting()).toBe(1);
    page.setForcedColors(true);
    expect(waiting()).toBe(0);
    boot.closeStart();
  });

  it('leaving the page cancels the idle moment and closes the gate for the next one', async () => {
    const { boot, page, chooseMotion, idle, waiting } = await load();
    const run = vi.fn();
    const withdraw = boot.startInOrder('demos', run);
    boot.openStart();
    expect(page.colorListeners()).toBe(1);
    boot.closeStart();
    expect(page.colorListeners()).toBe(0);
    expect(waiting()).toBe(0);
    chooseMotion('paused');
    chooseMotion('on');
    expect(waiting()).toBe(0);
    withdraw();
    // The next page waits for its own load, and then starts as usual.
    boot.startInOrder('demos', run);
    expect(waiting()).toBe(0);
    boot.openStart();
    idle();
    expect(run).toHaveBeenCalledOnce();
    boot.closeStart();
  });
});

describe('the reveal fallback', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function setUp(blocksBelow = 2) {
    const { boot, page } = await load();
    const blocks = Array.from({ length: blocksBelow }, () => {
      const attributes = new Set<string>();
      return {
        attributes,
        setAttribute: (name: string) => void attributes.add(name),
        removeAttribute: (name: string) => void attributes.delete(name),
        getBoundingClientRect: () => ({ top: 2000 }),
      };
    });
    Object.assign(window, { innerHeight: 800 });
    Object.assign(document, { querySelectorAll: () => blocks });
    vi.stubGlobal('CSS', { supports: () => false });
    return { boot, page, blocks };
  }

  it('hides only what the observer has taken, and shows everything when stopped', async () => {
    const { boot, blocks } = await setUp();
    const observers = fakeObservers();
    const stop = boot.revealOnScroll();
    for (const block of blocks) {
      expect(block.attributes.has('data-wait')).toBe(true);
      expect(observers.watching(block as unknown as Element)).toBe(1);
    }
    stop();
    for (const block of blocks) expect(block.attributes.size).toBe(0);
  });

  for (const failing of [1, 2])
    it(`leaves every block visible when observing block ${failing} fails`, async () => {
      const { boot, blocks } = await setUp();
      let calls = 0;
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          observe() {
            if (++calls === failing) throw new Error('no observer');
          }
          unobserve() {}
          disconnect() {}
        },
      );
      let stop = () => {};
      expect(() => (stop = boot.revealOnScroll())).not.toThrow();
      for (const block of blocks) expect(block.attributes.size).toBe(0);
      expect(stop).not.toThrow();
    });

  it('hides nothing in forced colours', async () => {
    const { boot, page, blocks } = await setUp();
    fakeObservers();
    page.setForcedColors(true);
    boot.revealOnScroll();
    for (const block of blocks) expect(block.attributes.size).toBe(0);
  });
});
