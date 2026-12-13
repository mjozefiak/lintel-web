// PNGs and webm recordings into ../media. NODE_PATH=<repo>/node_modules node record.cjs [png|video|all]
// Video: Playwright's recordVideo fails here (its bundled ffmpeg rejects an argument), so frames are
// captured with page.screenshot in real time and encoded with Playwright's own ffmpeg (libvpx, webm).
const { chromium } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..'), MEDIA = path.join(ROOT, 'media');
const SHEET = 'file://' + path.join(ROOT, 'sheet.html');
const FF = fs.readdirSync(path.join(os.homedir(), 'Library/Caches/ms-playwright')).filter((d) => d.startsWith('ffmpeg-')).sort().map((d) => path.join(os.homedir(), 'Library/Caches/ms-playwright', d, 'ffmpeg-mac')).pop();
const KEYS = ['hum', 'mochi', 'notch', 'porter'];
const what = process.argv[2] || 'all';
const only = process.argv[3] ? process.argv[3].split(',') : null; // e.g. hum,overview
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pngs(b) {
  for (const theme of ['dark', 'light']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: theme });
    await p.goto(SHEET + '?theme=' + theme); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(MEDIA, `sheet-${theme}.png`), fullPage: true });
    await p.close();
    const q = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme: theme });
    await q.goto(SHEET + '?theme=' + theme); await q.waitForTimeout(500);
    await q.locator('.all').screenshot({ path: path.join(MEDIA, `overview-${theme}.png`) });
    for (const k of KEYS) await q.locator('#' + k).screenshot({ path: path.join(MEDIA, `${k}-${theme}.png`) });
    // 32 px legibility grid, real renders at DPR 1 and 2
    await q.evaluate(() => {
      const g = document.createElement('div'); g.className = 'leg';
      const rows = [...document.querySelectorAll('.all tbody tr')];
      for (const r of rows) {
        const row = document.createElement('div'); row.className = 'leg-row';
        for (const s of r.querySelectorAll('svg.mx')) { const c = s.cloneNode(true); c.setAttribute('width', 32); c.setAttribute('height', 32); row.append(c); }
        g.append(row);
      }
      document.body.prepend(g);
    });
    await q.addStyleTag({ content: '.leg{display:inline-flex;flex-direction:column;gap:10px;padding:14px;background:var(--surface-page)}.leg-row{display:flex;gap:14px}' });
    await q.locator('.leg').screenshot({ path: path.join(MEDIA, `legibility-32-dpr2-${theme}.png`) });
    await q.close();
    const r = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: theme });
    await r.goto(SHEET + '?theme=' + theme); await r.waitForTimeout(400);
    await r.evaluate(() => {
      const g = document.createElement('div'); g.className = 'leg';
      for (const tr of document.querySelectorAll('.all tbody tr')) {
        const row = document.createElement('div'); row.className = 'leg-row';
        for (const s of tr.querySelectorAll('svg.mx')) { const c = s.cloneNode(true); c.setAttribute('width', 32); c.setAttribute('height', 32); row.append(c); }
        g.append(row);
      }
      document.body.prepend(g);
    });
    await r.addStyleTag({ content: '.leg{display:inline-flex;flex-direction:column;gap:10px;padding:14px;background:var(--surface-page)}.leg-row{display:flex;gap:14px}' });
    await r.locator('.leg').screenshot({ path: path.join(MEDIA, `legibility-32-dpr1-${theme}.png`) });
    await r.close();
  }
  console.log('pngs done');
}

