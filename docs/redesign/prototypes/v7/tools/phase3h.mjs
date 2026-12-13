// Phase 3h checks and captures: models groups, integrations, monochrome marquee with a focus-only pause button.
// Needs: node tools/serve.mjs 4317. Usage: node tools/phase3h.mjs [checks|shots|all] [port] -> screens/g3h/
import { chromium } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import url from 'url';
import * as catalog from '../src/catalog.mjs';
const DIR = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const OUT = path.join(DIR, 'screens', 'g3h'); fs.mkdirSync(OUT, { recursive: true });
const what = process.argv[2] || 'all', BASE = `http://127.0.0.1:${process.argv[3] || 4317}/prototypes/v7/index.html`;
const VPS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome' });
const R = []; let bad = 0;
const ok = (g, name, pass, info) => { R.push({ g, name, pass: !!pass, info }); if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', g, '·', name, info === undefined ? '' : JSON.stringify(info)); };
async function open(vp, { scheme = 'dark', q = '', ...extra } = {}) {
  const mob = vp === 'mobile';
  const ctx = await browser.newContext({ viewport: VPS[vp], colorScheme: scheme, deviceScaleFactor: mob ? 2 : 1, ...(mob ? { isMobile: true, hasTouch: true } : {}), ...extra });
  const p = await ctx.newPage(); p.errs = []; p.ext = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.errs.push(m.text()); }); p.on('pageerror', (e) => p.errs.push(String(e)));
  p.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) p.ext.push(r.url()); });
  await p.addInitScript(() => { window.__cls = 0; window.__src = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) { window.__cls += e.value; window.__src.push(e.sources.map((s) => `${s.node?.parentElement?.className}>${s.node?.className}:${s.node?.textContent?.slice(0, 24)} ${s.previousRect.x},${s.previousRect.y} ${s.previousRect.width} -> ${s.currentRect.x},${s.currentRect.y} ${s.currentRect.width}`)); } })).observe({ type: 'layout-shift', buffered: true }); });
  await p.goto(BASE + q); await sleep(1200); return p;
}
const to = async (p, sel, top = 90) => { await p.evaluate(([s, t]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - t), [sel, top]); await sleep(700); };
// real movement, not the play-state property: the strip's offset over 300 ms
const moves = async (p) => { const x = () => p.evaluate(() => document.querySelector('.marq-track').getBoundingClientRect().x); const a = await x(); await sleep(300); return Math.abs((await x()) - a) > 1; };
const tabTo = async (p) => { await p.evaluate(() => { const b = document.querySelector('[data-marq=pause]'); b.focus({ preventScroll: true }); }); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await sleep(200); return p.evaluate(() => document.activeElement.matches('[data-marq=pause]')); };

