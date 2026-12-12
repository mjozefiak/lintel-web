// Band 2s · Hum sings the spectrum, with its sound path (Phase 3f; choreography reworked in Phase 3g).
// The band has no Hum of its own: the page's one Hum hops into the empty seat in the middle (src/app.js,
// "Hum's journey") and calls sing(true) when it lands. Everything then starts FROM Hum:
//  - Reveal: sound travels outward at C units/s. The bars and the path at distance d wake when the front
//    gets there (G[d] goes 0 -> 1), and a swell (the landing "splash") rides on the front.
//  - Voice: the level at distance d is what Hum sang d/C seconds ago, so each syllable travels to the edges.
//  - One object: the bars are threaded on the path. The path is the centre line of the bars and moves them.
//  - sing(false): the source stops, the last sound runs out to the edges and the band settles to a calm
//    row of dots. Calm costs nothing: the runner sleeps (0 frames).
// Static frame (server render, no JS, reduced motion) = the singing frame.
// Writes only SVG attributes; no style="" anywhere. bands.html still uses the untouched band2.js.
import { esc, f1, clamp, voice, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, pickLang } from './shared.js';

const BAND = 2;
const COPY = {
  en: { label: 'Hum, the Lintel mascot, sings: sound level bars fan out on both sides and a sound wave travels out from it.', cap: 'Listens on your Mac' },
  pl: { label: 'Hum, maskotka Lintela, śpiewa: po obu stronach rozchodzą się słupki poziomu dźwięku, a od niej płynie fala dźwięku.', cap: 'Słucha na Twoim Macu' },
};
const N = 64, GAP = 74, PITCH = 10, BW = 4, MID = 84, HMAX = 64, HMIN = 4;
const EDGE = 720, D0 = 22, STEP = 12, NG = Math.floor((EDGE - D0) / STEP) + 1; // distance samples, from under Hum to the edge
const C = 560;        // sound speed, viewBox units per s (Hum -> edge in about 1.3 s)
const VOICE0 = 1.75;  // voice clock at the moment Hum starts: the start of a phrase, never a pause
const AL = 17, AE = 27; // peak swing of the path and of its echo
const dOf = (k) => GAP + k * PITCH + BW / 2;
const tone = (k) => (k < 18 ? '' : k < 34 ? ' c2' : k < 50 ? ' c3' : ' c4');
const hash = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };

function spec(k, t) {
  const g = (c, w) => Math.exp(-((k - c) * (k - c)) / (2 * w * w));
  const f1c = 5 + 3 * Math.sin(t * 1.3), f2c = 19 + 7 * Math.sin(t * 0.9 + 1), f3c = 38 + 6 * Math.sin(t * 0.7 + 2);
  const tilt = 1 / (1 + k / 26);
  const jit = 0.75 + 0.25 * Math.sin(t * 9 + hash(k) * 6.28);
  return clamp((g(f1c, 4) + 0.75 * g(f2c, 6) + 0.5 * g(f3c, 8) + 0.12) * tilt * jit);
}
// what Hum sings at voice time t (s), plus scroll energy
const sung = (t, energy) => clamp(voice(t * 1000, 5) * 1.05 + energy * 0.5, 0, 1.25);
// swing over distance: small at Hum, widest at 180..420, easing off to the edges
const envD = (d) => clamp(0.25 + d / 200) * clamp((EDGE - d) / 300 + 0.15);
const gAt = (G, d) => { const x = clamp((d - D0) / STEP, 0, NG - 1), i = Math.floor(x), j = Math.min(NG - 1, i + 1); return G[i] + (G[j] - G[i]) * (x - i); };
const near = (x, px, w) => (px === null ? 0 : Math.exp(-((x - px) * (x - px)) / (2 * w * w)));

