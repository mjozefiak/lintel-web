// Band 4 · Hum's ring prepares the actions. An oscilloscope trace drawn in the shape of the app
// ring (300° with the 60° cut at the upper left) pulses around Hum with the voice. At the end of
// each phrase a prepared card leaves the ring and settles at the side; Hum nods it out (acting),
// then beams when all are ready (done).
import { markup as humSvg, mount as humMount } from '../../../../mascot-v2/a-hum/hum.js';
import { esc, f1, clamp, talk, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, wrap, pickLang, classSetter, cleanHum } from './shared.js';

const BAND = 4;
const COPY = {
  en: {
    label: 'Hum listens inside a ring that pulses with speech; at the end of each phrase a prepared follow-up card leaves the ring.',
    cards: [['Notes', 'Harbor sprint planning'], ['Invite', 'Design review, Wed 14:00'], ['Email', 'Freeze notice to support'], ['Ticket', 'Fix the two crash reports']],
  },
  pl: {
    label: 'Hum słucha wewnątrz pierścienia, który pulsuje w rytm mowy; po każdym zdaniu z pierścienia wychodzi przygotowana akcja.',
    cards: [['Notatki', 'Sprint Harbor'], ['Zaproszenie', 'Przegląd projektu'], ['E-mail', 'Informacja o zamrożeniu'], ['Zgłoszenie', 'Napraw oba błędy']],
  },
};
const R = 66, PTS = 100, CUT0 = 255, SPAN = 300; // degrees, clockwise on screen; the cut is 195°..255°
function ring(t, amp) {
  let d = '';
  for (let i = 0; i <= PTS; i++) {
    const u = i / PTS, ph = ((CUT0 + u * SPAN) * Math.PI) / 180;
    const taper = Math.sin(Math.PI * u) ** 0.6;
    const w = 6 * Math.sin(5 * ph + 3 * t) + 4 * Math.sin(9 * ph - 5 * t) + 2.5 * Math.sin(14 * ph + 8 * t);
    const r = R + amp * w * taper;
    d += (i ? 'L' : 'M') + f1(r * Math.cos(ph)) + ' ' + f1(r * Math.sin(ph));
  }
  return d;
}
const STATIC_AMP = 0.22, STATIC_T = 1.3;
const P = 12000;
const PHRASES = [[300, 2300], [2700, 4500], [4900, 6700], [7100, 8600]];
const EMIT = PHRASES.map(([, e]) => e + 150);
const DONE = EMIT[3] + 700;

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  const cards = c.cards.map(([tile, t], i) => `<li class="sb-card sb4-card s${i}" data-i="${i}"><span class="sb-tile">${esc(tile)}</span><span class="sb-t">${esc(t)}</span></li>`).join('');
  return `<div class="sb-in sb4-in">
<div class="sb4-core"><svg class="sb4-ring" viewBox="-92 -92 184 184" aria-hidden="true" focusable="false"><path class="echo" d="${ring(STATIC_T - 0.25, STATIC_AMP * 0.8)}"/><path class="trace" d="${ring(STATIC_T, STATIC_AMP)}"/></svg>
<div class="sb-hum sb4-hum">${humSvg.replace('data-state="idle"', 'data-state="done"')}</div></div>
<ul class="sb4-cards">${cards}</ul></div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => wrap(BAND, lang, label(lang), content(lang));

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  const trace = el.querySelector('.sb4-ring .trace'), echo = el.querySelector('.sb4-ring .echo'), core = el.querySelector('.sb4-core');
  const cards = [...el.querySelectorAll('.sb4-card')];
  const lvl = levelEmitter(el), st = stateEmitter(el), set = classSetter();
  const hum = humMount(el.querySelector('.sb4-hum'), { state: 'done', follow: true, poke: true });
  hum.pause(); // Hum moves only while the band runs (respects off, Pause, offscreen and hidden from the first frame)
  const onLevel = (e) => hum.setLevel(e.detail.level);
  const onState = (e) => hum.setState(e.detail.state);
  el.addEventListener('band:level', onLevel); el.addEventListener('band:state', onState);
  let amp = STATIC_AMP, prev = STATIC_AMP;

  const runner = createRunner(el, {
    fps: 30,
    frame(tms) {
      const x = tms % P, t = tms / 1000;
      let speaking = false;
      for (const [b, e] of PHRASES) if (x > b && x < e) speaking = true;
      const target = speaking ? 0.2 + talk(tms, 9) * 0.95 : 0.12;
      amp += (target - amp) * (target > amp ? 0.5 : 0.2);
      trace.setAttribute('d', ring(t, amp));
      echo.setAttribute('d', ring(t - 0.25, prev * 0.85)); prev += (amp - prev) * 0.3;
      cards.forEach((c, i) => set(c, 'hid', x < EMIT[i]));
      const emitting = EMIT.some((e) => x >= e && x < e + 450);
      set(core, 'emit', emitting);
      set(el, 'fade', x > P - 500);
      lvl.emit(speaking ? clamp(amp * 0.9) : 0);
      st(x >= DONE ? 'done' : EMIT.some((e) => x >= e && x < e + 1100) ? 'acting' : 'listening');
    },
    onMode(m) { if (m === 'off') restore(); },
    onRun(on) { if (on) hum.resume(); else { hum.pause(); lvl.zero(); } },
  });

  function restore() {
    set.reset();
    el.querySelectorAll('.hid,.emit').forEach((n) => n.classList.remove('hid', 'emit'));
    el.classList.remove('fade');
    trace.setAttribute('d', ring(STATIC_T, STATIC_AMP)); echo.setAttribute('d', ring(STATIC_T - 0.25, STATIC_AMP * 0.8));
    hum.setState('done');
  }
  const ctl = {
    el, hum,
    unmount() {
      runner.destroy(); restore(); lvl.zero();
      el.removeEventListener('band:level', onLevel); el.removeEventListener('band:state', onState);
      hum.destroy(); cleanHum(el.querySelector('.sb4-hum svg.mx'), 'done'); release(el, ctl);
    },
  };
  return register(el, ctl);
}
export const unmount = unregister;
