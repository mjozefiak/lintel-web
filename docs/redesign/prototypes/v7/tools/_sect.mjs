import { chromium } from '@playwright/test';
const [,, vpn='d', scheme='dark', ids='how,dictation,notes,models,integrations,privacy,launcher,compare,faq,download'] = process.argv;
const vp = vpn==='d'?{width:1440,height:900}:{width:390,height:844};
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html');
await p.waitForTimeout(500);
for (const id of ids.split(',')) {
  const el = await p.$('#'+id); await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
  await el.screenshot({ path: `/tmp/v7-s-${vpn}-${scheme}-${id}.png` });
}
await b.close();
