// Band 2s · Hum sings the spectrum, with its sound path (Phase 3f; the owner's pick at G3).
// A fork of band2.js (kept unchanged for the bands.html archive) that adds a living sound path:
// a waveform ribbon that leaves Hum on both sides and travels out through the spectrum.
//  - Sync with Hum: the ribbon's amplitude at distance d from Hum is the voice level at t - d/C,
//    so every syllable Hum sings leaves Hum as a swell and travels to the edges.
//  - Scroll: energy speeds the travel and lifts the amplitude (and the bars, as in band 2).
//  - Cursor: the path bends toward the pointer and widens around it.
// Same runner as every band (load + idle start, IntersectionObserver, hidden tab, Pause, reduced
// motion = static final frame). Writes only SVG attributes; no style="" anywhere.
import { markup as humSvg, mount as humMount } from '../../../../mascot-v2/a-hum/hum.js';
import { esc, f1, clamp, voice, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, pickLang, cleanHum } from './shared.js';

const BAND = 2;
const COPY = {
  en: { label: 'Hum, the Lintel mascot, sings: sound level bars fan out on both sides and a sound wave travels out from it.', cap: 'Listens on your Mac' },
  pl: { label: 'Hum, maskotka Lintela, śpiewa: po obu stronach rozchodzą się słupki poziomu dźwięku, a od niej płynie fala dźwięku.', cap: 'Słucha na Twoim Macu' },
};
const N = 64, GAP = 74, PITCH = 10, BW = 4, MID = 84, HMAX = 64;
const xOf = (k, side) => (side < 0 ? -(GAP + k * PITCH) - BW : GAP + k * PITCH);
const tone = (k) => (k < 18 ? '' : k < 34 ? ' c2' : k < 50 ? ' c3' : ' c4');
const hash = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };

function spec(k, t) {
  const g = (c, w) => Math.exp(-((k - c) * (k - c)) / (2 * w * w));
  const f1c = 5 + 3 * Math.sin(t * 1.3), f2c = 19 + 7 * Math.sin(t * 0.9 + 1), f3c = 38 + 6 * Math.sin(t * 0.7 + 2);
  const tilt = 1 / (1 + k / 26);
  const jit = 0.75 + 0.25 * Math.sin(t * 9 + hash(k) * 6.28);
  return clamp((g(f1c, 4) + 0.75 * g(f2c, 6) + 0.5 * g(f3c, 8) + 0.12) * tilt * jit);
}
const STATIC_T = 4.2;
const hOf = (v) => f1(4 + v * HMAX * 2);
const bar = (k, side, v) => { const h = hOf(v); return `<rect class="b${tone(k)}" x="${xOf(k, side)}" y="${f1(MID - h / 2)}" width="${BW}" height="${h}" rx="2"/>`; };

/* ---------- the sound path ---------- */
const X0 = 720, STEP = 12, NP = (2 * X0) / STEP + 1; // 121 samples across the viewBox
const C = 520;          // travel speed, viewBox units per s (Hum -> edge in about 1.4 s)
const AMAX = 40;        // peak half-swing of the line
// envelope over distance from Hum: grows out of Hum, widest at 200..420, fades to the edges
const envD = (d) => clamp(0.18 + d / 150) * clamp((X0 - d) / 260 + 0.1);
// the level Hum sang at time t (s): the band's voice, plus scroll energy
const sung = (t, energy) => clamp(voice(t * 1000, 5) * 1.05 + energy * 0.5, 0, 1.25);
/**
 * Path geometry for time t (s). Returns three d strings: ribbon (area), line, echo.
 * px/py: pointer in viewBox units (null when away). speed: phase speed multiplier (scroll).
 */
