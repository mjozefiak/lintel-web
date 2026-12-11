// Sound bands: shared runtime. No dependencies, no network, no innerHTML of user text,
// never writes style="" (CSP style-src 'self'): only classes, SVG attributes and CSSOM
// custom properties (el.style.setProperty), which CSP allows.
//
// Every band module exports:
//   markup(lang)        -> static final-frame HTML string (Node-safe, used for prerendering)
//   mount(el, opts)     -> controller { unmount, el }; hydrates the markup already in el
//   unmount(el)         -> stops everything and restores the static final frame
// Events dispatched on el (bubbling):
//   'band:level' detail { level: 0..1 }                      ~20 Hz while live, a final 0 when it stops
//   'band:state' detail { state: 'idle'|'listening'|'thinking'|'acting'|'done' }  Hum's state names

const root = () => document.documentElement;

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pickLang = (el, opts = {}) => {
  const l = (opts.lang || (el && el.dataset.lang) || (el && el.closest && el.closest('[lang]') && el.closest('[lang]').lang) || 'en').toLowerCase();
  return l.startsWith('pl') ? 'pl' : 'en';
};
export const f1 = (n) => Math.round(n * 10) / 10;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** Deterministic PRNG (Park–Miller), so the static frame and the first live frame agree. */
export function rng(seed = 7) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Speech-like envelope 0..1: syllables inside phrases, short breaths between them. t in ms. */
export function voice(t, seed = 0) {
  const x = t / 1000 + seed;
  const phrase = Math.max(0, Math.sin(x * 0.85) + 0.7);
  const syl = Math.abs(Math.sin(x * 7.1 + Math.sin(x * 2.3) * 2));
  return clamp(0.04 + phrase * syl * 0.62);
}

/** Syllables without long pauses, for scripted speaking turns (the caller decides when someone talks). */
export function talk(t, seed = 0) {
  const x = t / 1000 + seed;
  return clamp(0.16 + 0.8 * Math.abs(Math.sin(x * 7.1 + Math.sin(x * 2.3) * 2)) * (0.65 + 0.35 * Math.sin(x * 1.7)));
}

/**
 * Motion mode of the page: 'off' (reduced motion or ?motion=off or html[data-motion=off]),
 * 'paused' (html[data-motion=paused], the v7 global Pause) or 'on'.
 */
export function motionMode() {
  if (typeof location !== 'undefined' && /[?&]motion=off\b/.test(location.search)) return 'off';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'off';
  const m = root().getAttribute('data-motion');
  return m === 'off' ? 'off' : m === 'paused' ? 'paused' : 'on';
}

/** Throttled level emitter. emit(v) sends at most every `every` ms; zero() always flushes a 0. */
export function levelEmitter(el, every = 50) {
  let last = -1, at = 0;
  const send = (v) => { last = v; at = performance.now(); el.dispatchEvent(new CustomEvent('band:level', { detail: { level: v }, bubbles: true })); };
  return {
    emit(v) { v = Math.round(clamp(v) * 100) / 100; if (performance.now() - at < every || Math.abs(v - last) < 0.02) return; send(v); },
    zero() { if (last !== 0) send(0); },
  };
}
export function stateEmitter(el) {
  let cur = null;
  return (s) => { if (s === cur) return; cur = s; el.dispatchEvent(new CustomEvent('band:state', { detail: { state: s }, bubbles: true })); };
}

// One shared watcher of page-level motion state for all runners.
const runners = new Set();
let watching = false;
function watchPage() {
  if (watching) return; watching = true;
  const all = () => runners.forEach((r) => r.sync());
  new MutationObserver(all).observe(root(), { attributes: true, attributeFilter: ['data-motion'] });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', all);
  document.addEventListener('visibilitychange', all);
}
let booted = false;
const bootWaiters = [];
function whenBooted(cb) {
  if (booted) return cb();
  bootWaiters.push(cb);
  if (bootWaiters.length > 1) return;
  const ric = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  const go = () => ric(() => { booted = true; bootWaiters.splice(0).forEach((f) => f()); }, { timeout: 1500 });
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
}

/**
 * Runner: a pausable clock that only ticks while the band is enhanced, in view, the tab is
 * visible and motion is 'on'. Starts after load + idle (never competes with LCP).
 *   frame(t, dt)  called at most `fps` times a second; t = live time in ms (stops while paused)
 *   onMode(mode)  'on' | 'paused' | 'off' whenever it changes (off = show the final frame)
 *   onRun(bool)   whenever ticking starts/stops (pause child mascots, flush level 0 …)
 *   idle()        return true when nothing moves, so the loop sleeps until wake() (band 5)
 */
