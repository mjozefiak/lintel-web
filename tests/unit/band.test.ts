import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BandSlot } from '@/components/band/BandSlot';
import { calmFrame, mountBand, stillFrame } from '@/components/band/engine';
import { createRunner } from '@/components/band/runner';
import { chooseMotion } from '@/lib/motion';
import { fakeObservers, fakePage } from './fakes';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const locales = ['en', 'pl'] as const;

describe('the frames of the band', () => {
  const still = stillFrame();

  it('has 64 bars on each side of the seat, mirrored', () => {
    expect(still.bars).toHaveLength(128);
    for (let i = 0; i < still.bars.length; i += 2) {
      const [left, right] = [still.bars[i]!, still.bars[i + 1]!];
      // A bar is 4 units wide, so mirrored bars add up to -4 around the middle.
      expect(left.x + right.x).toBeCloseTo(-4, 5);
      expect([left.height, left.tone]).toEqual([right.height, right.tone]);
    }
  });

  it('keeps every bar inside the 168 unit box', () => {
    for (const bar of [...still.bars, ...calmFrame().bars]) {
      expect(bar.y).toBeGreaterThanOrEqual(6);
      expect(bar.y + bar.height).toBeLessThanOrEqual(162);
    }
  });

  it('shows Hum singing: tall bars and the sound path on both sides', () => {
    expect(Math.max(...still.bars.map((bar) => bar.height))).toBeGreaterThan(40);
    for (const path of [still.rib, still.ln, still.ec]) expect(path.match(/M/g)).toHaveLength(2);
    expect(still.rib.match(/Z/g)).toHaveLength(2);
    expect(stillFrame()).toEqual(still);
  });

  it('is calm as a row of dots with no path, which the stylesheet repeats before the script', () => {
    const calm = calmFrame();
    expect(new Set(calm.bars.map((bar) => `${bar.y} ${bar.height}`))).toEqual(new Set(['82 4']));
    expect([calm.rib, calm.ln, calm.ec]).toEqual(['', '', '']);
    const css = read('../../styles/band.css');
    expect(css).toMatch(/:root\[data-sb='calm'\][^{]*rect\s*\{\s*y:\s*82px;\s*height:\s*4px;/);
  });
});

describe('the server markup of the band', () => {
  for (const locale of locales) {
    const html = renderToStaticMarkup(h(BandSlot, { locale }));

    it(`is a still frame with the caption of the copy deck (${locale})`, () => {
      const deck = read(`../../docs/redesign/copy/home.${locale}.md`);
      const caption = deck.match(/\| `band\.caption` \| ([^|]+?) +\|/)?.[1];
      expect(caption).toBeTruthy();
      expect(html).toContain(`>${caption}</p>`);
      expect(html.match(/<rect /g)).toHaveLength(128);
    });

    it(`is decoration, with an empty seat for Hum and no style attribute (${locale})`, () => {
      expect(html).toMatch(/<div class="sb" aria-hidden="true">/);
      expect(html.match(/id="band-seat"/g)).toHaveLength(1);
      expect(html).not.toContain('style=');
    });
  }
});

describe('createRunner', () => {
  const element = {} as Element;
  let frames: Array<(now: number) => void>;
  let now: number;
  let runners: Array<ReturnType<typeof createRunner>>;

  beforeEach(() => {
    frames = [];
    runners = [];
    now = 0;
    vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => frames.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => (frames = []));
  });
  // The motion store outlives a test, so a runner left behind would answer in the next one.
  afterEach(() => {
    for (const runner of runners) runner.destroy();
    vi.unstubAllGlobals();
  });

  /** The browser paints `count` times at 60 Hz. */
  function paint(count: number) {
    for (let i = 0; i < count; i++) {
      now += 1000 / 60;
      for (const run of frames.splice(0)) run(now);
    }
  }

  function setup(motion: 'on' | 'paused' | 'off' = 'on') {
    const page = fakePage(motion);
    const observers = fakeObservers();
    const log: Array<[time: number, dt: number]> = [];
    const views: boolean[] = [];
    const running: boolean[] = [];
    let idle = false;
    const runner = createRunner(element, {
      frame: (time, dt) => log.push([time, dt]),
      idle: () => idle,
      onRun: (on) => running.push(on),
      onView: (whole) => views.push(whole),
    });
    runners.push(runner);
    const show = (inView: boolean, ratio?: number) => observers.show(element, inView, ratio);
    return {
      page,
      observers,
      runner,
      log,
      views,
      running,
      show,
      rest: (now: boolean) => (idle = now),
    };
  }

  it('does nothing until the band is on screen, then draws 30 times a second', () => {
    const { log, show } = setup();
    paint(30);
    expect(frames).toHaveLength(0);
    show(true);
    paint(60);
    expect(log.length).toBeGreaterThanOrEqual(29);
    expect(log.length).toBeLessThanOrEqual(30);
  });

  it('says whether the whole band is on screen', () => {
    const { views, show } = setup();
    show(true, 0.4);
    show(true, 1);
    show(false);
    expect(views).toEqual([false, true, false]);
  });

  it('stops off screen, hidden, paused and in forced colours, and its time stops with it', () => {
    const { page, log, running, show } = setup();
    show(true);
    for (const [stop, start] of [
      [() => show(false), () => show(true)],
      [() => page.setHidden(true), () => page.setHidden(false)],
      [() => chooseMotion('paused'), () => chooseMotion('on')],
      [() => page.setForcedColors(true), () => page.setForcedColors(false)],
    ] as const) {
      paint(6);
      const before = log.at(-1)![0];
      stop();
      const drawn = log.length;
      paint(600);
      expect([frames.length, log.length]).toEqual([0, drawn]);
      start();
      paint(6);
      // Ten seconds passed, but the story went on where it stopped.
      expect(log.at(-1)![0] - before).toBeLessThan(200);
    }
    expect(running).toEqual([true, false, true, false, true, false, true, false, true]);
  });

  it('schedules nothing while motion is off', () => {
    const { log, show } = setup('off');
    show(true);
    paint(60);
    expect([frames.length, log.length]).toEqual([0, 0]);
  });

  it('sleeps when nothing moves, until it is woken', () => {
    const { runner, log, show, rest } = setup();
    rest(true);
    show(true);
    paint(60);
    expect(frames).toHaveLength(0);
    const drawn = log.length;
    rest(false);
    runner.wake();
    paint(6);
    expect(log.length).toBeGreaterThan(drawn);
  });

  it('leaves nothing behind when destroyed', () => {
    const { page, observers, runner, show } = setup();
    show(true);
    runner.destroy();
    expect(frames).toHaveLength(0);
    expect(observers.watching(element)).toBe(0);
    page.setHidden(false);
    chooseMotion('paused');
    chooseMotion('on');
    expect(frames).toHaveLength(0);
  });
});

describe('mountBand', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns a function that removes every listener it added', () => {
    fakePage('on');
    const track =
      (target: Map<string, Set<unknown>>, add: boolean) => (type: string, listener: unknown) => {
        if (!add) return void target.get(type)?.delete(listener);
        const set = target.get(type) ?? new Set<unknown>();
        target.set(type, set.add(listener));
      };
    const windowListeners = new Map<string, Set<unknown>>();
    const bandListeners = new Map<string, Set<unknown>>();
    Object.assign(window, {
      scrollY: 0,
      addEventListener: track(windowListeners, true),
      removeEventListener: track(windowListeners, false),
    });
    const node = () => ({ setAttribute: () => {} });
    const band = {
      querySelectorAll: () => Array.from({ length: 128 }, node),
      querySelector: node,
      addEventListener: track(bandListeners, true),
      removeEventListener: track(bandListeners, false),
      getBoundingClientRect: () => ({ width: 1440, height: 168, left: 0, top: 0 }),
    };
    const stop = mountBand(band as unknown as HTMLElement);
    expect(windowListeners.get('scroll')?.size).toBe(1);
    expect(windowListeners.get('resize')?.size).toBe(1);
    expect(bandListeners.get('pointermove')?.size).toBe(1);
    stop();
    expect([...windowListeners.values()].every((set) => set.size === 0)).toBe(true);
    expect([...bandListeners.values()].every((set) => set.size === 0)).toBe(true);
  });
});
