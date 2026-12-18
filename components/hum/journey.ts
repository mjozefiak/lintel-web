import { mayMove, watchMayMove } from '@/lib/visible';
import { getHum } from './engine';
import type { HumState } from './HumSvg';

/**
 * Hum's journey (spec step 1.8), ported from `Journey` in `docs/redesign/prototypes/v7/src/app.js`.
 *
 * Hum is one element that sits in one of four seats: `#mascot-slot` in the hero and `#band-seat` in the
 * band (home only), `#page-seat` in the page content (at most one) and `#corner-seat` in the back-to-top
 * button. The server renders it in the first of them (`Hum.tsx`). Scrolling decides where it belongs, with
 * hysteresis so that it does not flutter at an edge, and a change is a hop: Hum moves to the new seat in the
 * DOM, then a Web Animations API animation of `transform` brings it there from where it was on screen (FLIP),
 * so it stays glued to the seat while the page scrolls. No inline style, no fill: the animations are
 * cancelled when they end (ADR 0008).
 *
 * The seat is a place, not a movement, so it follows the scroll whatever the motion setting: without motion
 * (reduced, paused, forced colours) Hum just changes seats, and Pause in the middle of a hop ends the hop at
 * once, in the seat it was going to. Without this script Hum stays in the seat it was rendered in.
 */
export type Place = 'hero' | 'band' | 'page' | 'corner';
type Content = Exclude<Place, 'corner'>;

export const SEAT_IDS: Record<Place, string> = {
  hero: 'mascot-slot',
  band: 'band-seat',
  page: 'page-seat',
  corner: 'corner-seat',
};

/** Where the fixed header ends, in px (`--nav-height`). A seat under it is hidden. */
const NAV = 64;
/** The seat of the corner: it is in view once its centre is this far below the top of the screen. */
const LEAVES = { content: 130, corner: 190 };
/** A hop that was asked for by the back-to-top button waits for the first seat, and gives up after this. */
const GOING_MS = 4000;

/** Where a content seat is on screen, in px from the top of the viewport. */
export type SeatBox = { place: Content; top: number; bottom: number };
export type View = { y: number; height: number };

const centre = ({ top, bottom }: SeatBox) => (top + bottom) / 2;

/** Hum comes down into `next` once the seat is clearly in view: the visitor has scrolled and it is in reach. */
const enters = (from: SeatBox, next: SeatBox, { y, height }: View) =>
  y > 16 && (centre(next) < height - 60 || (from.top < NAV + 28 && centre(next) < height + 30));

/** And goes back up to `from` when `next` is far below, or when `from` is back in the clear. */
const leaves = (from: SeatBox, next: SeatBox, { y, height }: View) =>
  y < 6 || centre(next) > height + 60 || (from.top > NAV + 70 && centre(next) > height - 10);

/**
 * Where Hum belongs. `seats` are the content seats of the page in document order, `place` is where Hum is.
 * Pure, so the edges can be tested:
 *
 * - With no content seat Hum is in the corner.
 * - The last content seat is left for the corner when it has scrolled under the header: 130 px, and 190 px
 *   to come back out of the corner.
 * - Between two content seats (hero and band) Hum moves on once the next is in reach, and back once it is
 *   far away again.
 * - `going`: the back-to-top button was pressed. Hum waits in the corner until the first seat is in view,
 *   then hops straight there, not through the seats on the way.
 */
export function chooseSeat(
  place: Place,
  seats: readonly SeatBox[],
  view: View,
  going = false,
): Place {
  const first = seats[0];
  const last = seats.at(-1);
  if (!first || !last) return 'corner';
  if (going)
    return (first.top > 56 && first.bottom < view.height) || view.y < 2 ? first.place : place;
  if (centre(last) < (place === 'corner' ? LEAVES.corner : LEAVES.content)) return 'corner';
  const start =
    place === 'corner'
      ? seats.length - 1
      : Math.max(
          0,
          seats.findIndex((s) => s.place === place),
        );
  let at = start;
  while (at < seats.length - 1 && enters(seats[at]!, seats[at + 1]!, view)) at++;
  if (at === start) while (at > 0 && leaves(seats[at - 1]!, seats[at]!, view)) at--;
  return seats[at]!.place;
}

