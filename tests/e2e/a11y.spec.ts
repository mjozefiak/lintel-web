import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const locale of ['en', 'pl'] as const) {
  for (const theme of ['dark', 'light'] as const) {
    test(`/${locale}/ (${theme}) has no axe violations (WCAG 2.2 AA)`, async ({ page }) => {
      await page.goto(`/${locale}/?theme=${theme}`);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
      ).toEqual([]);
    });
  }
}

for (const { url, h1 } of [
  { url: '/en/legal/', h1: 'Legal' },
  { url: '/pl/informacje-prawne/', h1: 'Informacje prawne' },
]) {
  test(`${url} has no axe violations (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(url);
    // The 404 page has no violations either, so first make sure that this is the legal page.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    const results = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
}

test('/en/ 404 page has no axe violations', async ({ page }) => {
  await page.goto('/missing/');
  const results = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('keyboard: the skip link is the first focusable element', async ({ page }) => {
  await page.goto('/en/');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '#main');
});
