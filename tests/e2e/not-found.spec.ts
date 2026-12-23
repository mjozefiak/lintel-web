import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { en } from '../../content/en';
import { pageById, type PageId } from '../../content/pages';
import { pl } from '../../content/pl';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { THEME_COLORS } from '../../lib/theme';
import { buildCsp, inlineScriptHashes } from '../../scripts/lib/headers.mjs';
import { layoutShift } from '../support/feature-page';

// The 404 page of the v7 look (step 3.4). The legacy page, which production serves, is in legacy.spec.ts.
const address = '/pl/nie-ma-takiej-strony/';
const copies = { en: en.notFound, pl: pl.notFound };
const widths = [320, 390, 768, 1024, 1440];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The pages a lost visitor is offered, as far as they are published. */
const offered = (locale: 'en' | 'pl') =>
  (['home', 'download', 'vs'] satisfies PageId[])
    .filter((id) => pageById(id).published)
    .map((id) => pathFor(locale, id));

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;

test('answers 404 in both languages, with links to published pages only', async ({
  page,
  request,
}) => {
  const response = await page.goto(address);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(copies.en.title);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(copies.pl.title);
  await expect(page.getByText(copies.en.text)).toBeVisible();
  await expect(page.getByText(copies.pl.text)).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[lang="pl"] h2')).toHaveCount(1);
  for (const [locale, block] of [
    ['en', page.locator('main > .nf-ways')],
    ['pl', page.locator('[lang="pl"] .nf-ways')],
  ] as const) {
    const links = await block
      .locator('a')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href') ?? ''));
    expect(links, locale).toEqual(offered(locale));
    for (const link of links) expect((await request.get(link)).status(), link).toBe(200);
  }
  // Nothing else to press: no header, no footer, no control.
  await expect(page.locator('a[href]')).toHaveCount(offered('en').length + offered('pl').length);
  await expect(page.locator('button')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});

test('is served with the policy of its own scripts', async ({ request }) => {
  const response = await request.get(address);
  expect(response.headers()['content-security-policy']).toBe(
    buildCsp(inlineScriptHashes(await response.text())),
  );
});

for (const theme of ['light', 'dark'] as const)
  test(`follows a ${theme} system, with no theme of its own`, async ({ page }) => {
    const html = await (await page.request.get(address)).text();
    expect(html.match(/<html\b[^>]*>/)?.[0]).not.toContain('data-theme');
    expect(html.match(/<meta name="theme-color"/g)).toHaveLength(2);
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(address);
    await expect(page.locator('body')).toHaveCSS('background-color', rgb(THEME_COLORS[theme]));
  });

test('shows Hum in its error pose, still, above the title and after it in the HTML', async ({
  page,
}) => {
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  const hum = page.locator('.mx-hum');
  await expect(hum).toHaveCount(1);
  await expect(hum).toHaveAttribute('data-state', 'error');
  await expect(hum).toHaveAttribute('aria-hidden', 'true');
  const title = page.getByRole('heading', { level: 1 });
  const [above, below] = [await hum.boundingBox(), await title.boundingBox()];
  expect(above!.width).toBe(120);
  expect(above!.y + above!.height).toBeLessThanOrEqual(below!.y);
  expect(
    await title.evaluate(
      (h1) =>
        !!(
          h1.compareDocumentPosition(document.querySelector('.mx-hum')!) &
          Node.DOCUMENT_POSITION_FOLLOWING
        ),
    ),
  ).toBe(true);
  // A loop would need a control to stop it, and this page has none.
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('has the stylesheets of the v7 look only', async ({ page }) => {
  await page.goto(address);
  const sheets = await page.$$eval('link[rel="stylesheet"]', (nodes) =>
    nodes.map((node) => node.getAttribute('href') ?? ''),
  );
  expect(sheets.length).toBeGreaterThan(0);
  const css = (
    await Promise.all(sheets.map(async (href) => (await page.request.get(href)).text()))
  ).join('\n');
  expect(css).toContain('.nf-other');
  // Rules that only app/globals.css has: the old home and legal pages.
  expect(css).not.toContain('.legal .lead');
});

for (const theme of ['light', 'dark'] as const)
  test(`fits and is accessible at every width (${theme})`, async ({ page, browserName }, info) => {
    test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
    test.slow();
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(address);
      await page.waitForLoadState('networkidle');
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over, `${width}px`).toBe(0);
      const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(
        violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
        `${width}px`,
      ).toEqual([]);
      for (const box of await page
        .locator('.nf-ways a')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height)))
        expect(box, `${width}px`).toBeGreaterThanOrEqual(44);
    }
  });

test('does not shift while it loads', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  expect(await layoutShift(page)).toBe(0);
});

test('shows all its text with reduced motion, and nothing moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  for (const locale of locales) await expect(page.getByText(copies[locale].text)).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('is complete, and its links lead home', async ({ page }) => {
    await page.goto(address);
    for (const locale of locales) {
      await expect(page.getByText(copies[locale].title)).toBeVisible();
      await expect(page.getByText(copies[locale].text)).toBeVisible();
    }
    await expect(page.locator('.mx-hum')).toBeVisible();
    await page.getByRole('link', { name: copies.pl.home }).click();
    await expect(page).toHaveURL(new RegExp(`${pathFor('pl', 'home')}$`));
  });
});
