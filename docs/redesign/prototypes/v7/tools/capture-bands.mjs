// G3 verification of the sound bands, Hum and logos in index.html. Writes only to screens/bands/.
// Needs: node tools/serve.mjs 4317. Usage: node tools/capture-bands.mjs shots|videos|checks|cost|all [bands e.g. 2,5]
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url'; import crypto from 'crypto';
import { startRec } from './rec.mjs';

const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(DIR, 'screens', 'bands'); fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4317/prototypes/v7/index.html';
const what = process.argv[2] || 'all';
const BANDS = (process.argv[3] || '1,2,3,4,5').split(',').map(Number);
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch({ channel: 'chrome' });
const ctxFor = (vp, scheme, extra = {}) => browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: vp === 'mobile' ? 2 : 1, ...(vp === 'mobile' ? { isMobile: true, hasTouch: true } : {}), ...extra });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const resFile = path.join(OUT, 'results.json');
const res = fs.existsSync(resFile) ? JSON.parse(fs.readFileSync(resFile, 'utf8')) : {};
const save = () => fs.writeFileSync(resFile, JSON.stringify(res, null, 2));
const COMBOS = [['desktop', 'dark'], ['desktop', 'light'], ['mobile', 'dark'], ['mobile', 'light']];
const centre = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }, sel);

