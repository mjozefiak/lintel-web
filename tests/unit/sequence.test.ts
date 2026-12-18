import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseMotion } from '@/lib/motion';
import { playInView, Sequence, type Beat } from '@/lib/sequence';
import { fakeClock, fakeObservers, fakePage } from './fakes';

const beats = (log: string[]): Beat[] => [
  [0, () => log.push('a')],
  [100, () => log.push('b')],
  [200, () => log.push('c')],
];

describe('Sequence', () => {
  it('runs each beat its wait after the one before, then ends', () => {
    const { clock, advance, scheduled } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    sequence.onEnd = () => log.push('end');
    sequence.start(beats(log));
    expect(log).toEqual([]);
    advance(0);
    expect(log).toEqual(['a']);
    advance(99);
    expect(log).toEqual(['a']);
    advance(1);
    expect(log).toEqual(['a', 'b']);
    expect(sequence.running).toBe(true);
    advance(200);
    expect(log).toEqual(['a', 'b', 'c', 'end']);
    expect(sequence.running).toBe(false);
    expect(scheduled()).toBe(0);
  });

  it('pause keeps the time that was left', () => {
    const { clock, advance, scheduled } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    sequence.start(beats(log));
    advance(60);
    sequence.pause();
    sequence.pause();
    expect(scheduled()).toBe(0);
    advance(10_000);
    expect(log).toEqual(['a']);
    sequence.resume();
    sequence.resume();
    expect(scheduled()).toBe(1);
    advance(39);
    expect(log).toEqual(['a']);
    advance(1);
    expect(log).toEqual(['a', 'b']);
  });

  it('finish runs what is left at once, in order, and schedules nothing', () => {
    const { clock, advance, scheduled } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    sequence.onEnd = () => log.push('end');
    sequence.start(beats(log));
    advance(0);
    sequence.pause();
    sequence.finish();
    expect(log).toEqual(['a', 'b', 'c']);
    expect(scheduled()).toBe(0);
    sequence.finish();
    sequence.resume();
    advance(10_000);
    expect(log).toEqual(['a', 'b', 'c']);
  });

  it('stop, and a new start, drop the beats that are left', () => {
    const { clock, advance, scheduled } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    sequence.start(beats(log));
    advance(0);
    sequence.stop();
    expect(scheduled()).toBe(0);
    sequence.start([[50, () => log.push('new')]]);
    advance(10_000);
    expect(log).toEqual(['a', 'new']);
  });

  it('a beat may stop the sequence, also while it is being finished', () => {
    const { clock, advance } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    const stopping: Beat[] = [
      [0, () => log.push('a')],
      [10, () => sequence.stop()],
      [10, () => log.push('never')],
    ];
    sequence.start(stopping);
    advance(1000);
    sequence.start(stopping);
    sequence.finish();
    expect(log).toEqual(['a', 'a']);
  });

  it('a beat may pause or restart the sequence', () => {
    const { clock, advance, scheduled } = fakeClock();
    const log: string[] = [];
    const sequence = new Sequence(clock);
    sequence.start([
      [0, () => sequence.pause()],
      [100, () => sequence.start(beats(log))],
      [100, () => log.push('never')],
    ]);
    advance(1000);
    expect(scheduled()).toBe(0);
    sequence.resume();
    advance(99);
    expect(log).toEqual([]);
    advance(1);
    expect(scheduled()).toBe(1);
    advance(1000);
    expect(log).toEqual(['a', 'b', 'c']);
  });

  // The count stops a broken `finish` from looping for ever.
  it('finish runs the story at hand once, also when its last beat starts it again', () => {
    const { clock, scheduled } = fakeClock();
    const sequence = new Sequence(clock);
    let runs = 0;
    const again: Beat[] = [
      [0, () => {}],
      [10, () => void (++runs < 50 && sequence.start(again))],
    ];
    sequence.start(again);
    sequence.finish();
    expect(runs).toBe(1);
    expect(sequence.running).toBe(false);
    expect(scheduled()).toBe(0);
    // Afterwards a new story starts as usual.
    sequence.start([[10, () => {}]]);
    expect(scheduled()).toBe(1);
  });

  it('a beat that finishes and then starts again does not restart a story being finished', () => {
    const { clock, scheduled } = fakeClock();
    const sequence = new Sequence(clock);
    let runs = 0;
    const again: Beat[] = [
      [
        0,
        () => {
          if (++runs > 50) return;
          sequence.finish();
          sequence.start(again);
        },
      ],
      [10, () => {}],
    ];
    sequence.start(again);
    sequence.finish();
    expect(runs).toBe(1);
    expect(scheduled()).toBe(0);
  });

  for (const how of ['finished', 'played'] as const)
    it(`a pause in the last beat of a ${how} story leaves it ended, with no timer`, () => {
      const { clock, advance, scheduled } = fakeClock();
      const sequence = new Sequence(clock);
      sequence.start([[10, () => sequence.pause()]]);
      if (how === 'finished') sequence.finish();
      else advance(10);
      expect(sequence.running).toBe(false);
      expect(sequence.paused).toBe(false);
      sequence.resume();
      expect(scheduled()).toBe(0);
    });

  it('without beats there is nothing to run and no end', () => {
    const { clock, scheduled } = fakeClock();
    const sequence = new Sequence(clock);
    sequence.onEnd = vi.fn();
    sequence.start([]);
    expect(sequence.running).toBe(false);
    expect(scheduled()).toBe(0);
    expect(sequence.onEnd).not.toHaveBeenCalled();
  });
});

