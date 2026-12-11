// Band 2 · Hum sings the spectrum. Mirrored level bars (the app pill's bars at band scale) fan
// out from Hum. They follow a synthetic voice (three moving formants), rise under the cursor and
// swell when the page is scrolled. Hum listens and its orb swells with the level (fed through the
// band's own 'band:level' event, the same hook an integrator would use).
import { markup as humSvg, mount as humMount } from '../../../../mascot-v2/a-hum/hum.js';
import { esc, f1, clamp, voice, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, wrap, pickLang, cleanHum } from './shared.js';

const BAND = 2;
const COPY = {
  en: { label: 'Hum, the Lintel mascot, listens while sound level bars fan out on both sides.', cap: 'Listens on your Mac' },
  pl: { label: 'Hum, maskotka Lintela, słucha, a po obu stronach rozchodzą się słupki poziomu dźwięku.', cap: 'Słucha na Twoim Macu' },
};
const N = 64, GAP = 74, PITCH = 10, BW = 4, MID = 84, HMAX = 64;
const xOf = (k, side) => (side < 0 ? -(GAP + k * PITCH) - BW : GAP + k * PITCH);
const tone = (k) => (k < 18 ? '' : k < 34 ? ' c2' : k < 50 ? ' c3' : ' c4');
const hash = (k) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };

// spectrum 0..1 for bar k at time t (s): three moving formants over a falling tilt
function spec(k, t) {
  const g = (c, w) => Math.exp(-((k - c) * (k - c)) / (2 * w * w));
  const f1c = 5 + 3 * Math.sin(t * 1.3), f2c = 19 + 7 * Math.sin(t * 0.9 + 1), f3c = 38 + 6 * Math.sin(t * 0.7 + 2);
  const tilt = 1 / (1 + k / 26);
  const jit = 0.75 + 0.25 * Math.sin(t * 9 + hash(k) * 6.28);
  return clamp((g(f1c, 4) + 0.75 * g(f2c, 6) + 0.5 * g(f3c, 8) + 0.12) * tilt * jit);
}
const STATIC_T = 4.2; // a pleasant open vowel
const hOf = (v) => f1(4 + v * HMAX * 2);
const bar = (k, side, v) => { const h = hOf(v); return `<rect class="b${tone(k)}" x="${xOf(k, side)}" y="${f1(MID - h / 2)}" width="${BW}" height="${h}" rx="2"/>`; };

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  let bars = '';
  for (let k = 0; k < N; k++) { const v = spec(k, STATIC_T) * 0.8; bars += bar(k, -1, v) + bar(k, 1, v); }
  return `<svg class="sb2-bars" viewBox="-720 0 1440 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${bars}</svg>
<div class="sb-in sb2-in"><div class="sb-hum sb2-hum">${humSvg.replace('data-state="idle"', 'data-state="listening"')}</div><p class="sb-cap sb2-cap">${esc(c.cap)}</p></div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => wrap(BAND, lang, label(lang), content(lang));

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  const svg = el.querySelector('.sb2-bars');
  const rects = [...svg.querySelectorAll('rect')]; // pairs: [k left, k right]
  const lvl = levelEmitter(el), st = stateEmitter(el);
  const cur = new Float32Array(N); for (let k = 0; k < N; k++) cur[k] = spec(k, STATIC_T) * 0.8;
  const hum = humMount(el.querySelector('.sb2-hum'), { state: 'listening', follow: true, poke: true });
  hum.pause(); // Hum moves only while the band runs (respects off, Pause, offscreen and hidden from the first frame)
  const onLevel = (e) => hum.setLevel(e.detail.level);
  el.addEventListener('band:level', onLevel);

  // pointer (in viewBox units) and scroll energy
  let px = null, energy = 0, lastY = scrollY, pokeAt = 0, scale = 1, box = null;
  const measure = () => { box = el.getBoundingClientRect(); scale = Math.max(box.width / 1440, box.height / 168); };
  const onMove = (e) => { if (!box) measure(); const b = el.getBoundingClientRect(); px = (e.clientX - b.left - b.width / 2) / scale; };
  const onLeave = () => { px = null; };
  const onScroll = () => { const d = Math.abs(scrollY - lastY); lastY = scrollY; energy = Math.min(1.6, energy + d * 0.006); };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measure);

  const runner = createRunner(el, {
    fps: 30,
    frame(tms, dt) {
      const t = tms / 1000;
      const env = voice(tms, 5);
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
      lvl.emit(clamp(sum / 24 * 1.6));
      if (energy > 1.1 && tms - pokeAt > 2500) { pokeAt = tms; hum.poke(); }
    },
    onMode(m) { if (m === 'off') restore(); },
    onRun(on) { if (on) { hum.resume(); measure(); st('listening'); } else { hum.pause(); lvl.zero(); hum.setLevel(0); } },
  });

  function restore() {
    for (let k = 0; k < N; k++) { const v = spec(k, STATIC_T) * 0.8, h = hOf(v), y = f1(MID - h / 2); cur[k] = v; rects[2 * k].setAttribute('height', h); rects[2 * k].setAttribute('y', y); rects[2 * k + 1].setAttribute('height', h); rects[2 * k + 1].setAttribute('y', y); }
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