/** Swing factor of the path at distance d (0 where the sound has not arrived). f: { t, energy, phase, px, py, G } */
const swing = (d, f) => gAt(f.G, d) * envD(d) * (0.35 + 0.8 * sung(f.t - d / C, f.energy));
const carrier = (d, phase) => { const p = d * 0.021 - phase; return Math.sin(p) * 0.8 + Math.sin(p * 2.3 + 1.1) * 0.2; };
/** Centre line at x: the path, and the centre of the bar that sits there. */
function lineY(x, f) {
  const d = Math.abs(x);
  const y = MID + carrier(d, f.phase) * swing(d, f) * AL;
  return f.px === null ? y : y + (f.py - y) * 0.3 * near(x, f.px, 90) * gAt(f.G, d);
}
function barBox(v, yc) { // keep the bar inside the 168-unit box
  const h = f1(Math.min(HMIN + v * HMAX * 2, 2 * Math.min(yc - 6, 162 - yc)));
  return [f1(yc - h / 2), h];
}
/** The path on both sides of Hum, drawn only where the sound is. Returns three d strings. */
function paths(f) {
  let rib = '', ln = '', ec = '';
  for (const side of [-1, 1]) {
    const c = [], e = [], up = [], lo = [];
    for (let i = 0; i < NG; i++) {
      if (f.G[i] < 0.02) { if (c.length) break; continue; }
      const d = D0 + i * STEP, x = side * d, s = swing(d, f), y = lineY(x, f);
      const w = (1.5 + 9 * s + 6 * near(x, f.px, 90)) * f.G[i] * clamp((d - D0) / 70 + 0.1); // the ribbon leaves Hum as a point
      c.push([x, y]); e.push([x, MID - Math.sin(d * 0.019 - f.phase * 0.9 + 0.6) * s * AE]);
      up.push([x, y - w]); lo.push([x, y + w]);
    }
    if (c.length < 3) continue;
    rib += smooth(up) + smooth(lo.reverse(), true) + 'Z'; ln += smooth(c); ec += smooth(e);
  }
  return { rib, ln, ec };
}
// quadratic smoothing through midpoints; `cont` continues an open path (L instead of M)
function smooth(p, cont) {
  let s = (cont ? 'L' : 'M') + f1(p[0][0]) + ' ' + f1(p[0][1]);
  for (let i = 1; i < p.length - 1; i++) s += 'Q' + f1(p[i][0]) + ' ' + f1(p[i][1]) + ' ' + f1((p[i][0] + p[i + 1][0]) / 2) + ' ' + f1((p[i][1] + p[i + 1][1]) / 2);
  const l = p[p.length - 1]; return s + 'L' + f1(l[0]) + ' ' + f1(l[1]);
}

/* the static singing frame */
const STATIC_T = 4.2, STATIC_PHASE = STATIC_T * 5.2;
const staticF = () => ({ t: STATIC_T, energy: 0, phase: STATIC_PHASE, px: null, py: MID, G: new Float32Array(NG).fill(1) });
const staticV = (k) => spec(k, STATIC_T) * 0.8;

