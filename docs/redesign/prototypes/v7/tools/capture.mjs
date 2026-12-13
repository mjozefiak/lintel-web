// Screens, checks and videos for prototype v7.
// Needs: node tools/serve.mjs 4317 and node tools/serve.mjs 4318 --stub-mascot running.
// Usage: node tools/capture.mjs shots|checks|videos|all
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url';
import { startRec } from './rec.mjs';

const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const SCREENS = path.join(DIR, 'screens');
const URL0 = 'http://127.0.0.1:4317/prototypes/v7/index.html';
const URL_STUB = 'http://127.0.0.1:4318/prototypes/v7/index.html';
const what = process.argv[2] || 'all';
fs.mkdirSync(SCREENS, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const D = { width: 1440, height: 900 }, Mo = { width: 390, height: 844 };
const ctxFor = (vp, scheme, extra = {}) => browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: vp === Mo ? 2 : 1, ...(vp === Mo ? { isMobile: true, hasTouch: true } : {}), ...extra });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {};

/* ---------------------------------------------------------------- shots */
async function shots() {
  for (const [vpn, vp] of [['desktop', D], ['mobile', Mo]]) for (const scheme of ['light', 'dark']) {
    // fold at first paint (server-rendered final state) and live states of the hero
    let ctx = await ctxFor(vp, scheme); let p = await ctx.newPage();
    await p.goto(URL0); await sleep(300);
    await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-fold.png` });
    await sleep(3400); await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-hero-listening.png` });
    await sleep(5200); await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-hero-acting.png` });
    await sleep(4200); await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-hero-approving.png` });
    // mid-page live moments
    await p.locator('#dictation').scrollIntoViewIfNeeded(); await sleep(2200);
    await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-dictation-live.png` });
    await p.locator('#how .step[data-n="3"]').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, 120)); await sleep(900);
    await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-how-step3.png` });
    await ctx.close();
    // full page in final states (reduced motion): no half-revealed sections
    ctx = await ctxFor(vp, scheme, { reducedMotion: 'reduce' }); p = await ctx.newPage();
    if (vp === Mo) await p.setViewportSize(Mo);
    await p.goto(URL0); await sleep(500);
    await p.screenshot({ path: `${SCREENS}/${vpn}-${scheme}-full.png`, fullPage: true, scale: 'css' });
    await ctx.close();
  }
  // mascot state sheet, both themes, static poses (reduced motion) at 3 sizes
  for (const scheme of ['light', 'dark']) {
    const ctx = await ctxFor({ width: 1040, height: 420 }, scheme, { reducedMotion: 'reduce', deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto(URL0); await sleep(300);
    await p.evaluate(() => {
      const orb = document.querySelector('#mascot-slot .orb');
      const sheet = document.createElement('div'); sheet.id = 'sheet';
      const css = new CSSStyleSheet();
      css.replaceSync('#sheet{position:fixed;inset:0;z-index:99;background:var(--page);display:grid;grid-template-columns:repeat(7,1fr);align-content:center;gap:20px 0;padding:24px;font:500 13px/1.3 var(--mono);color:var(--sec)}#sheet .c{display:grid;justify-items:center;gap:10px}#sheet .s120{width:120px;height:120px}#sheet .s64{width:64px;height:64px}#sheet .s32{width:32px;height:32px}');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, css];
      for (const s of ['idle', 'listening', 'thinking', 'acting', 'done', 'sleeping', 'error']) {
        const c = document.createElement('div'); c.className = 'c';
        for (const z of ['s120', 's64', 's32']) { const w = document.createElement('div'); w.className = z; w.setAttribute('data-state', s); w.appendChild(orb.cloneNode(true)); c.appendChild(w); }
        const l = document.createElement('span'); l.textContent = s; c.appendChild(l); sheet.appendChild(c);
      }
      document.body.appendChild(sheet);
    });
    await sleep(200);
    await p.screenshot({ path: `${SCREENS}/mascot-states-${scheme}.png` });
    await ctx.close();
  }
  // mascot slot swapped by a mascot-v2 module (contract check with the example module)
  {
    const ctx = await ctxFor(D, 'dark'); const p = await ctx.newPage();
    await p.goto(URL_STUB + '#mascot=b'); await sleep(1200);
    await p.locator('.stage-col').screenshot({ path: `${SCREENS}/slot-contract-example-module.png` });
    await ctx.close();
  }
}

