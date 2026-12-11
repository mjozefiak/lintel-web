// Preview controller: theme, language and motion toggles, plus the hook readouts.
// Bands are mounted after load + idle (the runner also waits), exactly as a page would.
const root = document.documentElement;
const mods = {};
const bands = [...document.querySelectorAll('.sb[data-band]')];
const press = (sel, v, attr) => document.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === v)));

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-pv-theme]');
  if (t) { const v = t.getAttribute('data-pv-theme'); v === 'system' ? root.removeAttribute('data-theme') : root.setAttribute('data-theme', v); press('[data-pv-theme]', v, 'data-pv-theme'); return; }
  const m = e.target.closest('[data-pv-motion]');
  if (m) { const v = m.getAttribute('data-pv-motion'); if (root.getAttribute('data-motion') !== 'off') root.setAttribute('data-motion', v); press('[data-pv-motion]', v, 'data-pv-motion'); return; }
  const l = e.target.closest('[data-pv-lang]');
  if (l) { setLang(l.getAttribute('data-pv-lang')); }
});

function setLang(lang) {
  root.lang = lang; press('[data-pv-lang]', lang, 'data-pv-lang');
  bands.forEach((el) => { const mod = mods[el.dataset.band]; if (!mod) return; mod.unmount(el); mod.mount(el, { lang }); });
}

// Hook readouts: what an integrator would wire to Hum.
bands.forEach((el) => {
  const sec = el.closest('.pv-sec'); if (!sec) return;
  const meter = sec.querySelector('meter'), out = sec.querySelector('output');
  el.addEventListener('band:level', (e) => { meter.value = e.detail.level; });
  el.addEventListener('band:state', (e) => { out.value = e.detail.state; });
});

const q = new URLSearchParams(location.search);
if (/[?&]motion=off\b/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches) root.setAttribute('data-motion', 'off');
else root.setAttribute('data-motion', q.get('motion') === 'paused' ? 'paused' : 'on'); // ?motion=paused mirrors v7's persisted Pause
if (q.get('motion') === 'paused') press('[data-pv-motion]', 'paused', 'data-pv-motion');
if (q.get('theme') === 'light' || q.get('theme') === 'dark') { root.setAttribute('data-theme', q.get('theme')); press('[data-pv-theme]', q.get('theme'), 'data-pv-theme'); }

const boot = async () => {
  for (const el of bands) {
    const n = el.dataset.band;
    mods[n] = mods[n] || await import(`./band${n}.js`);
    mods[n].mount(el, { lang: q.get('lang') || el.dataset.lang });
  }
  if (q.get('lang') === 'pl') press('[data-pv-lang]', 'pl', 'data-pv-lang'), (root.lang = 'pl');
  window.__bands = { mods, bands, setLang };
};
const ric = window.requestIdleCallback || ((f) => setTimeout(f, 200));
if (document.readyState === 'complete') ric(boot, { timeout: 1500 }); else addEventListener('load', () => ric(boot, { timeout: 1500 }), { once: true });
