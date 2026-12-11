// Band 1 · Voice to words to follow-ups. A live level waveform (the app pill's bars, at band
// scale); each spoken word first appears as a pulse of sound, then resolves into its text; the
// promise in the sentence is underlined and a chip flies to its prepared follow-up.
import { esc, f1, clamp, rng, voice, createRunner, levelEmitter, stateEmitter, register, unregister, release, ensureMarkup, wrap, pickLang, classSetter } from './shared.js';

const BAND = 1;
const COPY = {
  en: {
    label: 'A voice turns into transcript words, and the promises in them become three prepared follow-ups: a ticket, an invite and an email.',
    caps: ['Listens on your Mac', 'Writes it down', 'Prepares the follow-ups'],
    lines: [
      { who: 'Ola', pre: 'I’ll', key: 'fix the two crash reports', post: 'by Thursday.' },
      { who: 'Piotr', pre: 'I’ll', key: 'book the design review', post: 'for the export.' },
      { who: 'You', pre: 'I’ll', key: 'send the freeze notice', post: 'to support today.' },
    ],
    chips: [['Ticket', 'Fix the two crash reports'], ['Invite', 'Design review for the export'], ['Email', 'Freeze notice to support']],
  },
  pl: {
    label: 'Głos zamienia się w słowa transkrypcji, a obietnice z tych słów w trzy przygotowane akcje: zgłoszenie, zaproszenie i e-mail.',
    caps: ['Słucha na Twoim Macu', 'Zapisuje', 'Przygotowuje akcje'],
    lines: [
      { who: 'Ola', pre: 'Do czwartku', key: 'naprawię oba zgłoszone błędy.', post: '' },
      { who: 'Piotr', pre: '', key: 'Umówię przegląd projektu', post: 'eksportu.' },
      { who: 'Ty', pre: 'Dziś', key: 'wyślę supportowi info', post: 'o zamrożeniu.' },
    ],
    chips: [['Zgłoszenie', 'Napraw oba zgłoszone błędy'], ['Zaproszenie', 'Przegląd projektu eksportu'], ['E-mail', 'Informacja o zamrożeniu']],
  },
};

const NB = 32; // bars
// Static frame: a frozen stretch of speech (deterministic, same on server and client).
function staticLevels() {
  const r = rng(11), out = [];
  for (let i = 0; i < NB; i++) out.push(clamp(voice(1900 + i * 90, 3) * 0.9 + r() * 0.12));
  return out;
}
const bar = (i, v) => { const h = f1(6 + v * 52); return `<rect x="${2 + i * 8}" y="${f1(32 - h / 2)}" width="4" height="${h}" rx="2"/>`; };
const words = (s, cls = '') => s.split(/\s+/).filter(Boolean).map((w) => `<span class="w${cls}">${esc(w)}</span>`).join(' ');

export function content(lang) {
  const c = COPY[lang] || COPY.en;
  const lv = staticLevels();
  const lines = c.lines.map((l, i) => `<p class="sb1-ln" data-i="${i}"><b>${esc(l.who)}</b><span class="q">${l.pre ? words(l.pre) + ' ' : ''}<span class="k">${words(l.key)}</span>${l.post ? ' ' + words(l.post) : ''}</span></p>`).join('');
  const chips = c.chips.map(([tile, t], i) => `<li class="sb-card sb1-chip" data-i="${i}"><span class="sb-tile">${esc(tile)}</span><span class="sb-t">${esc(t)}</span></li>`).join('');
  return `<div class="sb-in sb1-grid">
<div class="sb1-col a"><p class="sb-cap"><span class="sb1-dot"></span>${esc(c.caps[0])}</p><svg class="sb1-wave" viewBox="0 0 256 64" width="256" height="64" aria-hidden="true" focusable="false"><g class="bars">${lv.map((v, i) => bar(i, v)).join('')}</g></svg></div>
<div class="sb1-col b"><p class="sb-cap">${esc(c.caps[1])}</p><div class="sb1-lines">${lines}</div></div>
<div class="sb1-col c"><p class="sb-cap">${esc(c.caps[2])}</p><ul class="sb1-chips">${chips}</ul></div>
</div><span class="sb1-fly sb-tile" aria-hidden="true"></span>`;
}
export const label = (lang) => (COPY[lang] || COPY.en).label;
export const markup = (lang = 'en') => wrap(BAND, lang, label(lang), content(lang));

