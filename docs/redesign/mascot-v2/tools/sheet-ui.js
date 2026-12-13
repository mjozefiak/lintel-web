// sheet controls (not part of the mascot budget)
(() => {
  const { C, setMotion } = window.MX;
  const all = [];
  for (const svg of document.querySelectorAll('svg.mx')) {
    const api = C[svg.dataset.c].mount(svg, { sleepAfter: svg.hasAttribute('data-sleep') ? 8000 : 0 });
    svg.__api = api; all.push(api);
  }
  for (const stage of document.querySelectorAll('[data-stage]')) {
    const api = stage.querySelector('svg.mx').__api, btns = stage.querySelectorAll('[data-set]');
    const mark = () => btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === api.state)));
    btns.forEach((b) => b.addEventListener('click', () => { api.setState(b.dataset.set); mark(); }));
    new MutationObserver(mark).observe(api.svg, { attributes: true, attributeFilter: ['data-state'] });
    const lvl = stage.querySelector('[data-level]');
    lvl.addEventListener('input', () => { const v = +lvl.value; api.setLevel(v ? v / 100 : null); if (v && api.state !== 'listening') { api.setState('listening'); mark(); } });
  }
  for (const r of document.querySelectorAll('input[name=theme]')) r.addEventListener('change', () => {
    if (r.value) document.documentElement.dataset.theme = r.value; else delete document.documentElement.dataset.theme;
  });
  document.getElementById('rm').addEventListener('change', (e) => setMotion(e.target.checked ? 'reduce' : null));
  document.getElementById('fo').addEventListener('change', (e) => all.forEach((a) => a.setFollow(e.target.checked)));
  const pb = document.getElementById('pause');
  pb.addEventListener('click', () => {
    const on = pb.getAttribute('aria-pressed') !== 'true';
    pb.setAttribute('aria-pressed', String(on)); pb.textContent = on ? 'Play animation' : 'Pause all animation';
    all.forEach((a) => (on ? a.pause() : a.resume()));
  });
  const q = new URLSearchParams(location.search);
  if (q.get('theme')) document.querySelector(`input[name=theme][value=${q.get('theme')}]`).click();
  if (q.has('reduce')) document.getElementById('rm').click();
  window.__sheet = { all };
})();
