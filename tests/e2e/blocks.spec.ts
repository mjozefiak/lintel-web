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
  for (const summary of await page.locator('[data-block] summary').all()) await summary.click();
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

for (const locale of ['en', 'pl'] as const)
  for (const theme of ['dark', 'light'] as const)
    test(`/${locale}/: every block is accessible (${theme})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/${locale}/fixtures/?theme=${theme}`);
      await expectAccessible(page);
    });

test('the Polish test page is in Polish, names included', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pl/fixtures/');
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Pobierz na Maca Beta' })).toHaveCount(0);
  const downloads = main.getByRole('link', { name: 'Pobierz na Maca', exact: true });
  await expect(downloads).toHaveCount(2);
  await expect(downloads.first()).toBeVisible();
  for (const name of ['Wstrzymaj', 'Odtwórz ponownie'])
    await expect(main.getByRole('button', { name, exact: true })).toBeVisible();
  for (const name of ['Przyciski', 'Plakietki', 'Ikony', 'Pisany tekst', 'Tabela', 'Wydanie'])
    await expect(main.getByRole('region', { name, exact: true })).toBeAttached();
  await expect(main.getByRole('table', { name: 'Co może opuścić Maca i kiedy' })).toBeVisible();
  await expect(main.locator('summary').first()).toHaveText('Czy Lintel jest darmowy?');
  await expect(main.locator('.chip').first()).toHaveText('Mikrofon i dźwięk rozmowy');
  await expect(main.locator('.release')).toContainText('Wersja 0.3.0 · 14 stycznia 2027');
  expect(await main.innerText()).not.toContain('Beta');
  expect(await main.innerText()).not.toMatch(
    /\b(the|and|with|Download|Version|Test page|Questions|Compare|Approve)\b/i,
  );
});

