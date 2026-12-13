import { currentMotion, subscribeMotion } from '@/lib/motion';
import { pageShown, watch, watchPage } from '@/lib/visible';

/** One step of a story: how long to wait after the step before it, and what to do then. */
export type Beat = readonly [wait: number, run: () => void];

export type Clock = {
  now(): number;
  set(run: () => void, ms: number): number;
  clear(id: number): void;
};

const browserClock: Clock = {
  now: () => performance.now(),
  set: (run, ms) => window.setTimeout(run, ms),
  clear: (id) => window.clearTimeout(id),
};

/** Plays beats one after another. It can be paused, and then goes on with the time that was left. */
export class Sequence {
  /** Called after the last beat, but not after `stop` or `finish`. */
  onEnd: (() => void) | undefined;
  private beats: readonly Beat[] = [];
  private next = 0;
  private timer: number | undefined;
  private due = 0;
  private left = 0;
  private active = false;
  private held = false;
  private finishing = false;

  constructor(private readonly clock: Clock = browserClock) {}

  /** True from `start` until the last beat has run, also while paused. */
  get running(): boolean {
    return this.active;
  }

  get paused(): boolean {
    return this.held;
  }

  /** Does nothing while `finish` runs, so a story that starts itself again cannot go on. */
  start(beats: readonly Beat[]): void {
    if (this.finishing) return;
    this.stop();
    const first = beats[0];
    if (!first) return;
    this.beats = beats;
    this.next = 0;
    this.active = true;
    this.arm(first[0]);
  }

  pause(): void {
    if (!this.active || this.held) return;
    this.disarm();
    this.left = Math.max(0, this.due - this.clock.now());
    this.held = true;
  }

  resume(): void {
    if (!this.held) return;
    this.held = false;
    this.arm(this.left);
  }

  /** Drops the beats that are left. */
  stop(): void {
    this.disarm();
    this.active = false;
    this.held = false;
  }

  /**
   * Runs the beats that are left right now, so the story stands in its final state. A beat may `stop` it,
   * but cannot start it again: afterwards nothing is scheduled or paused.
   */
  finish(): void {
    if (this.finishing) return;
    this.disarm();
    this.held = false;
    this.finishing = true;
    try {
      while (this.active) this.runNext();
    } finally {
      this.finishing = false;
    }
  }

  private arm(ms: number): void {
    this.due = this.clock.now() + ms;
    this.timer = this.clock.set(() => {
      this.timer = undefined;
      const ended = this.runNext();
      if (ended) return this.onEnd?.();
      // The beat may have stopped, paused or restarted the story itself.
      const wait = this.beats[this.next]?.[0] ?? 0;
      if (this.held) this.left = wait;
      else if (this.active && this.timer === undefined) this.arm(wait);
    }, ms);
  }

  private disarm(): void {
    if (this.timer !== undefined) this.clock.clear(this.timer);
    this.timer = undefined;
  }

  /** True when that was the last beat. */
  private runNext(): boolean {
    const beat = this.beats[this.next++];
    beat?.[1]();
    if (!this.active || this.next < this.beats.length) return false;
    this.active = false;
    // The last beat may have paused a story that has nothing left.
    this.held = false;
    return true;
  }
}

/**
 * Plays a story while `element` is in view, the tab is shown and motion is on. Off screen and in a
 * hidden tab it waits. When motion is paused or off it jumps to its final state, and nothing is
 * scheduled: a story that never started keeps the final state that the server rendered. So the last
 * beat has to leave exactly that state. Returns a function that ends it.
 */
export function playInView(
  element: Element,
  beats: () => readonly Beat[],
  {
    threshold = 0.25,
    loop = false,
    clock,
  }: { threshold?: number; loop?: boolean; clock?: Clock } = {},
): () => void {
  const sequence = new Sequence(clock);
  let visible = false;
  let played = false;

  const sync = () => {
    if (currentMotion() !== 'on') return sequence.finish();
    if (!visible || !pageShown()) return sequence.pause();
    if (sequence.paused) return sequence.resume();
    if (sequence.running || (played && !loop)) return;
    played = true;
    sequence.start(beats());
  };
  sequence.onEnd = sync;

  const stops = [
    subscribeMotion(sync),
    watchPage(sync),
    watch(
      element,
      (now) => {
        visible = now;
        sync();
      },
      { threshold },
    ),
  ];
  return () => {
    for (const stop of stops) stop();
    sequence.stop();
  };
}
