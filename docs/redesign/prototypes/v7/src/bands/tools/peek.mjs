// Quick look: node src/bands/tools/peek.mjs <band> [light|dark] [desktop|mobile] [waitMs] [query]
import { chromium } from '@playwright/test';
const [band = '1', scheme = 'dark', vp = 'desktop', wait = '2500', qs = ''] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const mob = vp === 'mobile';
const ctx = await b.newContext({ viewport: mob ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: mob ? 2 : 1, colorScheme: scheme });
const p = await ctx.newPage();
const logs = []; p.on('console', (m) => logs.push(m.type() + ': ' + m.text())); p.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await p.goto('http://127.0.0.1:4327/prototypes/v7/bands.html' + (qs ? '?' + qs : ''));
await p.locator('#b' + band).scrollIntoViewIfNeeded();
await p.waitForTimeout(+wait);
await p.locator('#b' + band).screenshot({ path: `/tmp/peek-b${band}-${scheme}-${vp}.png` });
console.log(logs.join('\n'));
await b.close();
