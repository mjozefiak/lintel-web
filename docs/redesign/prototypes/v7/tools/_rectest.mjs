import { chromium } from '@playwright/test';
import { startRec } from './rec.mjs';
import fs from 'fs';
const b = await chromium.launch({ channel: 'chrome' });
const ctx = await b.newContext({ viewport: { width: 640, height: 400 } });
const p = await ctx.newPage();
await p.setContent('<h1 id=x>hello</h1><script>let i=0;setInterval(()=>{document.getElementById("x").textContent=i++},50)</script>');
const r = await startRec(p, { width: 640, height: 400 });
await p.waitForTimeout(2000);
console.log(await r.stop('/tmp/rectest.webm'));
console.log(fs.statSync('/tmp/rectest.webm').size);
// verify duration in browser
const p2 = await ctx.newPage();
await p2.goto('file:///tmp/rectest.webm').catch(()=>{});
await p2.setContent('<video id=v src="file:///tmp/rectest.webm"></video>');
const info = await p2.evaluate(() => new Promise(res => { const v = document.getElementById('v'); v.onloadedmetadata = () => { if (v.duration === Infinity) { v.currentTime = 1e9; v.ontimeupdate = () => { v.ontimeupdate = null; res({ d: v.duration, w: v.videoWidth, h: v.videoHeight }); }; } else res({ d: v.duration, w: v.videoWidth, h: v.videoHeight }); }; v.onerror = () => res({ err: String(v.error && v.error.code) }); }));
console.log(info);
await b.close();
