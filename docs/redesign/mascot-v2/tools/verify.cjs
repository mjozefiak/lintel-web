// Behaviour checks. Needs: node serve.mjs 4710 running. NODE_PATH=<repo>/node_modules node verify.cjs
const { chromium } = require('@playwright/test');
const path = require('path');
const SHEET = 'file://' + path.resolve(__dirname, '../sheet.html');
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const running = (p) => p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  // 1. sheet over file://, full motion
  {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    const errs = [], net = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
    p.on('request', (r) => !r.url().startsWith('file:') && !r.url().startsWith('data:') && net.push(r.url()));
    await p.goto(SHEET); await p.waitForTimeout(1200);
    ok(errs.length === 0, `sheet: no console errors (${errs.join(' | ')})`);
    ok(net.length === 0, `sheet: no network requests besides file:// (${net.join(' ')})`);
    const n = await p.evaluate(() => document.querySelectorAll('svg.mx').length);
    ok(n >= 4 * 30, `sheet: ${n} live mascots mounted`);
    const r0 = await running(p); ok(r0 > 0, `sheet: ${r0} CSS animations running in full motion`);
    const inl = await p.evaluate(() => document.querySelectorAll('[style]').length);
    console.log('info: elements with a style attribute after JS ran (CSSOM custom properties only):', inl);
    const bad = await p.evaluate(() => [...document.querySelectorAll('[style]')].filter((e) => [...e.style].some((k) => !k.startsWith('--'))).length);
    ok(bad === 0, 'sheet: script writes only CSS custom properties (no layout styles)');
    // pointer follow on the Hum stage
    const st = p.locator('#hum .stage-box svg');
    await st.scrollIntoViewIfNeeded(); const bb = await st.boundingBox();
    for (let i = 0; i <= 10; i++) { await p.mouse.move(bb.x + bb.width + 300 * i / 10, bb.y - 100 * i / 10); await p.waitForTimeout(30); }
    await p.waitForTimeout(500);
    const lx = await st.evaluate((e) => parseFloat(e.style.getPropertyValue('--lx')));
    ok(lx > 0.3, `follow: --lx=${lx} after the pointer moved right`);
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(400);
    ok(await st.evaluate((e) => e.classList.contains('is-near')), 'follow: is-near when the pointer is over the character');
    await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(150);
    ok(await st.evaluate((e) => e.classList.contains('is-poke')), 'poke: click adds is-poke');
    // listening synth level
    await p.click('#hum [data-set=listening]'); await p.waitForTimeout(600);
    const amps = [];
    for (let i = 0; i < 12; i++) { amps.push(await st.evaluate((e) => e.style.getPropertyValue('--amp'))); await p.waitForTimeout(120); }
    ok(amps.every((a) => a !== '') && new Set(amps).size > 6, `listening: synthetic level drives --amp (${amps.join(' ')})`);
    await p.click('#hum [data-set=idle]');
    // auto sleep on the stage (8 s) and wake
    await p.mouse.move(5, 5); await p.waitForTimeout(500);
    const t0 = Date.now(); await p.waitForFunction(() => document.querySelector('#notch .stage-box svg').dataset.state === 'sleeping', null, { timeout: 15000 }).catch(() => {});
    const slept = await p.evaluate(() => document.querySelector('#notch .stage-box svg').dataset.state);
    ok(slept === 'sleeping', `sleepAfter: stage fell asleep after ~${Math.round((Date.now() - t0) / 1000) + 0.5}s without pointer movement`);
    const nb = await p.locator('#notch .stage-box svg').boundingBox();
    await p.locator('#notch .stage-box svg').scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) { await p.mouse.move(200 + i * 40, 300 + i * 10); await p.waitForTimeout(120); }
    ok(await p.evaluate(() => document.querySelector('#notch .stage-box svg').dataset.state) === 'idle', 'sleepAfter: pointer movement wakes it');
    // pause
    await p.click('#pause'); await p.waitForTimeout(800); // let finite state transitions (<= 0.5 s) settle
    const rp = await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a instanceof CSSAnimation).length);
    ok(rp === 0, `pause: ${rp} running CSS animations after "Pause all"`);
    await p.click('#pause');
    // reduced motion toggle
    await p.check('#rm'); await p.waitForTimeout(400);
    const rr = await running(p); ok(rr === 0, `reduced toggle: ${rr} running animations`);
    const lx2 = await st.evaluate((e) => e.style.getPropertyValue('--lx')); ok(lx2 === '', 'reduced toggle: pointer variables removed');
    await p.close();
  }
  // 2. OS-level prefers-reduced-motion
  {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await p.goto(SHEET); await p.waitForTimeout(800);
    const r = await running(p); ok(r === 0, `prefers-reduced-motion: ${r} running animations`);
    await p.mouse.move(900, 100); await p.waitForTimeout(300);
    ok(await p.evaluate(() => [...document.querySelectorAll('svg.mx')].every((s) => !s.style.getPropertyValue('--lx'))), 'prefers-reduced-motion: no pointer tracking');
    await p.close();
  }
  // 3. no JS: layer 0 still shows every state
  {
    const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage(); await p.goto(SHEET); await p.waitForTimeout(500);
    const states = await p.evaluate(() => [...new Set([...document.querySelectorAll('.all svg.mx')].map((s) => s.dataset.state))].length);
    const r = await running(p);
    ok(states === 7 && r > 0, `no JS: ${states} distinct states rendered, ${r} CSS animations still running`);
    await ctx.close();
  }
  // 4. embed pages over http with the strict CSP
  for (const k of ['hum', 'mochi', 'notch', 'porter']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(String(e)));
    await p.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
    const resp = await p.goto(`http://localhost:4710/embed/${k}.html`);
    ok(/style-src 'self'/.test(resp.headers()['content-security-policy'] || ''), `${k} embed: served with CSP`);
    await p.waitForFunction(() => window.__mx, null, { timeout: 5000 });
    await p.mouse.move(100, 700); await p.waitForTimeout(200); await p.mouse.move(60, 760); await p.waitForTimeout(600);
    const lx = await p.evaluate(() => document.querySelector('svg.mx').style.getPropertyValue('--lx'));
    await p.click('[data-set=listening]'); await p.waitForTimeout(500);
    const csp = await p.evaluate(() => window.__csp);
    ok(csp.length === 0 && errs.length === 0, `${k} embed: 0 CSP violations, 0 console errors (${csp.join(',')} ${errs.join(',')})`);
    ok(parseFloat(lx) < -0.1, `${k} embed: pointer-follow works under CSP (--lx=${lx})`);
    await p.close();
  }
  await b.close();
})();
