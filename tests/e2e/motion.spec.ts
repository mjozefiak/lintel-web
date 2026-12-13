import { expect, test, type Page } from '@playwright/test';

// R15. The controls are in the header of the test pages, and loose at their end until the new footer has
// them (step 1.4).
const text = {
  en: { pause: 'Pause motion', play: 'Play motion', group: 'Motion', paused: 'Paused' },
  pl: { pause: 'Wstrzymaj ruch', play: 'Wznów ruch', group: 'Ruch', paused: 'Wstrzymany' },
};
const html = (page: Page) => page.locator('html');
const loopState = (page: Page) => expect(page.getByTestId('loop'));
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('lintel-motion'));

/** Uses a control of the header. On a phone it is in the menu, which hides the rest of the page. */
async function inHeader(page: Page, act: () => Promise<void>) {
  const menu = page.locator('.mnav > summary');
  const phone = await menu.isVisible();
  if (phone) await menu.click();
  await act();
  if (phone) await menu.click();
}
const press = (page: Page, name: string) =>
  inHeader(page, () => page.getByRole('button', { name }).click());

for (const locale of ['en', 'pl'] as const) {
  const { pause, play, group, paused } = text[locale];

  test(`/${locale}/fixtures/: Pause stops the loops and is kept on the next page`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    await loopState(page).toHaveCSS('animation-play-state', 'running');

    await press(page, pause);
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    expect(await stored(page)).toBe('paused');
    // the second control on the page shows the same state
    const inFooter = page.getByRole('group', { name: group }).getByRole('button', { name: paused });
    await expect(inFooter).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await inHeader(page, () => expect(page.getByRole('button', { name: play })).toBeVisible());
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    await page.goto(`/${locale}/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');

    await page.goto(`/${locale}/fixtures/`);
    await press(page, play);
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    expect(await stored(page)).toBeNull();
  });
}

test('reduced motion turns motion off, disables the control and follows a change', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/fixtures/');
  await expect(html(page)).toHaveAttribute('data-motion', 'off');
  await inHeader(page, () =>
    expect(page.getByRole('button', { name: 'Pause motion' })).toBeDisabled(),
  );
  await loopState(page).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html(page)).toHaveAttribute('data-motion', 'on');
  await press(page, 'Pause motion');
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
  await press(page, 'Pause motion');
  await expect(html(page)).toHaveAttribute('data-motion', 'paused');
});

test('the footer theme control and the header one agree', async ({ page }) => {
  await page.goto('/en/fixtures/');
  const group = page.getByRole('group', { name: 'Theme' });
  await group.getByRole('button', { name: 'Dark' }).click();
  await inHeader(page, () =>
    expect(page.getByRole('button', { name: 'Theme: dark. Change theme' })).toBeVisible(),
  );
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await group.getByRole('button', { name: 'System' }).click();
  await expect(html(page)).not.toHaveAttribute('data-theme');
});
