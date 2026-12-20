import { readdirSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getHum, mountHum, type HumEngine } from '@/components/hum/engine';
import { Hum } from '@/components/hum/Hum';
import { HumSmall, SMALL_STATES } from '@/components/hum/HumSmall';
import { HUM_STATES, HumSvg } from '@/components/hum/HumSvg';
import { fakeObservers, fakePage } from './fakes';

const files = (dir: string) =>
  [
    ...new Set(
      readdirSync(`docs/brand/hum/assets/${dir}`).map((f) =>
        f.replace(/^hum-|-(dark|light)\.svg$/g, ''),
      ),
    ),
  ].sort();

describe('the markup', () => {
  const drawings = {
    live: renderToStaticMarkup(h(Hum, { state: 'done' })),
    ...Object.fromEntries(
      HUM_STATES.map((state) => [state, renderToStaticMarkup(h(HumSvg, { state }))]),
    ),
    ...Object.fromEntries(
      SMALL_STATES.map((state) => [
        `32-${state}`,
        renderToStaticMarkup(h(HumSmall, { grid: 32, state })),
      ]),
    ),
    '16-idle': renderToStaticMarkup(h(HumSmall, { grid: 16, state: 'idle' })),
    '16-done': renderToStaticMarkup(h(HumSmall, { grid: 16, state: 'done' })),
  };

  it.each(Object.entries(drawings))(
    '%s: no style, no id, hidden from assistive technology',
    (_, html) => {
      expect(html).not.toMatch(/\sstyle=|<style|\sid=|\shref=|<title|<text/);
      for (const svg of html.match(/<svg[^>]*>/g) ?? []) {
        expect(svg).toContain('aria-hidden="true"');
        expect(svg).toContain('focusable="false"');
      }
    },
  );

  it('has a drawing for every brand asset', () => {
    // `hop` is not a state: it is what any state looks like in the air (`.is-air`).
    expect([...HUM_STATES, 'hop'].sort()).toEqual(files('poses'));
    expect(['16-done', '16-idle', ...SMALL_STATES.map((s) => `32-${s}`)].sort()).toEqual(
      files('small'),
    );
  });

  it('renders the state on the server, and is still until the engine runs', () => {
    expect(drawings.live).toContain('data-state="done"');
    expect(drawings.live).not.toContain('data-live');
  });
});

/** Just enough of an element for the engine: attributes, classes, custom properties and a place. */
function fakeElement(state = 'idle') {
  const events = new EventTarget();
  const attributes = new Set<string>();
  const classes = new Set<string>();
  const style = new Map<string, string>();
  return {
    attributes,
    classes,
    vars: style,
    dataset: { state } as Record<string, string>,
    classList: {
      add: (name: string) => void classes.add(name),
      remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
      toggle: (name: string, on: boolean) => void (on ? classes.add(name) : classes.delete(name)),
    },
    toggleAttribute: (name: string, on: boolean) =>
      void (on ? attributes.add(name) : attributes.delete(name)),
    style: {
      setProperty: (name: string, value: string) => void style.set(name, value),
      removeProperty: (name: string) => void style.delete(name),
    },
    getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 100 }),
    addEventListener: events.addEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
  };
}

