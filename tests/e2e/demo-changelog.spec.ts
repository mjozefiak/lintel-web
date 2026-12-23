import { expect, test } from '@playwright/test';
import { changelog as en } from '../../content/en/changelog';
import { changelog as pl } from '../../content/pl/changelog';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { testCornerButton } from '../support/feature-page';
import { testOwnPage } from '../support/own-page';

const copies = { en, pl };

// A build without `GITHUB_REPO` reads no versions and shows the empty state, a preview shows them: both are
// true states of this page, and `tests/unit/changelog-page.test.ts` renders each of them.
for (const locale of locales) {
  const path = pathFor(locale, 'changelog');
  const copy = copies[locale];

  test.describe(path, () => {
    testOwnPage(path);

    test('shows the versions with their summaries, or Hum and one sentence', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      await expect(page.locator('main').getByRole('link', { name: copy.releases })).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases$/,
      );
      const versions = page.locator('section[data-section="versions"] article');
      if ((await versions.count()) === 0) {
        await expect(page.locator('main')).toContainText(copy.empty);
        await expect(page.locator('#page-seat .hum')).toHaveCount(1);
        return;
      }
      await expect(page.locator('main')).not.toContainText(copy.empty);
      await expect(page.locator('#corner-seat .hum')).toHaveCount(1);
      await expect(versions.first().locator('h2')).toHaveText(/^\d+\.\d+\.\d+/);
      const dates = await versions
        .locator('time')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('datetime')!));
      expect(dates).toEqual([...dates].sort().reverse());
      for (const article of await versions.all()) {
        const version = await article.locator('h2').innerText();
        await expect(article.locator('li')).toHaveText([...(copy.summaries[version] ?? [])]);
        const full = article.getByRole('link', { name: copy.notes });
        await expect(full).toHaveAttribute(
          'href',
          new RegExp(`^https://github\\.com/[^/]+/[^/]+/releases/tag/v${version}$`),
        );
        await expect(full).toHaveAccessibleDescription(version);
      }
    });
  });
}

// The empty state has a seat for Hum, so the corner button waits for Hum like on a feature page.
test.describe('the empty state', () => {
  for (const locale of locales)
    test.describe(pathFor(locale, 'changelog'), () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(pathFor(locale, 'changelog'));
        test.skip((await page.locator('#page-seat').count()) === 0, 'this build has release notes');
      });
      testCornerButton(pathFor(locale, 'changelog'));
    });
});
