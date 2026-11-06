import { expect, test, type Page } from '@playwright/test';

// The test server applies the real CSP (see seo.spec.ts); the wider-font test injects a style tag.
test.use({ bypassCSP: true });

const widths = [320, 390, 768, 1440];
const locales = ['en', 'pl'] as const;

async function boxes(page: Page) {
  return page.$$eval('[data-demo]', (nodes) =>
    nodes.map((n) => {
      const r = n.getBoundingClientRect();
      return {
        demo: (n as HTMLElement).dataset.demo,
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    }),
  );
}

for (const locale of locales) {
  for (const width of widths) {
    test.describe(`/${locale}/ at ${width}px`, () => {
      test.use({ viewport: { width, height: 900 } });

      test('has no horizontal overflow', async ({ page }) => {
        await page.goto(`/${locale}/`);
        await page.waitForLoadState('networkidle');
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(scroll).toBeLessThanOrEqual(client);
      });

      test('keeps every reserved demo box the same size in every state', async ({ page }) => {
        await page.goto(`/${locale}/`);
        await page.waitForLoadState('networkidle');
        const initial = await boxes(page);
        expect(initial.map((b) => b.demo).sort()).toEqual(
          ['dictate', 'hero', 'launcher', 'record', 'tile', 'tile'].sort(),
        );
        for (const box of initial) expect(box.h, `${box.demo} height`).toBeGreaterThan(100);

        // states a visitor can reach: other theme, scrolled to the end, back to the top, pointer over the hero
        await page.goto(`/${locale}/?theme=light`);
        await page.waitForLoadState('networkidle');
        expect(await boxes(page)).toEqual(initial);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.mouse.move(width / 2, 200);
        expect(await boxes(page)).toEqual(initial);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page)).toEqual(initial);
      });
    });
  }
}

test('the page height does not change while scrolling, even with a wider fallback font', async ({
  page,
}) => {
  // CI runners have no SF Pro: a wider font moves line breaks, which exposed a size guess once.
  await page.goto('/pl/');
  await page.addStyleTag({
    content: 'body,button{font-family:"DejaVu Sans",Verdana,sans-serif!important}',
  });
  await page.waitForLoadState('networkidle');
  const before = await page.evaluate(() => document.documentElement.scrollHeight);
  const steps = Math.ceil(before / 600);
  for (let i = 0; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), i * 600);
    await page.waitForTimeout(40);
  }
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(before);
});

test('the two tiles are the same height', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/');
  const tiles = (await boxes(page)).filter((b) => b.demo === 'tile');
  expect(tiles).toHaveLength(2);
  expect(tiles[0]?.h).toBe(tiles[1]?.h);
});

test('the theme toggle switches and remembers the theme', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/en/?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the language link leads to the other locale', async ({ page }) => {
  await page.goto('/en/');
  await page.getByRole('link', { name: 'PL, Polski' }).click();
  await expect(page).toHaveURL(/\/pl\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rozmawiaj');
});

test('the FAQ is native details and has nine questions', async ({ page }) => {
  await page.goto('/en/');
  const details = page.locator('#faq details');
  await expect(details).toHaveCount(9);
  await details.first().locator('summary').click();
  await expect(details.first()).toHaveAttribute('open', '');
});

test('has one h1, a main landmark and the in-page anchors resolve', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('main')).toHaveCount(1);
  for (const id of ['top', 'features', 'privacy', 'install', 'faq', 'main']) {
    await expect(page.locator(`#${id}`), `#${id}`).toHaveCount(1);
  }
});
