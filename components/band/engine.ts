import { getHum } from '@/components/hum/engine';
import { getJourney, watchJourney } from '@/components/hum/journey';
import { currentMotion } from '@/lib/motion';
import { mayMove, watchMayMove } from '@/lib/visible';
import { createRunner } from './runner';

/*
 * "Hum sings the spectrum", ported from docs/redesign/prototypes/v7/src/bands/band2s.js. Bars fan out from
 * the seat in the middle and are threaded on a sound path. When Hum starts to sing, the sound travels
 * outwards; when it stops, the last sound runs out to the edges and the band settles into a row of dots.
 *
 * The server draws the still frame from here, and `mountBand` then writes SVG attributes only. The box is
 * 1440 by 168 units with x = 0 in the middle, cropped at the sides on narrower screens.
 */

const BARS = 64; // on each side
const GAP = 74;
const PITCH = 10;
const BAR = 4;
const MID = 84;
const MAX = 64;
const MIN = 4;
const EDGE = 720;
const FIRST = 22; // distance of the first sample of the path, under Hum
const SAMPLE = 12;
const SAMPLES = Math.floor((EDGE - FIRST) / SAMPLE) + 1;
const SPEED = 560; // of the sound, units per second
const VOICE_START = 1.75; // the voice clock when Hum starts: the start of a phrase, never a pause
const SWING = 17;
const ECHO = 27;
const STILL_TIME = 4.2;
const STILL_PHASE = STILL_TIME * 5.2;

export type Bar = { x: number; y: number; height: number; tone: 'c2' | 'c3' | 'c4' | undefined };
export type Frame = { bars: Bar[]; rib: string; ln: string; ec: string };

type Field = {
  /** Voice time in seconds. */
  t: number;
  energy: number;
  phase: number;
  /** The pointer, when it is over the band. */
  px: number | null;
  py: number;
  /** How far the sound has arrived at each sample, 0 to 1. */
  gate: Float32Array;
};

const round = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, min = 0, max = 1) => (n < min ? min : n > max ? max : n);
const distance = (k: number) => GAP + k * PITCH + BAR / 2;
const tone = (k: number) => (k < 18 ? undefined : k < 34 ? 'c2' : k < 50 ? 'c3' : 'c4');
const near = (x: number, px: number | null, width: number) =>
  px === null ? 0 : Math.exp(-((x - px) ** 2) / (2 * width ** 2));

/** A speech-like envelope: syllables inside phrases, short breaths between them. */
function voice(t: number) {
  const x = t + 5;
  const phrase = Math.max(0, Math.sin(x * 0.85) + 0.7);
  const syllable = Math.abs(Math.sin(x * 7.1 + Math.sin(x * 2.3) * 2));
  return clamp(0.04 + phrase * syllable * 0.62);
}

/** How loud bar `k` is at time `t`: three formants that move, falling off outwards. */
function spectrum(k: number, t: number) {
  const bump = (centre: number, width: number) => Math.exp(-((k - centre) ** 2) / (2 * width ** 2));
  const formants =
    bump(5 + 3 * Math.sin(t * 1.3), 4) +
    0.75 * bump(19 + 7 * Math.sin(t * 0.9 + 1), 6) +
    0.5 * bump(38 + 6 * Math.sin(t * 0.7 + 2), 8);
  const noise = Math.sin(k * 127.1) * 43758.5453;
  const jitter = 0.75 + 0.25 * Math.sin(t * 9 + (noise - Math.floor(noise)) * 6.28);
  return clamp(((formants + 0.12) / (1 + k / 26)) * jitter);
}

/** What Hum sings at time `t`, louder while the page scrolls. */
const sung = (t: number, energy: number) => clamp(voice(t) * 1.05 + energy * 0.5, 0, 1.25);

const gateAt = (gate: Float32Array, d: number) => {
  const x = clamp((d - FIRST) / SAMPLE, 0, SAMPLES - 1);
  const i = Math.floor(x);
  const j = Math.min(SAMPLES - 1, i + 1);
  return gate[i]! + (gate[j]! - gate[i]!) * (x - i);
};

/** Swing of the path at distance `d`: small at Hum, widest between 180 and 420, easing off to the edges. */
const swing = (d: number, f: Field) =>
  gateAt(f.gate, d) *
  clamp(0.25 + d / 200) *
  clamp((EDGE - d) / 300 + 0.15) *
  (0.35 + 0.8 * sung(f.t - d / SPEED, f.energy));

/** The centre line at `x`: the path, and the middle of the bar that sits there. */
function lineY(x: number, f: Field) {
  const d = Math.abs(x);
  const p = d * 0.021 - f.phase;
  const y = MID + (Math.sin(p) * 0.8 + Math.sin(p * 2.3 + 1.1) * 0.2) * swing(d, f) * SWING;
  return f.px === null ? y : y + (f.py - y) * 0.3 * near(x, f.px, 90) * gateAt(f.gate, d);
}

