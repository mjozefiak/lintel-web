// Verifies every band in bands.html with Playwright (system Chrome).
// Needs: node tools/serve.mjs 4327 (serves docs/redesign). Usage: node src/bands/tools/verify.mjs [shots|checks|all]
// Writes screenshots to src/bands/screens/ and results to src/bands/screens/results.json.
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url';

const BANDS = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(BANDS, 'screens'); fs.mkdirSync(OUT, { recursive: true });
const URL0 = 'http://127.0.0.1:4327/prototypes/v7/bands.html';
const what = process.argv[2] || 'all';
const only = process.argv[3] ? process.argv[3].split(',') : null;
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch({ channel: 'chrome' });
const ctxFor = (vp, scheme, extra = {}) => browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: vp === 'mobile' ? 2 : 1, ...(vp === 'mobile' ? { isMobile: true, hasTouch: true } : {}), ...extra });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const res = fs.existsSync(path.join(OUT, 'results.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'results.json'), 'utf8')) : {};
const ids = async (p) => (await p.$$eval('.sb[data-band]', (els) => els.map((e) => e.dataset.band))).filter((n) => !only || only.includes(n));

function watchConsole(p, bag) {
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bag.push(m.text()); });
  p.on('pageerror', (e) => bag.push('pageerror: ' + e.message));
}

/* ------------------------------------------------------------ screenshots */
async function shots() {
  for (const vp of Object.keys(VPS)) for (const scheme of ['light', 'dark']) {
    for (const lang of vp === 'desktop' ? ['en', 'pl'] : ['en', 'pl']) {
      // live (a moment mid-story) and the reduced-motion static frame
      for (const mode of ['live', 'static']) {
        if (lang === 'pl' && mode === 'live' && vp === 'mobile') continue;
        const ctx = await ctxFor(vp, scheme, mode === 'static' ? { reducedMotion: 'reduce' } : {});
        const p = await ctx.newPage();
        await p.goto(URL0 + (lang === 'pl' ? '?lang=pl' : '')); await sleep(400);
        for (const n of await ids(p)) {
          const el = p.locator(`.sb[data-band="${n}"]`);
          await el.scrollIntoViewIfNeeded(); await p.mouse.move(VPS[vp].width * 0.62, (await el.boundingBox()).y + 60);
          await sleep(mode === 'live' ? 3600 : 900);
          await el.screenshot({ path: `${OUT}/b${n}-${vp}-${scheme}-${lang}-${mode}.png` });
        }
        await ctx.close();
      }
    }
  }
}