// ---- timeline (pure function of t, so pause/resume and replays are exact) ----
const P = 13500, W_SPEAK = 150, W_RES = 45;
function plan(el) {
  const lines = [...el.querySelectorAll('.sb1-ln')].map((ln, i) => {
    const ws = [...ln.querySelectorAll('.w')];
    const s = 400 + i * 3100, e = s + ws.length * W_SPEAK + 250, k = e + ws.length * W_RES + 200;
    return { ln, ws, s, e, k, key: ln.querySelector('.k') };
  });
  return { lines, end: lines[lines.length - 1].k + 900 };
}

export function mount(el, opts = {}) {
  const lang = pickLang(el, opts);
  ensureMarkup(el, BAND, lang, content, label);
  const rects = [...el.querySelectorAll('.sb1-wave rect')];
  const chips = [...el.querySelectorAll('.sb1-chip')];
  const caps = [...el.querySelectorAll('.sb-cap')];
  const fly = el.querySelector('.sb1-fly');
  const pl = plan(el);
  const lvl = levelEmitter(el), st = stateEmitter(el);
  const hist = staticLevels(); let pushAt = 0, cur = 0;
  const set = classSetter();
  const flown = [false, false, false];

  function launch(i) {
    const from = pl.lines[i].key.getBoundingClientRect(), to = chips[i].querySelector('.sb-tile').getBoundingClientRect(), b = el.getBoundingClientRect();
    fly.textContent = chips[i].querySelector('.sb-tile').textContent;
    const s = fly.style;
    s.setProperty('--x0', f1(from.left - b.left) + 'px'); s.setProperty('--y0', f1(from.top - b.top + from.height / 2 - 11) + 'px');
    s.setProperty('--x1', f1(to.left - b.left) + 'px'); s.setProperty('--y1', f1(to.top - b.top) + 'px');
    fly.classList.remove('go'); void fly.offsetWidth; fly.classList.add('go');
  }

  function apply(t) {
    const x = t % P;
    let speaking = 0, state = 'listening';
    pl.lines.forEach((L, i) => {
      if (x >= L.s && x < L.s + L.ws.length * W_SPEAK) { // one pulse per spoken word, synced to the word capsules
        const j = Math.floor((x - L.s) / W_SPEAK), ph = ((x - L.s) % W_SPEAK) / W_SPEAK;
        speaking = Math.max(0.12, (0.5 + 0.5 * Math.abs(Math.sin(j * 12.9898 + i * 78.233))) * Math.sin(Math.PI * ph) ** 0.6);
      }
      L.ws.forEach((w, j) => {
        const heard = x >= L.s + j * W_SPEAK, written = x >= L.e + j * W_RES;
        set(w, 'hid', !heard); set(w, 'snd', heard && !written);
      });
      const hl = x >= L.k;
      set(L.key, 'hl', hl);
      set(chips[i], 'hid', x < L.k + 520);
      if (hl && x < L.k + 120 && !flown[i]) { flown[i] = true; launch(i); }
      if (x < L.k) flown[i] = false;
      if (x >= L.e && x < L.k) state = 'thinking';
      if (x >= L.k && x < L.k + 700) state = 'acting';
    });
    if (x >= pl.end) state = 'done';
    set(el, 'fade', x > P - 450);
    set(caps[0], 'on', speaking > 0); set(caps[1], 'on', state === 'thinking'); set(caps[2], 'on', state === 'acting');
    st(state);
    return speaking;
  }

  const runner = createRunner(el, {
    fps: 30,
    frame(t) {
      const speaking = apply(t);
      const target = speaking || 0.03 + 0.03 * Math.abs(Math.sin(t / 300));
      cur += (target - cur) * (target > cur ? 0.7 : 0.3);
      if (t - pushAt > 60) { pushAt = t; hist.shift(); hist.push(cur); }
      for (let i = 0; i < NB; i++) { const h = f1(6 + hist[i] * 52); rects[i].setAttribute('height', h); rects[i].setAttribute('y', f1(32 - h / 2)); }
      lvl.emit(cur);
    },
    onMode(m) { if (m === 'off') restore(); },
    onRun(on) { if (!on) lvl.zero(); },
  });

  function restore() { // the static final frame
    set.reset(); flown.fill(false);
    el.querySelectorAll('.hid,.snd,.go,.on,.fade').forEach((n) => n.classList.remove('hid', 'snd', 'go', 'on', 'fade'));
    el.classList.remove('fade');
    pl.lines.forEach((L) => L.key.classList.add('hl'));
    staticLevels().forEach((v, i) => { const h = f1(6 + v * 52); rects[i].setAttribute('height', h); rects[i].setAttribute('y', f1(32 - h / 2)); });
    st('done');
  }

  const ctl = {
    el,
    unmount() { runner.destroy(); restore(); lvl.zero(); release(el, ctl); },
    replay() { runner.reset(); },
  };
  return register(el, ctl);
}
export const unmount = unregister;
