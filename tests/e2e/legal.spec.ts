import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { en } from '../../content/en';
import { legal as enV7 } from '../../content/en/legal';
import { shellText, trademarksAnchor } from '../../content/nav';
import { pl } from '../../content/pl';
import { legal as plV7 } from '../../content/pl/legal';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift } from '../support/feature-page';

// The legal page of the new look (step 3.8). The old one is covered by `legacy.spec.ts`.
const shared = { en: en.legal, pl: pl.legal };
const added = { en: enV7, pl: plV7 };
const widths = [320, 390, 768, 1024, 1440];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** The heading is on screen and below the sticky header, where a reader can see it. */
async function expectAt(page: Page, anchor: string) {
  await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
  const heading = page.locator(`#${anchor} h2`);
  await expect(heading).toBeInViewport();
  await expect
    .poll(() =>
      heading.evaluate(
        (node) =>
          node.getBoundingClientRect().top -
          (document.querySelector('header.nav')?.getBoundingClientRect().bottom ?? 0),
      ),
    )
    .toBeGreaterThanOrEqual(0);
}

for (const locale of locales) {
  const path = pathFor(locale, 'legal');
  const text = shared[locale];
  const copy = added[locale];
  const anchor = trademarksAnchor[locale];
  const headings = [...text.sections.map((section) => section.heading), copy.marks.title];

  test.describe(path, () => {
    test('shows the whole text, the trademark note and the credit', async ({ page, request }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(text.title);
      await expect(page.locator('main h2')).toHaveText(headings);
      for (const section of text.sections)
        await expect(page.getByText(section.text, { exact: true })).toBeVisible();
      const marks = page.locator(`#${anchor}`);
      await expect(marks.getByText(copy.marks.note, { exact: true })).toBeVisible();
      await expect(marks.getByText(shellText.credLlamaFull[locale], { exact: true })).toBeVisible();
      // Hum is only in the back-to-top button of this page.
      await expect(page.locator('.hum')).toHaveCount(1);
      await expect(page.locator('#corner-seat .hum')).toHaveCount(1);
      await expect(page.getByRole('link', { name: text.notices })).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/main\/Resources\/THIRD_PARTY_NOTICES\.txt$/,
      );
      const found = await page.$$eval('a[href^="/"]', (nodes) =>
        nodes.map((node) => node.getAttribute('href') ?? ''),
      );
      for (const link of new Set(found)) expect((await request.get(link)).status(), link).toBe(200);
    });

    test('leads to the privacy section of the home page', async ({ page }) => {
      await page.goto(path);
      await page.getByRole('link', { name: copy.privacyLink }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/#privacy$`));
      await expectAt(page, 'privacy');
    });

    test('has the trademarks under their anchor, also from the Integrations page', async ({
      page,
    }) => {
      await page.goto(`${path}#${anchor}`);
      await expectAt(page, anchor);
      await page.goto(pathFor(locale, 'integrations'));
      await page.locator(`main a[href="${path}#${anchor}"]`).click();
      await expectAt(page, anchor);
    });

    test('says in its structured data where it stands, and nothing else', async ({ page }) => {
      await page.goto(path);
      const graph = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? '',
      );
      expect(graph['@type']).toBe('BreadcrumbList');
    });

    for (const theme of ['light', 'dark'] as const)
      test(`fits and is accessible at every width (${theme})`, async ({
        page,
        browserName,
      }, info) => {
        test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
        test.slow();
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

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows all its text, and the anchor works', async ({ page }) => {
        await page.goto(`${path}#${anchor}`);
        await expectAt(page, anchor);
        for (const section of text.sections)
          await expect(page.getByText(section.text, { exact: true })).toBeVisible();
      });
    });
  });
}
