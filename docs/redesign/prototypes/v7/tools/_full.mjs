import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
for (const [name, vp, scheme] of [['d', {width:1440,height:900}, 'dark'], ['m', {width:390,height:844}, 'light']]) {
  const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html');
  await p.waitForTimeout(800);
  await p.screenshot({ path: `/tmp/v7-full-${name}.png`, fullPage: true });
  await ctx.close();
}
await b.close();
