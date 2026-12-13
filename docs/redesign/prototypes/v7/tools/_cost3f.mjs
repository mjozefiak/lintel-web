// Phase 3f: main-thread cost of #pix1 centred (CDP TaskDuration ms/s, median of 3x3 s), desktop dark. Usage: node tools/_cost3f.mjs '<query>'
import { chromium } from '@playwright/test';
const q = process.argv[2] || '';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html' + q); await sleep(2500);
await p.evaluate(() => { const r = document.querySelector('#pix1').getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - innerHeight / 2); }); await sleep(1500);
const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
const win = [];
for (let i = 0; i < 3; i++) { const a = await m(); await sleep(3000); const c = await m(); win.push({ task: Math.round((c.TaskDuration - a.TaskDuration) * 1000 / 3), script: Math.round((c.ScriptDuration - a.ScriptDuration) * 1000 / 3) }); }
const med = (k) => win.map((w) => w[k]).sort((x, y) => x - y)[1];
console.log(JSON.stringify({ q, win, task: med('task'), script: med('script') }));
await b.close();