async function checks(vp) {
  const g = vp; let p = await open(vp); const btn = p.locator('[data-marq=pause]');
  // marquee
  await p.mouse.move(5, 5); await to(p, '#marq-w', 300);
  ok(g, 'marquee runs in view', await moves(p));
  let s = await btn.evaluate((b) => { const r = b.getBoundingClientRect(), c = getComputedStyle(b); return { clip: c.clipPath, hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b, d: c.display, v: c.visibility, t: b.tabIndex, hid: b.hidden, ariaHid: !!b.closest('[aria-hidden=true]') }; });
  ok(g, 'pause button: clipped away, not clickable, in the tab order, not display:none, not in aria-hidden', s.clip === 'inset(50%)' && !s.hit && s.d !== 'none' && s.v === 'visible' && s.t === 0 && !s.hid && !s.ariaHid, s);
  ok(g, 'no visible pause control', (await p.locator('.marq-ctl').count()) === 0);
  if (vp === 'desktop') { const m = await p.locator('#marq').boundingBox(); await p.mouse.move(700, m.y + 30); await sleep(100); ok(g, 'hover pauses', !(await moves(p))); await p.mouse.move(5, 5); await sleep(100); ok(g, 'leaving resumes', await moves(p)); }
  ok(g, 'reachable with Tab', await tabTo(p)); const y0 = await p.evaluate(() => document.documentElement.scrollHeight);
  ok(g, 'focus pauses, not pressed', !(await moves(p)) && (await btn.getAttribute('aria-pressed')) === 'false');
  const bb = await btn.boundingBox(), mb = await p.locator('#marq').boundingBox(); ok(g, 'focused button is visible over the strip', bb.width > 100 && bb.height >= 32 && bb.y >= mb.y && bb.y + bb.height <= mb.y + mb.height && bb.x + bb.width <= VPS[vp].width, bb);
  await p.keyboard.press('Space'); ok(g, 'press: paused, aria-pressed=true', !(await moves(p)) && (await btn.getAttribute('aria-pressed')) === 'true');
  await btn.evaluate((b) => b.blur()); ok(g, 'stays paused after blur', !(await moves(p)));
  await tabTo(p); await p.keyboard.press('Enter'); ok(g, 'press again: resumes while focused, aria-pressed=false', (await moves(p)) && (await btn.getAttribute('aria-pressed')) === 'false');
  ok(g, 'showing the button does not change the layout', y0 === await p.evaluate(() => document.documentElement.scrollHeight)); await btn.evaluate((b) => b.blur());
  const toggle = () => p.evaluate(() => document.querySelector('.foot [data-motion-set=paused]').click());
  await toggle(); ok(g, 'global motion toggle pauses it', !(await moves(p)) && (await btn.getAttribute('aria-pressed')) === 'true');
  await btn.evaluate((b) => b.click()); ok(g, 'button resumes from the global pause', (await moves(p)) && await p.evaluate(() => document.documentElement.getAttribute('data-motion')) === 'on');
  await p.evaluate(() => window.scrollTo(0, 0)); await sleep(400); ok(g, 'off screen: paused', !(await moves(p)));
  const st = await p.evaluate(() => ({ mono: [...document.querySelectorAll('.mq')].every((m) => { const c = getComputedStyle(m).color, l = m.querySelector('.lg'); return getComputedStyle(l).fill === c && !document.querySelector(l.querySelector('use').getAttribute('href')).innerHTML.includes('fill='); }), styled: document.querySelectorAll('#integrations [style],#models [style]').length }));
  ok(g, 'marquee marks are one colour (the text colour)', st.mono); ok(g, 'no style attribute in both sections', st.styled === 0);
  // models
  await to(p, '#models');
  const N = catalog.MODELS.flatMap((x) => x.items).length, names = [];
  await p.locator('#mgrid [role=radio]').first().click();
  for (let i = 0; i < N; i++) { await p.keyboard.press(i % 2 ? 'ArrowDown' : 'ArrowRight'); names.push(await p.evaluate(() => { const o = document.activeElement, t = document.querySelectorAll('#mgrid [tabindex="0"]'); const z = [...document.querySelectorAll('#mgrid [role=radio]')].filter((x) => x.tabIndex === 0); return [o.querySelector('.nm').textContent, o.getAttribute('aria-checked'), z.length, document.querySelectorAll('#mgrid [aria-checked=true]').length, document.querySelector('#m-name').textContent, document.querySelector('[data-w].on').getAttribute('data-w')].join('|'); })); }
  const want = catalog.MODELS.flatMap((x) => x.items.map((m) => [m.name, 'true', 1, 1, m.set || m.name, x.where].join('|'))); want.push(want.shift());
  ok(g, `arrows walk all ${N} options across groups and wrap, one tab stop, settings follow`, JSON.stringify(names) === JSON.stringify(want), names.length);
  await p.keyboard.press('ArrowLeft'); ok(g, 'ArrowLeft wraps back to the last group', (await p.evaluate(() => document.activeElement.querySelector('.nm').textContent)) === 'OpenAI-compatible endpoint');
  const react = () => p.evaluate(() => new Promise((r) => { let n = 0; const o = new MutationObserver((l) => { n += l.filter((m) => m.attributeName !== 'style').length; }); o.observe(document.querySelector('#hum'), { attributes: true, subtree: true }); setTimeout(() => { o.disconnect(); r(n); }, 500); }));
  const [poke] = await Promise.all([react(), p.locator('[data-model=Claude]').click()]);
  ok(g, 'Hum reacts to a pick', poke > 0, poke);
  // integrations
  await to(p, '#igrid'); const c = p.locator('#igrid .conn').first(); await c.click(); ok(g, 'Connect toggles', (await c.getAttribute('aria-pressed')) === 'true' && (await c.getAttribute('aria-label')) === 'Disconnect Gmail');
  ok(g, 'calls have no Connect', (await p.locator('.icalls .it').count()) === 3 && (await p.locator('.icalls .conn').count()) === 0);
  // page
  const d = await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((x) => x.id); const over = [...document.querySelectorAll('#models .wrap *,#integrations .wrap *')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1 && !e.closest('svg,.sr')).map((e) => e.className + ':' + e.textContent.slice(0, 30));
    return { dup: ids.filter((x, i) => ids.indexOf(x) !== i), miss: [...document.querySelectorAll('use')].map((u) => u.getAttribute('href')).filter((h) => !document.querySelector(h)), wide: document.documentElement.scrollWidth - innerWidth, over, small: [...document.querySelectorAll('.mt,.conn')].filter((e) => e.getBoundingClientRect().height < 24).length }; });
  ok(g, 'no duplicate ids, no missing symbols', !d.dup.length && !d.miss.length, d); ok(g, 'no horizontal overflow', d.wide <= 0 && !d.over.length, d.over); ok(g, 'targets at least 24 px high', d.small === 0);
  const [cls, src] = await p.evaluate(() => [window.__cls, window.__src]); // before the scripted language switch, which is not user input to the browser
  const pl = await p.evaluate(() => { LintelNav.setLang('pl'); const b = document.querySelector('[data-marq=pause]'), a = document.querySelector('#integrations .more'); const r = [b.textContent, b.querySelector('span').lang, document.querySelector('.fcred').textContent, a.title]; LintelNav.setLang('en'); return r.concat(b.textContent, a.title); });
  ok(g, 'PL: button label, credits and link target', pl[0] === 'Wstrzymaj animację' && pl[1] === 'pl' && pl[2].includes('github.com/ggml-org/llama-brand') && pl[3] === '/pl/integracje/' && pl[4] === 'Pause animation' && pl[5] === '/en/integrations/', pl);
  ok(g, 'CLS 0, no console errors, no outside requests', cls === 0 && !p.errs.length && !p.ext.length, [cls, src, p.errs, p.ext]); await p.context().close();
  // hero demo controls unchanged
  p = await open(vp); const hp = p.locator('[data-hero=pause]'), hl = () => hp.locator('span').textContent(); const l0 = await hl(); await hp.evaluate((b) => b.click()); const l1 = await hl(); await hp.evaluate((b) => b.click());
  ok(g, 'hero Pause, Replay and Skip are there and Pause toggles', l0 === 'Pause' && l1 === 'Play' && (await hl()) === 'Pause' && (await p.locator('[data-hero=replay]').isVisible()) && (await p.locator('[data-hero=skip]').isVisible())); await p.context().close();
  p = await open(vp, { reducedMotion: 'reduce' }); await to(p, '#marq-w', 300); ok(g, 'reduced motion: static strip', !(await moves(p)) && (await p.evaluate(() => document.querySelector('.marq').getAnimations({ subtree: true }).length)) === 0 && !(await p.locator('[data-marq=pause]').evaluate((b) => b.hidden))); await p.context().close();
}
async function names() {
  const shape = fs.readFileSync(path.join(DIR, '../../SHAPE-v6.md'), 'utf8'), miss = catalog.checklist().filter((l) => !shape.includes(l));
  ok('docs', 'every checklist line is in SHAPE-v6', !miss.length, miss);
  const p = await open('desktop'), seen = await p.evaluate(() => [...document.querySelectorAll('#models .mt .nm,#integrations .it .nm,.ialso li,.mq')].map((e) => e.textContent.trim()));
  const no = [...new Set(seen)].filter((n) => !shape.includes(`- [ ] **${n}** (`)); ok('docs', 'every name on the page is in the checklist', seen.length > 40 && !no.length, no); await p.context().close();
}
async function shots() {
  for (const vp of ['desktop', 'mobile']) for (const scheme of ['dark', 'light']) {
    const p = await open(vp, { scheme }), f = (n) => `${OUT}/${vp}-${scheme}-${n}.png`;
    // reveal animations are scroll-driven: capture the sections in their final state
    await p.addStyleTag({ content: '.rv,.rv-l,.rv-s{animation:none!important;opacity:1!important;transform:none!important}.nav,.hum-corner,.skip{visibility:hidden}' });
    for (const id of ['models', 'integrations']) { await to(p, '#' + id, 0); await p.locator('#' + id).screenshot({ path: f(id) }); }
    await to(p, '#marq-w', 300); const strip = async (n) => { await sleep(300); const c = await p.locator('#marq-w').boundingBox(); await p.screenshot({ path: f(n), clip: { x: 0, y: c.y - 30, width: VPS[vp].width, height: c.height + 60 } }); };
    await strip('marquee');
    const late = await p.addStyleTag({ content: '.marq.loop .marq-track{animation-delay:-32s}' }); await strip('marquee-2'); await late.evaluate((n) => n.remove()); await tabTo(p); await strip('marquee-focus'); await p.keyboard.press('Space'); await strip('marquee-pressed');
    await to(p, '.fbot', 300); await p.screenshot({ path: f('footer') }); await p.context().close();
    const q = await open(vp, { scheme }); await to(q, '#models', 64); await sleep(1500); await q.screenshot({ path: f('models-in-page') }); await to(q, '#igrid', 120); await sleep(1500); await q.screenshot({ path: f('integrations-in-page') }); await q.context().close();
  }
}
if (what !== 'shots') { await names(); for (const vp of ['desktop', 'mobile']) await checks(vp); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(R, null, 2)); }
if (what !== 'checks') await shots();
await browser.close(); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exitCode = bad ? 1 : 0;
