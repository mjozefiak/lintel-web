// Phase 3g verification: Hum's journey (hero -> band -> corner button -> hero) and the band choreography.
// Needs: node tools/serve.mjs <port>. Usage: node tools/phase3g.mjs checks|shots|all [port]
// Writes screens/final/3g-*.png and screens/final/results-3g.json only.
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url';
const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(DIR, 'screens', 'final');
const what = process.argv[2] || 'all', port = process.argv[3] || 4317;
const BASE = `http://127.0.0.1:${port}/prototypes/v7/index.html`;
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome' });
async function open(vp, { scheme = 'dark', q = '', ...extra } = {}) {
  const mob = vp === 'mobile';
  const ctx = await browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: mob ? 2 : 1, ...(mob ? { isMobile: true, hasTouch: true } : {}), ...extra });
  const p = await ctx.newPage(); p.errs = []; p.ext = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.errs.push(m.text()); }); p.on('pageerror', (e) => p.errs.push(String(e)));
  p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) p.ext.push(r.url()); });
  if (extra.javaScriptEnabled !== false) await p.addInitScript(() => { window.__cls = 0; window.__shifts = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__cls += e.value; window.__shifts.push([e.value, e.hadRecentInput, e.sources.map((s) => s.node && (s.node.id || s.node.className || s.node.nodeName))]); })).observe({ type: 'layout-shift', buffered: true }); });
  await p.goto(BASE + q); await sleep(extra.javaScriptEnabled === false ? 300 : 1500);
  return p;
}
// scroll like a person: many small steps
const scrollBy = async (p, dy, n = 14) => { for (let i = 0; i < n; i++) { await p.evaluate((d) => window.scrollBy(0, d), dy / n); await sleep(24); } };
const seatTo = (p, frac) => p.evaluate((f) => { const r = document.querySelector('#band-seat').getBoundingClientRect(); return r.top + r.height / 2 - innerHeight * f; }, frac);
const snap = (p) => p.evaluate(() => {
  const c = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width].map((v) => Math.round(v * 10) / 10); };
  const bars = [...document.querySelectorAll('.sb2-sp rect')].map((r) => +r.getAttribute('height')), b = document.querySelector('#totop');
  return { place: window.LintelJourney?.place(), air: window.LintelJourney?.air(), hums: document.querySelectorAll('.mx-hum').length, seat: document.querySelector('#hum').parentNode.id, hum: c('#hum'), y: Math.round(scrollY),
    frames: document.querySelector('.sb2s').__sbFrames || 0, barMax: Math.max(...bars), state: document.querySelector('#hum').dataset.state, line: document.querySelector('.sb2-path .ln').getAttribute('d').length,
    btn: !b.hidden, active: document.activeElement?.id || document.activeElement?.className || document.activeElement?.nodeName, cls: window.__cls };
});
const landed = (p, place) => p.waitForFunction((x) => LintelJourney.place() === x && !LintelJourney.air(), place, { timeout: 9000 });
const R = {}; let bad = 0;
const ok = (g, name, pass, info) => { (R[g] ||= []).push({ name, pass: !!pass, info }); if (!pass) bad++; console.log(pass ? ' ok ' : 'FAIL', g, '·', name, info === undefined ? '' : JSON.stringify(info)); };

