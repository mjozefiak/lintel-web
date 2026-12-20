import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

// R15 and R18. Hum is on the test pages until a page uses it (spec step 1.6).
const BRAND = 'docs/brand/hum/assets';
const block = (page: Page) => page.locator('[data-block="hum"]');
const live = (page: Page) => block(page).locator('.hum svg');
const state = (page: Page, name: string) =>
  block(page).getByRole('button', { name, exact: true }).click();

/** What runs inside Hum right now: CSS animations and transitions. */
const running = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (a) =>
            a.playState === 'running' &&
            (a.effect as KeyframeEffect | null)?.target?.closest('.mx-hum'),
        ).length,
  );

const eyes = (page: Page) =>
  live(page)
    .locator('.face')
    .evaluate((node) => {
      const { e, f } = new DOMMatrix(getComputedStyle(node).transform);
      return { x: e, y: f };
    });

/** The share of pixels, in percent, that differ clearly between two screenshots of one box. */
async function difference(page: Page, a: Buffer, b: Buffer): Promise<number> {
  return page.evaluate(
    async (shots) => {
      const [one, two] = await Promise.all(
        shots.map(async (shot) => {
          const bytes = Uint8Array.from(atob(shot), (c) => c.charCodeAt(0));
          const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
          const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
          context?.drawImage(image, 0, 0);
          return context?.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!one || !two || one.length !== two.length) return 100;
      let different = 0;
      for (let i = 0; i < one.length; i += 4)
        if ([0, 1, 2].some((c) => Math.abs((one[i + c] ?? 0) - (two[i + c] ?? 0)) > 40))
          different++;
      return (different / (one.length / 4)) * 100;
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

/** Puts the brand file where the component is, so both are drawn at the same place and size. */
async function expectBrandDrawing(page: Page, box: Locator, file: string) {
  const ours = await box.screenshot();
  await box.evaluate(
    (node, source) => {
      const old = node.querySelector('svg');
      const brand = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
      for (const name of ['width', 'height'])
        brand.setAttribute(name, old?.getAttribute(name) ?? '');
      // Only for `display: block`; the brand file has its own colours.
      brand.setAttribute('class', 'hum-small');
      old?.replaceWith(brand);
    },
    readFileSync(file, 'utf8'),
  );
  expect(await difference(page, ours, await box.screenshot()), file).toBeLessThan(0.1);
}

for (const theme of ['dark', 'light'] as const)
  test(`every drawing matches its brand file (${theme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/en/fixtures/?theme=${theme}`);
    const poses = block(page).locator('[data-pose]');
    await expect(poses).toHaveCount(9);
    for (const box of await poses.all())
      await expectBrandDrawing(
        page,
        box,
        `${BRAND}/poses/hum-${await box.getAttribute('data-pose')}-${theme}.svg`,
      );
    const small = block(page).locator('[data-small]');
    await expect(small).toHaveCount(9);
    for (const box of await small.all())
      await expectBrandDrawing(
        page,
        box,
        `${BRAND}/small/hum-${await box.getAttribute('data-small')}-${theme}.svg`,
      );
  });

for (const locale of ['en', 'pl'] as const) {
  test(`/${locale}/fixtures/: one Hum, hidden from assistive technology, without style in the HTML`, async ({
    page,
    request,
  }) => {
    const html = await (await request.get(`/${locale}/fixtures/`)).text();
    expect(html).toContain('class="mx-hum"');
    expect(html).not.toMatch(/\sstyle=/);
    await page.goto(`/${locale}/fixtures/`);
    await expect(page.locator('.hum')).toHaveCount(1);
    await expect(page.locator('.hum')).toHaveAttribute('aria-hidden', 'true');
    // Only the state buttons of the test page are left in the accessibility tree.
    expect(await block(page).ariaSnapshot()).not.toMatch(/img|graphic|svg/i);
    await expect(page.locator('.hum :is(a, button, [tabindex])')).toHaveCount(0);
  });

  for (const colorScheme of ['dark', 'light'] as const)
    test(`/${locale}/fixtures/ (${colorScheme}): Hum is still without JavaScript`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, colorScheme });
      const page = await context.newPage();
      await page.goto(`/${locale}/fixtures/`);
      await expect(live(page)).toBeVisible();
      await expect(live(page)).toHaveAttribute('data-state', 'done');
      await page.waitForTimeout(300);
      expect(await running(page)).toBe(0);
      await context.close();
    });
}