type Point = [x: number, y: number];

/** A smooth line through the midpoints. With `join` it goes on from the path before it. */
function smooth(points: Point[], join = false) {
  const at = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  let out = (join ? 'L' : 'M') + at(points[0]!);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const [nextX, nextY] = points[i + 1]!;
    out += `Q${at([x, y])} ${at([(x + nextX) / 2, (y + nextY) / 2])}`;
  }
  return `${out}L${at(points.at(-1)!)}`;
}

/** The path on both sides of Hum, drawn only where the sound is: ribbon, centre line and echo. */
function paths(f: Field) {
  let rib = '';
  let ln = '';
  let ec = '';
  for (const side of [-1, 1]) {
    const centre: Point[] = [];
    const echo: Point[] = [];
    const upper: Point[] = [];
    const lower: Point[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const open = f.gate[i]!;
      if (open < 0.02) {
        if (centre.length) break;
        continue;
      }
      const d = FIRST + i * SAMPLE;
      const x = side * d;
      const s = swing(d, f);
      const y = lineY(x, f);
      // The ribbon leaves Hum as a point.
      const width = (1.5 + 9 * s + 6 * near(x, f.px, 90)) * open * clamp((d - FIRST) / 70 + 0.1);
      centre.push([x, y]);
      echo.push([x, MID - Math.sin(d * 0.019 - f.phase * 0.9 + 0.6) * s * ECHO]);
      upper.push([x, y - width]);
      lower.push([x, y + width]);
    }
    if (centre.length < 3) continue;
    rib += `${smooth(upper)}${smooth(lower.reverse(), true)}Z`;
    ln += smooth(centre);
    ec += smooth(echo);
  }
  return { rib, ln, ec };
}

/** Everything that is drawn for one moment: bars in pairs, left then right, from the middle outwards. */
function frameOf(f: Field, level: (k: number) => number): Frame {
  const bars: Bar[] = [];
  for (let k = 0; k < BARS; k++)
    for (const side of [-1, 1]) {
      const x = side * distance(k);
      const v = clamp(level(k) + 0.4 * near(x, f.px, 46) * gateAt(f.gate, distance(k)));
      const centre = lineY(x, f);
      // Kept inside the box, however far the path swings.
      const height = round(Math.min(MIN + v * MAX * 2, 2 * Math.min(centre - 6, 162 - centre)));
      bars.push({ x: round(x - BAR / 2), y: round(centre - height / 2), height, tone: tone(k) });
    }
  return { bars, ...paths(f) };
}

const field = (open: number): Field => ({
  t: STILL_TIME,
  energy: 0,
  phase: STILL_PHASE,
  px: null,
  py: MID,
  gate: new Float32Array(SAMPLES).fill(open),
});
const stillLevel = (k: number) => spectrum(k, STILL_TIME) * 0.8;

/** Hum singing: the server's markup, and what a page without motion or in forced colours shows. */
export const stillFrame = (): Frame => frameOf(field(1), stillLevel);

/** Nobody sings: a row of dots and no path. `styles/band.css` draws the same before the script runs. */
export const calmFrame = (): Frame => frameOf(field(0), () => 0);