export type Hop = {
  /** The travel of `.hum`: translate and scale from where it was to where it is. */
  move: Keyframe[];
  /** The squash, stretch and tilt of `.hum-sq`. */
  body: Keyframe[];
  /** Milliseconds. */
  total: number;
  /** Milliseconds until touchdown. */
  land: number;
};

const at = (x: number, y: number, s: number) =>
  `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(3)})`;

/**
 * A ballistic path: up by `up` px (never more than the room above, so the peak stays on screen), then
 * down to the seat, with the squash and stretch of a jump. `dx`, `dy`: where the seat is, relative to where
 * Hum was. `s0`: its size then, relative to now. `ground`: it starts from a seat, so it crouches first.
 * `drop`: Hum was hidden under the header, so it just falls out from under it.
 */
export function hopKeyframes(
  dx: number,
  dy: number,
  s0: number,
  ground: boolean,
  room: number,
  drop: boolean,
): Hop {
  const distance = Math.hypot(dx, dy);
  const up = Math.min(
    Math.max(44, Math.min(96, 40 + Math.abs(dx) * 0.06 + Math.abs(dy) * 0.08)),
    Math.max(14, room),
  );
  const top = dy > 0 ? up : up - dy;
  const a = drop ? dy * 0.5 : Math.pow(Math.sqrt(top) + Math.sqrt(top + dy), 2);
  const b = drop ? dy * 0.5 : -2 * Math.sqrt(a * top);
  const T0 = ground ? 170 : 0;
  const T1 = Math.max(460, Math.min(820, 420 + distance * 0.5));
  const T2 = 380;
  const total = T0 + T1 + T2;
  const steps = 16;
  const move: Keyframe[] = [{ transform: at(-dx, -dy, s0), offset: 0 }];
  for (let i = ground ? 0 : 1; i <= steps; i++) {
    const p = i / steps;
    move.push({
      transform: at(dx * (p - 1), a * p * p + b * p - dy, s0 + (1 - s0) * p),
      offset: (T0 + T1 * p) / total,
    });
  }
  move.push({ transform: 'none', offset: 1 });
  const o = (ms: number) => ms / total;
  const tilt = Math.max(-14, Math.min(14, dx * 0.03));
  const body: Keyframe[] = [{ transform: 'none', offset: 0, easing: 'cubic-bezier(.3,0,.5,1)' }];
  // Anticipation: crouch.
  if (ground)
    body.push({
      transform: 'scale(1.2,.74)',
      offset: o(T0 * 0.72),
      easing: 'cubic-bezier(.5,0,.8,.6)',
    });
  body.push(
    {
      transform: `rotate(${tilt}deg) scale(.86,1.18)`,
      offset: o(T0 + T1 * 0.1),
      easing: 'ease-out',
    },
    {
      transform: `rotate(${(tilt * 0.3).toFixed(1)}deg) scale(1.03,.98)`,
      offset: o(T0 + T1 * 0.45),
      easing: 'ease-in',
    },
    { transform: 'rotate(0deg) scale(.88,1.15)', offset: o(T0 + T1 * 0.97), easing: 'ease-out' },
    {
      transform: 'scale(1.26,.68)',
      offset: o(T0 + T1 + 70),
      easing: 'cubic-bezier(.3,0,.4,1)',
    },
    {
      transform: 'translateY(-7%) scale(.93,1.1)',
      offset: o(T0 + T1 + 190),
      easing: 'ease-in-out',
    },
    { transform: 'scale(1.06,.94)', offset: o(T0 + T1 + 290), easing: 'ease-in-out' },
    { transform: 'none', offset: 1 },
  );
  return { move, body, total, land: T0 + T1 };
}

