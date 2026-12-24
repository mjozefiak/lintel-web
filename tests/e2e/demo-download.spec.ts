import { expect, test } from '@playwright/test';
import { download as en } from '../../content/en/download';
import { download as pl } from '../../content/pl/download';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { testCornerButton } from '../support/feature-page';
import { testOwnPage } from '../support/own-page';

const copies = { en, pl };

// A build without `GITHUB_REPO` has only the snapshot, a preview has a release: both are true states of
// this page, and `tests/unit/download-page.test.ts` renders each of them.
for (const locale of locales) {
  const path = pathFor(locale, 'download');
  const copy = copies[locale];

  test.describe(path, () => {
    testOwnPage(path);
    testCornerButton(path);

    test('has its sections, and buttons that lead to the file or to the releases', async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      for (const name of ['top', 'requirements', 'install', 'access', 'faq'])
        await expect(page.locator(`section[data-section="${name}"]`)).toHaveCount(1);
      await expect(page.locator('#page-seat .hum')).toHaveCount(1);
      await expect(page.locator('.steps > li')).toHaveCount(3);
      const href = await page.locator('section[data-section="top"] a.btn').getAttribute('href');
      const main = page.locator('main');
      if (href!.endsWith('/releases')) {
        await expect(main).toContainText(copy.releasesHint);
        await expect(main).not.toContainText('SHA-256');
      } else {
        expect(href).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\/.+\.dmg$/);
        await expect(page.locator('.release p').first()).toContainText(/^Lintel \d+\.\d+\.\d+/);
      }
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('opens a question', async ({ page }) => {
        await page.goto(path);
        const question = page.locator('main details').first();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}
