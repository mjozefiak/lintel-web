import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { layoutShift } from './feature-page';

const widths = [320, 390, 768, 1024, 1440];
const themes = ['light', 'dark'] as const;
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The texts of the content that do not stand fully opaque and displayed. */
const hidden = (page: Page) =>
  page.$$eval('main *', (nodes) =>
    nodes
      .filter((n) => !n.closest('.sr, .hum, [aria-hidden], details > :not(summary)'))
      // The download button has two forms, and a device shows one of them.
      .filter((n) => !(n.matches('a[data-download]') && getComputedStyle(n).display === 'none'))
      .filter((n) => {
        const { opacity, visibility, display } = getComputedStyle(n);
        return opacity !== '1' || visibility !== 'visible' || display === 'none';
      })
      .map((n) => `${n.tagName} ${n.className}`),
  );

/**
 * What `testFeaturePage` checks about any page (spec, "Rules for every page"), for a page with a template
 * of its own. What the page says is tested by its spec.
 */
export function testOwnPage(path: string): void {
  test('has one h1, at most one Hum and no link to a page that does not exist', async ({
    page,
    request,
  }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('.hum')).toHaveCount(1);
    const links = await page.$$eval('a[href^="/"]', (nodes) =>
      nodes.map((node) => node.getAttribute('href') ?? ''),
    );
    for (const link of new Set(links)) expect((await request.get(link)).status(), link).toBe(200);
  });

  for (const theme of themes)
    test(`fits and is accessible at every width (${theme})`, async ({
      page,
      browserName,
    }, info) => {
      test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
      test.slow();
      // Without motion, so no block is caught while it fades in.
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(over, `${width}px`).toBe(0);
        // The corner button lies over whatever is under it by design; the footer tests cover it.
        const { violations } = await new AxeBuilder({ page })
          .withTags(tags)
          .exclude('.corner')
          .analyze();
        expect(
          violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
          `${width}px`,
        ).toEqual([]);
      }
    });

  test('has no text that waits half transparent on the first screen', async ({ page }) => {
    // The screens of Lighthouse, and a common laptop.
    for (const [width, height] of [
      [1350, 940],
      [1440, 900],
      [412, 823],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      const waiting = await page.$$eval('.rv, .rv-l, .rv-s', (nodes) =>
        nodes
          .filter((node) => node.getBoundingClientRect().top < innerHeight)
          .map((node) => node.textContent),
      );
      expect(waiting, `${width}x${height}`).toEqual([]);
    }
  });

  test('does not shift while it loads and is scrolled through', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= height; y += 400) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
      await page.waitForTimeout(60);
    }
    expect(await layoutShift(page)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  });

  test('shows all its text at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await hidden(page)).toEqual([]);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('shows all its text', async ({ page }) => {
      await page.goto(path);
      expect(await hidden(page)).toEqual([]);
    });
  });
}
