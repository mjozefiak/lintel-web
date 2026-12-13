import { expect, test, type Page } from '@playwright/test';

// R15. The control is in the footer (owner decision of 2026-12-13), here on the test pages.
const text = {
  en: { on: 'Motion on', paused: 'Paused', group: 'Motion' },
  pl: { on: 'Animacje włączone', paused: 'Wstrzymane', group: 'Animacje' },
};
const html = (page: Page) => page.locator('html');
const loopState = (page: Page) => expect(page.getByTestId('loop'));
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('lintel-motion'));
const button = (page: Page, name: 'on' | 'paused', locale: 'en' | 'pl' = 'en') =>
  page
    .getByRole('contentinfo')
    .getByRole('group', { name: text[locale].group })
    .getByRole('button', { name: text[locale][name] });

for (const locale of ['en', 'pl'] as const)
  test(`/${locale}/fixtures/: Pause stops the loops and is kept on the next page`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    await loopState(page).toHaveCSS('animation-play-state', 'running');
    await expect(button(page, 'on', locale)).toHaveAttribute('aria-pressed', 'true');

    await button(page, 'paused', locale).click();
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    expect(await stored(page)).toBe('paused');

    await page.reload();
    await expect(button(page, 'paused', locale)).toHaveAttribute('aria-pressed', 'true');
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    await page.goto(`/${locale}/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');

    await page.goto(`/${locale}/fixtures/`);
    await button(page, 'on', locale).click();
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    expect(await stored(page)).toBeNull();
  });

test('reduced motion turns motion off, disables the control and follows a change', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/fixtures/');
  await expect(html(page)).toHaveAttribute('data-motion', 'off');
  for (const name of ['on', 'paused'] as const) await expect(button(page, name)).toBeDisabled();
  await loopState(page).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html(page)).toHaveAttribute('data-motion', 'on');
  await button(page, 'paused').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(html(page)).toHaveAttribute('data-motion', 'off');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html(page)).toHaveAttribute('data-motion', 'paused');
});

test('without JavaScript nothing loops', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/en/fixtures/');
  await expect(html(page)).not.toHaveAttribute('data-motion');
  await loopState(page).toHaveCSS('animation-play-state', 'paused');
  await context.close();
});

test('blocked storage: motion is on and Pause works for the page', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    }),
  );
  await page.goto('/en/fixtures/');
  await expect(html(page)).toHaveAttribute('data-motion', 'on');
  await button(page, 'paused').click();
  await expect(html(page)).toHaveAttribute('data-motion', 'paused');
});

test('the footer theme control and the header one agree', async ({ page }) => {
  await page.goto('/en/fixtures/');
  const group = page.getByRole('contentinfo').getByRole('group', { name: 'Theme' });
  await group.getByRole('button', { name: 'Dark' }).click();
  // On a phone the header has it in the menu, which hides the rest of the page.
  const menu = page.locator('.mnav > summary');
  const phone = await menu.isVisible();
  if (phone) await menu.click();
  await expect(page.getByRole('button', { name: 'Theme: dark. Change theme' })).toBeVisible();
  if (phone) await menu.click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await group.getByRole('button', { name: 'System' }).click();
  await expect(html(page)).not.toHaveAttribute('data-theme');
});
