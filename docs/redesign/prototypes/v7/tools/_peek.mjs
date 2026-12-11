import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
for (const [name, vp, scheme] of [['d', {width:1440,height:900}, 'dark'], ['m', {width:390,height:844}, 'light']]) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = []; p.on('console', m => { if (m.type()==='error'||m.type()==='warning') errs.push(m.text()) }); p.on('pageerror', e => errs.push('PE '+e.message));
  const reqs = []; p.on('request', r => reqs.push(r.url()));
  await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html');
  await p.waitForTimeout(400);
  await p.screenshot({ path: `/tmp/v7-${name}-0.png` });
  await p.waitForTimeout(5200);
  await p.screenshot({ path: `/tmp/v7-${name}-1.png` });
  await p.waitForTimeout(5000);
  await p.screenshot({ path: `/tmp/v7-${name}-2.png` });
  const sw = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.body.scrollHeight]);
  console.log(name, 'errs', errs, 'reqs', reqs.length, sw);
  await ctx.close();
}
await b.close();