/** Brings the server-rendered band to life. Returns a function that stops it. */
export function mountBand(band: HTMLElement): () => void {
  const rects = [...band.querySelectorAll('rect')];
  const lines = (['rib', 'ln', 'ec'] as const).map(
    (name) => [name, band.querySelector(`.${name}`)!] as const,
  );
  const draw = (frame: Frame) => {
    frame.bars.forEach(({ y, height }, i) => {
      rects[i]!.setAttribute('y', String(y));
      rects[i]!.setAttribute('height', String(height));
    });
    for (const [name, path] of lines) path.setAttribute('d', frame[name]);
  };

  const f = field(1);
  const level = new Float32Array(BARS);
  let want = false; // Hum sings
  let whole = false; // the whole band is on screen
  let seated = true; // Hum has landed in the band seat, or there is no journey to say it has not
  let mark = false; // `want` changed since the last frame
  let since = -1e6; // the clock at that change, in seconds
  let quiet = false; // settled into the calm row
  let pointerX: number | null = null;
  let pointerY = MID;
  let scrolled = window.scrollY;
  let scale = 1;

  const calm = () => {
    level.fill(0);
    f.gate.fill(0);
    f.energy = 0;
    f.px = null;
    quiet = true;
    draw(calmFrame());
  };
  const still = () => {
    for (let k = 0; k < BARS; k++) level[k] = stillLevel(k);
    Object.assign(f, { t: STILL_TIME, energy: 0, phase: STILL_PHASE, px: null, py: MID });
    f.gate.fill(1);
    pointerX = null;
    quiet = false;
    draw(stillFrame());
  };

  function step(time: number, dt: number) {
    const now = time / 1000;
    if (mark) {
      mark = false;
      since = now;
    }
    const age = now - since;
    const front = age * SPEED;
    const seconds = dt / 1000;
    f.t = want ? VOICE_START + age : f.t + seconds;
    f.energy *= Math.pow(0.9, dt / 33);
    let open = 0;
    for (let i = 0; i < SAMPLES; i++) {
      // The front passes: it wakes this distance, or lets it go once Hum has stopped.
      if (front >= i * SAMPLE)
        f.gate[i]! += ((want ? 1 : 0) - f.gate[i]!) * (1 - Math.pow(want ? 0.62 : 0.8, dt / 33));
      if (f.gate[i]! < 0.004) f.gate[i] = 0;
      open = Math.max(open, f.gate[i]!);
    }
    let loudest = 0;
    for (let k = 0; k < BARS; k++) {
      const d = distance(k);
      // A swell that rides on the front.
      const splash = want
        ? 0.5 * Math.exp(-((d - front) ** 2) / (2 * 55 ** 2)) * clamp(1.15 - d / EDGE)
        : 0;
      const target =
        clamp(spectrum(k, f.t) * sung(f.t - (d - GAP) / SPEED, f.energy) + splash) *
        gateAt(f.gate, d);
      level[k]! += (target - level[k]!) * (target > level[k]! ? 0.55 : 0.2);
      if (level[k]! < 0.004) level[k] = 0;
      loudest = Math.max(loudest, level[k]!);
    }
    // The pointer eases in and out, so the path never snaps.
    if (pointerX !== null) {
      f.px = f.px === null ? pointerX : f.px + (pointerX - f.px) * 0.25;
      f.py += (pointerY - f.py) * 0.25;
    } else if (f.px !== null) {
      f.py += (MID - f.py) * 0.15;
      if (Math.abs(f.py - MID) < 1) f.px = null;
    }
    f.phase += seconds * (5.2 + f.energy * 9); // scrolling makes the sound run faster
    if (want && getJourney()?.at('band')) getHum()?.setLevel(clamp(sung(f.t, f.energy)));
    draw(frameOf(f, (k) => level[k]!));
    quiet = !want && open === 0 && loudest === 0;
  }

  const measure = () => {
    const box = band.getBoundingClientRect();
    scale = Math.max(box.width / (2 * EDGE), box.height / 168) || 1;
  };
  // Out of view with nobody singing: settle at once, so a half-faded sound never waits there frozen.
  const rest = () => {
    if (want || quiet || runner.inView || !mayMove()) return;
    mark = false;
    calm();
  };
  const sing = (on: boolean) => {
    if (on === want) return;
    want = on;
    mark = true;
    quiet = false;
    // In the band Hum's mouth follows the band (`step`), and closes when the band stops.
    if (!on && getJourney()?.at('band')) getHum()?.setLevel(0);
    runner.wake();
    rest();
  };
  // Hum sings once it has landed in its seat in the band and the whole band is in view. A page without a
  // journey (Hum is not in a seat) has the band sing while it is in view.
  const decide = () => sing(whole && seated);

  // Without motion and in forced colours the band stands in its final state; a pause only freezes it.
  const settle = () => {
    if (!mayMove() && currentMotion() !== 'paused') still();
  };

  // While motion is on the page starts with the calm band (`lib/boot.ts`), else with the still frame.
  const root = document.documentElement;
  if (root.dataset.sb === 'calm') calm();
  else for (let k = 0; k < BARS; k++) level[k] = stillLevel(k);
  delete root.dataset.sb;
  settle();

  const runner = createRunner(band, {
    frame: step,
    idle: () => quiet && !mark && !want,
    onRun: (running) => (running ? measure() : rest()),
    onView: (now) => {
      whole = now;
      decide();
    },
  });
  const unsubscribe = watchMayMove(settle);
  // The journey may start before or after this engine, and ends with the page.
  let unfollow = () => {};
  const unwatch = watchJourney((journey) => {
    unfollow();
    if (!journey) {
      seated = true;
      unfollow = () => {};
    } else {
      const update = () => {
        seated = journey.at('band');
        decide();
      };
      unfollow = journey.subscribe(update);
      seated = journey.at('band');
    }
    decide();
  });

  const onMove = (event: PointerEvent) => {
    const box = band.getBoundingClientRect();
    pointerX = (event.clientX - box.left - box.width / 2) / scale;
    pointerY = clamp((event.clientY - box.top - box.height / 2) / scale + MID, 20, 148);
  };
  const onLeave = () => {
    pointerX = null;
  };
  const onScroll = () => {
    const moved = Math.abs(window.scrollY - scrolled);
    scrolled = window.scrollY;
    if (want) f.energy = Math.min(1.6, f.energy + moved * 0.006);
  };
  band.addEventListener('pointermove', onMove, { passive: true });
  band.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);

  return () => {
    runner.destroy();
    unsubscribe();
    unwatch();
    unfollow();
    band.removeEventListener('pointermove', onMove);
    band.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', measure);
  };
}