export type Journey = {
  /** Where Hum sits now, or is going to: during a hop it is the seat it is flying to. */
  readonly place: Place;
  /** Hum is in the air between two seats, and has not touched down yet. */
  readonly air: boolean;
  /** Hum has landed in `place`. */
  at(place: Place): boolean;
  /** Tells when `place` or `air` may have changed. */
  subscribe(listener: () => void): () => void;
  /** Looks again where Hum belongs. Scrolling and resizing do it by themselves. */
  check(): void;
  /** Puts Hum back in the seat it was rendered in and lets go. */
  destroy(): void;
};

let current: Journey | null = null;
const watchers = new Set<(journey: Journey | null) => void>();

/** The journey of this page. `null` before it starts, without JavaScript, and on pages where Hum has no seat. */
export const getJourney = () => current;

/** Tells `onChange` the journey now, and whenever one starts or ends. */
export function watchJourney(onChange: (journey: Journey | null) => void): () => void {
  watchers.add(onChange);
  onChange(current);
  return () => void watchers.delete(onChange);
}

const publish = (journey: Journey | null) => {
  current = journey;
  for (const watcher of watchers) watcher(journey);
};

/**
 * Starts the journey of the Hum in `hum`. `null` when Hum is not in one of the four seats (the test page of
 * the engine), or when there already is a journey.
 */
