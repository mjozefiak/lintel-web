// Contact sheet of frames from a webm (proves the recording has content). node frames.cjs <file.webm> <out.png> [n]
const { chromium } = require('@playwright/test'); const path = require('path');
(async () => {
  const [f, out, n = 8] = process.argv.slice(2);
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.goto('file://' + path.resolve(f)); // same-origin, so the canvas can read the frames
  await p.evaluate(async ({ n }) => {
    const v = document.querySelector('video'); v.pause(); if (v.readyState < 2) await new Promise((r) => (v.onloadeddata = r));
    const box = document.createElement('div'); box.id = 'cs'; box.setAttribute('style', 'display:flex;flex-wrap:wrap;gap:4px;background:#888;position:absolute;left:0;top:0;z-index:9');
    for (let i = 0; i < n; i++) {
      v.currentTime = (v.duration * (i + 0.5)) / n; await new Promise((r) => (v.onseeked = r));
      const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.style.width = Math.min(380, v.videoWidth) + 'px';
      c.getContext('2d').drawImage(v, 0, 0); box.append(c);
    }
    document.body.append(box);
  }, { n: +n });
  await p.locator('#cs').screenshot({ path: out }); await b.close();
})();
