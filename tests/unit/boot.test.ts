import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Boot = typeof import('@/components/islands/Boot');

/** Each test gets its own copy, because the order and the gate are module state. */
async function load(): Promise<{ boot: Boot; idle: () => void; waiting: () => number }> {
  vi.resetModules();
  const callbacks: Array<() => void> = [];
  vi.stubGlobal('window', {
    requestIdleCallback: (run: () => void) => callbacks.push(run),
  });
  const boot = await import('@/components/islands/Boot');
  return { boot, idle: () => callbacks.shift()?.(), waiting: () => callbacks.length };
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