/* ------------------------------------------------------------ checks */
async function checks() {
  const out = { date: new Date().toISOString().slice(0, 10), chrome: browser.version(), bands: {} };
  const B = (n) => (out.bands[n] = out.bands[n] || {});

  for (const vp of Object.keys(VPS)) {
    // 1. CLS over a full slow scroll with motion on, plus CSP/console errors
    {
      const ctx = await ctxFor(vp, 'dark'); const p = await ctx.newPage(); const errs = [];
      watchConsole(p, errs);
      await p.addInitScript(() => {
        window.__cls = 0; window.__shifts = []; window.__csp = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push(e.value); } }).observe({ type: 'layout-shift', buffered: true });
        document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
      });
      await p.goto(URL0); await sleep(2500);
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += 180) { await p.evaluate((yy) => scrollTo(0, yy), y); await sleep(260); }
      await sleep(2500);
      const r = await p.evaluate(() => ({ cls: window.__cls, n: window.__shifts.length, csp: window.__csp }));
      out['cls_' + vp] = +r.cls.toFixed(4); out['shifts_' + vp] = r.n; out['csp_' + vp] = r.csp; out['console_' + vp] = errs;
      await ctx.close();
    }
    // 2. Box size: JS off vs mounted vs after a language switch vs after unmount
    {
      const ctxOff = await ctxFor(vp, 'dark', { javaScriptEnabled: false }); const po = await ctxOff.newPage();
      await po.goto(URL0); await sleep(300);
      const off = await po.$$eval('.sb[data-band]', (els) => Object.fromEntries(els.map((e) => [e.dataset.band, e.getBoundingClientRect().height])));
      await ctxOff.close();
      const ctx = await ctxFor(vp, 'dark'); const p = await ctx.newPage(); await p.goto(URL0);
      await p.waitForFunction(() => window.__bands && Object.keys(window.__bands.mods).length > 0); await sleep(500);
      const hs = () => p.$$eval('.sb[data-band]', (els) => Object.fromEntries(els.map((e) => [e.dataset.band, e.getBoundingClientRect().height])));
      const mounted = await hs();
      await p.evaluate(() => window.__bands.setLang('pl')); await sleep(400); const pl = await hs();
      await p.evaluate(() => window.__bands.bands.forEach((el) => window.__bands.mods[el.dataset.band].unmount(el))); await sleep(200); const un = await hs();
      for (const n of Object.keys(off)) B(n)['height_' + vp] = { jsOff: off[n], mounted: mounted[n], pl: pl[n], unmounted: un[n], stable: off[n] === mounted[n] && mounted[n] === pl[n] && pl[n] === un[n] };
      await ctx.close();
    }
    // 3. Static frame: JS off == reduced motion (pixel diff per band, light theme)
    {
      const shotsOf = async (extra) => {
        const ctx = await ctxFor(vp, 'light', extra); const p = await ctx.newPage(); await p.goto(URL0); await sleep(1800);
        const o = {};
        for (const n of await ids(p)) { const el = p.locator(`.sb[data-band="${n}"]`); await el.scrollIntoViewIfNeeded(); await sleep(500); await p.mouse.move(0, 0); o[n] = (await el.screenshot()).toString('base64'); }
        await ctx.close(); return o;
      };
      const a = await shotsOf({ javaScriptEnabled: false, reducedMotion: 'reduce' }), b = await shotsOf({ reducedMotion: 'reduce' });
      const ctx = await ctxFor('desktop', 'light'); const p = await ctx.newPage(); await p.goto('about:blank');
      for (const n of Object.keys(a)) {
        const diff = await p.evaluate(async ([x, y]) => {
          const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
          const [ia, ib] = await Promise.all([load(x), load(y)]);
          if (ia.width !== ib.width || ia.height !== ib.height) return { sizeMismatch: [ia.width, ia.height, ib.width, ib.height] };
          const c = document.createElement('canvas'); c.width = ia.width; c.height = ia.height; const g = c.getContext('2d');
          g.drawImage(ia, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(ib, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
          let d = 0; for (let k = 0; k < da.length; k += 4) if (Math.abs(da[k] - db[k]) + Math.abs(da[k + 1] - db[k + 1]) + Math.abs(da[k + 2] - db[k + 2]) > 24) d++;
          return { pixels: da.length / 4, diff: d, pct: +(100 * d / (da.length / 4)).toFixed(3) };
        }, [a[n], b[n]]);
        B(n)['staticMatch_' + vp] = diff;
      }
      await ctx.close();
    }
  }

  // 4. Pausing: rAF frames while offscreen / in view / paused / tab hidden; hook events; main-thread cost
  {
    const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage(); await p.goto(URL0);
    await p.waitForFunction(() => window.__bands && Object.keys(window.__bands.mods).length > 0); await sleep(600);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
    const metric = async () => { const { metrics } = await cdp.send('Performance.getMetrics'); const m = Object.fromEntries(metrics.map((x) => [x.name, x.value])); return m.TaskDuration * 1000; };
    // baseline: page idle with every band offscreen-or-paused (motion paused)
    await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'paused')); await sleep(500);
    { const a = await metric(); await sleep(3000); out.baselineTaskMsPerSec = +(((await metric()) - a) / 3).toFixed(1); }
    await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'on')); await sleep(300);
    for (const n of await ids(p)) {
      const sel = `.sb[data-band="${n}"]`;
      const frames = () => p.$eval(sel, (el) => el.__sbFrames || 0);
      // measure this band alone: unmount the others (they fall back to their static frames)
      await p.evaluate((nn) => { const B = window.__bands; B.bands.forEach((el) => { if (el.dataset.band !== nn) B.mods[el.dataset.band].unmount(el); else if (!el.__sb) B.mods[nn].mount(el, { lang: el.dataset.lang }); }); }, n);
      // offscreen: a test-only spacer (CSSOM height, CSP-safe) puts every band far above the viewport
      await p.evaluate(() => { if (!document.getElementById('t-spacer')) { const d = document.createElement('div'); d.id = 't-spacer'; d.style.height = '3000px'; document.body.appendChild(d); } scrollTo(0, document.documentElement.scrollHeight); });
      await sleep(600); let f0 = await frames(); await sleep(1000); const offscreen = (await frames()) - f0;
      await p.$eval(sel, (el) => { el.__lv = []; el.__st = []; el.addEventListener('band:level', (e) => el.__lv.push(e.detail.level)); el.addEventListener('band:state', (e) => el.__st.push(e.detail.state)); });
      await p.locator(sel).scrollIntoViewIfNeeded(); await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - innerHeight / 2 + r.height / 2); }, sel);
      await sleep(300); f0 = await frames(); const t0 = await metric(); await sleep(3000);
      const live = (await frames()) - f0, cost = ((await metric()) - t0) / 3;
      await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'paused')); await sleep(300);
      f0 = await frames(); await sleep(1000); const paused = (await frames()) - f0;
      await p.evaluate(() => document.documentElement.setAttribute('data-motion', 'on')); await sleep(300);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(300);
      f0 = await frames(); await sleep(1000); const hidden = (await frames()) - f0;
      await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
      const ev = await p.$eval(sel, (el) => ({ levels: el.__lv.length, max: Math.max(0, ...el.__lv), last: el.__lv[el.__lv.length - 1], states: [...new Set(el.__st)] }));
      Object.assign(B(n), { rafPerSec: { offscreen, live: +(live / 3).toFixed(1), paused, hidden }, taskMsPerSec: +cost.toFixed(1), events: ev });
    }
    await ctx.close();
  }
  Object.assign(res, out);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(out, null, 1));
}