for (const setting of ['reduced motion', 'a stored pause'] as const)
  test(`${setting}: Hum never starts, whatever the visitor does`, async ({ page }) => {
    if (setting === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    else await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
    await page.goto('/en/fixtures/');
    await block(page).scrollIntoViewIfNeeded();
    // Longer than load and idle need.
    await page.waitForTimeout(2000);
    for (const name of ['listening', 'thinking', 'error']) {
      await state(page, name);
      await page.mouse.move(5, 5);
      await expect(live(page)).not.toHaveAttribute('data-live');
      expect(await running(page)).toBe(0);
      expect(await eyes(page)).toEqual({ x: 0, y: 0 });
    }
  });

/**
 * Presses the footer motion control without scrolling to it, so what is on screen stays there: Pause, or
 * Motion on when motion is paused. The icon button that these tests used to press is gone since step 1.4.
 * The group is named in the language of the page.
 */
const pressMotion = (page: Page, locale: 'en' | 'pl' = 'en') =>
  page.evaluate(
    (group) => {
      const paused = document.documentElement.dataset.motion === 'paused';
      const buttons = document.querySelectorAll<HTMLButtonElement>(
        `footer [role="group"][aria-label="${group}"] button`,
      );
      buttons[paused ? 0 : 1]?.click();
    },
    locale === 'en' ? 'Motion' : 'Animacje',
  );

test('Hum moves once the engine runs, looks at the pointer and stops on Pause', async ({
  page,
}) => {
  await page.goto('/en/fixtures/');
  await live(page).scrollIntoViewIfNeeded();
  await expect(live(page)).toHaveAttribute('data-live');
  expect(await running(page)).toBeGreaterThan(0);

  const box = await live(page).boundingBox();
  if (!box) throw new Error('Hum has no box');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x + 300, y);
  await expect.poll(async () => (await eyes(page)).x).toBeGreaterThan(4);
  await page.mouse.move(x, y - 250);
  await expect.poll(async () => (await eyes(page)).y).toBeLessThan(-3);

  await pressMotion(page);
  await expect(live(page)).not.toHaveAttribute('data-live');
  // A demo can still change its state: then Hum is the still pose of the new one.
  await state(page, 'thinking');
  await expect(live(page)).toHaveAttribute('data-state', 'thinking');
  await expect(live(page).locator('.ring')).toHaveCSS('opacity', '1');
  expect(await running(page)).toBe(0);
  expect(await eyes(page)).toEqual({ x: 0, y: 0 });
  await pressMotion(page);
  await expect(live(page)).toHaveAttribute('data-live');
});

test('Hum stops off screen', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await live(page).scrollIntoViewIfNeeded();
  await expect(live(page)).toHaveAttribute('data-live');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(live(page)).not.toBeInViewport();
  await expect(live(page)).not.toHaveAttribute('data-live');
  expect(await running(page)).toBe(0);
});

test('forced colours alone keep Hum still', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/en/fixtures/');
  await live(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);
  await expect(live(page)).not.toHaveAttribute('data-live');
  expect(await running(page)).toBe(0);
});

test('no state changes the layout', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await live(page).scrollIntoViewIfNeeded();
  await expect(live(page)).toHaveAttribute('data-live');
  const box = () =>
    block(page).evaluate((node) => [node.scrollWidth, node.scrollHeight, node.clientHeight]);
  const before = await box();
  const states = block(page).locator('button');
  await expect(states).toHaveCount(8);
  for (const button of await states.all()) {
    await button.click();
    await expect(live(page)).toHaveAttribute('data-state', (await button.textContent()) ?? '');
    expect(await box()).toEqual(before);
  }
});
