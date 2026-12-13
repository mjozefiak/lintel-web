import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: {width:1440,height:900}, colorScheme: 'dark', deviceScaleFactor: 2 });
const p = await ctx.newPage(); await p.goto('http://127.0.0.1:4317/prototypes/v7/index.html'); await p.waitForTimeout(3500);
await p.screenshot({ path: '/tmp/orb-hero.png', clip: { x: 640, y: 40, width: 680, height: 260 } });
await b.close();
