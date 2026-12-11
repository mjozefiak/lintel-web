// Layer 1 boot for the embed test: the SVG is already in the HTML (layer 0); the script only
// enhances it after the browser is idle. Mirrors how a Next.js island would hydrate it.
const go = async () => {
  const { c, dir } = document.body.dataset;
  const { mount } = await import(`../${dir}/${c}.js`);
  const api = mount(document.querySelector('svg.mx'), { sleepAfter: 12000 });
  const btns = document.querySelectorAll('[data-set]');
  btns.forEach((b) => b.addEventListener('click', () => {
    api.setState(b.dataset.set);
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  window.__mx = api;
};
if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 200);