async function journey(vp) {
  const p = await open(vp); let s = await snap(p), f0 = s.frames; await sleep(700); s = await snap(p);
  ok(vp, 'load: Hum in the hero, no hop', s.place === 'hero' && s.seat === 'mascot-slot', s.place);
  ok(vp, 'load: band calm (4 px dots, no path), asleep', s.barMax === 4 && s.line === 0 && s.frames - f0 === 0, { barMax: s.barMax, line: s.line, frames: s.frames });
  ok(vp, 'load: button hidden', !s.btn);
  // sample the hop and the reveal
  await p.evaluate(() => {
    window.__log = []; let t0 = 0, tl = 0; const bars = [...document.querySelectorAll('.sb2-sp rect')];
    const seat = document.querySelector('#band-seat'), hum = document.querySelector('#hum'), sq = document.querySelector('.hum-sq');
    window.__rise = {}; window.__early = 0;
    const tick = (t) => {
      if (LintelJourney.place() === 'band') {
        t0 ||= t; const h = hum.getBoundingClientRect(), b = seat.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(sq).transform);
        window.__log.push([Math.round(t - t0), Math.round(h.left + h.width / 2 - b.left - b.width / 2), Math.round(h.top + h.height / 2 - b.top - b.height / 2), +Math.hypot(m.a, m.b).toFixed(2), +Math.hypot(m.c, m.d).toFixed(2)]);
        const on = !hum.classList.contains('is-air'); if (on) tl ||= t;
        bars.forEach((r, i) => { const k = i >> 1; if (+r.getAttribute('height') > 5) { if (!on) window.__early++; window.__rise[k] ??= Math.round(t - tl); } });
      }
      if (t0 && t - t0 > 4200) return; requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
  });
  const start = await seatTo(p, 0.6); await scrollBy(p, Math.max(start, 120));
  await landed(p, 'band'); await sleep(4300);
  const log = await p.evaluate(() => window.__log), rise = await p.evaluate(() => window.__rise), early = await p.evaluate(() => window.__early);
  const peak = Math.min(...log.map((l) => l[2])), first = log[0][2], minY = Math.min(...log.map((l) => l[4])), maxY = Math.max(...log.map((l) => l[4]));
  ok(vp, 'hop: an arc (rises above its start, then falls to the seat)', peak < first - 20 && first < -100, { start: first, peak });
  ok(vp, 'hop: squash and stretch', minY < 0.8 && maxY > 1.1, { minY, maxY });
  s = await snap(p); const seat = await p.evaluate(() => { const r = document.querySelector('#band-seat').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  ok(vp, 'hop: lands centred in the band gap', Math.abs(s.hum[0] - seat[0]) < 1 && Math.abs(s.hum[1] - seat[1]) < 1, [s.hum, seat]);
  ok(vp, 'band: silent until Hum lands', early === 0, early);
  ok(vp, 'band: sound reaches near bars before far ones', rise[0] < rise[20] && rise[20] < rise[45], { k0: rise[0], k10: rise[10], k20: rise[20], k30: rise[30], k45: rise[45], k60: rise[60] });
  ok(vp, 'band: singing (state, bars, path)', s.state === 'listening' && s.barMax > 10 && s.line > 100, { barMax: s.barMax });
  await scrollBy(p, 30, 4); const s2 = await snap(p), st2 = await p.evaluate(() => { const r = document.querySelector('#band-seat').getBoundingClientRect(); return r.top + r.height / 2; });
  ok(vp, 'band: Hum stays glued to the seat while scrolling', Math.abs(s2.hum[1] - st2) < 1);
  await scrollBy(p, 900, 30); await landed(p, 'corner'); await sleep(500); s = await snap(p);
  const box = await p.locator('#totop').boundingBox();
  ok(vp, 'corner: Hum sits in the visible button', s.btn && s.seat === 'corner-seat' && s.state === 'idle', box);
  ok(vp, 'corner: inside the viewport', box.x + box.width <= VPS[vp].width && box.y + box.height <= VPS[vp].height && box.width >= 44);
  await p.evaluate(() => document.querySelector('#site-foot').scrollIntoView({ block: 'end' })); await sleep(700);
  const hit = await p.evaluate(() => { const b = document.querySelector('#totop').getBoundingClientRect(); return [...document.querySelectorAll('#site-foot a,#site-foot button,#site-foot p,#site-foot span')].filter((e) => !e.closest('#hum-corner')).filter((e) => { const r = e.getBoundingClientRect(); return r.width && e.textContent.trim() && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }).map((e) => e.textContent.slice(0, 30)); });
  ok(vp, 'corner: no footer content under the button at the end of the page', hit.length === 0, hit);
  // keyboard: the last footer link, then Tab reaches the button
  await p.evaluate(() => { const l = [...document.querySelectorAll('#site-foot .fbot button')].pop(); l.focus(); }); await p.keyboard.press('Tab');
  const foc = await p.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { id: e.id, name: e.getAttribute('aria-label'), tag: e.nodeName, outline: c.outlineStyle + ' ' + c.outlineWidth }; });
  ok(vp, 'corner: Tab reaches a named button with a focus ring', foc.id === 'totop' && foc.tag === 'BUTTON' && /solid 2px/.test(foc.outline), foc);
  await p.keyboard.press('Enter'); await landed(p, 'hero'); await sleep(900); s = await snap(p);
  ok(vp, 'Enter: page at the top, Hum back in the hero', s.y === 0 && s.seat === 'mascot-slot', { y: s.y });
  ok(vp, 'Enter: button hidden, focus on the logo link', !s.btn && s.active === 'brand', s.active);
  await sleep(1500); s = await snap(p); ok(vp, 'band settled again (dots, no path)', s.barMax === 4 && s.line === 0, { barMax: s.barMax, line: s.line });
  // the way back by scrolling: corner -> band -> hero
  await p.evaluate(() => scrollTo(0, 3000)); await landed(p, 'corner'); const up = await seatTo(p, 0.5); await scrollBy(p, up, 40); await landed(p, 'band'); s = await snap(p);
  ok(vp, 'scroll up: corner to band, button hidden', s.seat === 'band-seat' && !s.btn);
  await p.evaluate(() => scrollTo(0, 0)); await landed(p, 'hero'); ok(vp, 'scroll up: band to hero', true);
  // click / tap
  await p.evaluate(() => scrollTo(0, 4000)); await landed(p, 'corner'); await (vp === 'mobile' ? p.tap('#totop') : p.click('#totop')); await landed(p, 'hero'); await sleep(600); s = await snap(p);
  ok(vp, 'click: back to the top', s.y === 0 && s.hums === 1, s.y);
  // a fling straight past the band, and a fast there-and-back
  for (let i = 0; i < 6; i++) { await p.evaluate((y) => scrollTo(0, y), i % 2 ? 0 : 2600); await sleep(120); } await landed(p, 'hero'); s = await snap(p);
  ok(vp, 'rapid scrolling: one Hum, right seat, nothing stuck', s.hums === 1 && s.seat === 'mascot-slot' && !s.btn && (await p.evaluate(() => document.querySelector('#hum').getAnimations().length)) === 0);
  const sh = await p.evaluate(() => [window.__cls, window.__shifts]);
  ok(vp, 'CLS 0 over the whole journey (input-flagged shifts included)', sh[0] === 0, sh);
  ok(vp, 'no console errors or warnings, no outside requests', !p.errs.length && !p.ext.length, [...p.errs, ...p.ext]);
  await p.context().close();
}
async function modes(vp) {
  const g = vp + ' modes';
  if (vp === 'mobile') { // stop scrolling exactly when Hum takes off: the seat is still at the bottom edge
    const p = await open(vp); for (let i = 0; i < 200 && (await p.evaluate(() => LintelJourney.place())) !== 'band'; i++) { await p.evaluate(() => window.scrollBy(0, 8)); await sleep(20); }
    await landed(p, 'band'); await sleep(900); let s = await snap(p); ok(g, 'stopped at the trigger: band waits, calm, while Hum is below the fold', s.barMax === 4 && s.line === 0, { hum: s.hum, barMax: s.barMax });
    await scrollBy(p, 100, 6); await sleep(350); const near = await p.evaluate(() => { const b = [...document.querySelectorAll('.sb2-sp rect')].map((r) => +r.getAttribute('height')); return [Math.max(...b.slice(0, 16)), Math.max(...b.slice(100))]; });
    ok(g, 'scrolled into view: the reveal starts from Hum (near bars up, far bars still dots)', near[0] > 8 && near[1] < 5, near); await p.context().close();
  }
  { const p = await open(vp, { scheme: 'light', q: '?lang=pl' }); await p.evaluate(() => scrollTo(0, 3000)); await landed(p, 'corner'); const l = await p.evaluate(() => [document.querySelector('#totop').getAttribute('aria-label'), document.querySelector('[data-totop]').textContent]);
    ok(g, 'PL, light: button and footer link in Polish, no errors', l.every((x) => x === 'Wróć na górę') && !p.errs.length, [l, p.errs]); await p.context().close(); }
  let p = await open(vp, { reducedMotion: 'reduce' }); const frame = () => p.evaluate(() => document.querySelector('.sb2-bars').innerHTML.replace(/<defs>.*<\/defs>/, ''));
  const a = await frame(); await scrollBy(p, Math.max(120, await seatTo(p, 0.6))); await sleep(100); let s = await snap(p); const an = await p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running').length);
  ok(g, 'reduced motion: instant swap into the band, 0 animations, static singing frame', s.place === 'band' && !s.air && an === 0 && s.frames === 0 && s.barMax > 10 && (await frame()) === a, { an, frames: s.frames });
  await p.evaluate(() => scrollTo(0, 3000)); await sleep(150); s = await snap(p); ok(g, 'reduced motion: instant swap into the corner', s.place === 'corner' && s.btn && !s.air);
  await p.focus('#totop'); await p.keyboard.press('Enter'); await sleep(150); s = await snap(p); ok(g, 'reduced motion: instant return to the top', s.y === 0 && s.place === 'hero' && s.active === 'brand', [s.y, s.place, s.active]); ok(g, 'reduced motion: no errors', !p.errs.length, p.errs); await p.context().close();
  p = await open(vp); await p.evaluate(() => localStorage.setItem('lintel-motion', 'paused')); await p.reload(); await sleep(1300); await p.evaluate(() => scrollTo(0, 3000)); await sleep(150); s = await snap(p);
  ok(g, 'paused: instant swap, band frozen', s.place === 'corner' && !s.air && s.frames === 0); await p.context().close();
  p = await open(vp, { javaScriptEnabled: false }); const h = await p.locator('#mascot-slot svg.mx-hum').boundingBox(), l = p.locator('[data-totop]');
  ok(g, 'no JS: Hum in the hero, plain footer link to #top, no button', h.width > 60 && (await l.isVisible()) && (await l.getAttribute('href')) === '#top' && !(await p.locator('#totop').isVisible())); await p.context().close();
  p = await open(vp, { q: '#download' }); await sleep(400); s = await snap(p); ok(g, 'deep link #download: Hum starts in the corner', s.place === 'corner' && s.btn && !p.errs.length, s.place);
  const r0 = s.y; await p.reload(); await sleep(1500); s = await snap(p); ok(g, 'reload mid-page: corner again', s.place === 'corner', [r0, s.y]); await p.context().close();
  if (vp === 'mobile') { p = await open(vp); await p.evaluate(() => scrollTo(0, 3000)); await landed(p, 'corner'); await p.tap('#mnav-btn'); ok(g, 'open menu hides the button', !(await p.locator('#totop').isVisible())); await p.context().close(); }
}
async function shots() {
  for (const vp of ['desktop', 'mobile']) for (const scheme of ['dark', 'light']) {
    const p = await open(vp, { scheme }), f = (n) => `${OUT}/3g-${vp}-${scheme}-${n}.png`;
    await p.screenshot({ path: f('1-load') });
    await scrollBy(p, Math.max(120, await seatTo(p, 0.6)), 6);
    await p.waitForFunction(() => LintelJourney.place() === 'band'); await sleep(260); await p.screenshot({ path: f('2-hop') });
    await p.waitForFunction(() => LintelJourney.at('band')); await sleep(420); await p.screenshot({ path: f('3-reveal') });
    await sleep(2300); await p.screenshot({ path: f('4-singing') });
    await scrollBy(p, 1200, 30); await landed(p, 'corner'); await sleep(600); await p.screenshot({ path: f('5-corner') });
    await p.focus('#totop'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await sleep(300); const b = await p.locator('#totop').boundingBox();
    await p.screenshot({ path: f('6-button-focus'), clip: { x: Math.max(0, b.x - 60), y: b.y - 60, width: Math.min(VPS[vp].width - b.x + 60, 180), height: Math.min(VPS[vp].height - b.y + 60, 180) } });
    await p.context().close();
  }
}
if (what !== 'shots') { for (const vp of ['desktop', 'mobile']) { await journey(vp); await modes(vp); } fs.writeFileSync(path.join(OUT, 'results-3g.json'), JSON.stringify(R, null, 2)); }
if (what !== 'checks') await shots();
await browser.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exitCode = bad ? 1 : 0;