async function shots() {
  for (const n of BANDS) for (const [vp, scheme] of COMBOS) {
    const ctx = await ctxFor(vp, scheme); const p = await ctx.newPage();
    await p.goto(`${BASE}?band=${n}&dev=0`); await sleep(1500);
    await centre(p, '#pix1'); await sleep(3600);
    if (vp === 'desktop') { const b = await p.locator('#pix1').boundingBox(); await p.mouse.move(b.x + b.width * 0.62, b.y + b.height * 0.4, { steps: 8 }); await sleep(400); }
    await p.screenshot({ path: `${OUT}/band${n}-${vp}-${scheme}.png` });
    await ctx.close();
  }
  // the dev switcher, and the Hum handover at the top of the default page (desktop)
  for (const scheme of ['dark', 'light']) {
    const ctx = await ctxFor('desktop', scheme); const p = await ctx.newPage();
    await p.goto(BASE); await sleep(2500);
    await p.screenshot({ path: `${OUT}/default-fold-desktop-${scheme}.png` });
    await p.evaluate(() => scrollTo(0, 320)); await sleep(900);
    await p.screenshot({ path: `${OUT}/default-handover-desktop-${scheme}.png` });
    await p.locator('.devsw a[data-b="3"]').focus(); await sleep(200);
    await p.locator('.devsw').screenshot({ path: `${OUT}/dev-switcher-${scheme}.png` });
    await p.locator('#integrations .igroup').last().scrollIntoViewIfNeeded(); await sleep(1200);
    await p.locator('#integrations .igroup').last().locator('.it').nth(8).hover(); await sleep(500);
    await p.screenshot({ path: `${OUT}/integrations-hover-desktop-${scheme}.png` });
    await p.locator('#models').scrollIntoViewIfNeeded(); await sleep(1000); await p.locator('#mgrid .mt').nth(2).hover(); await sleep(500);
    await p.locator('#models .models').screenshot({ path: `${OUT}/models-hover-desktop-${scheme}.png` });
    await ctx.close();
  }
  // reduced motion: the static final frame of each band (desktop dark)
  for (const n of BANDS) {
    const ctx = await ctxFor('desktop', 'dark', { reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(`${BASE}?band=${n}&dev=0`); await sleep(1200); await centre(p, '#pix1'); await sleep(500);
    await p.locator('#pix1').screenshot({ path: `${OUT}/band${n}-desktop-dark-reduced.png` });
    await ctx.close();
  }
}

async function videos() {
  res.videos = res.videos || {};
  for (const n of BANDS) for (const [vp, scheme] of COMBOS) {
    const ctx = await ctxFor(vp, scheme); const p = await ctx.newPage();
    await p.goto(`${BASE}?band=${n}&dev=0`); await sleep(1600);
    const rec = await startRec(p, { ...VPS[vp], fps: 25 });
    const y0 = await p.evaluate(() => { const r = document.querySelector('#pix1').getBoundingClientRect(); return r.top + r.height / 2 - innerHeight / 2 + scrollY; });
    for (let i = 1; i <= 20; i++) { await p.evaluate((y) => scrollTo(0, y), (y0 * i) / 20); await sleep(40); }
    await sleep(1500);
    if (vp === 'desktop') { const b = await p.locator('#pix1').boundingBox(); await p.mouse.move(b.x + 200, b.y + 30); await p.mouse.move(b.x + b.width - 200, b.y + b.height - 30, { steps: 60 }); await p.mouse.move(b.x + b.width / 2, b.y + 20, { steps: 30 }); }
    else { const b = await p.locator('#pix1').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height * 0.4); }
    await sleep(2800);
    const f = `${OUT}/band${n}-${vp}-${scheme}.webm`;
    const info = await rec.stop(f);
    res.videos[path.basename(f)] = { seconds: +info.seconds.toFixed(1), bytes: fs.statSync(f).size };
    await ctx.close(); save();
  }
}

/* serve index.html with a strict hash-based CSP (the production shape), via request interception */
async function withCsp(p) {
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  const h = (s) => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => h(m[1]));
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => h(m[1]));
  const csp = `default-src 'none'; script-src ${scripts.join(' ')}; style-src ${styles.join(' ')}; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  await p.route(/index\.html/, (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp }, body: html }));
  return csp;
}
const INIT = () => {
  window.__cls = 0; window.__shifts = []; window.__csp = []; window.__raf = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: e.value, t: Math.round(e.startTime), n: (e.sources || []).map((s) => s.node && (s.node.id || s.node.className || s.node.nodeName)).join(',') }); } } }).observe({ type: 'layout-shift', buffered: true });
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || '') + ' ' + (e.sample || '')));
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.__raf++; return raf(f); };
};

async function checks() {
  res.checks = res.checks || {};
  for (const n of BANDS) for (const vp of ['desktop', 'mobile']) {
    const ctx = await ctxFor(vp, 'dark'); const p = await ctx.newPage();
    const errors = [], foreign = [];
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:4317/') && !r.url().startsWith('data:')) foreign.push(r.url()); });
    await p.addInitScript(INIT); await withCsp(p);
    await p.goto(`${BASE}?band=${n}&dev=0`);
    const preLoad = await p.evaluate(() => [...document.querySelectorAll('.bslot>.sb')].reduce((a, e) => a + (e.__sbFrames || 0), 0));
    await sleep(2500);
    const visible = await p.evaluate(() => [...document.querySelectorAll('.bslot>.sb')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.parentElement.id + ':' + e.dataset.band));
    // band offscreen at the top of the page (mobile: #pix1 is below the fold) -> frames in 1 s
    const off = async (sel) => p.evaluate(async (s) => { const e = document.querySelector(s + '>.sb:not([hidden])'); const el = [...document.querySelectorAll(s + '>.sb')].find((x) => getComputedStyle(x).display !== 'none'); const r = el.getBoundingClientRect(); const inv = r.bottom > -80 && r.top < innerHeight + 80; const a = el.__sbFrames || 0; await new Promise((z) => setTimeout(z, 1000)); return { inView: inv, frames: (el.__sbFrames || 0) - a }; }, sel);
    const pix2Offscreen = await off('#pix2');
    await centre(p, '#pix1'); await sleep(1200);
    const pix1Live = await off('#pix1');
    // full slow scroll, top to bottom and back
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= H; y += 120) { await p.evaluate((v) => scrollTo(0, v), y); await sleep(45); }
    await sleep(800); await p.evaluate(() => scrollTo(0, 0)); await sleep(800);
    const r = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), shifts: window.__shifts.slice(0, 5), csp: window.__csp, styleAttrsInMarkup: 0 }));
    res.checks[`band${n}-${vp}`] = { visible, preLoadFrames: preLoad, pix2Offscreen, pix1Live, cls: r.cls, shifts: r.shifts, cspViolations: r.csp.length, cspSamples: r.csp.slice(0, 3), errors, foreignRequests: foreign };
    console.log(`band${n}-${vp}`, JSON.stringify(res.checks[`band${n}-${vp}`]));
    await ctx.close(); save();
  }
  // reduced motion and ?motion=off: no frames, no rAF at all, bands not live, Hum static
  res.reduced = {};
  for (const n of BANDS) for (const mode of ['os-reduce', 'motion=off', 'paused']) {
    const ctx = await ctxFor('desktop', 'dark', mode === 'os-reduce' ? { reducedMotion: 'reduce' } : {}); const p = await ctx.newPage();
    if (mode === 'paused') await p.addInitScript(() => { try { localStorage.setItem('lintel-motion', 'paused'); } catch (e) {} });
    await p.addInitScript(INIT);
    await p.goto(`${BASE}?band=${n}&dev=0${mode === 'motion=off' ? '&motion=off' : ''}`); await sleep(2500);
    await centre(p, '#pix1'); await sleep(600);
    const r = await p.evaluate(async () => {
      const el = [...document.querySelectorAll('#pix1>.sb')].find((x) => getComputedStyle(x).display !== 'none');
      const f0 = el.__sbFrames || 0, r0 = window.__raf; await new Promise((z) => setTimeout(z, 1500));
      const anims = document.getAnimations().filter((a) => a.playState === 'running').length;
      return { motion: document.documentElement.dataset.motion, live: el.classList.contains('is-live'), bandFrames: (el.__sbFrames || 0) - f0, pageRaf: window.__raf - r0, runningAnimations: anims, cls: +window.__cls.toFixed(4) };
    });
    res.reduced[`band${n}-${mode}`] = r; console.log(`band${n}-${mode}`, JSON.stringify(r));
    await ctx.close(); save();
  }
}

/* main-thread cost with only #pix1 in view (CDP TaskDuration, ms per s, 3 windows of 3 s), desktop dark */
async function cost() {
  res.cost = {};
  for (const n of BANDS) {
    const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage();
    await p.goto(`${BASE}?band=${n}&dev=0`); await sleep(2500);
    await centre(p, '#pix1'); await sleep(1500);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
    const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const win = [];
    for (let i = 0; i < 3; i++) {
      const a = await m(); await sleep(3000); const b = await m();
      win.push({ task: Math.round(((b.TaskDuration - a.TaskDuration) * 1000) / 3), script: Math.round(((b.ScriptDuration - a.ScriptDuration) * 1000) / 3), style: Math.round(((b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000) / 3), layout: Math.round(((b.LayoutDuration - a.LayoutDuration) * 1000) / 3) });
    }
    const med = (k) => win.map((w) => w[k]).sort((x, y) => x - y)[1];
    res.cost[`band${n}`] = { windows: win, medianTaskMsPerS: med('task'), medianScriptMsPerS: med('script') };
    console.log(`band${n}`, JSON.stringify(res.cost[`band${n}`]));
    await ctx.close(); save();
  }
}

if (what === 'shots' || what === 'all') await shots();
if (what === 'checks' || what === 'all') await checks();
if (what === 'cost' || what === 'all') await cost();
if (what === 'videos' || what === 'all') await videos();
save();
await browser.close();
