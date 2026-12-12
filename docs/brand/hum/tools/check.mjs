// 1. Static rules for every SVG in assets/: palette, forbidden elements and attributes, size.
// 2. Fidelity: each full-size pose against the live mascot-v2 Hum (reduced motion), pixel by pixel.
// 3. Contrast of the pairs HUM.md quotes. 4. sheet.html: no requests, no console errors, no style="".
// Usage: node docs/brand/hum/tools/check.mjs. Exits 1 on any failure.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { MARK } from './geometry.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const A = here('../assets/');
const tokens = JSON.parse(await readFile(here('../../../redesign/tokens.dtcg.json'), 'utf8'));
const palette = new Set(
  Object.values(tokens.color.palette)
    .map((c) => c?.$value?.hex)
    .filter(Boolean),
);
let bad = 0;
const ok = (cond, msg) => {
  if (!cond) bad++;
  if (!cond || process.argv.includes('-v')) console.log(cond ? 'ok  ' : 'FAIL', msg);
};

const svgs = (await readdir(A, { recursive: true })).filter((f) => f.endsWith('.svg')).sort();
let max = ['', 0];
for (const f of svgs) {
  const s = await readFile(join(A, f), 'utf8');
  for (const h of s.match(/#[0-9a-f]{3,8}\b/gi) ?? [])
    ok(palette.has(h.toLowerCase()), `${f}: ${h} is a palette token`);
  ok(
    !/<(linearGradient|radialGradient|pattern|filter|mask|image|foreignObject|script|style|text|animate\w*|set|use)\b/.test(
      s,
    ),
    `${f}: no forbidden element`,
  );
  ok(!/\s(style|class|id|href|on\w+)=/.test(s), `${f}: no style, class, id, href or handler`);
  ok(
    /viewBox="[-\d. ]+"/.test(s) && /\swidth="\d+" height="\d+"/.test(s),
    `${f}: viewBox, width, height`,
  );
  const gz = gzipSync(s, { level: 9 }).length;
  if (gz > max[1]) max = [f, gz];
}
ok(max[1] <= 4096, `largest SVG ${max[0]} is ${max[1]} B gzip`);
const official = await readFile(here('../../../../app/icon.svg'), 'utf8');
ok(official.includes(MARK), 'the mark path equals app/icon.svg');

/* fidelity */
const v2 = '../../../redesign/mascot-v2/';
const css = (
  await Promise.all(
    ['tokens.css', 'core.css', 'a-hum/hum.css'].map((f) => readFile(here(v2 + f), 'utf8')),
  )
).join('\n');
const live = await readFile(here(`${v2}a-hum/hum.svg`), 'utf8');
const EXTRA = `.sing{--amp:.7}.sing .face .h-smile{fill:var(--accent-on)!important;stroke:none!important;opacity:1!important;transform-box:fill-box;transform-origin:50% 0;transform:scaleY(calc(.9 + var(--amp)*3.2))}
.air .h-sh,.air .e-open{opacity:0!important}.air .e-happy{opacity:1!important}`; // v7/src/style.css:302-306
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (
  await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1 })
).newPage();
await page.setViewportSize({ width: 512, height: 512 });
for (const theme of ['dark', 'light'])
  for (const p of [
    'idle',
    'listening',
    'singing',
    'thinking',
    'acting',
    'done',
    'hop',
    'sleeping',
    'error',
  ]) {
    const state = { singing: 'listening', hop: 'idle' }[p] ?? p;
    const cls = { singing: ' sing', hop: ' air' }[p] ?? '';
    const shot = async (body) => {
      await page.setContent(
        `<!doctype html><html data-theme="${theme}"><style>${css}\n${EXTRA}\n*{margin:0}svg{display:block;width:512px;height:512px}body{background:var(--surface-page)}</style>${body}`,
      );
      return (await page.screenshot()).toString('base64');
    };
    const a = await shot(
      live
        .replace('data-state="idle"', `data-state="${state}"`)
        .replace('class="mx mx-hum"', `class="mx mx-hum${cls}"`),
    );
    const b = await shot(await readFile(join(A, `poses/hum-${p}-${theme}.svg`), 'utf8'));
    const diff = await page.evaluate(
      async ([x, y]) => {
        const px = async (d) => {
          const i = new Image();
          i.src = `data:image/png;base64,${d}`;
          await i.decode();
          const c = new OffscreenCanvas(512, 512).getContext('2d');
          c.drawImage(i, 0, 0);
          return c.getImageData(0, 0, 512, 512).data;
        };
        const [m, k] = [await px(x), await px(y)];
        let n = 0;
        for (let i = 0; i < m.length; i += 4)
          if (Math.max(...[0, 1, 2].map((j) => Math.abs(m[i + j] - k[i + j]))) > 40) n++;
        return (n / (512 * 512)) * 100;
      },
      [a, b],
    );
    console.log(`fidelity ${p}-${theme}: ${diff.toFixed(3)} % of pixels differ`);
    ok(diff < 0.1, `${p}-${theme} matches mascot-v2`);
  }

