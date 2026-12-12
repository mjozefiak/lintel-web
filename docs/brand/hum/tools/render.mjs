// Renders the SVG assets to PNG with Playwright's Chromium, plus the pixel review sheets in assets/review/.
// Usage: node docs/brand/hum/tools/render.mjs   (after build.mjs). Offline; transparent backgrounds.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { POSES, SMALL } from './geometry.mjs';

const A = fileURLToPath(new URL('../assets/', import.meta.url));
const read = (f) => readFile(join(A, f), 'utf8');
const uri = (b, type) => `data:${type};base64,${Buffer.from(b).toString('base64')}`;
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
/* set once and clip: resizing the viewport between shots tears screenshots in headless Chrome */
await page.setViewportSize({ width: 1800, height: 1000 });

/* An SVG string at w x h CSS px, transparent, 1 device pixel per px. */
async function png(svg, w, h = w) {
  await page.setContent(
    `<style>*{margin:0}img{display:block;width:${w}px;height:${h}px}</style><img src="${uri(svg, 'image/svg+xml')}">`,
  );
  await page.locator('img').evaluate((i) => i.decode());
  return page.screenshot({
    omitBackground: true,
    type: 'png',
    clip: { x: 0, y: 0, width: w, height: h },
  });
}
async function save(f, buf) {
  await mkdir(dirname(join(A, f)), { recursive: true });
  await writeFile(join(A, f), buf);
  return buf;
}
const THEMES = ['dark', 'light'];
const PAGE = { dark: '#161310', light: '#f6f3ed' };

for (const th of THEMES)
  for (const p of Object.keys(POSES))
    await save(
      `png/poses/hum-${p}-${th}-512.png`,
      await png(await read(`poses/hum-${p}-${th}.svg`), 512),
    );

/* size ramp: the right drawing for each size */
const drawing = (px) => (px < 48 ? 'small/hum-16-idle' : 'poses/hum-idle');
const RAMP = [16, 20, 24, 32, 48, 64, 96, 128, 256, 512];
for (const th of THEMES)
  for (const px of RAMP)
    await save(
      `png/sizes/hum-${th}-${px}.png`,
      await png(await read(`${drawing(px)}-${th}.svg`), px),
    );
for (const th of THEMES)
  for (const p of Object.keys(SMALL))
    await save(
      `png/sizes/hum-32-${p}-${th}.png`,
      await png(await read(`small/hum-32-${p}-${th}.svg`), 32),
    );

/* icons: the small drawing up to 48 px, the large one above, the square tile for 180 (iOS masks it) */
for (const k of ['b', 'c', 'd'])
  for (const px of [16, 32, 48, 180, 192, 512]) {
    const v = px <= 48 ? '-small' : px === 180 ? '-square' : '';
    await save(
      `png/icons/icon-${k}-${px}.png`,
      await png(await read(`icons/icon-${k}${v}.svg`), px),
    );
  }
for (const th of THEMES)
  for (const [l, w, h] of [
    ['horizontal', 700, 256],
    ['stacked', 480, 520],
    ['companion', 1020, 256],
  ])
    await save(
      `png/lockups/hum-lockup-${l}-${th}.png`,
      await png(await read(`lockups/hum-lockup-${l}-${th}.svg`), w, h),
    );
for (const [s, w] of [
  ['hello', 512],
  ['done', 512],
  ['sleeping', 544],
  ['singing', 768],
])
  await save(
    `png/stickers/hum-sticker-${s}.png`,
    await png(await read(`stickers/hum-sticker-${s}.svg`), w, 512),
  );

/* OG candidates, 1200 x 630, from og.html; text is the v7 H1 (SHAPE-v6.md:68), the logo is the official file's paths */
const logo = (await read('lockups/hum-lockup-companion-dark.svg')).split('\n').slice(1, 3).join('');
const og = await readFile(new URL('./og.html', import.meta.url), 'utf8');
for (const [lang, a, b] of [
  ['en', 'The meeting ends.', 'The follow-ups are ready.'],
  ['pl', 'Spotkanie się kończy.', 'Dalsze kroki są już gotowe.'],
]) {
  await page.setContent(
    og
      .replace('en', lang)
      .replace('{{LOGO}}', `<svg viewBox="0 0 700 256" fill="none">${logo}</svg>`)
      .replace('{{HUM}}', await read('scenes/hum-band-dark.svg'))
      .replace('{{A}}', a)
      .replace('{{B}}', b),
  );
  await save(
    `png/og/og-hum-${lang}.png`,
    await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }),
  );
}

/* ---- review sheets: true-size renders enlarged with nearest-neighbour ---- */
const siteIcon = await readFile(
  fileURLToPath(new URL('../../../../app/icon.svg', import.meta.url)),
  'utf8',
);
async function review(file, rows, zoom, bg) {
  let html = `<!doctype html><style>*{margin:0;box-sizing:border-box}body{width:max-content;font:600 14px -apple-system,sans-serif}section{display:flex;gap:20px;padding:16px 20px;align-items:end}img{image-rendering:pixelated;display:block}figure{display:grid;gap:8px}</style>`;
  for (const { on, fg, items } of rows) {
    html += `<section data-on>`.replace('data-on', `class="c${bg.indexOf(on)} f${fg ? 1 : 0}"`);
    for (const [label, svg, px] of items)
      html += `<figure><img src="${uri(await png(svg, px), 'image/png')}" width="${px * zoom}" height="${px * zoom}"><figcaption>${label}</figcaption></figure><figure><img src="${uri(await png(svg, px), 'image/png')}" width="${px}" height="${px}"><figcaption>1x</figcaption></figure>`;
    html += '</section>';
  }
  html += `<style>${bg.map((c, i) => `.c${i}{background:${c}}`).join('')}.f1{color:#f1eee9}.f0{color:#191610}</style>`;
  await page.setContent(html);
  await save(file, await page.locator('body').screenshot());
}
const bgs = ['#161310', '#f6f3ed', '#26221e', '#ffffff', '#e7e4de'];
for (const px of [16, 32]) {
  const items = [['A (current)', siteIcon, px]];
  for (const k of ['b', 'c', 'd'])
    items.push([`${k.toUpperCase()}`, await read(`icons/icon-${k}-small.svg`), px]);
  await review(
    `review/icons-${px}px.png`,
    [
      { on: '#26221e', fg: 1, items },
      { on: '#e7e4de', items },
      { on: '#ffffff', items },
    ],
    px === 16 ? 14 : 8,
    bgs,
  );
}
for (const px of [16, 32]) {
  const rows = [];
  for (const th of THEMES) {
    const items = [['full', await read(`poses/hum-idle-${th}.svg`), px]];
    if (px === 32)
      for (const p of Object.keys(SMALL))
        items.push([p, await read(`small/hum-32-${p}-${th}.svg`), px]);
    else
      for (const p of ['idle', 'done'])
        items.push([p, await read(`small/hum-16-${p}-${th}.svg`), px]);
    rows.push({ on: PAGE[th], fg: th === 'dark', items });
  }
  await review(`review/hum-${px}px.png`, rows, px === 16 ? 14 : 5, bgs);
}
await browser.close();
console.log('PNG files written');
