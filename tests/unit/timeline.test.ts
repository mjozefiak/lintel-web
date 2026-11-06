import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timeline } from '@/lib/demos/timeline';

describe('Timeline', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs steps in time order and then calls onEnd', () => {
    const log: string[] = [];
    const t = new Timeline();
    t.play(
      [
        { at: 200, run: () => log.push('b') },
        { at: 100, run: () => log.push('a') },
      ],
      () => log.push('end'),
    );
    expect(t.running).toBe(true);
    vi.advanceTimersByTime(150);
    expect(log).toEqual(['a']);
    vi.advanceTimersByTime(100);
    expect(log).toEqual(['a', 'b', 'end']);
    expect(t.running).toBe(false);
  });

  it('skip runs everything left, in order, once', () => {
    const log: string[] = [];
    const t = new Timeline();
    t.play(
      [
        { at: 100, run: () => log.push('a') },
        { at: 300, run: () => log.push('b') },
        { at: 900, run: () => log.push('c') },
      ],
      () => log.push('end'),
    );
    vi.advanceTimersByTime(150);
    t.skip();
    expect(log).toEqual(['a', 'b', 'c', 'end']);
    vi.advanceTimersByTime(5000);
    expect(log).toEqual(['a', 'b', 'c', 'end']);
  });

  it('cancel stops the steps without running them or the end callback', () => {
    const run = vi.fn();
    const end = vi.fn();
    const t = new Timeline();
    t.play([{ at: 100, run }], end);
    t.cancel();
    vi.advanceTimersByTime(1000);
    expect(run).not.toHaveBeenCalled();
    expect(end).not.toHaveBeenCalled();
    expect(t.running).toBe(false);
  });

  it('a new play replaces the old one', () => {
    const log: string[] = [];
    const t = new Timeline();
    t.play([{ at: 100, run: () => log.push('old') }]);
    t.play([{ at: 100, run: () => log.push('new') }]);
    vi.advanceTimersByTime(500);
    expect(log).toEqual(['new']);
  });

  it('runs at once when motion is reduced', () => {
    const log: string[] = [];
    const t = new Timeline(true);
    t.play(
      [
        { at: 500, run: () => log.push('a') },
        { at: 900, run: () => log.push('b') },
      ],
      () => log.push('end'),
    );
    expect(log).toEqual(['a', 'b', 'end']);
  });

  it('an empty sequence does not hang', () => {
    const t = new Timeline();
    expect(() => t.play([])).not.toThrow();
    expect(t.running).toBe(false);
  });
});