/* PNG previews: alpha must match the SVG they come from, so a torn or clipped render fails */
for (const f of svgs.filter((x) => /^(lockups|stickers)\//.test(x))) {
  const uris = [
    `data:image/svg+xml;base64,${(await readFile(join(A, f))).toString('base64')}`,
    `data:image/png;base64,${(await readFile(join(A, 'png', f.replace('.svg', '.png')))).toString('base64')}`,
  ];
  const d = await page.evaluate(async ([a, b]) => {
    const load = async (u) => {
      const i = new Image();
      i.src = u;
      await i.decode();
      return i;
    };
    const [v, p] = [await load(a), await load(b)];
    const px = (i) => {
      const c = new OffscreenCanvas(p.width, p.height).getContext('2d');
      c.drawImage(i, 0, 0, p.width, p.height);
      return c.getImageData(0, 0, p.width, p.height).data;
    };
    const [m, k] = [px(v), px(p)];
    let n = 0;
    for (let i = 3; i < m.length; i += 4) if (Math.abs(m[i] - k[i]) > 60) n++;
    return (n / (p.width * p.height)) * 100;
  }, uris);
  ok(d < 0.2, `${f}: PNG preview matches the SVG (${d.toFixed(2)} % off)`);
}

/* contrast */
const lum = (h) =>
  [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i], 0);
const cr = (a, b) => ((x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))(lum(a), lum(b));
for (const [name, a, b, min] of [
  ['dark: orb on page', '#6bbdab', '#161310', 3],
  ['dark: orb on card', '#6bbdab', '#26221e', 3],
  ['dark: eyes on orb', '#161310', '#6bbdab', 3],
  ['light: orb on page', '#267c6c', '#f6f3ed', 3],
  ['light: orb on card', '#267c6c', '#ffffff', 3],
  ['light: eyes on orb', '#ffffff', '#267c6c', 3],
  ['sticker: orb on border', '#6bbdab', '#161310', 3],
  ['icon B/C tile on white', '#161310', '#ffffff', 3],
  ['icon D tile on white', '#6bbdab', '#ffffff', 0],
  ['icon D tile on page light', '#6bbdab', '#f6f3ed', 0],
  ['dark orb on light page (misuse)', '#6bbdab', '#f6f3ed', 0],
  ['light orb on dark page (misuse)', '#267c6c', '#161310', 0],
]) {
  console.log(`contrast ${name}: ${cr(a, b).toFixed(2)}:1`);
  ok(cr(a, b) >= min, `${name} at least ${min}:1`);
}

/* sheet */
const sheet = here('../sheet.html');
const src = await readFile(sheet, 'utf8').catch(() => '');
ok(src, 'sheet.html exists');
ok(!/\sstyle=/.test(src), 'sheet.html has no style attribute');
ok(!/<script/.test(src), 'sheet.html has no script');
const p2 = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const reqs = [];
const errs = [];
p2.on('request', (q) => reqs.push(q.url()));
p2.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p2.goto(`file://${sheet}`);
ok(
  reqs.filter((u) => !u.startsWith('data:')).length === 1,
  `sheet.html makes no request but itself (${reqs.filter((u) => !u.startsWith('data:')).length})`,
);
const blank = await p2.evaluate(
  () => [...document.images].filter((i) => !i.complete || !i.naturalWidth).length,
);
ok(!blank, `sheet.html has ${blank} blank images`);
ok(!errs.length, `sheet.html console errors: ${errs}`);
for (const w of [390, 1280]) {
  await p2.setViewportSize({ width: w, height: 900 });
  ok(
    await p2.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    `sheet.html has no horizontal overflow at ${w} px`,
  );
}
await browser.close();
console.log(
  `${svgs.length} SVGs, largest ${max[1]} B gzip (${max[0]}). ${bad ? `${bad} FAILED` : 'All checks passed'}`,
);
process.exit(bad ? 1 : 0);
