import { currentMotion, subscribeMotion } from '@/lib/motion';
import { pageShown, watch, watchPage } from '@/lib/visible';
import type { HumState } from './HumSvg';

/**
 * What moves Hum, ported from `docs/redesign/mascot-v2/core.js`. The drawing and every loop are in
 * `styles/hum.css`; this file only sets attributes, classes and four custom properties on Hum's SVG:
 *
 * - `data-state`: the pose. `data-entered`: it was set while Hum was live, so its entry plays once.
 * - `data-live`: Hum may move. Absent while motion is paused or off, off screen and in a hidden tab;
 *   then nothing is scheduled and the SVG is the still pose of its state.
 * - `--lx`, `--ly` (-1 to 1): where Hum looks. `--amp` (0 to 1): the voice. `--bd`: when it blinks.
 *   ADR 0008 allows these four, through `style.setProperty` only.
 */
export type HumEngine = {
  readonly state: HumState;
  /** Changes the pose. It also works while Hum is still. */
  setState(state: HumState): void;
  /** Looks at an element; `null` goes back to the pointer. A visitor who moved the pointer just now wins. */
  lookAt(element: Element | null): void;
  /** The voice while `listening` or `singing`, 0 to 1. `null` goes back to a made-up voice. */
  setLevel(level: number | null): void;
  /** A short happy squash, as after a click on Hum. */
  poke(): void;
  destroy(): void;
};

/** How long a moved pointer counts as "just now", in ms. */
const ATTENTION = 2500;
const POKE = 650;

type Point = { x: number; y: number };
const centre = ({ left, top, width, height }: DOMRect): Point => ({
  x: left + width / 2,
  y: top + height / 2,
});

/** Syllables over phrases, with short breaths between them. 0 to 1. */
function madeUpVoice(ms: number): number {
  const t = ms / 1000;
  const phrase = Math.max(0, Math.sin(t * 0.9) + 0.75);
  const syllable = Math.abs(Math.sin(t * 7.3 + Math.sin(t * 2.1) * 2));
  return Math.min(1, 0.06 + phrase * syllable * 0.6);
}

let current: HumEngine | null = null;

/** The live Hum of this page, or `null` before it starts and on pages without one. */
export const getHum = () => current;

/** Brings the server-rendered Hum to life. `Hum.tsx` calls it; everything else uses `getHum`. */
export function mountHum(hum: HTMLElement): HumEngine {
  const found = hum.querySelector<SVGSVGElement>('.mx-hum');
  if (!found) throw new Error('There is no Hum in this element');
  const svg = found;

  let live = false;
  let visible = true;
  let frame = 0;
  let listening: AbortController | undefined;
  let pointer: Point | null = null;
  let moved = -Infinity;
  let look: Element | null = null;
  let level: number | null = null;
  let eyes: Point = { x: 0, y: 0 };
  let trackTimer: number | undefined;
  let pokeTimer: number | undefined;

  const state = () => svg.dataset.state as HumState;
  const speaks = () => state() === 'listening' || state() === 'singing';

  function wake() {
    if (live && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    const box = svg.getBoundingClientRect();
    const from = centre(box);
    const target = look ? centre(look.getBoundingClientRect()) : pointer;
    const dx = target ? target.x - from.x : 0;
    const dy = target ? target.y - from.y : 0;
    const distance = Math.hypot(dx, dy) || 1;
    // The eyes reach their limit a few widths away.
    const reach = Math.min(1, distance / (box.width * 2.5 + 40)) / distance;
    const to = { x: dx * reach, y: dy * reach };
    eyes = { x: eyes.x + (to.x - eyes.x) * 0.14, y: eyes.y + (to.y - eyes.y) * 0.14 };
    svg.style.setProperty('--lx', eyes.x.toFixed(3));
    svg.style.setProperty('--ly', eyes.y.toFixed(3));
    svg.classList.toggle('is-near', !look && target !== null && distance < box.width * 0.75);
    if (speaks()) svg.style.setProperty('--amp', (level ?? madeUpVoice(now)).toFixed(3));
    const settled = Math.abs(to.x - eyes.x) < 0.003 && Math.abs(to.y - eyes.y) < 0.003;
    if (!settled || (speaks() && level === null)) wake();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    moved = performance.now();
    look = null;
    // Somebody is pointing, so Hum does not glance around on its own.
    svg.classList.add('is-track');
    clearTimeout(trackTimer);
    trackTimer = window.setTimeout(() => svg.classList.remove('is-track'), ATTENTION);
    wake();
  }

  function poke() {
    if (!live) return;
    clearTimeout(pokeTimer);
    svg.classList.remove('is-poke');
    // Reading the box applies the removal, so the animation starts again after a second click.
    svg.getBoundingClientRect();
    svg.classList.add('is-poke');
    pokeTimer = window.setTimeout(() => svg.classList.remove('is-poke'), POKE);
  }

  function start() {
    listening = new AbortController();
    const options = { passive: true, signal: listening.signal };
    window.addEventListener('pointermove', onPointerMove, options);
    window.addEventListener('scroll', wake, options);
    const leave = () => {
      pointer = null;
      wake();
    };
    document.documentElement.addEventListener('pointerleave', leave, options);
    hum.addEventListener('click', poke, options);
    hum.addEventListener('pointerenter', poke, options);
    wake();
  }

  /** Back to the still pose, with nothing scheduled. */
  function rest() {
    listening?.abort();
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(trackTimer);
    clearTimeout(pokeTimer);
    pointer = null;
    eyes = { x: 0, y: 0 };
    svg.toggleAttribute('data-entered', false);
    svg.classList.remove('is-track', 'is-near', 'is-poke');
    for (const name of ['--lx', '--ly', '--amp']) svg.style.removeProperty(name);
  }

  function setLive(now: boolean) {
    if (now === live) return;
    live = now;
    svg.toggleAttribute('data-live', live);
    if (live) start();
    else rest();
  }
  const sync = () => setLive(currentMotion() === 'on' && visible && pageShown());

  // So that Hum does not blink in step with the page load.
  svg.style.setProperty('--bd', `${(-6 * Math.random()).toFixed(2)}s`);
  const stops = [
    subscribeMotion(sync),
    watchPage(sync),
    watch(
      svg,
      (now) => {
        visible = now;
        sync();
      },
      { threshold: 0, rootMargin: '64px' },
    ),
  ];

  const engine: HumEngine = {
    get state() {
      return state();
    },
    setState(next) {
      if (next === state()) return;
      svg.dataset.state = next;
      if (live) svg.toggleAttribute('data-entered', true);
      if (!speaks()) svg.style.removeProperty('--amp');
      wake();
    },
    lookAt(element) {
      if (element && performance.now() - moved < ATTENTION) return;
      look = element;
      wake();
    },
    setLevel(next) {
      level = next === null ? null : Math.max(0, Math.min(1, next));
      wake();
    },
    poke,
    destroy() {
      for (const stop of stops) stop();
      setLive(false);
      if (current === engine) current = null;
    },
  };
  current = engine;
  sync();
  return engine;
}