describe('the engine', () => {
  let frames: Map<number, (now: number) => void>;
  let page: ReturnType<typeof fakePage>;
  let observers: ReturnType<typeof fakeObservers>;
  let windowEvents: EventTarget;
  let engine: HumEngine | undefined;
  let svg: ReturnType<typeof fakeElement>;
  let hum: ReturnType<typeof fakeElement> & { querySelector: () => unknown };

  function start(motion: 'on' | 'paused' | 'off', state = 'idle') {
    page = fakePage(motion);
    observers = fakeObservers();
    windowEvents = new EventTarget();
    frames = new Map();
    let id = 0;
    Object.assign(window, {
      addEventListener: windowEvents.addEventListener.bind(windowEvents),
      setTimeout: (run: () => void, ms: number) => setTimeout(run, ms),
    });
    Object.assign(document.documentElement, { addEventListener: () => {} });
    vi.stubGlobal('requestAnimationFrame', (run: (now: number) => void) => {
      frames.set(++id, run);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (frame: number) => void frames.delete(frame));
    svg = fakeElement(state);
    hum = Object.assign(fakeElement(), { querySelector: () => svg });
    engine = mountHum(hum as unknown as HTMLElement);
    return engine;
  }
  /** Runs `count` frames, or as many as are asked for. Returns how many ran. */
  function run(count: number) {
    let ran = 0;
    while (ran < count && frames.size) {
      const [[id, frame]] = [...frames] as [[number, (now: number) => void]];
      frames.delete(id);
      frame(ran++ * 16);
    }
    return ran;
  }
  const point = (x: number, y: number, pointerType = 'mouse') =>
    windowEvents.dispatchEvent(
      Object.assign(new Event('pointermove'), { clientX: x, clientY: y, pointerType }),
    );
  const look = () => [Number(svg.vars.get('--lx') ?? 0), Number(svg.vars.get('--ly') ?? 0)];

  beforeEach(() =>
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'],
    }),
  );
  afterEach(() => {
    engine?.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(['paused', 'off'] as const)('motion %s: nothing is live or scheduled', (motion) => {
    const { setState, setLevel, lookAt, poke } = start(motion);
    setState('listening');
    setLevel(0.5);
    lookAt(fakeElement() as unknown as Element);
    poke();
    point(500, 500);
    expect(svg.attributes).toEqual(new Set());
    expect(svg.classes).toEqual(new Set());
    expect([...svg.vars.keys()].filter((name) => name !== '--bd')).toEqual([]);
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    // the state itself still changes: it is a still pose then
    expect(svg.dataset.state).toBe('listening');
  });

  it('looks at the pointer, then rests', () => {
    start('on');
    expect(svg.attributes).toContain('data-live');
    run(5);
    point(1000, 150);
    expect(run(500)).toBeLessThan(200);
    expect(look()[0]).toBeGreaterThan(0.9);
    expect(look()[1]).toBeCloseTo(0, 1);
    point(150, -900);
    run(500);
    expect(look()[1]).toBeLessThan(-0.9);
  });

  it('ignores touches, which would leave Hum staring at the last tap', () => {
    start('on');
    run(500);
    point(1000, 150, 'touch');
    expect(frames.size).toBe(0);
  });

  it('looks at what a demo names, unless the visitor moved the pointer just now', () => {
    const { lookAt } = start('on');
    const card = {
      getBoundingClientRect: () => ({ left: -900, top: 100, width: 100, height: 100 }),
    };
    lookAt(card as unknown as Element);
    run(500);
    expect(look()[0]).toBeLessThan(-0.9);
    point(1000, 150);
    lookAt(card as unknown as Element);
    run(500);
    expect(look()[0]).toBeGreaterThan(0.9);
    vi.advanceTimersByTime(2600);
    lookAt(card as unknown as Element);
    run(500);
    expect(look()[0]).toBeLessThan(-0.9);
  });

  it('has a voice of its own while listening, or the level it is given', () => {
    const { setState, setLevel } = start('on');
    run(500);
    setState('listening');
    expect(run(50)).toBe(50);
    expect(svg.vars.has('--amp')).toBe(true);
    setLevel(4);
    run(50);
    expect(svg.vars.get('--amp')).toBe('1.000');
    expect(frames.size).toBe(0);
    setState('idle');
    expect(svg.vars.has('--amp')).toBe(false);
  });

  it('stops off screen, in a hidden tab and on Pause, and goes on afterwards', () => {
    start('on', 'listening');
    const stopped = () => {
      expect(svg.attributes).not.toContain('data-live');
      expect(frames.size).toBe(0);
      expect([...svg.vars.keys()]).toEqual(['--bd']);
      // Nothing listens any more either: a pointer leaves no class and no timer.
      point(1000, 150);
      hum.dispatchEvent(new Event('click'));
      expect(svg.classes).toEqual(new Set());
      expect(frames.size).toBe(0);
      expect(vi.getTimerCount()).toBe(0);
    };
    const runs = () => {
      expect(svg.attributes).toContain('data-live');
      expect(run(10)).toBe(10);
    };
    runs();
    observers.show(svg as unknown as Element, false);
    stopped();
    observers.show(svg as unknown as Element, true);
    runs();
    page.setHidden(true);
    stopped();
    page.setHidden(false);
    runs();
    page.setReducedMotion(true);
    stopped();
    page.setReducedMotion(false);
    runs();
    page.setForcedColors(true);
    stopped();
    page.setForcedColors(false);
    runs();
  });

  it('reacts to a click once, and plays the entry of a state only when it is set', () => {
    const { setState } = start('on', 'done');
    expect(svg.attributes).not.toContain('data-entered');
    setState('error');
    expect(svg.attributes).toContain('data-entered');
    run(500);
    hum.dispatchEvent(new Event('click'));
    run(2);
    expect(svg.classes).toContain('is-poke');
    vi.advanceTimersByTime(700);
    expect(svg.classes).not.toContain('is-poke');
  });

  it('is the one Hum of the page until it is destroyed, and then leaves nothing running', () => {
    const { destroy } = start('on', 'listening');
    expect(getHum()).toBe(engine);
    point(1000, 150);
    destroy();
    expect(getHum()).toBeNull();
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    page.setHidden(true);
    page.setHidden(false);
    observers.show(svg as unknown as Element, true);
    point(400, 400);
    expect(svg.attributes).not.toContain('data-live');
    expect(svg.classes).toEqual(new Set());
    expect(frames.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(page.colorListeners()).toBe(0);
  });
});