export function createRunner(el, { frame, onMode, onRun, fps = 30, idle, margin = '80px' } = {}) {
  const r = { t: 0, running: false, inView: false, ready: false, mode: null, raf: 0, last: 0, acc: 0, frames: 0, dead: false };
  const step = 1000 / fps;
  const loop = (now) => {
    r.raf = 0;
    if (!r.running) return;
    const dt = Math.min(100, now - (r.last || now)); r.last = now; r.acc += dt;
    r.frames++; el.__sbFrames = (el.__sbFrames || 0) + 1;
    if (r.acc >= step - 1) { const d = r.acc; r.acc = 0; r.t += d; frame && frame(r.t, d); }
    if (idle && idle()) { r.sleeping = true; return; }
    r.raf = requestAnimationFrame(loop);
  };
  r.wake = () => { if (r.running && !r.raf) { r.sleeping = false; r.last = 0; r.raf = requestAnimationFrame(loop); } };
  r.sync = () => {
    if (r.dead) return;
    const mode = motionMode();
    if (mode !== r.mode) { r.mode = mode; el.classList.toggle('is-live', r.ready && mode !== 'off'); el.dataset.motion = mode; onMode && onMode(mode); }
    const run = r.ready && r.inView && !document.hidden && mode === 'on';
    if (run === r.running) return;
    r.running = run;
    if (run) { r.last = 0; r.raf = requestAnimationFrame(loop); } else if (r.raf) { cancelAnimationFrame(r.raf); r.raf = 0; }
    onRun && onRun(run);
  };
  const io = new IntersectionObserver((es) => { r.inView = es[es.length - 1].isIntersecting; r.sync(); }, { rootMargin: margin });
  io.observe(el);
  runners.add(r); watchPage();
  whenBooted(() => { if (r.dead) return; r.ready = true; r.mode = null; r.sync(); });
  r.reset = () => { r.t = 0; };
  r.destroy = () => {
    r.dead = true; io.disconnect(); runners.delete(r);
    if (r.raf) cancelAnimationFrame(r.raf); r.raf = 0;
    if (r.running) { r.running = false; onRun && onRun(false); }
    el.classList.remove('is-live'); delete el.dataset.motion;
  };
  return r;
}

/** Per-element registry so unmount(el) works without keeping the controller. */
const KEY = '__sb';
export function register(el, ctl) { if (el[KEY]) el[KEY].unmount(); el[KEY] = ctl; return ctl; }
export function unregister(el) { const c = el[KEY]; if (c) { delete el[KEY]; c.unmount(); } }
export function release(el, ctl) { if (el[KEY] === ctl) delete el[KEY]; }

/** Ensure the static markup is present: hydrate when prerendered in this language, inject otherwise. */
export function ensureMarkup(el, band, lang, content, label) {
  const ok = el.querySelector(':scope > .sb-in') && el.dataset.lang === lang;
  if (!ok) el.innerHTML = content(lang); // trusted constant strings only, never user input
  el.dataset.lang = lang; el.dataset.band = String(band);
  el.classList.add('sb', 'sb' + band);
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', label(lang));
  return !ok;
}

/** Root attributes for the static markup (role=img keeps the decorative band out of the reading order). */
export const wrap = (band, lang, label, inner) => `<div class="sb sb${band}" data-band="${band}" data-lang="${lang}" role="img" aria-label="${esc(label)}">${inner}</div>`;

/** Return a hydrated Hum SVG to its server-rendered state after its controller is destroyed. */
export function cleanHum(svg, state) {
  if (!svg) return;
  ['--bd', '--lx', '--ly', '--amp'].forEach((p) => svg.style.removeProperty(p));
  if (!svg.getAttribute('style')) svg.removeAttribute('style');
  ['data-motion', 'data-paused', 'data-off'].forEach((a) => svg.removeAttribute(a));
  svg.classList.remove('is-track', 'is-near', 'is-poke', 'is-wake');
  svg.dataset.state = state;
}

/** Toggle classes only when they change (keeps per-frame DOM writes near zero). reset() forgets. */
export function classSetter() {
  let m = new WeakMap();
  const f = (n, c, v) => { let o = m.get(n); if (!o) m.set(n, (o = {})); if (o[c] === v) return; o[c] = v; n.classList.toggle(c, v); };
  f.reset = () => { m = new WeakMap(); };
  return f;
}
