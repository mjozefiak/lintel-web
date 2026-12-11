// Band 5 · Hairlines that ring (wildcard). The page's own 1 px hairlines become four strings.
// A short "voice" phrase plucks them in order, and so does your pointer when it crosses one
// (tap on touch). Each string carries one step as a note that rides its vibration. At rest
// nothing runs: the loop sleeps until the next pluck, so the band costs nothing while quiet.
import { esc, f1, clamp, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, wrap, pickLang, classSetter } from './shared.js';

const BAND = 5;
const COPY = {
  en: {
    label: 'Four hairlines ring like strings when a voice or your pointer plucks them. On them, in order: Listens, Writes the notes, Prepares the actions, You approve.',
    notes: ['Listens', 'Writes the notes', 'Prepares the actions', 'You approve'],
  },
  pl: {
    label: 'Cztery cienkie linie drgają jak struny, gdy trąca je głos albo Twój kursor. Na nich, po kolei: Słucha, Pisze notatki, Przygotowuje akcje, Ty zatwierdzasz.',
    notes: ['Słucha', 'Pisze notatki', 'Przygotowuje akcje', 'Ty zatwierdzasz'],
  },
};
const YS = [34, 67, 100, 133], W = 1000, NP = 64, MODES = 5, AMAX = 24;
const flat = (y) => `M0 ${y}H${W}`;

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  const lines = YS.map((y) => `<path class="hl" d="${flat(y)}" vector-effect="non-scaling-stroke"/><path class="vib" d="${flat(y)}" stroke-opacity="0" vector-effect="non-scaling-stroke"/>`).join('');
  const notes = c.notes.map((n, i) => `<span class="sb5-note n${i}" data-i="${i}"><span class="k">${i + 1}</span>${esc(n)}</span>`).join('');
  return `<svg class="sb5-str" viewBox="0 0 ${W} 168" preserveAspectRatio="none" aria-hidden="true" focusable="false">${lines}</svg><div class="sb-in sb5-in">${notes}</div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => wrap(BAND, lang, label(lang), content(lang));

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  const vib = [...el.querySelectorAll('.sb5-str .vib')], notes = [...el.querySelectorAll('.sb5-note')];
  const lvl = levelEmitter(el), st = stateEmitter(el), set = classSetter();
  // one damped oscillator per mode per string
  const S = YS.map((y) => ({ y, q: new Float32Array(MODES), v: new Float32Array(MODES), e: 0 }));
  const OM = [...Array(MODES)].map((_, n) => 2 * Math.PI * 2.6 * (n + 1) ** 0.9), GA = OM.map((_, n) => 1.4 + 0.5 * n);
  let box = null, noteX = [], lastPtr = null, userAt = -1e9, timers = [], quiet = true, plays = 0, wasIn = false;
  const REST = 0.04 * 0.04; // per-string energy below ~1 px of amplitude: snap flat and sleep

  const measure = () => {
    box = el.getBoundingClientRect();
    noteX = notes.map((n) => { const r = n.getBoundingClientRect(); return clamp((r.left + r.width / 2 - box.left) / box.width, 0.02, 0.98); });
  };
  function pluck(i, p, s) {
    const str = S[i];
    for (let n = 0; n < MODES; n++) str.v[n] += s * Math.sin((n + 1) * Math.PI * p) * OM[n] / (n + 1) ** 1.2;
    set(notes[i], 'hit', true); clearTimeout(notes[i].__t); notes[i].__t = setTimeout(() => set(notes[i], 'hit', false), 380);
    quiet = false; runner.wake();
  }
  const disp = (str, x) => { let d = 0; for (let n = 0; n < MODES; n++) d += str.q[n] * Math.sin((n + 1) * Math.PI * x); return d; };

  // pointer: crossing a string plucks it where you crossed; a tap plucks the nearest one
  const onMove = (e) => {
    if (runner.mode !== 'on' || e.pointerType === 'touch') return;
    if (!box) measure();
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = e.clientY - b.top;
    if (lastPtr) for (let i = 0; i < 4; i++) if ((lastPtr.y - YS[i]) * (y - YS[i]) < 0) { userAt = performance.now(); pluck(i, clamp(x, 0.02, 0.98), clamp(Math.abs(y - lastPtr.y) / 40, 0.25, 1)); }
    lastPtr = { y };
  };
  const onLeave = () => { lastPtr = null; };
  const onDown = (e) => {
    if (runner.mode !== 'on') return;
    const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = e.clientY - b.top;
    let i = 0; YS.forEach((yy, k) => { if (Math.abs(yy - y) < Math.abs(YS[i] - y)) i = k; });
    userAt = performance.now(); pluck(i, clamp(x, 0.02, 0.98), 0.8);
  };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('pointerdown', onDown);
  addEventListener('resize', measure);

  // the voice: a phrase that plays the four steps in order, then a soft chord. Three times per
  // visit (every 9 s), then the band rests until the pointer plucks or the band re-enters the view.
  function phrase() {
    timers.forEach(clearTimeout); timers = [];
    if (plays >= 3) return;
    plays++;
    const go = (ms, f) => timers.push(setTimeout(() => { if (runner.running && performance.now() - userAt > 2500) f(); }, ms));
    if (!box) measure();
    [0, 1, 2, 3].forEach((i, k) => go(200 + k * 420, () => pluck(i, noteX[i], 0.75)));
    go(2100, () => S.forEach((s, i) => pluck(i, 0.5 + (i - 1.5) * 0.05, 0.3)));
    timers.push(setTimeout(phrase, 9000));
  }

  const runner = createRunner(el, {
    fps: 60,
    frame(t, dtms) {
      const dt = Math.min(dtms, 34) / 1000;
      let total = 0;
      S.forEach((str, i) => {
        let e = 0;
        for (let n = 0; n < MODES; n++) { // semi-implicit Euler, two substeps for stability
          for (let k = 0; k < 2; k++) { const h = dt / 2; str.v[n] += (-OM[n] * OM[n] * str.q[n] - 2 * GA[n] * str.v[n]) * h; str.q[n] += str.v[n] * h; }
          e += str.q[n] * str.q[n] + (str.v[n] / OM[n]) ** 2;
        }
        str.e = e; total += e;
        if (e < REST && str.flat) return;
        str.flat = e < REST;
        if (str.flat) { str.q.fill(0); str.v.fill(0); vib[i].setAttribute('d', flat(str.y)); vib[i].setAttribute('stroke-opacity', '0'); notes[i].style.setProperty('--dy', '0px'); return; }
        let d = '';
        for (let k = 0; k <= NP; k++) { const x = k / NP; d += (k ? 'L' : 'M') + f1(x * W) + ' ' + f1(str.y + clamp(disp(str, x), -1, 1) * AMAX); }
        vib[i].setAttribute('d', d);
        vib[i].setAttribute('stroke-opacity', f1(clamp((Math.sqrt(e) - 0.04) * 7)));
        notes[i].style.setProperty('--dy', f1(clamp(disp(str, noteX[i] || 0.5), -1, 1) * AMAX) + 'px');
      });
      quiet = S.every((x) => x.flat);
      lvl.emit(clamp(Math.sqrt(total) * 1.4));
      st(quiet ? 'idle' : 'listening');
      if (quiet) lvl.zero();
    },
    idle: () => quiet,
    onMode(m) { if (m === 'off') restore(); },
    onRun(on) { if (on) { measure(); if (!wasIn) plays = 0; wasIn = true; phrase(); } else { timers.forEach(clearTimeout); timers = []; lvl.zero(); wasIn = runner.inView; } },
  });

  function restore() {
    set.reset();
    S.forEach((s, i) => { s.q.fill(0); s.v.fill(0); s.flat = true; vib[i].setAttribute('d', flat(s.y)); vib[i].setAttribute('stroke-opacity', '0'); notes[i].style.removeProperty('--dy'); notes[i].classList.remove('hit'); if (!notes[i].getAttribute('style')) notes[i].removeAttribute('style'); });
    quiet = true;
  }
  const ctl = {
    el,
    unmount() {
      runner.destroy(); timers.forEach(clearTimeout); restore(); lvl.zero();
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); el.removeEventListener('pointerdown', onDown);
      removeEventListener('resize', measure); release(el, ctl);
    },
    pluck: (i, p = 0.5, s = 0.8) => pluck(i, p, s),
  };
  return register(el, ctl);
}
export const unmount = unregister;