/* ------------------------------------------------------------ extra: motion off / paused at load, band 5 rest, mid widths */
async function extra() {
  const out = {};
  // a) no rAF anywhere on the page (bands and Hum) with ?motion=off (no OS setting) or Pause persisted before mount;
  //    and band screenshots identical one second apart
  for (const q of ['motion=off', 'motion=paused']) {
    const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage();
    await p.addInitScript(() => { window.__raf = 0; const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => r((t) => { window.__raf++; f(t); }); });
    await p.goto(URL0 + '?' + q); await p.waitForFunction(() => window.__bands && Object.keys(window.__bands.mods).length === 5);
    const o = { rafPerBand: {}, sameAfter1s: {} };
    for (const n of ['1', '2', '3', '4', '5']) {
      const el = p.locator(`.sb[data-band="${n}"]`); await el.scrollIntoViewIfNeeded(); await p.mouse.move(700, (await el.boundingBox()).y + 40); await sleep(700);
      const a0 = await p.evaluate(() => window.__raf); const s1 = await el.screenshot(); await p.mouse.move(400, (await el.boundingBox()).y + 90); await sleep(1000); const s2 = await el.screenshot();
      o.rafPerBand[n] = (await p.evaluate(() => window.__raf)) - a0; o.sameAfter1s[n] = s1.equals(s2);
    }
    out[q] = o; await ctx.close();
  }
  // b) band 5 rests: rAF frames per 3 s window over 33 s in view, no pointer
  {
    const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage(); await p.goto(URL0);
    await p.waitForFunction(() => window.__bands && Object.keys(window.__bands.mods).length === 5);
    await p.evaluate(() => { const B = window.__bands; B.bands.forEach((el) => { if (el.dataset.band !== '5') B.mods[el.dataset.band].unmount(el); }); });
    await p.locator('.sb[data-band="5"]').scrollIntoViewIfNeeded(); await p.mouse.move(0, 0);
    const w = []; let f0 = await p.$eval('.sb[data-band="5"]', (el) => el.__sbFrames || 0);
    for (let i = 0; i < 11; i++) { await sleep(3000); const f = await p.$eval('.sb[data-band="5"]', (el) => el.__sbFrames || 0); w.push(f - f0); f0 = f; }
    out.band5FramesPer3s = w; await ctx.close();
  }
  // c) mid widths 768 and 1024, EN and PL, static frames (clipping check)
  for (const width of [768, 1024]) for (const lang of ['en', 'pl']) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(URL0 + (lang === 'pl' ? '?lang=pl' : '')); await sleep(1800);
    for (const n of ['1', '2', '3', '4', '5']) { const el = p.locator(`.sb[data-band="${n}"]`); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: `${OUT}/b${n}-w${width}-light-${lang}-static.png` }); }
    await ctx.close();
  }
  res.extra = out; fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 2));
  console.log(JSON.stringify(out));
}

if (what === 'shots' || what === 'all') await shots();
if (what === 'extra' || what === 'all') await extra();
if (what === 'checks' || what === 'all') await checks();
await browser.close();
