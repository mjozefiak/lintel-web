import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { privacy as en } from '../../content/en/privacy';
import { privacy as pl } from '../../content/pl/privacy';
import { isPublicationDate, privacyUpdatedOn } from '../../content/privacy';

// The privacy policy (LIN-117): the same text in both looks, so these run against either export.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const pages = [
  { locale: 'en', url: '/en/privacy/', copy: en, footer: /^privacy$/i },
  { locale: 'pl', url: '/pl/prywatnosc/', copy: pl, footer: /^prywatność$/i },
] as const;

for (const { locale, url, copy, footer } of pages) {
  test(`${url} is linked from the footer of /${locale}/ and shows the whole policy`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/`);
    const link = page.locator('footer').getByRole('link', { name: footer });
    await expect(link).toHaveAttribute('href', url);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${url}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
    await expect(page.locator('main tbody tr')).toHaveCount(copy.leave.rows.length);
    await expect(
      page.locator('main a[href="https://myaccount.google.com/permissions"]'),
    ).toHaveCount(1);
    await expect(page.locator('main')).toContainText('contact@lintelapp.com');
    // The date, or the placeholder that a production build refuses (scripts/postbuild.mjs).
    await expect(page.locator('main [data-missing-date]')).toHaveCount(
      isPublicationDate(privacyUpdatedOn) ? 0 : 1,
    );
    if (isPublicationDate(privacyUpdatedOn))
      await expect(page.locator('main time')).toHaveAttribute('datetime', privacyUpdatedOn);
  });

  for (const theme of ['dark', 'light'] as const)
    test(`${url} (${theme}) has no axe violations (WCAG 2.2 AA)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(`${url}?theme=${theme}`);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
      ).toEqual([]);
    });

  test(`${url} requests nothing from another host`, async ({ page, baseURL }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForLoadState('networkidle');
    expect(requests.length).toBeGreaterThan(0);
    const origin = new URL(baseURL!).origin;
    expect(requests.filter((request) => new URL(request).origin !== origin)).toEqual([]);
  });

  test(`${url} reads from 320 px wide: every cell is on the screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    const outside = await page.locator('main tbody td').evaluateAll((cells) =>
      cells
        .filter((cell) => {
          const box = cell.getBoundingClientRect();
          return box.width === 0 || box.left < 0 || box.right > 320;
        })
        .map((cell) => cell.textContent),
    );
    expect(outside).toEqual([]);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const { url, copy } of pages)
    test(`${url} is complete and readable`, async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('main tbody td')).toHaveCount(
        copy.leave.rows.length * copy.leave.head.length,
      );
      const sections = [copy.stays, copy.leave, ...copy.rest];
      await expect(page.locator('main h2')).toHaveText(sections.map(({ heading }) => heading));
      const hidden = await page.locator('main :is(h1, h2, h3, p, li, td)').evaluateAll((nodes) =>
        nodes
          .filter((node) => {
            const style = getComputedStyle(node);
            return style.opacity !== '1' || style.visibility !== 'visible' || !node.clientHeight;
          })
          .map((node) => node.textContent),
      );
      expect(hidden).toEqual([]);
    });
});