export function startJourney(hum: HTMLElement): Journey | null {
  const find = (place: Place) => document.getElementById(SEAT_IDS[place]);
  const home = (Object.keys(SEAT_IDS) as Place[]).find((place) => find(place)?.contains(hum));
  if (!home || current) return null;

  const sq = hum.querySelector<HTMLElement>('.hum-sq');
  const svg = hum.querySelector<SVGSVGElement>('.mx-hum');
  const homeState = (svg?.dataset.state ?? 'idle') as HumState;
  const root = document.documentElement;
  const listeners = new Set<() => void>();
  const stops: Array<() => void> = [];

  let place: Place = home;
  /** A hop is going on, its landing included. */
  let hopping = false;
  let going = false;
  let booted = false;
  let frame = 0;
  let goingTimer = 0;
  let animations: Animation[] = [];

  const tell = () => {
    for (const listener of listeners) listener();
  };

  /** The pose of Hum in a seat. Without the engine (no motion) the SVG is still, so only the attribute. */
  const pose = (state: HumState) => {
    const engine = getHum();
    if (engine) engine.setState(state);
    else if (svg) svg.dataset.state = state;
  };
  const stateIn = (seat: Place): HumState =>
    seat === 'band' ? 'listening' : seat === home ? homeState : 'idle';

  /** The content seats that exist, in document order. */
  const contentSeats = () =>
    (['hero', 'page', 'band'] as const)
      .flatMap((id) => {
        const element = find(id);
        return element ? [{ id, element }] : [];
      })
      .sort((a, b) =>
        a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );

  const boxes = (): SeatBox[] =>
    contentSeats().map(({ id, element }) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { place: id, top, bottom };
    });

  const want = () =>
    chooseSeat(place, boxes(), { y: window.scrollY, height: window.innerHeight }, going);

  function endGoing() {
    going = false;
    clearTimeout(goingTimer);
  }
  /** The visitor took the scroll over, or the button's scroll never got there. */
  function stopGoing() {
    if (!going) return;
    endGoing();
    kick();
  }

  /** The hop is over, or cancelled: Hum is in its seat. */
  function settle() {
    hopping = false;
    hum.classList.remove('is-air');
    root.classList.remove('hum-over');
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations = [];
  }

  function arrive() {
    const engine = getHum();
    engine?.lookAt(null);
    pose(stateIn(place));
    // In the band Hum's mouth follows the band, which starts at silence.
    engine?.setLevel(place === 'band' ? 0 : null);
    tell();
  }

  function go(next: Place) {
    const from = hum.getBoundingClientRect();
    const wasHopping = hopping;
    const target = find(next);
    if (!target) return;
    if (place === 'band') getHum()?.setLevel(null);
    if (place === 'corner') endGoing();
    settle();
    place = next;
    hum.dataset.seat = next;
    pose(stateIn(next));
    target.append(hum);
    const to = hum.getBoundingClientRect();
    const height = window.innerHeight;
    // A hop is only for a visitor who may see it: with motion, in a shown tab, from a seat on screen.
    if (
      !mayMove() ||
      typeof hum.animate !== 'function' ||
      document.hidden ||
      (!booted && (from.bottom < NAV || from.top > height))
    ) {
      arrive();
      return;
    }
    const seen = from.top > NAV - from.height * 0.6 && from.top < height;
    // A start out of sight comes in from the edge: from under the header, or from below.
    const startY = Math.max(NAV - from.height, Math.min(height, from.top));
    // A hop that starts in view passes over the header; one that starts under it falls out from under it.
    if (seen && !document.querySelector('.nav [aria-expanded="true"], .mnav[open]'))
      root.classList.add('hum-over');
    const hop = hopKeyframes(
      to.left + to.width / 2 - from.left - from.width / 2,
      to.top + to.height / 2 - (seen ? from.top : startY) - from.height / 2,
      from.width / to.width,
      seen && !wasHopping,
      Math.min(seen ? from.top : startY, to.top) - 6,
      !seen && from.top < NAV && to.top > startY,
    );
    hopping = true;
    hum.classList.add('is-air');
    const travel = hum.animate(hop.move, { duration: hop.total });
    const body = sq?.animate(hop.body, { duration: hop.total });
    // A timer on the same clock: touchdown.
    const touchdown = hum.animate([{ opacity: 1 }, { opacity: 1 }], { duration: hop.land });
    animations = [travel, ...(body ? [body] : []), touchdown];
    touchdown.onfinish = () => {
      hum.classList.remove('is-air');
      arrive();
    };
    travel.onfinish = settle;
    tell();
  }

  function check() {
    frame = 0;
    const next = want();
    if (next !== place) go(next);
  }
  function kick() {
    frame ||= requestAnimationFrame(check);
  }

  const options = { passive: true } as const;
  const listen = <K extends keyof WindowEventMap>(type: K, run: () => void, opts?: object) => {
    window.addEventListener(type, run, opts);
    stops.push(() => window.removeEventListener(type, run));
  };
  listen('scroll', kick, options);
  listen('resize', kick);
  // The visitor took the scroll over from the button.
  listen('wheel', stopGoing, options);
  listen('touchmove', stopGoing, options);
  const onClick = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest('a[href="#top"]') : null;
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (place !== 'corner') return;
    going = true;
    clearTimeout(goingTimer);
    // A safety net: the scroll was stopped before it got there.
    goingTimer = window.setTimeout(stopGoing, GOING_MS);
    kick();
  };
  document.addEventListener('click', onClick, { capture: true });
  stops.push(() => document.removeEventListener('click', onClick, { capture: true }));
  // Pause in the middle of a hop ends it: Hum is in its seat, as it would be a moment later.
  stops.push(
    watchMayMove(() => {
      if (mayMove() || !hopping) return;
      const landed = !hum.classList.contains('is-air');
      settle();
      if (!landed) arrive();
    }),
  );

  const journey: Journey = {
    get place() {
      return place;
    },
    get air() {
      return hum.classList.contains('is-air');
    },
    at: (seat) => place === seat && !hum.classList.contains('is-air'),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    check,
    destroy() {
      for (const stop of stops) stop();
      cancelAnimationFrame(frame);
      clearTimeout(goingTimer);
      settle();
      delete hum.dataset.seat;
      // React put Hum where it was rendered, and will look for it there.
      find(home)?.append(hum);
      pose(homeState);
      getHum()?.setLevel(null);
      if (current === journey) publish(null);
      listeners.clear();
    },
  };
  hum.dataset.seat = home;
  publish(journey);
  // The page may have been opened scrolled: Hum goes to its seat at once, without a hop.
  const first = want();
  if (first !== place) go(first);
  booted = true;
  return journey;
}
