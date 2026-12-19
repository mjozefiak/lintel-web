// Renders the committed raster assets (OG images per locale, app icons) from HTML templates with
// Playwright. Run by hand (`pnpm assets`) when the brand or the copy changes, and commit the output:
// builds then never depend on fonts or a browser. Sizes are asserted by tests/unit/assets.test.ts.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { locales } from '../content/pages.ts';
import { iconHtml, renderOg } from './lib/asset-html.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const browser = await chromium.launch();
try {
  const shot = async (html, width, height, file) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(html);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, await page.screenshot({ type: 'png' }));
    await page.close();
  };
  for (const locale of locales)
    await shot(renderOg(locale), 1200, 630, join(root, 'public', 'og', `${locale}.png`));
  await shot(iconHtml(192), 192, 192, join(root, 'public', 'icons', 'icon-192.png'));
  await shot(iconHtml(512), 512, 512, join(root, 'public', 'icons', 'icon-512.png'));
  await shot(iconHtml(180), 180, 180, join(root, 'app', 'apple-icon.png'));
  console.log('assets written');
} finally {
  await browser.close();
}
