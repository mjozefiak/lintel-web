import { expect, test } from '@playwright/test';
import { docs as en } from '../../content/en/docs';
import { docs as pl } from '../../content/pl/docs';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { testOwnPage } from '../support/own-page';

const copies = { en, pl };

// The name puts the spec in the subset that WebKit and Firefox run (playwright.config.ts).
for (const locale of locales) {
  const path = pathFor(locale, 'docs');
  const copy = copies[locale];
  const sections = Object.entries(copy.sections);

  test.describe(path, () => {
    testOwnPage(path);

    test('brings each section of the contents into view, below the header', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      const contents = page.getByRole('navigation', { name: copy.toc });
      await expect(contents.getByRole('link')).toHaveText(sections.map(([, { title }]) => title));
      for (const [id, { title }] of sections) {
        await contents.getByRole('link', { name: title, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        const heading = page.locator(`#h-${id}`);
        await expect(heading).toBeInViewport();
        const header = (await page.locator('header.nav').boundingBox())!;
        const box = (await heading.boundingBox())!;
        expect(box.y, id).toBeGreaterThanOrEqual(header.y + header.height);
      }
    });

    test('offers the download and a way to report a problem', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('#install a.more')).toHaveAttribute('href', /\/releases/);
      await expect(page.locator('#troubleshooting a.more')).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/[^/]+\/[^/]+\/issues\/new\/choose$/,
      );
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('follows a link of the contents', async ({ page }) => {
        await page.goto(path);
        await page.locator(`.docs-toc a[href="#data"]`).click();
        await expect(page.locator('#h-data')).toBeInViewport();
      });
    });
  });
}
