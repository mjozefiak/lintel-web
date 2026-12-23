import { expect, test, type Page } from '@playwright/test';

/**
 * The legacy look (lib/design.ts): what a build without `NEXT_PUBLIC_SITE_DESIGN=v7` serves, which is
 * what production serves until the redesign launches. `playwright.config.ts` runs this file alone on such
 * a build and every other spec on a v7 build. The expectations are the values of lintelapp.com before
 * step 1.1: a dark page whatever the system says, one `theme-color` tag, `color-scheme: dark`, a button
 * named "Toggle theme" that flips between dark and light, and a 404 page without a script.
 *
 * Remove this file with the flag (step 5.5).
 */

const DARK = 'rgb(22, 19, 16)';
const LIGHT = 'rgb(246, 243, 237)';
const pages = [
  { path: '/en/', lang: 'en', toggle: 'Toggle theme' },
  { path: '/pl/', lang: 'pl', toggle: 'Przełącz motyw' },
  { path: '/en/legal/', lang: 'en', toggle: 'Toggle theme' },
  { path: '/pl/informacje-prawne/', lang: 'pl', toggle: 'Przełącz motyw' },
];

/** The head of the document as the server sent it: what a crawler, or a browser before any script, gets. */
const served = async (page: Page, path: string) => (await page.request.get(path)).text();
const tagsOf = (html: string, name: string) =>
  html.match(new RegExp(`<meta name="${name}"[^>]*>`, 'g')) ?? [];

test.describe('the document the server sends', () => {
  for (const { path, lang } of pages) {
    test(`${path} is dark, with one color-scheme tag and one theme-color tag`, async ({ page }) => {
      const html = await served(page, path);
      expect(html).toContain(`<html lang="${lang}" data-theme="dark">`);
      expect(tagsOf(html, 'color-scheme')).toEqual(['<meta name="color-scheme" content="dark"/>']);
      const themeColor = tagsOf(html, 'theme-color');
      expect(themeColor).toHaveLength(1);
      expect(themeColor[0]).toContain('content="#161310"');
      expect(themeColor[0]).not.toContain('media=');
      expect(html).not.toContain('color-scheme" content="dark light"');
    });
  }

  test('the 404 page is dark and has no head script, no theme tag and no color-scheme tag', async ({
    page,
  }) => {
    const response = await page.request.get('/missing/');
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain('<html lang="en" data-theme="dark">');
    expect(tagsOf(html, 'theme-color')).toEqual([]);
    expect(tagsOf(html, 'color-scheme')).toEqual([]);
    // The head script is the only one that names the storage key.
    expect(html).not.toContain('lintel-theme');
  });

  // Next gathers the stylesheets of every module the 404 page imports, a branch that never runs included.
  test('the 404 page carries the stylesheet of the old look and no other', async ({ page }) => {
    const html = await (await page.request.get('/missing/')).text();
    const sheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(
      ([, at]) => at!,
    );
    expect(sheets).toHaveLength(1);
    const css = await (await page.request.get(sheets[0]!)).text();
    expect(css).toContain('.legal .lead');
    expect(css).not.toContain('.nf-other');
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`a ${colorScheme} system`, () => {
    // The regression this file exists for: a light system must not make today's site light.
    test('still gets the dark page, with JavaScript and without', async ({ browser }) => {
      for (const javaScriptEnabled of [true, false]) {
        const context = await browser.newContext({ javaScriptEnabled, colorScheme });
        const page = await context.newPage();
        for (const { path } of [...pages, { path: '/missing/' }]) {
          await page.goto(path);
          if (javaScriptEnabled) await page.waitForLoadState('networkidle');
          const label = `${path} (JavaScript ${javaScriptEnabled ? 'on' : 'off'})`;
          await expect(page.locator('html'), label).toHaveAttribute('data-theme', 'dark');
          await expect(page.locator('html'), label).toHaveCSS('color-scheme', 'dark');
          await expect(page.locator('body'), label).toHaveCSS('background-color', DARK);
        }
        await context.close();
      }
    });
  });
}

test('the 404 page takes no stored theme, as before', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('lintel-theme', 'light'));
  await page.goto('/missing/?theme=light');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK);
});

for (const { path, toggle } of pages) {
  test(`${path}: "${toggle}" flips the theme and remembers it`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const html = page.locator('html');
    const button = page.locator('header').getByRole('button', { name: toggle, exact: true });
    // One two-state button, not the three-state control of v7.
    await expect(page.locator('header').getByRole('button', { name: /theme|motyw/i })).toHaveCount(
      1,
    );
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await button.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
    expect(await page.evaluate(() => localStorage.getItem('lintel-theme'))).toBe('light');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(button).toBeVisible();
    await button.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('lintel-theme'))).toBe('dark');
  });
}

test('the theme-color tag stays dark with a stored light theme and after a click, as before', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('lintel-theme', 'light'));
  await page.goto('/en/');
  await page.waitForLoadState('networkidle');
  const tag = page.locator('meta[name="theme-color"]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(tag).toHaveAttribute('content', '#161310');
  await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(tag).toHaveAttribute('content', '#161310');
});

test('?theme= applies for one page view and is not stored', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/en/?theme=light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
  expect(await page.evaluate(() => localStorage.getItem('lintel-theme'))).toBeNull();
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('the legacy page has none of the v7 theme and motion controls', async ({ page }) => {
  await page.goto('/en/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('.theme-btn')).toHaveCount(0);
  await expect(page.locator('.pick-motion')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Theme: / })).toHaveCount(0);
});

test.describe('before hydration, under the real CSP', () => {
  test.use({ bypassCSP: false });

  // No script file ever arrives, so React never hydrates: only the head script of the page has run, and
  // it runs only if the policy of this page allows its hash.
  for (const { path } of pages) {
    test(`${path}: a stored light theme is there from the start`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.route('**/*.js', (route) => route.abort());
      await page.addInitScript(() => localStorage.setItem('lintel-theme', 'light'));
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await expect(page.locator('body')).toHaveCSS('background-color', LIGHT);
    });
  }
});