function wave(t, energy, px, py, phase) {
  const top = [], bot = [], ln = [], ec = [];
  for (let i = 0; i < NP; i++) {
    const x = -X0 + i * STEP, d = Math.abs(x);
    const lv = sung(t - d / C, energy);            // delayed: the swell travels outward
    const a = envD(d) * (0.3 + 0.85 * lv) * AMAX;   // never flat: the path hums between phrases
    const ph = d * 0.021 - phase;                    // carrier travels outward from Hum
    const y = Math.sin(ph) * 0.78 + Math.sin(ph * 2.3 + 1.1) * 0.22;
    let yy = MID + y * a;
    let w = 2 + lv * 9 * envD(d);                  // ribbon half-width
    if (px !== null) {
      const g = Math.exp(-((x - px) * (x - px)) / (2 * 90 * 90));
      yy += (py - yy) * 0.55 * g; w += 7 * g;
    }
    const e = MID + Math.sin(ph * 0.9 - 0.8) * a * 0.62;
    ln.push([x, yy]); ec.push([x, e]); top.push([x, yy - w]); bot.push([x, yy + w]);
  }
  return { rib: smooth(top) + smooth(bot.reverse(), true) + 'Z', line: smooth(ln), echo: smooth(ec) };
}
// quadratic smoothing through midpoints; `cont` continues an open path (L instead of M)
function smooth(p, cont) {
  let s = (cont ? 'L' : 'M') + f1(p[0][0]) + ' ' + f1(p[0][1]);
  for (let i = 1; i < p.length - 1; i++) s += 'Q' + f1(p[i][0]) + ' ' + f1(p[i][1]) + ' ' + f1((p[i][0] + p[i + 1][0]) / 2) + ' ' + f1((p[i][1] + p[i + 1][1]) / 2);
  const l = p[p.length - 1]; return s + 'L' + f1(l[0]) + ' ' + f1(l[1]);
}
const STATIC_PHASE = STATIC_T * 5.2;
const staticWave = () => wave(STATIC_T, 0, null, null, STATIC_PHASE);

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  let bars = '';
  for (let k = 0; k < N; k++) { const v = spec(k, STATIC_T) * 0.8; bars += bar(k, -1, v) + bar(k, 1, v); }
  const w = staticWave();
  return `<svg class="sb2-bars" viewBox="-720 0 1440 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g class="sb2-sp">${bars}</g><g class="sb2-path"><path class="rib" d="${w.rib}"/><path class="ec" d="${w.echo}"/><path class="ln" d="${w.line}"/></g></svg>
<div class="sb-in sb2-in"><div class="sb-hum sb2-hum">${humSvg.replace('data-state="idle"', 'data-state="listening"')}</div><p class="sb-cap sb2-cap">${esc(c.cap)}</p></div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => `<div class="sb sb2 sb2s" data-band="2" data-lang="${lang}" role="img" aria-label="${esc(label(lang))}">${content(lang)}</div>`;

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  el.classList.add('sb2s');
  const svg = el.querySelector('.sb2-bars');
  const rects = [...svg.querySelectorAll('.sb2-sp rect')];
  const pRib = svg.querySelector('.sb2-path .rib'), pLn = svg.querySelector('.sb2-path .ln'), pEc = svg.querySelector('.sb2-path .ec');
  const lvl = levelEmitter(el), st = stateEmitter(el);
  const cur = new Float32Array(N); for (let k = 0; k < N; k++) cur[k] = spec(k, STATIC_T) * 0.8;
  const hum = humMount(el.querySelector('.sb2-hum'), { state: 'listening', follow: true, poke: true });
  hum.pause();
  const onLevel = (e) => hum.setLevel(e.detail.level);
  el.addEventListener('band:level', onLevel);

  let runner = null;
  let px = null, py = MID, tx = null, ty = MID, energy = 0, lastY = scrollY, pokeAt = 0, scale = 1, box = null, phase = STATIC_PHASE, t0 = null;
  const measure = () => { box = el.getBoundingClientRect(); scale = Math.max(box.width / 1440, box.height / 168); };
  const onMove = (e) => { const b = el.getBoundingClientRect(); if (!box) measure(); tx = (e.clientX - b.left - b.width / 2) / scale; ty = clamp((e.clientY - b.top - b.height / 2) / scale + MID, 14, 154); };
  const onLeave = () => { tx = null; };
  const onScroll = () => { const d = Math.abs(scrollY - lastY); lastY = scrollY; energy = Math.min(1.6, energy + d * 0.006); };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure);

  runner = createRunner(el, {
    fps: 30,
    frame(tms, dt) {
      // live time starts at the static frame's moment, so the first live frame continues the static one
      const t = STATIC_T + tms / 1000;
      const env = voice(t * 1000, 5);
      energy *= Math.pow(0.9, dt / 33);
      const loud = clamp(env * 1.05 + energy * 0.5, 0, 1.25);
      let sum = 0;
      for (let k = 0; k < N; k++) {
        let target = spec(k, t) * loud;
        if (px !== null) { const d = Math.abs(Math.abs(px) - (GAP + k * PITCH)); target += 0.55 * Math.exp(-(d * d) / (2 * 46 * 46)); }
        target = clamp(target);
        cur[k] += (target - cur[k]) * (target > cur[k] ? 0.55 : 0.18);
        const h = hOf(cur[k]), y = f1(MID - h / 2), a = rects[2 * k], b = rects[2 * k + 1];
        a.setAttribute('height', h); a.setAttribute('y', y); b.setAttribute('height', h); b.setAttribute('y', y);
        if (k < 24) sum += cur[k];
      }
      // pointer eases in and out, so the path never snaps
      if (tx !== null) { px = px === null ? tx : px + (tx - px) * 0.25; py += (ty - py) * 0.25; }
      else if (px !== null) { py += (MID - py) * 0.12; if (Math.abs(py - MID) < 1) px = null; }
      phase += (dt / 1000) * (5.2 + energy * 9); // scroll makes the sound run faster
      const w = wave(t, energy, px, py, phase);
      pRib.setAttribute('d', w.rib); pLn.setAttribute('d', w.line); pEc.setAttribute('d', w.echo);
      lvl.emit(clamp(sum / 24 * 1.6));
      if (energy > 1.1 && tms - pokeAt > 2500) { pokeAt = tms; hum.poke(); }
    },
    onMode(m) { if (m === 'off') restore(); },
    onRun(on) { if (on) { hum.resume(); measure(); st('listening'); } else { hum.pause(); lvl.zero(); hum.setLevel(0); } },
  });

  function restore() {
    for (let k = 0; k < N; k++) { const v = spec(k, STATIC_T) * 0.8, h = hOf(v), y = f1(MID - h / 2); cur[k] = v; rects[2 * k].setAttribute('height', h); rects[2 * k].setAttribute('y', y); rects[2 * k + 1].setAttribute('height', h); rects[2 * k + 1].setAttribute('y', y); }
    const w = staticWave(); pRib.setAttribute('d', w.rib); pLn.setAttribute('d', w.line); pEc.setAttribute('d', w.echo);
    px = null; tx = null; py = MID; phase = STATIC_PHASE; runner && runner.reset();
    hum.setState('listening'); hum.setLevel(0);
  }

  const ctl = {
    el, hum,
    unmount() {
      runner.destroy(); restore(); lvl.zero();
      el.removeEventListener('band:level', onLevel); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      removeEventListener('scroll', onScroll); removeEventListener('resize', measure);
      hum.destroy(); cleanHum(el.querySelector('.sb2-hum svg.mx'), 'listening'); release(el, ctl);
    },
  };
  return register(el, ctl);
}
export const unmount = unregister;
