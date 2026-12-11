// Phase 3f verification: the one band (band 2 + sound path) and the sitemap nav/footer.
// Needs: node tools/serve.mjs 4317. Writes only to screens/final/.
// Usage: node tools/phase3f.mjs shots|video|keys|checks|cost|all
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url'; import crypto from 'crypto';
import { startRec } from './rec.mjs';

const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(DIR, 'screens', 'final'); fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:4317/prototypes/v7/index.html';
const what = process.argv[2] || 'all';
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch({ channel: 'chrome' });
const ctxFor = (vp, scheme, extra = {}) => browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: vp === 'mobile' ? 2 : 1, ...(vp === 'mobile' ? { isMobile: true, hasTouch: true } : {}), ...extra });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const resFile = path.join(OUT, 'results.json');
const res = fs.existsSync(resFile) ? JSON.parse(fs.readFileSync(resFile, 'utf8')) : {};
const save = () => fs.writeFileSync(resFile, JSON.stringify(res, null, 2));
const centre = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }, sel);
// wait for a loud moment of the band's voice so the stills show it singing (the voice pauses ~40 % of the time)
const loud = (p) => p.waitForFunction(() => { const s = document.querySelector('#pix1 .sb2-hum svg'); return s && parseFloat(s.style.getPropertyValue('--amp') || '0') > 0.55; }, null, { timeout: 12000 }).catch(() => null);

async function shots() {
  for (const scheme of ['light', 'dark']) {
    const ctx = await ctxFor('desktop', scheme); const p = await ctx.newPage();
    await p.goto(BASE); await sleep(1800);
    await p.screenshot({ path: `${OUT}/desktop-${scheme}-fold.png` });
    // hero bottom + band, band centred: the band's own Hum owns the viewport here (at the first fold the
    // hero Hum is on screen and the band Hum sits out, G3 handover), the pointer over the right half of the band
    await centre(p, '#pix1');
    const b = await p.locator('#pix1').boundingBox(); await p.mouse.move(b.x + b.width * 0.72, b.y + 40);
    await sleep(1500); await loud(p); await sleep(120);
    await p.screenshot({ path: `${OUT}/desktop-${scheme}-hero-band.png` });
    await p.mouse.move(5, 300); await p.evaluate(() => scrollTo(0, 0)); await sleep(400);
    for (const m of ['product', 'compare', 'resources']) {
      await p.click('#mt-' + m); await sleep(350);
      await p.screenshot({ path: `${OUT}/desktop-${scheme}-mega-${m}.png` });
      await p.keyboard.press('Escape'); await sleep(150);
    }
    // keyboard focus inside a panel (focus ring + status line), then the PL version
    await p.focus('#mt-compare'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); await sleep(250);
    await p.screenshot({ path: `${OUT}/desktop-${scheme}-mega-compare-keyboard.png` });
    await p.keyboard.press('Escape');
    await p.click('.tools [data-lang-toggle]'); await sleep(150);
    for (const m of ['product', 'compare']) { await p.click('#mt-' + m); await sleep(350); await p.screenshot({ path: `${OUT}/desktop-${scheme}-mega-${m}-pl.png` }); await p.keyboard.press('Escape'); }
    await p.evaluate(() => document.querySelector('#site-foot').scrollIntoView({ block: 'end' })); await sleep(500);
    await p.locator('#site-foot').screenshot({ path: `${OUT}/desktop-${scheme}-footer-pl.png` });
    await p.click('#site-foot [data-lang-toggle]'); await sleep(200);
    await p.locator('#site-foot').screenshot({ path: `${OUT}/desktop-${scheme}-footer.png` });
    await ctx.close();
  }
  for (const scheme of ['light', 'dark']) {
    const ctx = await ctxFor('mobile', scheme); const p = await ctx.newPage();
    await p.goto(BASE); await sleep(1500);
    await p.tap('#mnav-btn'); await sleep(200);
    await p.screenshot({ path: `${OUT}/mobile-${scheme}-menu.png` });
    await p.tap('#mab-product'); await sleep(200);
    await p.screenshot({ path: `${OUT}/mobile-${scheme}-menu-product.png` });
    await p.tap('#mab-product'); await p.tap('#mab-compare'); await sleep(200);
    await p.screenshot({ path: `${OUT}/mobile-${scheme}-menu-compare.png` });
    await p.tap('#mnav [data-lang-toggle]'); await sleep(200);
    await p.screenshot({ path: `${OUT}/mobile-${scheme}-menu-compare-pl.png` });
    await p.tap('#mnav [data-lang-toggle]'); await p.tap('#mnav-btn'); await sleep(200);
    await centre(p, '#pix1'); await sleep(1200); await loud(p);
    await p.screenshot({ path: `${OUT}/mobile-${scheme}-band.png` });
    await p.evaluate(() => document.querySelector('#site-foot').scrollIntoView()); await sleep(400);
    await p.locator('#site-foot').screenshot({ path: `${OUT}/mobile-${scheme}-footer.png` });
    await ctx.close();
  }
  // reduced motion: the static final frame
  for (const scheme of ['light', 'dark']) {
    const ctx = await ctxFor('desktop', scheme, { reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(BASE); await sleep(1500); await centre(p, '#pix1'); await sleep(600);
    await p.locator('#pix1').screenshot({ path: `${OUT}/band-${scheme}-reduced-motion.png` });
    await ctx.close();
  }
  console.log('shots done');
}

async function video() {
  res.video = {};
  for (const scheme of ['dark', 'light']) {
    const ctx = await ctxFor('desktop', scheme); const p = await ctx.newPage();
    await p.goto(BASE); await sleep(1500);
    // start where the band Hum is visible (the slot Hum sits out), then wait for Hum to start a phrase
    await p.evaluate(() => { const r = document.querySelector('#pix1').getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2 - 60); });
    await sleep(800);
    await p.waitForFunction(() => { const s = document.querySelector('#pix1 .sb2-hum svg'); return s && parseFloat(s.style.getPropertyValue('--amp') || '0') > 0.3; }, null, { timeout: 12000 }).catch(() => null);
    const rec = await startRec(p, { ...VPS.desktop, fps: 25 });
    const b = await p.locator('#pix1').boundingBox();
    await sleep(1600);
    await p.mouse.move(b.x + 120, b.y + 30); await p.mouse.move(b.x + b.width - 160, b.y + b.height - 30, { steps: 70 });
    for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, i < 6 ? 40 : -40); await sleep(50); }
    await p.mouse.move(b.x + b.width * 0.3, b.y + 20, { steps: 30 });
    await sleep(1200);
    const f = `${OUT}/band-desktop-${scheme}.webm`;
    const info = await rec.stop(f);
    res.video[path.basename(f)] = { seconds: +info.seconds.toFixed(1), bytes: fs.statSync(f).size };
    console.log(f, res.video[path.basename(f)]);
    await ctx.close(); save();
  }
}

