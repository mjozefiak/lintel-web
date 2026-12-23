import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// R15. The control is in the footer (owner decision of 2026-12-13), here on the test pages.
const text = {
  en: {
    on: 'Motion on',
    paused: 'Paused',
    group: 'Motion',
    off: 'Motion is off in your system settings.',
  },
  pl: {
    on: 'Animacje włączone',
    paused: 'Wstrzymane',
    group: 'Animacje',
    off: 'Animacje są wyłączone w ustawieniach systemu.',
  },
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

// The controls stay disabled when the system asks for less motion, and the footer one says why. The line
// is in the HTML and the stylesheet shows it from `data-motion="off"`, which the head script sets before
// the first paint, so it appears without a layout shift.
for (const locale of ['en', 'pl'] as const) {
  const { group, off } = text[locale];

  test(`/${locale}/fixtures/: with reduced motion the disabled control says why`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      const shifts = window as unknown as { shifted: number };
      shifts.shifted = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          shifts.shifted += (entry as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(`/${locale}/fixtures/`);
    await page.waitForLoadState('networkidle');
    const control = page.getByRole('group', { name: group });
    const note = page.getByText(off, { exact: true });
    await expect(html(page)).toHaveAttribute('data-motion', 'off');
    await expect(note).toBeVisible();
    await expect(control).toHaveAccessibleDescription(off);
    for (const button of await control.getByRole('button').all())
      await expect(button).toBeDisabled();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as unknown as { shifted: number }).shifted)).toBe(0);

    // The line goes away with the preference, and so does the description.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(html(page)).toHaveAttribute('data-motion', 'on');
    await expect(note).toBeHidden();
    await expect(control).toHaveAccessibleDescription('');
  });
}

test('without JavaScript the line about reduced motion stays hidden', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/en/fixtures/');
  await expect(page.getByText(text.en.off, { exact: true })).toBeHidden();
  await context.close();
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

// R15 for the strip of names on the Integrations page (step 2.6): the choice made on one page holds it
// still on the next, and it moves again with motion on.
for (const [locale, path] of [
  ['en', '/en/integrations/'],
  ['pl', '/pl/integracje/'],
] as const)
  test(`${path}: the strip of names stands while motion is paused`, async ({ page }) => {
    const track = page.locator('.int-strip-track');
    /** Presses in the footer, then goes back up: the strip runs only while it is in view. */
    const press = async (which: 'on' | 'paused') => {
      await button(page, which, locale).click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await expect(html(page)).toHaveAttribute('data-motion', which);
    };
    await page.goto(`/${locale}/fixtures/`);
    await button(page, 'paused', locale).click();
    await page.goto(path);
    await expect(html(page)).toHaveAttribute('data-motion', 'paused');
    await expect(track).toHaveCSS('animation-play-state', 'paused');
    await press('on');
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await press('paused');
    await expect(track).toHaveCSS('animation-play-state', 'paused');
  });
