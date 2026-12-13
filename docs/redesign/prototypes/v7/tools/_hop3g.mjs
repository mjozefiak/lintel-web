// Film strip of a hop: node tools/_hop3g.mjs <desktop|mobile> <band|corner|hero> <out.png> [port]. Steps the WAAPI clock, so it is deterministic.
import { chromium } from '@playwright/test';
const [vp, to, out, port = 4317] = process.argv.slice(2); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ channel: 'chrome' }); const mob = vp === 'mobile';
const ctx = await b.newContext({ viewport: mob ? { width: 390, height: 844 } : { width: 1440, height: 900 }, colorScheme: 'dark' }); const p = await ctx.newPage();
await p.addInitScript(() => { const a = Element.prototype.animate; window.__hops = []; Element.prototype.animate = function (...x) { const r = a.apply(this, x); if (window.__freeze && (this.id === 'hum' || this.className === 'hum-sq')) { r.pause(); window.__hops.push(r); } return r; }; });
await p.goto(`http://127.0.0.1:${port}/prototypes/v7/index.html`); await sleep(1500);
const gap = () => p.evaluate(() => { const r = document.querySelector('#band-seat').getBoundingClientRect(); return r.top + r.height / 2; });
const step = async (y) => { const s = await p.evaluate(() => scrollY); const n = Math.max(1, Math.ceil(Math.abs(y - s) / 8)); for (let i = 1; i <= n; i++) { await p.evaluate((v) => scrollTo(0, v), s + ((y - s) * i) / n); await sleep(8); if (await p.evaluate(() => window.__hops.length)) return; } };
if (to === 'band') { await p.evaluate(() => { window.__freeze = true; }); await step(2000); }
else { await step((await gap()) - 450); await p.waitForFunction(() => LintelJourney.at('band') && !LintelJourney.air()); await sleep(1500);
  if (to === 'corner') { await p.evaluate(() => { window.__freeze = true; }); await step(3000); }
  else { await p.evaluate(() => scrollTo(0, 3000)); await p.waitForFunction(() => LintelJourney.place() === 'corner' && !LintelJourney.air()); await p.evaluate(() => { window.__freeze = true; }); await p.click('#totop'); await p.waitForFunction(() => window.__hops.length > 0); await sleep(800); } }
const total = await p.evaluate(() => window.__hops[0].effect.getTiming().duration), shots = [];
for (const f of [0, 0.09, 0.16, 0.24, 0.34, 0.46, 0.58, 0.68, 0.74, 0.82, 0.9, 0.97]) { await p.evaluate((t) => window.__hops.forEach((h) => { h.currentTime = Math.min(t, h.effect.getTiming().duration - 1); }), f * total); await sleep(220); shots.push([f, (await p.screenshot()).toString('base64')]); }
console.log(vp, to, 'scrollY', await p.evaluate(() => scrollY), 'total', Math.round(total), 'ms');
const q = await ctx.newPage(); await q.setViewportSize({ width: mob ? 1240 : 1640, height: mob ? 920 : 800 });
await q.setContent(`<body style="margin:0;background:#555;display:grid;grid-template-columns:repeat(${mob ? 6 : 4},1fr);gap:6px">` + shots.map(([f, s]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${s}"><b style="position:absolute;left:4px;bottom:4px;color:#ff0;font:14px sans-serif">${Math.round(f * total)} ms</b></div>`).join('')); await q.screenshot({ path: out }); await b.close();
