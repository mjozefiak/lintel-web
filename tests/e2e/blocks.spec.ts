import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The building blocks of components/ui (spec step 1.2) and Hum (step 1.6) on the test pages.
const BLOCKS = [
  'page-head',
  'buttons',
  'chips',
  'icons',
  'text',
  'rows',
  'table',
  'faq',
  'release',
  'hum',
];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const REVEALED = '.rv, .rv-l, .rv-s';

/** Checks each block on its own, so a failure names it. Every answer is open, and nothing is hidden. */
async function expectAccessible(page: Page) {
  await expect(page.locator('[data-block]')).toHaveCount(BLOCKS.length);
  for (const summary of await page.locator('summary').all()) await summary.click();
  for (const block of BLOCKS) {
    const { violations, passes } = await new AxeBuilder({ page })
      .include(`[data-block="${block}"]`)
      .withTags(tags)
      .analyze();
    const found = violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
    expect(found, block).toEqual([]);
    expect(passes.length, `${block}: something was checked`).toBeGreaterThan(0);
  }
}

for (const theme of ['dark', 'light'] as const)
  test(`every block is accessible (${theme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/en/fixtures/?theme=${theme}`);
    await expectAccessible(page);
  });

test('forced colours: every block is accessible and keeps its edges', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.goto('/en/fixtures/');
  await expectAccessible(page);
  // Backgrounds are gone, so a border has to show where each of these ends.
  for (const selector of ['.btn-primary', '.btn-secondary', '.ctl', '.chip', '.chip-beta', 'kbd'])
    expect(await edge(page, selector), selector).toBe(true);
  for (const selector of ['.rows', '.table-box', '.sha'])
    expect(await edge(page, selector), selector).toBe(true);
  // An icon has the colour of its text, which the visitor's theme chose.
  for (const icon of await page.locator(':is(.chip, .row) > .ic').all())
    expect(
      await icon.evaluate(
        (node) =>
          getComputedStyle(node).color === getComputedStyle(node.parentElement ?? node).color,
      ),
    ).toBe(true);
  await expect(page.locator('.pick [aria-pressed="true"]').first()).toHaveCSS(
    'outline-style',
    'solid',
  );
});

/** True when the border of the first match is drawn in another colour than the page behind it. */
function edge(page: Page, selector: string) {
  return page
    .locator(selector)
    .first()
    .evaluate((node) => {
      const style = getComputedStyle(node);
      const page = getComputedStyle(document.body).backgroundColor;
      return (
        style.borderTopStyle === 'solid' &&
        parseFloat(style.borderTopWidth) >= 1 &&
        !/^rgba\(.*, 0\)$/.test(style.borderTopColor) &&
        style.borderTopColor !== page
      );
    });
}

for (const locale of ['en', 'pl'] as const)
  test(`/${locale}/fixtures/ fits at 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/fixtures/`);
    for (const summary of await page.locator('summary').all()) await summary.click();
    const overflow = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return {
        page: document.documentElement.scrollWidth - width,
        // The table may be wider than the screen, inside its own box.
        nodes: [...document.querySelectorAll('[data-block] *')]
          .filter((node) => !node.closest('table') && !node.closest('.sr'))
          .filter((node) => node.getBoundingClientRect().right > width + 0.5)
          .map((node) => `${node.tagName} ${node.className}`),
      };
    });
    expect(overflow).toEqual({ page: 0, nodes: [] });

    // The table scrolls in its box, by keyboard too, and its first column stays.
    const box = page.locator('.table-box');
    const first = box.locator('tbody th').first();
    const before = await first.boundingBox();
    await box.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => box.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
    expect((await first.boundingBox())?.x).toBeCloseTo(before?.x ?? -1, 0);
  });

test('the focus ring of every block control is visible', async ({ page }) => {
  await page.goto('/en/fixtures/');
  const controls = page.locator('[data-block] :is(a, button, summary, [tabindex])');
  const count = await controls.count();
  expect(count).toBeGreaterThan(8);
  await page.locator('[data-block] a').first().focus();
  for (let i = 1; i < count; i++) {
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement ?? document.body);
      return `${style.outlineStyle} ${style.outlineWidth}`;
    });
    expect(ring).toBe('solid 2px');
  }
});

const opacities = (page: Page) =>
  page.$$eval(REVEALED, (nodes) => nodes.map((node) => Number(getComputedStyle(node).opacity)));

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 200) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(30);
  }
  return height;
}

const layoutShift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) =>
          resolve(
            list
              .getEntries()
              .reduce((sum, e) => sum + (e as unknown as { value: number }).value, 0),
          ),
        ).observe({ type: 'layout-shift', buffered: true });
        // No entry at all means that nothing has shifted.
        setTimeout(() => resolve(0), 500);
      }),
  );

/** Nothing shifts while the page loads, scrolls and plays, and every block ends fully visible. */
async function expectReveal(page: Page) {
  expect(Math.min(...(await opacities(page)))).toBe(0);
  const height = await scrollThrough(page);
  await expect.poll(() => opacities(page)).toEqual((await opacities(page)).map(() => 1));
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  expect(await layoutShift(page)).toBe(0);
}

test('the reveal hides blocks below the screen, shows them all and shifts nothing', async ({
  page,
}) => {
  await page.goto('/en/fixtures/');
  await expectReveal(page);
});

test('the reveal fallback does the same without scroll timelines', async ({ page }) => {
  // Takes the feature away from the stylesheet and from `CSS.supports`.
  await page.route('**/*.css', async (route) => {
    const response = await route.fetch();
    const css = (await response.text()).replaceAll(
      'animation-timeline:view()',
      'no-timeline:view()',
    );
    await route.fulfill({ response, body: css });
  });
  await page.addInitScript(() => {
    CSS.supports = () => false;
  });
  await page.goto('/en/fixtures/');
  await expect(page.locator('[data-wait]').first()).toBeAttached();
  await expectReveal(page);
  await expect(page.locator('[data-wait]')).toHaveCount(0);
});

const typed = (page: Page) => page.getByTestId('typed').locator('.c.h');

for (const setting of ['reduced motion', 'a stored pause'] as const)
  test(`${setting}: every block is in its final state at once`, async ({ page }) => {
    if (setting === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    else await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
    await page.goto('/en/fixtures/');
    expect(new Set(await opacities(page))).toEqual(new Set([1]));
    await page.getByTestId('typed').scrollIntoViewIfNeeded();
    // Longer than load, idle and the first beat need.
    await page.waitForTimeout(2000);
    await expect(typed(page)).toHaveCount(0);
    await expect(page.locator('[data-wait]')).toHaveCount(0);
  });

test('a demo starts in view, and Pause jumps to its final state', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await page.getByTestId('typed').scrollIntoViewIfNeeded();
  await expect(typed(page)).not.toHaveCount(0);
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.motion-btn')?.click());
  expect(await typed(page).count()).toBe(0);
  expect(new Set(await opacities(page))).toEqual(new Set([1]));
});
