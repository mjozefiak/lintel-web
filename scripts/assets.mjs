// Renders the committed raster assets (OG images per locale, app icons) from HTML templates with
// Playwright. Run by hand (`pnpm assets`) when the brand or the copy changes, and commit the output:
// builds then never depend on fonts or a browser. Sizes are asserted by tests/unit/assets.test.ts.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const MARK_PATH = 'M99.01 19.82A112 112 0 1 1 19.82 99.01L64.25 110.92A66 66 0 1 0 110.92 64.25Z';
const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Helvetica, Arial, sans-serif`;

const copy = {
  en: { line1: 'Talk.', line2: 'Lintel remembers.', sub: 'Meeting notes that stay on your Mac.' },
  pl: {
    line1: 'Rozmawiaj.',
    line2: 'Lintel zapisze.',
    sub: 'Notatki ze spotkań, które zostają na Twoim Macu.',
  },
};

const mark = (size, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" ${extra}><path fill="#F1EEE9" transform="translate(28 28) scale(.78)" d="${MARK_PATH}"/><circle cx="128" cy="128" r="27" fill="#6BBDAB"/></svg>`;

function ogHtml({ line1, line2, sub }) {
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#161310;color:#F1EEE9;font-family:${FONT};position:relative;overflow:hidden}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(107,189,171,.10) 0 1px,transparent 1px 7px)}
.mark{position:absolute;right:-50px;top:50px;opacity:.95}
.brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:600;letter-spacing:-.02em}
h1{position:absolute;left:72px;top:210px;font-size:124px;line-height:1.02;font-weight:300;letter-spacing:-.05em}
h1 span{display:block;color:#6BBDAB}
p{position:absolute;left:72px;bottom:64px;font-size:31px;color:#C2BAAE;letter-spacing:-.01em}
</style><div class="scan"></div><div class="mark">${mark(520)}</div>
<div class="brand">${mark(56)}<span>Lintel</span></div>
<h1>${line1}<span>${line2}</span></h1><p>${sub}</p>`;
}

const iconHtml = (size) =>
  `<!doctype html><style>*{margin:0}body{width:${size}px;height:${size}px;background:#161310}</style>${mark(size)}`;

const browser = await chromium.launch();
try {
  const shot = async (html, width, height, file) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, await page.screenshot({ type: 'png' }));
    await page.close();
  };
  for (const [locale, text] of Object.entries(copy))
    await shot(ogHtml(text), 1200, 630, join(root, 'public', 'og', `${locale}.png`));
  await shot(iconHtml(192), 192, 192, join(root, 'public', 'icons', 'icon-192.png'));
  await shot(iconHtml(512), 512, 512, join(root, 'public', 'icons', 'icon-512.png'));
  await shot(iconHtml(180), 180, 180, join(root, 'app', 'apple-icon.png'));
  console.log('assets written');
} finally {
  await browser.close();
}
