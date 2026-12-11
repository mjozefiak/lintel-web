// Dev helper: screenshot one concept's rows from sheet.html. node peek.cjs <key> <out.png> [light|dark] [reduce]
const { chromium } = require('@playwright/test');
const path = require('path');
(async () => {
  const [key, out, theme = 'dark', rm] = process.argv.slice(2);
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, reducedMotion: rm ? 'reduce' : 'no-preference' });
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.resolve(__dirname, '../sheet.html') + '?theme=' + theme);
  await p.waitForTimeout(1500);
  await p.locator('#' + key + ' .rows').screenshot({ path: out });
  console.log('errors', errs);
  await b.close();
})();