/* ---------------------------------------------------------------- checks */
async function checks() {
  const R = {};
  for (const [vpn, vp] of [['desktop', D], ['mobile', Mo]]) for (const scheme of ['light', 'dark']) {
    const ctx = await ctxFor(vp, scheme); const p = await ctx.newPage();
    const errors = [], reqs = [];
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('request', (r) => reqs.push(r.url()));
    await p.addInitScript(() => {
      window.__lcp = []; window.__cls = 0; window.__shifts = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push(e.element ? e.element.tagName + (e.element.id ? '#' + e.element.id : '') : '?'))).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: e.value, s: (e.sources || []).map((x) => x.node && (x.node.className || x.node.nodeName)).join('|') }); } })).observe({ type: 'layout-shift', buffered: true });
    });
    await p.goto(URL0); await sleep(1500);
    const lcp = await p.evaluate(() => window.__lcp.slice());
    // let the hero play a full loop, then scroll through the whole page slowly
    await sleep(vpn === 'desktop' ? 16000 : 9000);
    const h = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 300) { await p.evaluate((yy) => scrollTo(0, yy), y); await sleep(120); }
    await sleep(1500);
    const cls = await p.evaluate(() => ({ cls: window.__cls, shifts: window.__shifts.slice(0, 5) }));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const docked = await p.evaluate(() => document.getElementById('mascot-slot').className);
    R[`${vpn}-${scheme}`] = { lcp, cls, overflow, errors, requests: reqs.length, docked };
    await ctx.close();
  }
  // reduced motion: final states, nothing running
  for (const mode of ['reduce', 'motion-off']) {
    const ctx = await ctxFor(D, 'dark', mode === 'reduce' ? { reducedMotion: 'reduce' } : {}); const p = await ctx.newPage();
    await p.goto(mode === 'reduce' ? URL0 : URL0 + '?motion=off'); await sleep(4000);
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight / 2)); await sleep(1500);
    R[mode] = await p.evaluate(() => ({
      dataMotion: document.documentElement.getAttribute('data-motion'),
      running: document.getAnimations().filter((a) => a.playState === 'running').length,
      heroPhase: document.getElementById('stage').getAttribute('data-phase'),
      hiddenLines: document.querySelectorAll('#stage .ln.h, #stage .card.h').length,
      approved: document.querySelectorAll('#stage .card.ok').length,
      dictPhase: document.getElementById('dict').getAttribute('data-ph'),
      hiddenChars: document.querySelectorAll('.typed .c.h').length,
      mascot: document.getElementById('mascot-slot').getAttribute('data-state'),
      revealOpacity: getComputedStyle(document.querySelector('#models .band-h')).opacity,
    }));
    await ctx.close();
  }
  // pause control: global pause freezes the hero story and loops
  {
    const ctx = await ctxFor(D, 'light'); const p = await ctx.newPage();
    await p.goto(URL0); await sleep(4200);
    await p.click('.tools [data-motion-toggle]');
    const a = await p.evaluate(() => [document.getElementById('stage').getAttribute('data-phase'), document.querySelectorAll('#stage .ln:not(.h)').length, document.querySelectorAll('#stage .card:not(.h)').length]);
    await sleep(4000);
    const b = await p.evaluate(() => [document.getElementById('stage').getAttribute('data-phase'), document.querySelectorAll('#stage .ln:not(.h)').length, document.querySelectorAll('#stage .card:not(.h)').length]);
    const running = await p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && !(x.timeline && x.timeline.constructor && x.timeline.constructor.name === 'ViewTimeline')).length);
    const attr = await p.evaluate(() => document.documentElement.getAttribute('data-motion'));
    await p.reload(); await sleep(800);
    const persisted = await p.evaluate(() => document.documentElement.getAttribute('data-motion'));
    R.pause = { before: a, after4s: b, frozen: JSON.stringify(a) === JSON.stringify(b), dataMotion: attr, runningCssAnimations: running, persistedAfterReload: persisted };
    await ctx.close();
  }
  // mascot slot contract: example module mounts, receives states; default load does not request it
  {
    const ctx = await ctxFor(D, 'dark'); const p = await ctx.newPage();
    const reqs = []; p.on('request', (r) => reqs.push(r.url()));
    await p.goto(URL_STUB + '#mascot=c'); await sleep(5000);
    R.slotContract = await p.evaluate(() => ({ cls: document.getElementById('mascot-slot').className, variant: document.getElementById('mascot-slot').getAttribute('data-variant'), text: (document.querySelector('#mascot-slot .mx') || {}).textContent, fallbackHidden: getComputedStyle(document.querySelector('#mascot-slot .orb')).display === 'none' }));
    R.slotContract.loadedModule = reqs.some((u) => u.endsWith('/mascot-v2/index.js'));
    await p.goto(URL0 + '#faq'); await sleep(800);
    R.slotContract.hashFaqKeepsOrb = await p.evaluate(() => !document.getElementById('mascot-slot').classList.contains('ext'));
    const ctx2 = await ctxFor(D, 'dark'); const p2 = await ctx2.newPage(); const errs = [];
    p2.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p2.goto(URL0 + '#mascot=a'); await sleep(1500);
    R.slotContract.missingModuleFallsBack = await p2.evaluate(() => !document.getElementById('mascot-slot').classList.contains('ext') && getComputedStyle(document.querySelector('#mascot-slot .orb')).display !== 'none');
    R.slotContract.missingModuleConsole = errs;
    await ctx.close(); await ctx2.close();
  }
  // interactions
  {
    const ctx = await ctxFor(D, 'light'); const p = await ctx.newPage();
    await p.goto(URL0); await sleep(1200);
    await p.click('[data-hero=skip]');
    await p.click('[data-card=cal] .approve'); await p.click('[data-card=jira] .approve');
    const hero = await p.evaluate(() => [document.getElementById('stage').getAttribute('data-phase'), document.getElementById('act-n').textContent, document.getElementById('stage-hint').textContent]);
    await p.locator('#models').scrollIntoViewIfNeeded(); await p.click('[data-model="Claude"]');
    const model = await p.evaluate(() => [document.getElementById('m-name').textContent, document.querySelector('[data-w].on').getAttribute('data-w')]);
    await p.locator('#dictation').scrollIntoViewIfNeeded(); await sleep(300);
    await p.locator('#talk').dispatchEvent('pointerdown'); await sleep(1500);
    const dictDown = await p.evaluate(() => [document.getElementById('dict').getAttribute('data-ph'), document.getElementById('talk').getAttribute('aria-pressed')]);
    await p.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup'))); await sleep(2600);
    const dictUp = await p.evaluate(() => [document.getElementById('dict').getAttribute('data-ph'), document.querySelectorAll('#dtext .c.h').length]);
    await p.click('[data-theme-set=dark]'); const th = await p.evaluate(() => [document.documentElement.getAttribute('data-theme'), getComputedStyle(document.body).backgroundColor]);
    R.interactions = { hero, model, dictDown, dictUp, theme: th };
    await ctx.close();
  }
  out.checks = R;
  fs.writeFileSync(path.join(DIR, 'tools', 'checks.json'), JSON.stringify(R, null, 2));
  console.log(JSON.stringify(R, null, 2));
}