test('forced colours: every block is accessible and keeps its edges', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.goto('/en/fixtures/');
  await expectAccessible(page);
  // Backgrounds are gone, so a border has to show where each of these ends.
  for (const selector of ['.btn-primary', '.btn-secondary', '.ctl', '.chip', 'kbd'])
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
    for (const summary of await page.locator('[data-block] summary').all()) await summary.click();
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

// v7 takes the hint of a linked row away on a phone, from the screen and from assistive technology.
test('a linked row shows its hint on wide screens only, a plain row always', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/fixtures/');
  const rows = page.locator('[data-block="rows"]');
  const link = rows.locator('a.row').first();
  const title = await link.locator('.row-title').innerText();
  for (const width of [1280, 640, 639, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const wide = width >= 640;
    await expect(link.locator('.row-hint'), `${width} px`).toBeVisible({ visible: wide });
    await expect(link, `${width} px`).toHaveAccessibleName(wide ? `${title} Meeting notes` : title);
    await expect(rows.locator('div.row .row-hint'), `${width} px`).toBeVisible();
  }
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

/** How many blocks of the reveal are not at their final place. */
const displaced = (page: Page, selector = REVEALED) =>
  page.$$eval(
    selector,
    (nodes) =>
      nodes.filter((node) => {
        const { transform } = getComputedStyle(node);
        if (transform === 'none') return false;
        const { a, b, c, d, e, f } = new DOMMatrix(transform);
        return [a - 1, b, c, d - 1, e, f].some((off) => Math.abs(off) > 0.01);
      }).length,
  );

/** Below 1 for an element whose text is faded by itself or by something around it. */
const faded = (page: Page, selector: string) =>
  page.$$eval(`${selector}, ${selector} *`, (nodes) =>
    nodes
      .filter((node) => {
        for (let at: Element | null = node; at; at = at.parentElement)
          if (getComputedStyle(at).opacity !== '1') return true;
        return false;
      })
      .map((node) => `${node.tagName} ${node.className}`),
  );

/**
 * Scrolls until this share of the block has come in from below, and stays there. The place is taken from
 * the layout, as the scroll timeline takes it, so the offset of the reveal does not count. The timeline
 * measures against the scrollport, which is the window less its `scroll-padding` (the strip that the
 * back-to-top button of the footer keeps clear, step 1.4), so the bottom edge is that of the scrollport.
 */
async function scrollIn(page: Page, selector: string, share: number) {
  await page.locator(selector).evaluate((node, share) => {
    let top = 0;
    for (let at = node as HTMLElement | null; at; at = at.offsetParent as HTMLElement | null)
      top += at.offsetTop;
    const height = (node as HTMLElement).offsetHeight;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0;
    window.scrollTo({ top: top - (innerHeight - padding) + height * share, behavior: 'instant' });
  }, share);
  // Two frames, so the scroll timeline has followed.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

/** Takes scroll timelines away from the stylesheet and from `CSS.supports`. */
async function withoutScrollTimelines(page: Page) {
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
}

const opacity = (page: Page, selector: string) =>
  page.locator(selector).evaluate((node) => Number(getComputedStyle(node).opacity));

// As in v7 the block fades in as it moves. The owner accepts the low contrast on the way (2026-12-13).
test('a block fades in as it comes into view, and ends opaque at its place', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto('/en/fixtures/');
  const count = await page.locator(REVEALED).count();
  expect(count).toBeGreaterThan(3);
  await page.$$eval(REVEALED, (nodes) =>
    nodes.forEach((node, i) => node.setAttribute('data-probe', String(i))),
  );
  for (let i = 0; i < count; i++) {
    const block = `[data-probe="${i}"]`;
    await scrollIn(page, block, 0);
    expect(await opacity(page, block), `${block} before it comes in`).toBeLessThan(0.05);
    await scrollIn(page, block, 0.5);
    expect(await opacity(page, block), `${block} half-way`).toBeGreaterThan(0.3);
    expect(await opacity(page, block), `${block} half-way`).toBeLessThan(0.7);
    expect(await displaced(page, block), `${block} is on its way`).toBe(1);
    await scrollIn(page, block, 1.02);
    expect(await opacity(page, block), `${block} in view`).toBe(1);
    expect(await displaced(page, block), `${block} in view`).toBe(0);
  }
});

for (const path of ['scroll timelines', 'the fallback'] as const)
  test(`${path}: keyboard focus completes a block at once, and it stays`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 600 });
    if (path === 'the fallback') await withoutScrollTimelines(page);
    await page.goto('/en/fixtures/');
    // The rows with links; the link before them is in the block of buttons.
    const block = '[data-block="rows"] .rv-s';
    if (path === 'scroll timelines') await scrollIn(page, block, 0.5);
    else await expect(page.locator(block)).toHaveAttribute('data-wait', '');
    expect(await displaced(page, block)).toBe(1);
    expect(await faded(page, block)).not.toEqual([]);
    await page.locator('[data-block="buttons"] .more').evaluate((node) => {
      (node as HTMLElement).focus({ preventScroll: true });
    });
    const link = page.locator(`${block} a`).first();
    if (path === 'scroll timelines') {
      const scrolled = await page.evaluate(() => scrollY);
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => scrollY), 'focus did it, not a scroll').toBe(scrolled);
    } else await link.evaluate((node) => (node as HTMLElement).focus({ preventScroll: true }));
    await expect(link).toBeFocused();
    expect(await displaced(page, block)).toBe(0);
    expect(await faded(page, block)).toEqual([]);
    await link.evaluate((node) => (node as HTMLElement).blur());
    expect(await displaced(page, block)).toBe(0);
  });

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 200) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(30);
  }
  return height;
}

// The stylesheet alone does it before React has started.
test('keyboard focus completes a block without any script file', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/en/fixtures/');
  const block = '[data-block="rows"] .rv-s';
  await scrollIn(page, block, 0.5);
  expect(await displaced(page, block)).toBe(1);
  expect(await faded(page, block)).not.toEqual([]);
  await page
    .locator(`${block} a`)
    .first()
    .evaluate((node) => {
      (node as HTMLElement).focus({ preventScroll: true });
    });
  expect(await displaced(page, block)).toBe(0);
  expect(await faded(page, block)).toEqual([]);
});

