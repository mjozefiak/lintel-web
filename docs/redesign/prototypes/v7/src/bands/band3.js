// Band 3 · Two voices, one summary. Two speakers' voice lines carry their turns from left to
// right (the loudness travels along the line), converge, and continue as one teal line that
// writes the summary: one point arrives with each turn.
import { esc, f1, clamp, talk, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, wrap, pickLang, classSetter } from './shared.js';

const BAND = 3;
const COPY = {
  en: {
    label: 'Two speakers’ voice lines take turns, then merge into one line that writes the meeting summary.',
    who: ['Ola', 'Piotr'], title: 'Summary', sub: 'Harbor sprint planning',
    pts: ['Ola fixes the two crash reports by Thursday', 'Piotr books the design review', 'The release freezes on Friday'],
  },
  pl: {
    label: 'Linie głosu dwóch rozmówców przeplatają się, a potem łączą w jedną, która zapisuje podsumowanie spotkania.',
    who: ['Ola', 'Piotr'], title: 'Podsumowanie', sub: 'Planowanie sprintu Harbor',
    pts: ['Ola naprawi oba błędy do czwartku', 'Piotr umówi przegląd projektu', 'Wydanie zamrażamy w piątek'],
  },
};

// geometry in viewBox units (0 0 800 168, stretched with non-scaling strokes)
const X0 = 96, XM0 = 430, XM1 = 600, X1 = 800, YA = 44, YB = 124, YM = 84, STEP = 8, V = 420;
const ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// turns: [speaker, start, end] in ms within the loop; each one writes a point
const P = 12500;
const TURNS = [[0, 300, 2700], [1, 3000, 5000], [2, 5400, 7000]]; // 2 = both (the decision)
const travel = (x) => ((x - X0) / V) * 1000;
const ARRIVE = TURNS.map(([, , e]) => e + travel(X1) - 200);

function env(s, t) { // loudness of speaker s (0 or 1) at time t (ms, loop-local)
  let a = 0.035;
  for (const [w, b, e] of TURNS) if ((w === s || w === 2) && t > b && t < e) a = Math.max(a, talk(t, s * 3 + 1) * Math.min(1, (t - b) / 200, (e - t) / 200) * (w === 2 ? 0.75 : 1));
  return a;
}
function paths(t) {
  let a = '', b = '', m = '';
  for (let x = X0; x <= XM1 + 0.1; x += STEP) {
    const tl = t - travel(x), k = ss(XM0, XM1, x), taper = ss(X0, X0 + 40, x);
    const ph = x * 0.07 - t * 0.006;
    const ya = YA + (YM - YA) * k + env(0, tl) * 30 * taper * Math.sin(ph) * (1 - k);
    const yb = YB + (YM - YB) * k + env(1, tl) * 30 * taper * Math.sin(ph + 1.7) * (1 - k);
    a += (x === X0 ? 'M' : 'L') + f1(x) + ' ' + f1(ya); b += (x === X0 ? 'M' : 'L') + f1(x) + ' ' + f1(yb);
  }
  for (let x = XM1 - STEP * 2; x <= X1 + 0.1; x += STEP) {
    const tl = t - travel(x), ph = x * 0.07 - t * 0.006;
    const y = YM + (env(0, tl) * Math.sin(ph) + env(1, tl) * Math.sin(ph + 1.7)) * 20 * ss(XM1 - STEP * 2, XM1 + 60, x) * (1 - ss(X1 - 60, X1, x));
    m += (x === XM1 - STEP * 2 ? 'M' : 'L') + f1(x) + ' ' + f1(y);
  }
  return [a, b, m];
}
const STATIC_T = 6300; // the shared decision: both voices along the lines, a calm final frame

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  const [a, b, m] = paths(STATIC_T);
  return `<div class="sb-in sb3-grid">
<div class="sb3-wave"><svg class="sb3-svg" viewBox="0 0 800 168" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="sa" d="${a}" vector-effect="non-scaling-stroke"/><path class="sbb" d="${b}" vector-effect="non-scaling-stroke"/><path class="sm" d="${m}" vector-effect="non-scaling-stroke"/></svg>
<p class="sb3-who a"><span class="sb-av">${esc(c.who[0][0])}</span>${esc(c.who[0])}</p><p class="sb3-who b"><span class="sb-av">${esc(c.who[1][0])}</span>${esc(c.who[1])}</p></div>
<div class="sb3-card"><p class="sb3-h"><b>${esc(c.title)}</b><span>${esc(c.sub)}</span></p><ul>${c.pts.map((p, i) => `<li data-i="${i}">${esc(p)}</li>`).join('')}</ul></div>
</div>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => wrap(BAND, lang, label(lang), content(lang));

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  const [pa, pb, pm] = el.querySelectorAll('.sb3-svg path');
  const who = el.querySelectorAll('.sb3-who'), lis = [...el.querySelectorAll('.sb3-card li')], card = el.querySelector('.sb3-card');
  const lvl = levelEmitter(el), st = stateEmitter(el);
  const set = classSetter();

  const runner = createRunner(el, {
    fps: 30,
    frame(tms) {
      const t = tms % P;
      const [a, b, m] = paths(t);
      pa.setAttribute('d', a); pb.setAttribute('d', b); pm.setAttribute('d', m);
      const ea = env(0, t), eb = env(1, t);
      set(who[0], 'on', ea > 0.1); set(who[1], 'on', eb > 0.1);
      lis.forEach((li, i) => { set(li, 'hid', t < ARRIVE[i]); set(li, 'new', t >= ARRIVE[i] && t < ARRIVE[i] + 900); });
      const writing = ARRIVE.some((x, i) => t > TURNS[i][2] && t < x);
      set(card, 'busy', writing);
      set(el, 'fade', t > P - 500);
      lvl.emit(clamp(Math.max(ea, eb) * 1.4));
      st(t > ARRIVE[2] + 300 ? 'done' : ea > 0.1 || eb > 0.1 ? 'listening' : writing ? 'thinking' : 'listening');
    },
    onMode(m) { if (m === 'off') restore(); },
    onRun(r) { if (!r) lvl.zero(); },
  });

  function restore() {
    set.reset();
    el.querySelectorAll('.on,.hid,.new,.busy').forEach((n) => n.classList.remove('on', 'hid', 'new', 'busy'));
    el.classList.remove('fade');
    const [a, b, m] = paths(STATIC_T); pa.setAttribute('d', a); pb.setAttribute('d', b); pm.setAttribute('d', m);
  }
  const ctl = { el, unmount() { runner.destroy(); restore(); lvl.zero(); release(el, ctl); } };
  return register(el, ctl);
}
export const unmount = unregister;