/* keyboard and a11y behaviour of the nav (desktop and mobile) */
async function keys() {
  const R = {}; const ok = (k, v) => { R[k] = v; if (v !== true) console.log('FAIL', k, v); };
  {
    const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage(); await p.goto(BASE); await sleep(800);
    const st = () => p.evaluate(() => ({ f: document.activeElement.id || document.activeElement.className, open: [...document.querySelectorAll('.nav-trig')].filter((b) => b.getAttribute('aria-expanded') === 'true').map((b) => b.id), hidden: [...document.querySelectorAll('[data-mega]')].filter((x) => !x.hidden).map((x) => x.id) }));
    // Tab from the top reaches the skip link, the logo, then the first trigger
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    ok('tab-reaches-trigger', (await st()).f === 'mt-product');
    await p.keyboard.press('Enter'); let s = await st();
    ok('enter-opens', s.open.join() === 'mt-product' && s.hidden.join() === 'mm-product');
    await p.keyboard.press('Tab'); ok('tab-enters-panel', await p.evaluate(() => !!document.activeElement.closest('#mm-product')));
    await p.keyboard.press('Escape'); s = await st(); ok('escape-closes-returns-focus', s.open.length === 0 && s.f === 'mt-product');
    await p.keyboard.press('ArrowRight'); ok('arrow-right-next-top', (await st()).f === 'mt-compare');
    await p.keyboard.press('ArrowDown'); s = await st(); ok('arrow-down-opens-first-link', s.open.join() === 'mt-compare' && await p.evaluate(() => document.activeElement.matches('#mm-compare a.mi-hub')));
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight');
    ok('arrow-right-next-column', await p.evaluate(() => document.activeElement.textContent.trim() === 'Lintel vs Wispr Flow'));
    ok('focus-visible-outline', await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
    ok('status-line-follows-focus', await p.evaluate(() => document.querySelector('#mm-compare .mega-path').textContent === '/en/vs/wispr-flow/'));
    for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight'); // 4 columns: back where it started
    ok('arrow-right-wraps-columns', await p.evaluate(() => document.activeElement.textContent.trim() === 'Lintel vs Wispr Flow'));
    await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowRight');
    ok('arrow-left-right-reversible', await p.evaluate(() => document.activeElement.textContent.trim() === 'Lintel vs Wispr Flow'));
    await p.keyboard.press('Home'); ok('home-first-link', await p.evaluate(() => document.activeElement.matches('#mm-compare a.mi-hub')));
    await p.keyboard.press('ArrowUp'); s = await st(); ok('arrow-up-from-first-returns-to-trigger', s.f === 'mt-compare' && s.open.join() === 'mt-compare');
    await p.keyboard.press('ArrowRight'); s = await st(); ok('arrow-right-switches-open-panel', s.f === 'mt-resources' && s.open.join() === 'mt-resources');
    // focus leaving the header closes the panel
    await p.evaluate(() => document.querySelector('#h1').setAttribute('tabindex', '-1')); await p.focus('#h1'); await sleep(50);
    ok('focusout-closes', (await st()).open.length === 0);
    // click toggles; outside click closes; hover opens on a fine pointer and closes on leave
    await p.click('#mt-product'); ok('click-opens', (await st()).open.join() === 'mt-product');
    await p.click('#mt-product'); ok('click-again-closes', (await st()).open.length === 0);
    await p.click('#mt-product'); await p.mouse.click(700, 700); ok('outside-click-closes', (await st()).open.length === 0);
    await p.hover('#mt-resources'); await sleep(300); ok('hover-opens', (await st()).open.join() === 'mt-resources');
    await p.mouse.move(700, 880); await sleep(500); ok('leave-closes-hover-panel', (await st()).open.length === 0);
    ok('aria-controls-valid', await p.evaluate(() => [...document.querySelectorAll('[aria-controls]')].every((b) => document.getElementById(b.getAttribute('aria-controls')))));
    // placeholders do not navigate; PL swaps labels, titles and lang
    await p.click('#mt-product'); await p.click('#mm-product a.mi >> nth=2'); ok('placeholder-no-nav-and-closes', p.url() === BASE && (await st()).open.length === 0);
    await p.click('.tools [data-lang-toggle]');
    const pl = await p.evaluate(() => ({ lang: document.querySelector('#site-nav').lang, foot: document.querySelector('#site-foot').lang, trig: document.querySelector('#mt-product').textContent.trim(), dict: [...document.querySelectorAll('#mm-product a.mi')][2].title, url: location.search }));
    ok('pl-toggle', pl.lang === 'pl' && pl.foot === 'pl' && pl.trig === 'Produkt' && pl.dict === '/pl/dyktowanie/' && pl.url === '?lang=pl');
    await p.reload(); await sleep(300);
    ok('pl-persists-in-url', await p.evaluate(() => document.querySelector('#mt-compare').textContent.trim() === 'Porównania'));
    await ctx.close();
  }
  {
    const ctx = await ctxFor('mobile', 'light'); const p = await ctx.newPage(); await p.goto(BASE); await sleep(800);
    await p.tap('#mnav-btn');
    let s = await p.evaluate(() => ({ exp: document.querySelector('#mnav-btn').getAttribute('aria-expanded'), lab: document.querySelector('#mnav-btn').getAttribute('aria-label'), vis: !document.querySelector('#mnav').hidden, inert: document.querySelector('main').inert && document.querySelector('#site-foot').inert, lock: document.documentElement.classList.contains('menu-open') }));
    ok('mobile-open', s.exp === 'true' && s.lab === 'Close menu' && s.vis && s.inert && s.lock);
    await p.tap('#mab-compare');
    ok('accordion-opens', await p.evaluate(() => document.querySelector('#mab-compare').getAttribute('aria-expanded') === 'true' && !document.querySelector('#ma-compare').hidden));
    ok('panel-scrolls-not-page', await p.evaluate(() => { const m = document.querySelector('#mnav'); return m.scrollHeight > m.clientHeight && getComputedStyle(m).overflowY === 'auto' && getComputedStyle(document.documentElement).overflow === 'hidden'; }));
    await p.keyboard.press('Escape');
    s = await p.evaluate(() => ({ exp: document.querySelector('#mnav-btn').getAttribute('aria-expanded'), f: document.activeElement.id, inert: document.querySelector('main').inert, lock: document.documentElement.classList.contains('menu-open') }));
    ok('mobile-escape-closes-returns-focus', s.exp === 'false' && s.f === 'mnav-btn' && !s.inert && !s.lock);
    // target sizes of the mobile links (WCAG 2.5.8: 24 px; we use 44)
    await p.tap('#mnav-btn'); await p.tap('#mab-product');
    ok('mobile-targets-44', await p.evaluate(() => [...document.querySelectorAll('#mnav .acc-a,#mnav .acc-b')].filter((a) => a.offsetParent).every((a) => a.getBoundingClientRect().height >= 44)));
    await ctx.close();
  }
  res.keys = R; save();
  const fails = Object.entries(R).filter(([, v]) => v !== true);
  console.log(Object.keys(R).length, 'checks,', fails.length, 'failed');
}

const INIT = () => {
  window.__cls = 0; window.__shifts = []; window.__csp = []; window.__raf = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: e.value, n: (e.sources || []).map((s) => s.node && (s.node.id || s.node.className || s.node.nodeName)).join(',') }); } } }).observe({ type: 'layout-shift', buffered: true });
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + (e.sample || '')));
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => { window.__raf++; return raf(f); };
};
async function withCsp(p) {
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  const h = (s) => `'sha256-${crypto.createHash('sha256').update(s).digest('base64')}'`;
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => h(m[1]));
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => h(m[1]));
  const csp = `default-src 'none'; script-src ${scripts.join(' ')}; style-src ${styles.join(' ')}; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  await p.route(/index\.html/, (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp }, body: html }));
}

async function checks() {
  res.checks = {};
  for (const vp of ['desktop', 'mobile']) for (const q of ['', '?lang=pl']) {
    const ctx = await ctxFor(vp, 'dark'); const p = await ctx.newPage();
    const errors = [], foreign = [];
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:4317/') && !r.url().startsWith('data:')) foreign.push(r.url()); });
    await p.addInitScript(INIT); await withCsp(p);
    await p.goto(BASE + q);
    const band = () => p.evaluate(() => document.querySelector('#pix1>.sb').__sbFrames || 0);
    const pre = await band(); await sleep(2500);
    const boxH = await p.evaluate(() => document.querySelector('#pix1>.sb').getBoundingClientRect().height);
    // offscreen frames (scrolled far past the band), then live frames
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(600);
    let a = await band(); await sleep(1000); const offFrames = (await band()) - a;
    await p.evaluate(() => scrollTo(0, 0)); await sleep(300); await centre(p, '#pix1'); await sleep(800);
    a = await band(); await sleep(1000); const liveFrames = (await band()) - a;
    const pathMoves = await p.evaluate(async () => { const l = document.querySelector('#pix1 .sb2-path .ln'); const d0 = l.getAttribute('d'); await new Promise((z) => setTimeout(z, 200)); return l.getAttribute('d') !== d0; });
    // open and close each menu (no layout shift expected even without input exemption: panels are out of flow)
    if (vp === 'desktop') { for (const m of ['product', 'compare', 'resources']) { await p.evaluate((id) => document.getElementById('mt-' + id).click(), m); await sleep(200); } await p.keyboard.press('Escape'); }
    else { await p.evaluate(() => document.getElementById('mnav-btn').click()); await sleep(200); await p.evaluate(() => document.getElementById('mnav-btn').click()); }
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= H; y += 120) { await p.evaluate((v) => scrollTo(0, v), y); await sleep(40); }
    await sleep(600); await p.evaluate(() => scrollTo(0, 0)); await sleep(600);
    const r = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), shifts: window.__shifts.slice(0, 5), csp: window.__csp }));
    const k = `${vp}${q ? '-pl' : ''}`;
    res.checks[k] = { bandBoxPx: boxH, preLoadFrames: pre, offscreenFramesPerS: offFrames, liveFramesPerS: liveFrames, pathMoves, cls: r.cls, shifts: r.shifts, cspViolations: r.csp.length, cspSamples: r.csp.slice(0, 3), errors, foreignRequests: foreign };
    console.log(k, JSON.stringify(res.checks[k]));
    await ctx.close(); save();
  }
  res.reduced = {};
  const staticD = await (async () => { const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'); return /<path class="ln" d="([^"]+)"/.exec(html)[1]; })();
  for (const mode of ['os-reduce', 'motion=off', 'paused']) {
    const ctx = await ctxFor('desktop', 'dark', mode === 'os-reduce' ? { reducedMotion: 'reduce' } : {}); const p = await ctx.newPage();
    if (mode === 'paused') await p.addInitScript(() => { try { localStorage.setItem('lintel-motion', 'paused'); } catch (e) {} });
    await p.addInitScript(INIT);
    await p.goto(`${BASE}${mode === 'motion=off' ? '?motion=off' : ''}`); await sleep(2500);
    await centre(p, '#pix1'); await sleep(600);
    const r = await p.evaluate(async (sd) => {
      const el = document.querySelector('#pix1>.sb');
      const f0 = el.__sbFrames || 0, r0 = window.__raf; await new Promise((z) => setTimeout(z, 1500));
      return { motion: document.documentElement.dataset.motion, live: el.classList.contains('is-live'), bandFrames: (el.__sbFrames || 0) - f0, pageRaf: window.__raf - r0, pathIsStaticFrame: el.querySelector('.sb2-path .ln').getAttribute('d') === sd, cls: +window.__cls.toFixed(4) };
    }, staticD);
    res.reduced[mode] = r; console.log(mode, JSON.stringify(r));
    await ctx.close(); save();
  }
  // source checks: no style="" attributes, no literal colours in the new band/nav sources
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  const body = html.slice(html.indexOf('<body>'));
  const src = ['src/bands/band2s.js', 'src/bands/band2s.css', 'src/nav.mjs', 'src/sitemap.mjs'].map((f) => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n');
  res.source = { styleAttrs: (body.match(/<[^>]*\sstyle=/g) || []).length, setAttributeStyle: /setAttribute\(\s*['"]style/.test(src), literalColours: (src.match(/#[0-9a-fA-F]{3,6}\b(?![\w-])|rgba?\(/g) || []).filter((m) => !/^#(i-|mark|mm-|mt-|ma-|site|lg-|kod|source)/.test(m)), links: (body.match(/data-href-en=/g) || []).length };
  console.log('source', JSON.stringify(res.source)); save();
}

async function cost() {
  const ctx = await ctxFor('desktop', 'dark'); const p = await ctx.newPage();
  await p.goto(BASE); await sleep(2500); await centre(p, '#pix1'); await sleep(1500);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const win = [];
  for (let i = 0; i < 3; i++) { const a = await m(); await sleep(3000); const b = await m(); win.push({ task: Math.round(((b.TaskDuration - a.TaskDuration) * 1000) / 3), script: Math.round(((b.ScriptDuration - a.ScriptDuration) * 1000) / 3), style: Math.round(((b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000) / 3), layout: Math.round(((b.LayoutDuration - a.LayoutDuration) * 1000) / 3) }); }
  const med = (k) => win.map((w) => w[k]).sort((x, y) => x - y)[1];
  res.cost = { band2s: { windows: win, medianTaskMsPerS: med('task'), medianScriptMsPerS: med('script') }, band2Baseline: { medianTaskMsPerS: 136, medianScriptMsPerS: 10, note: 'measured at the start of Phase 3f with ?band=2 on the G3 build, same method' } };
  console.log(JSON.stringify(res.cost)); save(); await ctx.close();
}

if (what === 'shots' || what === 'all') await shots();
if (what === 'video' || what === 'all') await video();
if (what === 'keys' || what === 'all') await keys();
if (what === 'checks' || what === 'all') await checks();
if (what === 'cost' || what === 'all') await cost();
await browser.close();