/** Collects every layout shift from the first frame of the next page on. */
const watchShifts = (page: Page) =>
  page.addInitScript(() => {
    const shifts = window as unknown as { shifted: number };
    shifts.shifted = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        shifts.shifted += (entry as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
const shifted = (page: Page) =>
  page.evaluate(() => (window as unknown as { shifted: number }).shifted);

/**
 * Nothing shifts while the page loads, hydrates, plays its demo to the end and scrolls, and every block
 * ends at its place, fully opaque.
 */
async function expectReveal(page: Page) {
  expect(await displaced(page)).toBeGreaterThan(0);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const demo = page.getByTestId('typed');
  await demo.evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(typed(page)).not.toHaveCount(0);
  await expect(typed(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(demo).toBeInViewport({ ratio: 1 });
  // A shift is reported with the frame after it.
  await page.waitForTimeout(200);
  await scrollThrough(page);
  await expect.poll(() => displaced(page)).toBe(0);
  await expect.poll(() => faded(page, REVEALED)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  expect(await shifted(page)).toBe(0);
}

test('the reveal and the demo end at their final state and shift nothing', async ({ page }) => {
  await watchShifts(page);
  await page.goto('/en/fixtures/');
  await expectReveal(page);
});

test('the reveal fallback does the same without scroll timelines', async ({ page }) => {
  await watchShifts(page);
  await withoutScrollTimelines(page);
  await page.goto('/en/fixtures/');
  await expect(page.locator('[data-wait]').first()).toBeAttached();
  await expectReveal(page);
  await expect(page.locator('[data-wait]')).toHaveCount(0);
  // Without a timeline the fade is a transition.
  await expect(page.locator(REVEALED).last()).toHaveCSS(
    'transition-property',
    'opacity, transform',
  );
});

const typed = (page: Page) => page.getByTestId('typed').locator('.c.h');

for (const setting of ['reduced motion', 'a stored pause'] as const)
  test(`${setting}: every block is in its final state at once`, async ({ page }) => {
    if (setting === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
    else await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
    await page.goto('/en/fixtures/');
    expect(await displaced(page)).toBe(0);
    expect(await faded(page, REVEALED)).toEqual([]);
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
  // With a script, because a real click would scroll the demo out of view first.
  await page.evaluate(() =>
    document.querySelector<HTMLButtonElement>('[aria-label="Motion"] button:last-child')?.click(),
  );
  expect(await typed(page).count()).toBe(0);
  expect(await displaced(page)).toBe(0);
});

/** The page stands still: no block aside, nothing animating, and the demo never hides a letter. */
async function expectStill(page: Page) {
  expect(await displaced(page)).toBe(0);
  expect(await faded(page, REVEALED)).toEqual([]);
  await expect(page.locator('[data-wait]')).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
}

// Forced colours on their own: the visitor has not asked for less motion.
for (const path of ['scroll timelines', 'the fallback'] as const)
  test(`forced colours alone, ${path}: no reveal, no blinking, no typing`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'no-preference' });
    if (path === 'the fallback') await withoutScrollTimelines(page);
    await page.addInitScript(() => {
      new MutationObserver((records) => {
        for (const { target } of records)
          if ((target as Element).matches('.c.h')) document.documentElement.dataset.typed = '';
      }).observe(document, { subtree: true, attributeFilter: ['class'] });
    });
    await page.goto('/en/fixtures/');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
    await expectStill(page);
    await page.getByTestId('typed').scrollIntoViewIfNeeded();
    // Longer than load, idle and the first beat need.
    await page.waitForTimeout(2000);
    await expectStill(page);
    await expect(page.locator('html')).not.toHaveAttribute('data-typed');
  });

// The fallback does not watch the setting, so the stylesheet has to show what it has hidden.
test('forced colours turned on later show the blocks the fallback has hidden', async ({ page }) => {
  await withoutScrollTimelines(page);
  await page.goto('/en/fixtures/');
  await expect(page.locator('[data-wait]').first()).toBeAttached();
  expect(await faded(page, '[data-wait]')).not.toEqual([]);
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await faded(page, REVEALED)).toEqual([]);
  expect(await displaced(page)).toBe(0);
});

test('forced colours turned on while the demo types jump to the final state', async ({ page }) => {
  await page.goto('/en/fixtures/');
  await page.getByTestId('typed').scrollIntoViewIfNeeded();
  await expect(typed(page)).not.toHaveCount(0);
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(typed(page)).toHaveCount(0, { timeout: 500 });
  await expectStill(page);
});