export function content(lang) {
  const c = COPY[lang] || COPY.en, f = staticF(), w = paths(f);
  let bars = '';
  for (let k = 0; k < N; k++) for (const s of [-1, 1]) {
    const x = s * dOf(k), [y, h] = barBox(staticV(k), lineY(x, f));
    bars += `<rect class="b${tone(k)}" x="${f1(x - BW / 2)}" y="${y}" width="${BW}" height="${h}" rx="2"/>`;
  }
  const stops = [[0, 0], [0.18, 0.45], [0.36, 1], [0.64, 1], [0.82, 0.45], [1, 0]].map(([o, a]) => `<stop class="st" offset="${o}" stop-opacity="${a}"/>`).join('');
  return `<svg class="sb2-bars" viewBox="-720 0 1440 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="sb2s-g" gradientUnits="userSpaceOnUse" x1="-720" y1="0" x2="720" y2="0">${stops}</linearGradient></defs><g class="sb2-path"><path class="rib" d="${w.rib}"/><path class="ec" d="${w.ec}"/><path class="ln" d="${w.ln}"/></g><g class="sb2-sp">${bars}</g></svg>
<div class="sb-in sb2-in"><p class="sb-cap sb2-cap">${esc(c.cap)}</p></div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => `<div class="sb sb2 sb2s" data-band="2" data-lang="${lang}" role="img" aria-label="${esc(label(lang))}">${content(lang)}</div>`;

/**
 * mount(el, { lang, calm }) -> { el, sing(on), singing(), unmount() }
 * calm: true starts from the calm band (nobody sings yet) instead of the static singing frame.
 */
export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  el.classList.add('sb2s');
  const svg = el.querySelector('.sb2-bars');
  const rects = [...svg.querySelectorAll('.sb2-sp rect')]; // left, right, left, right … by distance
  const pRib = svg.querySelector('.rib'), pLn = svg.querySelector('.ln'), pEc = svg.querySelector('.ec');
  const lvl = levelEmitter(el), st = stateEmitter(el);
  const cur = new Float32Array(N), G = new Float32Array(NG);
  const f = { t: STATIC_T, energy: 0, phase: STATIC_PHASE, px: null, py: MID, G };
  let want = false, mark = false, since = -1e6, quiet = false; // want: Hum sings; since: live time of the last change; quiet: settled
  let tx = null, ty = MID, lastY = scrollY, scale = 1, runner = null;

  const measure = () => { const b = el.getBoundingClientRect(); scale = Math.max(b.width / 1440, b.height / 168) || 1; };
  const onMove = (e) => { const b = el.getBoundingClientRect(); tx = (e.clientX - b.left - b.width / 2) / scale; ty = clamp((e.clientY - b.top - b.height / 2) / scale + MID, 20, 148); };
  const onLeave = () => { tx = null; };
  const onScroll = () => { const d = Math.abs(scrollY - lastY); lastY = scrollY; if (want) f.energy = Math.min(1.6, f.energy + d * 0.006); };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure);

  function paint() {
    for (let k = 0; k < N; k++) for (let s = 0; s < 2; s++) {
      const x = (s ? 1 : -1) * dOf(k), v = clamp(cur[k] + 0.4 * near(x, f.px, 46) * gAt(G, dOf(k)));
      const [y, h] = barBox(v, lineY(x, f)), r = rects[2 * k + s];
      r.setAttribute('y', y); r.setAttribute('height', h);
    }
    const w = paths(f);
    pRib.setAttribute('d', w.rib); pEc.setAttribute('d', w.ec); pLn.setAttribute('d', w.ln);
  }

  runner = createRunner(el, {
    fps: 30,
    frame(tms, dt) {
      const now = tms / 1000;
      if (mark) { mark = false; since = now; }
      const age = now - since, front = age * C, sec = dt / 1000;
      f.t = want ? VOICE0 + age : f.t + sec; // Hum always starts at the start of a phrase
      f.energy *= Math.pow(0.9, dt / 33);
      let gmax = 0;
      for (let i = 0; i < NG; i++) { // the front passes: wake (or, once Hum has left, let go) at distance d
        if (front >= i * STEP) G[i] += ((want ? 1 : 0) - G[i]) * (1 - Math.pow(want ? 0.62 : 0.8, dt / 33));
        if (G[i] < 0.004) G[i] = 0; gmax = Math.max(gmax, G[i]);
      }
      let sum = 0, vmax = 0;
      for (let k = 0; k < N; k++) {
        const d = dOf(k), splash = want ? 0.5 * Math.exp(-((d - front) * (d - front)) / (2 * 55 * 55)) * clamp(1.15 - d / EDGE) : 0;
        const target = clamp(spec(k, f.t) * sung(f.t - (d - GAP) / C, f.energy) + splash) * gAt(G, d);
        cur[k] += (target - cur[k]) * (target > cur[k] ? 0.55 : 0.2);
        if (cur[k] < 0.004) cur[k] = 0;
        vmax = Math.max(vmax, cur[k]); if (k < 24) sum += cur[k];
      }
      // the pointer eases in and out, so the path never snaps
      if (tx !== null) { f.px = f.px === null ? tx : f.px + (tx - f.px) * 0.25; f.py += (ty - f.py) * 0.25; }
      else if (f.px !== null) { f.py += (MID - f.py) * 0.15; if (Math.abs(f.py - MID) < 1) f.px = null; }
      f.phase += sec * (5.2 + f.energy * 9); // scrolling makes the sound run faster
      paint();
      if (want) lvl.emit(clamp(sum / 24 * 1.6)); else lvl.zero();
      quiet = !want && gmax === 0 && vmax === 0;
    },
    idle: () => quiet && !mark && !want,
    onMode(m) { if (m === 'off') final(); },
    onRun(on) { if (on) measure(); else { lvl.zero(); rest(); } },
  });

  function final() { // the static singing frame
    for (let k = 0; k < N; k++) cur[k] = staticV(k);
    Object.assign(f, { t: STATIC_T, energy: 0, phase: STATIC_PHASE, px: null, py: MID }); G.fill(1); tx = null; quiet = false;
    paint();
  }
  function calm() { cur.fill(0); G.fill(0); f.energy = 0; f.px = null; quiet = true; paint(); }
  // out of view with nobody singing: finish settling at once, so a half-faded sound never waits there frozen
  function rest() { if (runner && !want && !quiet && !runner.inView && runner.mode === 'on') { mark = false; calm(); } }
  if (opts.calm) calm(); else { for (let k = 0; k < N; k++) cur[k] = staticV(k); G.fill(1); }

  const ctl = {
    el,
    /** Hum landed and sings (true), or left (false). */
    sing(on) { on = !!on; if (on === want) return; want = on; mark = true; quiet = false; st(on ? 'listening' : 'idle'); runner.wake(); rest(); },
    singing: () => want,
    unmount() {
      runner.destroy(); final(); lvl.zero();
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      removeEventListener('scroll', onScroll); removeEventListener('resize', measure); release(el, ctl);
    },
  };
  return register(el, ctl);
}
export const unmount = unregister;