describe('playInView', () => {
  const element = {} as Element;
  let observers: ReturnType<typeof fakeObservers>;
  let stop = () => {};
  beforeEach(() => {
    observers = fakeObservers();
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  function play(motion: 'on' | 'paused' | 'off', loop = false) {
    const page = fakePage(motion);
    const time = fakeClock();
    const log: string[] = [];
    stop = playInView(element, () => beats(log), { loop, clock: time.clock });
    return { page, log, ...time };
  }

  it('plays once when the element comes into view', () => {
    const { log, advance, scheduled } = play('on');
    expect(scheduled()).toBe(0);
    observers.show(element, true);
    advance(1000);
    expect(log).toEqual(['a', 'b', 'c']);
    observers.show(element, false);
    observers.show(element, true);
    expect(scheduled()).toBe(0);
  });

  it('a loop starts again after its last beat', () => {
    const { log, advance } = play('on', true);
    observers.show(element, true);
    advance(300);
    advance(0);
    expect(log).toEqual(['a', 'b', 'c', 'a']);
  });

  it('waits off screen and in a hidden tab, and goes on where it was', () => {
    const { page, log, advance, scheduled } = play('on');
    observers.show(element, true);
    advance(50);
    observers.show(element, false);
    expect(scheduled()).toBe(0);
    page.setHidden(true);
    observers.show(element, true);
    expect(scheduled()).toBe(0);
    page.setHidden(false);
    advance(49);
    expect(log).toEqual(['a']);
    advance(1);
    expect(log).toEqual(['a', 'b']);
  });

  for (const motion of ['off', 'paused'] as const)
    it(`motion ${motion} from the start: the final state stays and nothing is scheduled`, () => {
      const { log, scheduled } = play(motion, true);
      observers.show(element, true);
      expect(log).toEqual([]);
      expect(scheduled()).toBe(0);
    });

  it('Pause and a system change jump to the final state at once, also in a loop', () => {
    const { page, log, advance, scheduled } = play('on', true);
    observers.show(element, true);
    advance(0);
    chooseMotion('paused');
    expect(log).toEqual(['a', 'b', 'c']);
    expect(scheduled()).toBe(0);
    chooseMotion('on');
    advance(0);
    expect(log).toEqual(['a', 'b', 'c', 'a']);
    page.setReducedMotion(true);
    expect(log).toEqual(['a', 'b', 'c', 'a', 'b', 'c']);
    expect(scheduled()).toBe(0);
  });

  it('forced colours jump to the final state and keep it, with motion on', () => {
    const { page, log, advance, scheduled } = play('on', true);
    observers.show(element, true);
    advance(0);
    page.setForcedColors(true);
    expect(log).toEqual(['a', 'b', 'c']);
    observers.show(element, false);
    observers.show(element, true);
    expect(scheduled()).toBe(0);
    page.setForcedColors(false);
    advance(0);
    expect(log).toEqual(['a', 'b', 'c', 'a']);
  });

  it('an entry delivered after stopping starts nothing', () => {
    const { log, scheduled } = play('on', true);
    stop();
    for (const observer of observers.all)
      observer.callback([{ target: element, isIntersecting: true, intersectionRatio: 1 }]);
    expect(scheduled()).toBe(0);
    expect(log).toEqual([]);
  });

  it('stopping leaves no timer and no observer, and listens to nothing', () => {
    const { page, log, advance, scheduled } = play('on', true);
    observers.show(element, true);
    advance(0);
    stop();
    expect(scheduled()).toBe(0);
    expect(observers.watching(element)).toBe(0);
    page.setHidden(false);
    chooseMotion('paused');
    expect(log).toEqual(['a']);
  });
});
