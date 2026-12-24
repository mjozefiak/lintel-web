// Renders the committed raster assets (OG images per locale, app icons) from HTML templates with
// Playwright. Run by hand (`pnpm assets`) when the brand or the copy changes, and commit the output:
// builds then never depend on fonts or a browser. Sizes are asserted by tests/unit/assets.test.ts.
// The legacy files stay as production has them until step 5.5; the v7 ones (step 5.2) are under `v7/`.
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { locales, pagesOf } from '../content/pages.ts';
import { V7_ICONS, v7OgImagePath } from '../lib/design-assets.ts';
import { iconHtml, renderOg } from './lib/asset-html.mjs';
import { digest, ogHtml, pageTitle } from './lib/og-v7.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const browser = await chromium.launch();
try {
  const shot = async (html, width, height, file, options) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, await page.screenshot({ type: 'png', ...options }));
    await page.close();
  };
  for (const locale of locales)
    await shot(renderOg(locale), 1200, 630, join(root, 'public', 'og', `${locale}.png`));
  await shot(iconHtml(192), 192, 192, join(root, 'public', 'icons', 'icon-192.png'));
  await shot(iconHtml(512), 512, 512, join(root, 'public', 'icons', 'icon-512.png'));
  await shot(iconHtml(180), 180, 180, join(root, 'app', 'apple-icon.png'));

  const served = (path) => join(root, 'public', path);
  // A page that is gone leaves no picture behind.
  await rm(served('og/v7'), { recursive: true, force: true });
  const inputs = {};
  for (const { id, published } of pagesOf('v7'))
    for (const locale of published ? locales : []) {
      const html = ogHtml(await pageTitle(locale, id));
      const file = served(v7OgImagePath(locale, id));
      await shot(html, 1200, 630, file);
      inputs[`${id}-${locale}`] = { html: digest(html), png: digest(await readFile(file)) };
    }
  await writeFile(
    join(root, 'tests', 'fixtures', 'og-v7.json'),
    `${JSON.stringify(inputs, null, 2)}\n`,
  );

  // The v7 icons: option B of docs/brand/hum, Hum on a dark tile. The logo stays the Lintel mark.
  const brand = (file) => join(root, 'docs', 'brand', 'hum', 'assets', 'icons', file);
  const drawn = async (file, size, to) => {
    const svg = await readFile(brand(file), 'utf8');
    const html = `<!doctype html><style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`;
    // The rounded tile keeps transparent corners.
    await shot(html, size, size, served(to), { omitBackground: true });
  };
  await mkdir(served('icons/v7'), { recursive: true });
  await copyFile(brand('icon-b-small.svg'), served(V7_ICONS.tab));
  await copyFile(brand('icon-b.svg'), served(V7_ICONS.full));
  await drawn('icon-b.svg', 192, V7_ICONS.png192);
  await drawn('icon-b.svg', 512, V7_ICONS.png512);
  await drawn('icon-b-square.svg', 180, V7_ICONS.apple);
  await shot(iconHtml(512), 512, 512, served(V7_ICONS.logo));
  console.log('assets written');
} finally {
  await browser.close();
}
