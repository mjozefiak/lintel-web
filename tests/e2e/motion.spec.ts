import { expect, test, type Page } from '@playwright/test';

// R15. The controls are on the test pages until the new header and footer use them (steps 1.3 and 1.4).
const text = {
  en: { pause: 'Pause motion', play: 'Play motion', group: 'Motion', paused: 'Paused' },
  pl: { pause: 'Wstrzymaj ruch', play: 'Wznów ruch', group: 'Ruch', paused: 'Wstrzymany' },
};
const html = (page: Page) => page.locator('html');
const loopState = (page: Page) => expect(page.getByTestId('loop'));
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('lintel-motion'));

for (const locale of ['en', 'pl'] as const) {
  const { pause, play, group, paused } = text[locale];

  test(`/${locale}/fixtures/: Pause stops the loops and is kept on the next page`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    await loopState(page).toHaveCSS('animation-play-state', 'running');

    await page.getByRole('button', { name: pause }).click();
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    expect(await stored(page)).toBe('paused');
    // the second control on the page shows the same state
    const inFooter = page.getByRole('group', { name: group }).getByRole('button', { name: paused });
    await expect(inFooter).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(page.getByRole('button', { name: play })).toBeVisible();
    await loopState(page).toHaveCSS('animation-play-state', 'paused');
    await page.goto(`/${locale}/`);
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');

    await page.goto(`/${locale}/fixtures/`);
    await page.getByRole('button', { name: play }).click();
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
  await expect(page.getByRole('button', { name: 'Pause motion' })).toBeDisabled();
  await loopState(page).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html(page)).toHaveAttribute('data-motion', 'on');
  await page.getByRole('button', { name: 'Pause motion' }).click();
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
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(html(page)).toHaveAttribute('data-motion', 'paused');
});

test('the footer theme control and the header one agree', async ({ page }) => {
  await page.goto('/en/fixtures/');
  const group = page.getByRole('group', { name: 'Theme' });
  await group.getByRole('button', { name: 'Dark' }).click();
  await expect(page.getByRole('button', { name: 'Theme: dark. Change theme' })).toBeVisible();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await group.getByRole('button', { name: 'System' }).click();
  await expect(html(page)).not.toHaveAttribute('data-theme');
});
