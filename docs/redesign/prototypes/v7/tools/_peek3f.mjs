// Phase 3f quick look: node tools/_peek3f.mjs <desktop|mobile> <light|dark> <action> <out.png> [query]
// action: top | band | mega:<id> | mnav | foot
import { chromium } from '@playwright/test';
const [vp, scheme, action, out, q = ''] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ channel: 'chrome' });
const mob = vp === 'mobile';
const ctx = await b.newContext({ viewport: mob ? { width: 390, height: 844 } : { width: 1440, height: 900 }, colorScheme: scheme, deviceScaleFactor: mob ? 2 : 1, ...(mob ? { isMobile: true, hasTouch: true } : {}) });
const p = await ctx.newPage();
const errs = []; p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html' + q); await sleep(2200);
if (action === 'band') { await p.evaluate(() => { const r = document.querySelector('#pix1').getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }); await sleep(2500); }
if (action.startsWith('mega:')) { await p.click('#mt-' + action.slice(5)); await sleep(400); }
if (action === 'mnav') { await p.click('#mnav-btn'); await p.click('#mab-product'); await sleep(300); }
if (action === 'foot') { await p.evaluate(() => document.querySelector('#site-foot').scrollIntoView()); await sleep(800); }
await p.screenshot({ path: out });
console.log('errors:', JSON.stringify(errs));
await b.close();
