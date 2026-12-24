import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answersFor, featureCopy, type FeatureId } from '../../content/copy';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';

const widths = [320, 390, 768, 1024, 1440];
const themes = ['light', 'dark'] as const;
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The sum of all layout shifts since the page started to load. Chromium only. */
export const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) =>
          resolve(
            list
              .getEntries()
              .reduce((sum, entry) => sum + (entry as unknown as { value: number }).value, 0),
          ),
        ).observe({ type: 'layout-shift', buffered: true });
        // No entry at all means that nothing has shifted.
        setTimeout(() => resolve(0), 500);
      }),
  );

/** For every page with a seat of its own: the corner button waits for Hum (`journey` of `Footer`). */
export function testCornerButton(path: string): void {
  test('has the back-to-top button only while Hum is in the corner', async ({ page }) => {
    await page.goto(path);
    const button = page.locator('.corner .corner-button');
    await expect(page.locator('#page-seat .hum')).toHaveCount(1);
    await expect(button).toBeHidden();
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    await expect(page.locator('#corner-seat .hum')).toHaveCount(1);
    await expect(button).toBeVisible();
  });
}

/**
 * What every feature page has to pass (spec, "Rules for every page"), for `tests/e2e/demo-<name>.spec.ts`.
 * The demo itself is tested there.
 */
export function testFeaturePage(id: FeatureId): void {
  for (const locale of locales) {
    const path = pathFor(locale, id);
    const copy = featureCopy(locale, id);

    test.describe(path, () => {
      test('has every section, one h1, one Hum and no link to a page that does not exist', async ({
        page,
        request,
      }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
        const sections = ['top', 'how', 'details', 'leaves', 'faq', 'download'];
        for (const name of sections)
          await expect(page.locator(`section[data-section="${name}"]`)).toHaveCount(1);
        await expect(page.locator('.hum')).toHaveCount(1);
        await expect(page.locator('#page-seat .hum')).toHaveCount(1);
        await expect(page.locator('.steps > li')).toHaveCount(copy.steps.length);
        await expect(page.locator('main details')).toHaveCount(answersFor(locale, copy.faq).length);
        const links = await page.$$eval('a[href^="/"]', (nodes) =>
          nodes.map((node) => node.getAttribute('href') ?? ''),
        );
        for (const link of new Set(links))
          expect((await request.get(link)).status(), link).toBe(200);
      });

      testCornerButton(path);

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
              violations.map(
                (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
              ),
              `${width}px`,
            ).toEqual([]);
          }
        });

      test('has no text that waits half transparent on the first screen', async ({ page }) => {
        // The screens of Lighthouse, and a common laptop. With motion, unlike the test above.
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

      test('does not shift while it loads, plays and is scrolled through', async ({
        page,
        browserName,
      }) => {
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

      test.describe('without JavaScript', () => {
        test.use({ javaScriptEnabled: false });
        test('shows all its text, and the questions open', async ({ page }) => {
          await page.goto(path);
          await expect(page.getByText(copy.answer)).toBeVisible();
          const hidden = await page.$$eval('main *', (nodes) =>
            nodes
              .filter((n) => !n.closest('.sr, .hum, [aria-hidden], details > :not(summary)'))
              // The download button has two forms, and a device shows one of them.
              .filter(
                (n) => !(n.matches('a[data-download]') && getComputedStyle(n).display === 'none'),
              )
              .filter((n) => {
                const { opacity, visibility, display } = getComputedStyle(n);
                return opacity !== '1' || visibility !== 'visible' || display === 'none';
              })
              .map((n) => `${n.tagName} ${n.className}`),
          );
          expect(hidden).toEqual([]);
          const question = page.locator('main details').first();
          await question.locator('summary').click();
          await expect(question.locator('p')).toBeVisible();
        });
      });
    });
  }
}

/**
 * The outer HTML of one element as the server sent it. Read from the response and not from the page, where
 * the story of a demo may have started already.
 */
export async function servedHtml(page: Page, path: string, selector: string) {
  const html = await (await page.request.get(path)).text();
  return page.evaluate(
    ([source, query]) =>
      new DOMParser().parseFromString(source!, 'text/html').querySelector(query!)!.outerHTML,
    [html, selector],
  );
}

/**
 * Opens the page with the script of its demo held back, as on a slow line. The returned function lets it
 * through. Scripts that the HTML names itself load as usual.
 */
export async function gotoWithHeldDemo(page: Page, path: string) {
  const html = await (await page.request.get(path)).text();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/_next/static/**/*.js', async (route) => {
    const file = new URL(route.request().url()).pathname.split('/').pop()!;
    if (!html.includes(file)) await held;
    await route.continue();
  });
  await page.goto(path);
  return release;
}
