import { currentMotion, subscribeMotion } from '@/lib/motion';
import { pageShown, watchPage } from '@/lib/visible';

/*
 * The clock of the sound band, ported from docs/redesign/prototypes/v7/src/bands/shared.js. It ticks only
 * while the band is on screen, the tab is shown and motion is on. Otherwise nothing is scheduled.
 */

export type Runner = {
  readonly inView: boolean;
  /** Goes on after `idle` sent the loop to sleep. */
  wake(): void;
  destroy(): void;
};

export function createRunner(
  element: Element,
  {
    frame,
    idle,
    onRun,
    onView,
    fps = 30,
  }: {
    /** `time` is how long the loop has run, in ms, so it stands still while the loop is stopped. */
    frame: (time: number, dt: number) => void;
    /** True when nothing moves any more. The loop then sleeps until `wake`. */
    idle: () => boolean;
    onRun?: (running: boolean) => void;
    /** Whether the whole element is on screen, told whenever that may have changed. */
    onView?: (whole: boolean) => void;
    fps?: number;
  },
): Runner {
  const step = 1000 / fps;
  let inView = false;
  let running = false;
  let request = 0;
  let last = 0;
  let waited = 0;
  let time = 0;

  const loop = (now: number) => {
    request = 0;
    // A long gap (a busy page) counts as 100 ms, so nothing jumps.
    if (last) waited += Math.min(100, now - last);
    last = now;
    // The display paints at 60 Hz or more; 1 ms of slack keeps every second paint at 60 Hz.
    if (waited >= step - 1) {
      time += waited;
      frame(time, waited);
      waited = 0;
    }
    if (!idle()) request = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!running || request) return;
    last = 0;
    request = requestAnimationFrame(loop);
  };
  const cancel = () => {
    if (request) cancelAnimationFrame(request);
    request = 0;
  };
  const sync = () => {
    const run = inView && pageShown() && currentMotion() === 'on';
    if (run === running) return;
    running = run;
    if (run) wake();
    else cancel();
    onRun?.(run);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      inView = entry.isIntersecting;
      onView?.(inView && entry.intersectionRatio >= 0.99);
      sync();
    },
    { threshold: [0, 0.99] },
  );
  observer.observe(element);
  const stops = [subscribeMotion(sync), watchPage(sync)];

  return {
    get inView() {
      return inView;
    },
    wake,
    destroy() {
      observer.disconnect();
      for (const stop of stops) stop();
      running = false;
      cancel();
    },
  };
}
