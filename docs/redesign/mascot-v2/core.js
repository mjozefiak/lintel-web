// Lintel mascot runtime (layer 1). Shared by every concept.
// No dependencies, no network, never injects <style> or style="" (CSP style-src 'self').
// It only writes CSS custom properties through CSSOM (--lx, --ly, --amp, --bd),
// toggles classes and data attributes. All motion is CSS on transform/opacity.
export const STATES = ['idle', 'listening', 'thinking', 'acting', 'done', 'sleeping', 'error'];

const all = new Set();
let px = null, py = null, raf = 0, bound = false, forced = null, io, mqR, mqH;

const reduced = () => (forced ? forced === 'reduce' : mqR.matches);
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

function init() {
  if (mqR) return;
  mqR = matchMedia('(prefers-reduced-motion: reduce)');
  mqH = matchMedia('(hover: hover) and (pointer: fine)');
  mqR.addEventListener('change', sync);
  mqH.addEventListener('change', sync);
  io = new IntersectionObserver((es) => {
    for (const e of es) {
      const m = e.target.__mx;
      if (m) { m.vis = e.isIntersecting; m.svg.toggleAttribute('data-off', !m.vis); }
    }
    kick();
  }, { rootMargin: '64px' });
}

function move(e) {
  px = e.clientX; py = e.clientY;
  const now = performance.now();
  for (const m of all) {
    if (!m.vis || now - m.tk < 400) continue; // throttle timers to ~2/s
    m.tk = now; wakeUp(m);
    m.svg.classList.add('is-track'); // someone is pointing: no idle glancing around
    clearTimeout(m.tt); m.tt = setTimeout(() => m.svg.classList.remove('is-track'), 2500);
  }
  kick();
}
function leave() { px = null; kick(); }

function bind(on) {
  if (on === bound) return;
  bound = on;
  const f = on ? 'addEventListener' : 'removeEventListener';
  window[f]('pointermove', move, { passive: true });
  window[f]('scroll', kick, { passive: true });
  document.documentElement[f]('pointerleave', leave);
}

function sync() {
  const rm = reduced();
  let follow = false;
  for (const m of all) {
    m.svg.dataset.motion = rm ? 'reduce' : 'full';
    if (m.follow && !m.paused) follow = true;
    if (rm) { m.x = m.y = 0; m.svg.style.removeProperty('--lx'); m.svg.style.removeProperty('--ly'); m.svg.style.removeProperty('--amp'); }
  }
  bind(follow && mqH.matches && !rm);
  kick();
}

// Speech-like envelope: syllables over phrases with pauses. 0..1.
function synth(t, s) {
  t = t / 1000 + s;
  const phrase = Math.max(0, Math.sin(t * 0.9) + 0.75); // short breaths between phrases
  const syl = Math.abs(Math.sin(t * 7.3 + Math.sin(t * 2.1) * 2));
  return Math.min(1, 0.06 + phrase * syl * 0.6);
}

function tick(now) {
  raf = 0;
  if (reduced()) return;
  let more = false;
  for (const m of all) if (m.vis && !m.paused) m.r = m.svg.getBoundingClientRect(); // read
  for (const m of all) if (m.vis && !m.paused) more = step(m, now) || more;          // write
  if (more) kick();
}

function step(m, now) {
  const r = m.r, cx = r.left + r.width / 2, cy = r.top + r.height / 2, s = m.svg.style;
  let t = m.look, tx = 0, ty = 0, near = false;
  if (t && t.getBoundingClientRect) { const b = t.getBoundingClientRect(); t = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
  if (!t && m.follow && bound && px !== null) t = { x: px, y: py };
  if (t) {
    const dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (r.width * 2.5 + 40));
    tx = (dx / d) * k; ty = (dy / d) * k;
    near = !m.look && d < r.width * 0.75;
  }
  m.x += (tx - m.x) * 0.14; m.y += (ty - m.y) * 0.14;
  s.setProperty('--lx', m.x.toFixed(3));
  s.setProperty('--ly', m.y.toFixed(3));
  if (near !== m.near) { m.near = near; m.svg.classList.toggle('is-near', near); }
  let more = Math.abs(tx - m.x) > 0.003 || Math.abs(ty - m.y) > 0.003;
  if (m.state === 'listening' && m.level === null) { s.setProperty('--amp', synth(now, m.seed).toFixed(3)); more = true; }
  return more;
}