// Isolate `sel` (moved, not cloned, so the mounted mascots keep working), size the viewport to it,
// record the CDP screencast (push-based, ~30 fps) and resample to a constant 30 fps webm.
async function capture(p, sel, out, script) {
  await p.addStyleTag({ content: 'header,main,footer{display:none!important}#rec{padding:16px;display:inline-block;background:var(--surface-page)}#rec .stage{width:468px}#rec .stage-box{height:400px}#rec .hint{display:none}#rec .all{width:1180px;min-width:0}#cur{position:fixed;left:0;top:0;width:18px;height:18px;border-radius:9px;background:rgba(127,127,127,.35);border:2px solid var(--text-primary);pointer-events:none;z-index:99}' });
  const size = await p.evaluate((sel) => {
    const el = document.querySelector(sel), rec = document.createElement('div');
    rec.id = 'rec'; document.body.prepend(rec); rec.append(el);
    const big = el.querySelector('.stage-box svg'); if (big) { big.setAttribute('width', 340); big.setAttribute('height', 340); }
    window.scrollTo(0, 0);
    const d = document.createElement('div'); d.id = 'cur'; d.setAttribute('aria-hidden', 'true'); document.body.append(d);
    addEventListener('pointermove', (e) => d.style.setProperty('transform', `translate(${e.clientX - 9}px,${e.clientY - 9}px)`), { passive: true });
    const r = rec.getBoundingClientRect();
    return { w: Math.max(500, Math.ceil(r.width)), h: Math.ceil(r.height) };
  }, sel);
  await p.setViewportSize({ width: size.w, height: size.h });
  await sleep(400);
  const cdp = await p.context().newCDPSession(p);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, b: Buffer.from(f.data, 'base64') }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  const dpr = await p.evaluate(() => devicePixelRatio);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, maxWidth: size.w * dpr, maxHeight: size.h * dpr });
  const t0 = Date.now();
  await script(size);
  const tEnd = frames.length ? frames[0].t + (Date.now() - t0) / 1000 : 0;
  await cdp.send('Page.stopScreencast');
  const FPS = 30, seq = [];
  for (let t = frames[0].t, i = 0; t <= tEnd; t += 1 / FPS) { while (i + 1 < frames.length && frames[i + 1].t <= t) i++; seq.push(frames[i].b); }
  const tmp = path.join(os.tmpdir(), 'mx-' + path.basename(out) + '.mjpeg');
  fs.writeFileSync(tmp, Buffer.concat(seq));
  execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', tmp,
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libvpx', '-b:v', '1500k', '-crf', '10', '-pix_fmt', 'yuv420p', out]);
  fs.unlinkSync(tmp);
  const dur = tEnd - frames[0].t;
  console.log(path.basename(out), frames.length, 'distinct frames over', dur.toFixed(1) + 's', '(' + (frames.length / dur).toFixed(1) + ' fps captured)');
}

async function videos(b) {
  for (const k of KEYS.filter((x) => !only || only.includes(x))) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark' });
    await p.goto(SHEET + '?theme=' + (k === 'notch' || k === 'porter' ? 'light' : 'dark')); await p.waitForTimeout(400);
    await capture(p, `#${k} .stage`, path.join(MEDIA, `${k}.webm`), async () => {
      const box = await p.locator(`#rec .stage-box svg`).boundingBox();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      const set = async (s, ms) => { await p.click(`#rec [data-set=${s}]`); await p.mouse.move(cx + 40, cy + 200, { steps: 4 }); await sleep(ms); };
      await p.mouse.move(cx + 140, cy - 140); await sleep(500);
      for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2; await p.mouse.move(cx + Math.cos(a) * 150, cy + Math.sin(a) * 140); await sleep(40); }
      await p.mouse.move(cx, cy + 10, { steps: 8 }); await sleep(900);
      await p.mouse.click(cx, cy + 10); await sleep(900);
      await set('listening', 3200);
      await set('thinking', 2600);
      await set('acting', 3200);
      await set('done', 2800);
      await set('error', 2200);
      await set('sleeping', 2800);
      await p.mouse.move(cx - 120, cy - 60, { steps: 10 }); await p.mouse.click(cx, cy); await sleep(1600);
    });
    await p.close();
  }
  // overview: all concepts x all states, dark then light, cursor sweeping across
  if (only && !only.includes('overview')) return;
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await p.goto(SHEET + '?theme=dark'); await p.waitForTimeout(400);
  await capture(p, '.all', path.join(MEDIA, 'overview-tour.webm'), async ({ w, h }) => {
    for (const theme of ['dark', 'light']) {
      await p.evaluate((th) => { document.documentElement.dataset.theme = th; }, theme);
      for (let i = 0; i <= 80; i++) { await p.mouse.move(w * (i / 80), h * (0.5 + 0.42 * Math.sin(i / 7))); await sleep(30); }
      await sleep(1200);
      for (let i = 80; i >= 0; i--) { await p.mouse.move(w * (i / 80), 30); await sleep(20); }
      await sleep(800);
    }
  });
  await p.close();
}

async function verifyVideos(b) {
  const p = await b.newPage();
  const res = {};
  for (const f of fs.readdirSync(MEDIA).filter((f) => f.endsWith('.webm'))) {
    const size = fs.statSync(path.join(MEDIA, f)).size;
    await p.goto('file://' + path.join(MEDIA, f));
    await p.waitForTimeout(600);
    const meta = await p.evaluate(() => { const v = document.querySelector('video'); return v ? { duration: v.duration, w: v.videoWidth, h: v.videoHeight } : null; });
    res[f] = { bytes: size, ...meta };
    console.log(f, size, 'bytes', meta && meta.duration.toFixed(2) + 's', meta && meta.w + 'x' + meta.h);
    if (!size || !meta || !(meta.duration > 1)) { console.log('BAD VIDEO', f); process.exitCode = 1; }
  }
  fs.writeFileSync(path.join(MEDIA, 'videos.json'), JSON.stringify(res, null, 2) + '\n');
}

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  if (what === 'png' || what === 'all') await pngs(b);
  if (what === 'video' || what === 'all') await videos(b);
  await verifyVideos(b);
  await b.close();
})();
