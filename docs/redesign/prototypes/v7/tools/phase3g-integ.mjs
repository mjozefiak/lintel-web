// Phase 3g integration captures: Hum journey frames + webm, logo sections, reduced-motion set -> screens/g3g/.
// Needs: node tools/serve.mjs 4317. Usage: node tools/phase3g-integ.mjs [port]
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url';
import { startRec } from './rec.mjs';
const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(DIR, 'screens', 'g3g'); fs.mkdirSync(OUT, { recursive: true });
const BASE = `http://127.0.0.1:${process.argv[2] || 4317}/prototypes/v7/index.html`;
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome' });
const landed = (p, place) => p.waitForFunction((x) => LintelJourney.place() === x && !LintelJourney.air(), place, { timeout: 9000 });
const scrollBy = async (p, dy, n = 14) => { for (let i = 0; i < n; i++) { await p.evaluate((d) => window.scrollBy(0, d), dy / n); await sleep(24); } };
async function open(vp, scheme, extra = {}) {
  const mob = vp === 'mobile';
  const ctx = await browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: mob ? 2 : 1, ...(mob ? { isMobile: true, hasTouch: true } : {}), ...extra });
  const p = await ctx.newPage(); p.errs = []; p.ext = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.errs.push(m.text()); }); p.on('pageerror', (e) => p.errs.push(String(e)));
  p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) p.ext.push(r.url()); });
  await p.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
  await p.goto(BASE); await sleep(1500); return p;
}
const seatTo = (p, f) => p.evaluate((f) => { const r = document.querySelector('#band-seat').getBoundingClientRect(); return r.top + r.height / 2 - innerHeight * f; }, f);
const R = { journeys: {}, logos: {} };
async function journey(vp, scheme, video) {
  const p = await open(vp, scheme), f = (n) => `${OUT}/${vp}-${scheme}-${n}.png`, vpz = VPS[vp];
  const rec = video ? await startRec(p, { ...vpz, fps: 25 }) : null;
  await p.screenshot({ path: f('1-hero') });
  await scrollBy(p, Math.max(120, await seatTo(p, 0.6)), 6);
  await p.waitForFunction(() => LintelJourney.place() === 'band'); await sleep(260); await p.screenshot({ path: f('2-hop-into-band') });
  await p.waitForFunction(() => LintelJourney.at('band')); await sleep(420); await p.screenshot({ path: f('3-landed') });
  await sleep(2400); await p.screenshot({ path: f('4-singing') });
  await scrollBy(p, 1400, 36); await landed(p, 'corner'); await sleep(700); await p.screenshot({ path: f('5-corner') });
  await (vp === 'mobile' ? p.tap('#totop') : p.click('#totop')); await sleep(350); await p.screenshot({ path: f('6-back-to-top-click') });
  await landed(p, 'hero'); await sleep(900); await p.screenshot({ path: f('7-back-in-hero') });
  const y = await p.evaluate(() => scrollY), cls = await p.evaluate(() => window.__cls);
  if (rec) R.journeys[`${vp}-${scheme}`] = { video: await rec.stop(`${OUT}/journey-${vp}-${scheme}.webm`) };
  (R.journeys[`${vp}-${scheme}`] ||= {}).final = { y, cls, errs: p.errs, ext: p.ext };
  await p.context().close();
}
async function logos(vp, scheme) {
  const p = await open(vp, scheme);
  for (const [id, n] of [['models', 'models'], ['integrations', 'integrations']]) {
    await p.evaluate((i) => document.getElementById(i).scrollIntoView(), id); await sleep(1300);
    await p.screenshot({ path: `${OUT}/logos-${n}-${vp}-${scheme}.png` });
  }
  await p.evaluate(() => document.querySelector('.igrid').scrollIntoView({ block: 'start' })); await sleep(1000);
  await p.screenshot({ path: `${OUT}/logos-grid-${vp}-${scheme}.png` });
  // hover on a themed + a multicolor tile (desktop)
  if (vp === 'desktop') { await p.locator('.it').nth(1).locator('.mono').hover(); await sleep(350); const b = await p.locator('.it').nth(1).boundingBox(); await p.screenshot({ path: `${OUT}/logos-hover-${scheme}.png`, clip: { x: b.x - 20, y: b.y - 20, width: b.width + 40, height: b.height + 40 } }); }
  const info = await p.evaluate(() => ({ svgNoUse: [...document.querySelectorAll('svg.lg')].filter((s) => !document.querySelector(s.querySelector('use').getAttribute('href'))).length,
    dupIds: (() => { const m = {}; document.querySelectorAll('[id]').forEach((e) => m[e.id] = (m[e.id] || 0) + 1); return Object.entries(m).filter(([, c]) => c > 1).map(([k]) => k); })(),
    colors: [...document.querySelectorAll('.mono.logo .lg')].map((s) => getComputedStyle(s).color).filter((v, i, a) => a.indexOf(v) === i) }));
  R.logos[`${vp}-${scheme}`] = { ...info, errs: p.errs, ext: p.ext, cls: await p.evaluate(() => window.__cls) }; await p.context().close();
}
async function reduced(vp) {
  const p = await open(vp, 'dark', { reducedMotion: 'reduce' }), f = (n) => `${OUT}/reduced-${vp}-${n}.png`;
  await p.screenshot({ path: f('1-hero') });
  await p.evaluate(() => document.querySelector('#band-seat').scrollIntoView({ block: 'center' })); await sleep(900); await p.screenshot({ path: f('2-band') });
  await scrollBy(p, 1600, 20); await sleep(900); await p.screenshot({ path: f('3-corner') });
  const place = await p.evaluate(() => LintelJourney.place());
  await p.evaluate(() => document.querySelector('#totop').click()); await sleep(500); await p.screenshot({ path: f('4-after-click') });
  R.journeys[`reduced-${vp}`] = { place, yAfter: await p.evaluate(() => scrollY), cls: await p.evaluate(() => window.__cls), errs: p.errs }; await p.context().close();
}
for (const vp of ['desktop', 'mobile']) for (const scheme of ['light', 'dark']) { await journey(vp, scheme, true); await logos(vp, scheme); }
for (const vp of ['desktop', 'mobile']) await reduced(vp);
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(R, null, 2)); console.log(JSON.stringify(R, null, 1).slice(0, 4000));
await browser.close();