/* ---------------------------------------------------------------- videos */
const CURSOR = () => {
  const s = new CSSStyleSheet();
  s.replaceSync('#__cur{position:fixed;left:0;top:0;z-index:2147483647;width:24px;height:24px;pointer-events:none;transition:transform 60ms linear}#__cur svg{width:24px;height:24px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
  const c = document.createElement('div'); c.id = '__cur';
  c.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2.5l14.5 9.7-6.6 1.3-3.7 6.3z" fill="#fff" stroke="#000" stroke-width="1.4"/></svg>';
  document.documentElement.appendChild(c);
  addEventListener('mousemove', (e) => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true);
};
async function glide(p, from, to, steps = 30, wait = 16) { for (let i = 1; i <= steps; i++) { const t = i / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await p.mouse.move(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e); await sleep(wait); } return to; }
async function center(p, sel) { const b = await p.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }
async function wheelTo(p, sel, offset = 120, step = 90) {
  const target = await p.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o, [sel, offset]);
  for (let i = 0; i < 80; i++) { const y = await p.evaluate(() => scrollY); const dy = target - y; if (Math.abs(dy) < 20) break; await p.mouse.wheel(0, Math.sign(dy) * Math.min(step, Math.abs(dy))); await sleep(45); }
}
async function swipeTo(p, sel, offset = 90) {
  const target = await p.evaluate(([s, o]) => document.querySelector(s).getBoundingClientRect().top + scrollY - o, [sel, offset]);
  for (let i = 0; i < 120; i++) { const y = await p.evaluate(() => scrollY); const dy = target - y; if (Math.abs(dy) < 12) break; await p.evaluate((d) => scrollBy(0, d), Math.sign(dy) * Math.min(28, Math.abs(dy))); await sleep(22); }
}
async function videoDesktop(scheme) {
  const ctx = await ctxFor(D, scheme); const p = await ctx.newPage();
  await p.addInitScript(CURSOR);
  await p.goto(URL0); await sleep(300);
  const rec = await startRec(p, { width: 1440, height: 900 });
  let at = [720, 450]; await p.mouse.move(...at);
  // hero: cursor wanders, mascot follows; the story plays
  at = await glide(p, at, [400, 300], 40); await sleep(800);
  at = await glide(p, at, [1150, 120], 40); await sleep(600);
  at = await glide(p, at, [900, 600], 40); await sleep(500);
  at = await glide(p, at, [1300, 300], 40); await sleep(500);
  at = await glide(p, at, await center(p, '#mascot-slot'), 30); await sleep(900);
  at = await glide(p, at, [600, 650], 40); await sleep(7000);
  at = await glide(p, at, await center(p, '[data-card=cal]'), 30); await sleep(1500);
  await sleep(2500);
  // scroll down through the page
  await wheelTo(p, '#pix1', 300); at = await glide(p, at, [300, 640], 25); at = await glide(p, at, [1200, 660], 50, 20);
  await wheelTo(p, '#how', 40); await sleep(800);
  for (const n of [1, 2, 3, 4]) { await wheelTo(p, `#how .step[data-n="${n}"]`, 360); await sleep(1300); }
  await wheelTo(p, '#dictation', 60); at = await glide(p, at, await center(p, '#talk'), 30); await sleep(7000);
  await wheelTo(p, '#notes', 60); await sleep(700); at = await glide(p, at, await center(p, '#nt-tr'), 30); await p.mouse.click(...at); await sleep(1600);
  at = await glide(p, at, await center(p, '#nt-notes'), 20); await p.mouse.click(...at); await sleep(800);
  await wheelTo(p, '#models', 60); await sleep(600);
  for (const m of ['Ollama', 'Claude', 'ChatGPT']) { at = await glide(p, at, await center(p, `[data-model="${m}"]`), 25); await sleep(300); await p.mouse.click(...at); await sleep(1100); }
  await wheelTo(p, '#integrations', 60); await sleep(1500);
  for (const n of [0, 4, 6]) { at = await glide(p, at, await center(p, `#igrid .it:nth-child(${n + 1})`), 25); await sleep(400); }
  at = await glide(p, at, await center(p, '#igrid .it:nth-child(7) .conn'), 20); await p.mouse.click(...at); await sleep(1200);
  await wheelTo(p, '#privacy', 60); await sleep(900); at = await glide(p, at, await center(p, '.plist li:nth-child(2)'), 25); await sleep(800);
  await wheelTo(p, '#launcher', 60); await sleep(5200);
  await wheelTo(p, '#compare', 60); at = await glide(p, at, await center(p, '#compare .grp a:nth-child(2)'), 25); await sleep(900);
  await wheelTo(p, '#faq', 60); at = await glide(p, at, await center(p, '#faq details:nth-child(5) summary'), 25); await p.mouse.click(...at); await sleep(1400);
  await wheelTo(p, '#download', 80); at = await glide(p, at, await center(p, '#dl-btn'), 30); await sleep(1800);
  at = await glide(p, at, [1380, 860], 25); await sleep(1000);
  const file = `${SCREENS}/video-desktop-${scheme}.webm`;
  const info = await rec.stop(file); await ctx.close();
  return { file, ...info };
}
async function videoMobile(scheme) {
  const ctx = await ctxFor(Mo, scheme); const p = await ctx.newPage();
  await p.goto(URL0); await sleep(300);
  const rec = await startRec(p, { width: 780, height: 1688 });
  await sleep(2500);
  await swipeTo(p, '.stage-col', 40); await sleep(14000);
  await p.tap('[data-card=cal] .approve').catch(() => {}); await sleep(1500);
  await swipeTo(p, '#pix1', 200); await sleep(1500);
  await swipeTo(p, '#how', 40); await sleep(600);
  for (const n of [1, 2, 3, 4]) { await swipeTo(p, `#how .step[data-n="${n}"]`, 380); await sleep(1300); }
  await swipeTo(p, '#dictation .compose', 140); await sleep(7500);
  await swipeTo(p, '#notes figure', 120); await sleep(800); await p.tap('#nt-tr'); await sleep(1500);
  await swipeTo(p, '#models', 40); await sleep(500);
  await swipeTo(p, '#mgrid', 120); await p.tap('[data-model="Claude"]'); await sleep(900);
  await swipeTo(p, '.settings', 140); await sleep(1600);
  await swipeTo(p, '#integrations', 40); await sleep(1400);
  await swipeTo(p, '#igrid', 140); await p.tap('#igrid .it:nth-child(1) .conn'); await sleep(1100);
  await swipeTo(p, '#privacy', 40); await sleep(1400);
  await swipeTo(p, '#launcher figure', 140); await sleep(5000);
  await swipeTo(p, '#compare', 40); await sleep(1000);
  await swipeTo(p, '#faq', 40); await p.tap('#faq details:nth-child(6) summary'); await sleep(1500);
  await swipeTo(p, '#download', 120); await sleep(2500);
  const file = `${SCREENS}/video-mobile-${scheme}.webm`;
  const info = await rec.stop(file); await ctx.close();
  return { file, ...info };
}
async function verifyVideos(files) {
  const ctx = await browser.newContext(); const p = await ctx.newPage(); const res = [];
  for (const f of files) {
    const rel = path.relative(path.resolve(DIR, '../..'), f);
    await p.goto('http://127.0.0.1:4317/' + rel.split(path.sep).join('/'));
    const meta = await p.evaluate(() => new Promise((res) => { const v = document.querySelector('video'); const done = () => res({ duration: v.duration, w: v.videoWidth, h: v.videoHeight }); if (v.readyState >= 1) { if (isFinite(v.duration)) done(); else { v.currentTime = 1e9; v.ontimeupdate = () => { v.ontimeupdate = null; done(); }; } } else v.onloadedmetadata = () => { if (isFinite(v.duration)) done(); else { v.currentTime = 1e9; v.ontimeupdate = () => { v.ontimeupdate = null; done(); }; } }; v.onerror = () => res({ error: v.error && v.error.code }); setTimeout(() => res({ timeout: true }), 15000); }));
    res.push({ file: path.basename(f), bytes: fs.statSync(f).size, ...meta });
  }
  await ctx.close(); return res;
}
async function videos() {
  const files = [];
  for (const s of ['light', 'dark']) { const r = await videoDesktop(s); console.log(r); files.push(r.file); }
  for (const s of ['light', 'dark']) { const r = await videoMobile(s); console.log(r); files.push(r.file); }
  const v = await verifyVideos(files); console.log(v);
  fs.writeFileSync(path.join(DIR, 'tools', 'videos.json'), JSON.stringify(v, null, 2));
}

if (what === 'shots' || what === 'all') await shots();
if (what === 'checks' || what === 'all') await checks();
if (what === 'videos' || what === 'all') await videos();
if (what === 'verify') console.log(await verifyVideos(fs.readdirSync(SCREENS).filter((f) => f.endsWith('.webm')).map((f) => path.join(SCREENS, f))));
await browser.close();