function flash(m, cls, ms) {
  m.svg.classList.remove(cls); // re-add two frames later so the CSS animation restarts
  requestAnimationFrame(() => requestAnimationFrame(() => {
    m.svg.classList.add(cls);
    clearTimeout(m[cls]);
    m[cls] = setTimeout(() => m.svg.classList.remove(cls), ms);
  }));
}

function armSleep(m) {
  clearTimeout(m.zt);
  if (m.sleepAfter && !m.paused) m.zt = setTimeout(() => { if (m.state === 'idle') { m.dozed = true; setState(m, 'sleeping'); } }, m.sleepAfter);
}
function wakeUp(m) {
  if (m.dozed && m.state === 'sleeping') { m.dozed = false; setState(m, 'idle'); flash(m, 'is-wake', 600); }
  else if (m.sleepAfter && m.state === 'idle') armSleep(m);
}

function setState(m, name) {
  if (!STATES.includes(name)) return;
  if (name !== 'sleeping') m.dozed = false;
  m.state = name;
  m.svg.dataset.state = name;
  if (name !== 'listening' && m.level === null) m.svg.style.removeProperty('--amp');
  armSleep(m);
  kick();
}

/**
 * Mount (or hydrate) a mascot.
 * el: the server-rendered <svg class="mx ..."> or a container to inject `markup` into.
 * opts: { state, size, follow = true, poke = true, sleepAfter = 0 }
 */
export function createMascot(el, markup, opts = {}) {
  init();
  let svg = el.matches('svg.mx') ? el : el.querySelector('svg.mx'), injected = false;
  if (!svg) { el.insertAdjacentHTML('beforeend', markup); svg = el.lastElementChild; injected = true; }
  if (opts.size) { svg.setAttribute('width', opts.size); svg.setAttribute('height', opts.size); }
  const m = {
    svg, x: 0, y: 0, tk: 0, vis: false, near: false, look: null, level: null, paused: false, dozed: false,
    follow: opts.follow !== false, sleepAfter: opts.sleepAfter || 0, seed: Math.random() * 50,
    state: svg.dataset.state || 'idle',
  };
  svg.__mx = m;
  svg.style.setProperty('--bd', (-Math.random() * 6).toFixed(2) + 's'); // de-sync blinks
  const poke = () => { if (m.state === 'sleeping') { m.dozed = false; setState(m, 'idle'); } flash(m, 'is-poke', 650); };
  if (opts.poke !== false) svg.addEventListener('click', poke);
  all.add(m);
  io.observe(svg);
  setState(m, opts.state || m.state);
  sync();
  return {
    svg,
    get state() { return m.state; },
    setState: (n) => setState(m, n),
    /** Real input level 0..1 while listening; null returns to the built-in synthetic voice. */
    setLevel(v) { m.level = v == null ? null : Math.max(0, Math.min(1, v)); if (m.level !== null && !reduced()) svg.style.setProperty('--amp', m.level.toFixed(3)); kick(); },
    /** Look at an element or {x, y} in viewport px; null returns to the pointer. */
    lookAt(t) { m.look = t || null; kick(); },
    setFollow(on) { m.follow = !!on; sync(); },
    poke,
    pause() { m.paused = true; svg.setAttribute('data-paused', ''); clearTimeout(m.zt); sync(); },
    resume() { m.paused = false; svg.removeAttribute('data-paused'); armSleep(m); sync(); },
    destroy() {
      all.delete(m); io.unobserve(svg); clearTimeout(m.zt); svg.removeEventListener('click', poke);
      delete svg.__mx; if (injected) svg.remove(); sync();
    },
  };
}

/** Force motion for every mascot on the page: 'reduce' | 'full' | null (follow the OS setting). */
export function setMotion(mode) { init(); forced = mode || null; sync(); }
