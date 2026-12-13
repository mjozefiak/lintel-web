import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { footer as columns, shellText } from '../../content/nav';
import { publishedPages } from '../../content/pages';
import { navItem, visibleFooter } from '../../lib/nav';
import { pathFor } from '../../lib/seo';

// The footer and the corner button (spec step 1.4) on the test pages, which show every column. What is
// hidden while its page is not published is in tests/unit/footer.test.ts.
const locales = ['en', 'pl'] as const;
type Locale = (typeof locales)[number];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const published = (locale: Locale) => publishedPages.map(({ id }) => pathFor(locale, id));

const footer = (page: Page) => page.locator('footer');
const corner = (page: Page) => page.locator('.corner');
const cornerButton = (page: Page) => corner(page).locator('a');
const pick = (page: Page, name: string) => footer(page).getByRole('group', { name });
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const scrollTo = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
const bottom = 1e6;

async function open(page: Page, path = '/en/fixtures/') {
  await page.goto(path);
  // The controls and the corner work once React runs; the links need nothing.
  await page.waitForLoadState('networkidle');
}

async function violations(page: Page) {
  const { violations, passes } = await new AxeBuilder({ page })
    .include('footer')
    .withTags(tags)
    .analyze();
  expect(passes.length).toBeGreaterThan(0);
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** How far the page is wider than the screen, and what sticks out of it in the footer. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return {
      page: document.documentElement.scrollWidth - width,
      nodes: [...document.querySelectorAll('footer *')]
        .filter((node) => !node.closest('.sr') && node.checkVisibility())
        .filter((node) => {
          const { left, right } = node.getBoundingClientRect();
          return left < -0.5 || right > width + 0.5;
        })
        .map((node) => `${node.tagName} ${node.className}`),
    };
  });

/** What the corner covers of the element with the focus: nothing, or its name. */
const covered = (page: Page) =>
  page.evaluate(async () => {
    // The corner steps aside in the next frame, and fades.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const corner = document.querySelector('.corner');
    const focused = document.activeElement;
    if (!corner || !focused || focused === document.body || corner.contains(focused)) return null;
    if (corner.hasAttribute('data-away') || !corner.checkVisibility({ visibilityProperty: true }))
      return null;
    const a = focused.getBoundingClientRect();
    const b = corner.getBoundingClientRect();
    const apart = a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
    return apart ? null : `${focused.tagName} ${focused.textContent?.slice(0, 40)}`;
  });

for (const locale of locales) {
  test(`/${locale}/: every published page is linked, and every link leads to a file`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    for (const address of published(locale))
      await expect(footer(page).locator(`a[href="${address}"]`)).toBeVisible();
    const shown = visibleFooter().flatMap(({ items }) => items);
    expect(shown.length).toBeGreaterThan(0);
    for (const address of [...published(locale), ...shown.map((id) => navItem(locale, id).href)])
      expect((await request.get(address)).status(), address).toBe(200);
  });

  for (const theme of ['dark', 'light'] as const)
    test(`/${locale}/ (${theme}): the footer is accessible and has both credit lines`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await open(page, `/${locale}/fixtures/?theme=${theme}`);
      expect(await violations(page)).toEqual([]);
      await expect(footer(page).getByText(shellText.credLlama[locale])).toBeVisible();
      await expect(footer(page).getByText(shellText.credMarks[locale])).toBeVisible();
      await expect(footer(page).getByRole('heading', { level: 2 })).toHaveText(
        columns.map(({ title }) => title[locale]),
      );
      await expect(
        footer(page).getByRole('navigation', { name: shellText.footNav[locale] }),
      ).toBeVisible();
    });

  for (const javaScriptEnabled of [true, false])
    test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
      test.use({ javaScriptEnabled, viewport: { width: 320, height: 640 } });

      test(`/${locale}/ at 320 px: the footer fits and its links work`, async ({ page }) => {
        await page.goto(`/${locale}/fixtures/`);
        expect(await overflow(page)).toEqual({ page: 0, nodes: [] });
        await expect(footer(page).getByText(shellText.credMarks[locale])).toBeVisible();
        await footer(page)
          .locator(`a[href="${pathFor(locale, 'legal')}"]`)
          .click();
        await expect(page).toHaveURL(new RegExp(`${pathFor(locale, 'legal')}$`));
      });
    });

  test(`/${locale}/: both controls work from the keyboard and keep their width`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, `/${locale}/fixtures/`);
    const html = page.locator('html');
    const { motion, mOn, mPaused, theme, tSys, tLight, tDark } = shellText;
    const width = async (name: string) => (await pick(page, name).boundingBox())?.width;
    const before = [await width(motion[locale]), await width(theme[locale])];
    const button = (group: string, name: string) =>
      pick(page, group).getByRole('button', { name, exact: true });

    await button(motion[locale], mPaused[locale]).press('Enter');
    await expect(html).toHaveAttribute('data-motion', 'paused');
    await button(motion[locale], mOn[locale]).press('Space');
    await expect(html).toHaveAttribute('data-motion', 'on');
    await button(motion[locale], mPaused[locale]).press('Enter');
    for (const [name, value] of [
      [tLight, 'light'],
      [tDark, 'dark'],
    ] as const) {
      await button(theme[locale], name[locale]).press('Enter');
      await expect(html).toHaveAttribute('data-theme', value);
      await expect(button(theme[locale], name[locale])).toHaveAttribute('aria-pressed', 'true');
      // The pressed button is bolder; nothing next to it may move.
      expect([await width(motion[locale]), await width(theme[locale])]).toEqual(before);
    }
    await button(theme[locale], tSys[locale]).press('Enter');
    await expect(html).not.toHaveAttribute('data-theme');
    expect(await overflow(page)).toEqual({ page: 0, nodes: [] });
  });
}

for (const name of ['the corner button', 'the link of the last row'])
  test(`${name} leads to the top and gives the focus to the logo`, async ({ page }) => {
    await open(page);
    const link =
      name === 'the corner button'
        ? cornerButton(page)
        : footer(page).locator('.foot-end').getByRole('link', { name: 'Back to top' });
    await expect(link).toHaveAccessibleName('Back to top');
    for (const motion of ['on', 'paused']) {
      if (motion === 'paused')
        await pick(page, 'Motion').getByRole('button', { name: 'Paused' }).click();
      await scrollTo(page, bottom);
      expect(await scrollY(page)).toBeGreaterThan(500);
      await link.press('Enter');
      // Without motion it is there at once.
      if (motion === 'paused') expect(await scrollY(page)).toBe(0);
      await expect.poll(() => scrollY(page)).toBe(0);
      await expect(page.locator('header .brand')).toBeFocused();
    }
  });

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the way back to the top works, and controls that need a script are left out', async ({
    page,
    browserName,
  }) => {
    await page.goto('/en/fixtures/');
    await scrollTo(page, bottom);
    await cornerButton(page).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    test.skip(browserName !== 'chromium', 'only Chromium reports the emulated setting to CSS');
    await expect(footer(page).locator('button:visible')).toHaveCount(0);
  });
});

for (const javaScriptEnabled of [true, false])
  for (const width of [320, 1280])
    test.describe(`${javaScriptEnabled ? 'with' : 'without'} JavaScript at ${width} px`, () => {
      test.use({ javaScriptEnabled, viewport: { width, height: 600 } });

      test('the corner never covers what Tab reaches', async ({ page, browserName }) => {
        test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default');
        await page.goto('/pl/fixtures/');
        if (javaScriptEnabled) await page.waitForLoadState('networkidle');
        const seen = new Set<string>();
        const focus = () =>
          page.evaluate(() => {
            const node = document.activeElement;
            if (!node || node === document.body) return null;
            const { x, y } = node.getBoundingClientRect();
            return `${node.tagName} ${node.textContent} ${Math.round(x)} ${Math.round(y + scrollY)}`;
          });
        for (let i = 0; i < 150; i++) {
          await page.keyboard.press('Tab');
          const now = await focus();
          if (now === null || (await cornerButton(page).evaluate((n) => n.matches(':focus'))))
            break;
          seen.add(now);
          expect(await covered(page)).toBeNull();
        }
        // The whole page, the 34 entries of the footer included, and the corner button comes last.
        expect(seen.size).toBeGreaterThan(45);
        await expect(cornerButton(page)).toBeFocused();
        await expect(corner(page)).toHaveCSS('opacity', '1');
      });
    });

test('the corner steps aside when the page is scrolled until it would cover the focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const row = page.locator('[data-block="rows"] a').first();
  await row.focus();
  // Puts the row right under the corner, as a wheel or a finger does.
  const under = async () => {
    await row.evaluate((node) => {
      const corner = document.querySelector('.corner')!.getBoundingClientRect();
      const { top } = node.getBoundingClientRect();
      window.scrollBy({ top: top - corner.top, behavior: 'instant' });
    });
  };
  await under();
  await expect(corner(page)).toHaveCSS('opacity', '0');
  // What it covered can be clicked.
  const hit = await corner(page).evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return !!document.elementFromPoint(left + width / 2, top + height / 2)?.closest('.corner');
  });
  expect(hit).toBe(false);
  // It is back once the row is clear of it or has lost the focus, and when it gets the focus itself.
  await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'instant' }));
  await expect(corner(page)).toHaveCSS('opacity', '1');
  await under();
  await expect(corner(page)).toHaveCSS('opacity', '0');
  await row.blur();
  await expect(corner(page)).toHaveCSS('opacity', '1');
  await row.focus();
  await under();
  await expect(corner(page)).toHaveCSS('opacity', '0');
  await cornerButton(page).focus();
  await expect(corner(page)).toHaveCSS('opacity', '1');
});

test('the end of the page is clear of the corner', async ({ page }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 600 });
    await open(page, '/pl/fixtures/');
    await scrollTo(page, bottom);
    const credits = await footer(page).locator('.foot-credits').boundingBox();
    const box = await corner(page).boundingBox();
    expect((credits?.y ?? 0) + (credits?.height ?? 0)).toBeLessThanOrEqual(box?.y ?? 0);
  }
});

test('the arrow makes room when somebody sits on the corner button', async ({ page }) => {
  await open(page);
  const center = async (selector: string) => {
    const box = await page.locator(selector).boundingBox();
    return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 };
  };
  const button = await center('.corner a');
  expect((await center('.corner .ic')).x).toBeCloseTo(button.x, 0);
  await page.evaluate(() =>
    document.querySelector('#corner-seat')?.append(document.createElement('i')),
  );
  await expect.poll(async () => (await center('.corner .ic')).x).toBeGreaterThan(button.x + 10);
  expect((await center('.corner .ic')).y).toBeLessThan(button.y - 10);
});

test('the corner is gone while the phone menu is open, and in print', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page);
  await expect(corner(page)).toBeVisible();
  await page.locator('.mnav > summary').click();
  await expect(corner(page)).toBeHidden();
  await page.locator('.mnav > summary').click();
  await page.emulateMedia({ media: 'print' });
  await expect(corner(page)).toBeHidden();
});

test('forced colours: the footer is accessible, and the corner button keeps its edge', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium emulates forced colours');
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await open(page);
  expect(await violations(page)).toEqual([]);
  const [edge, background] = await cornerButton(page).evaluate((node) => [
    getComputedStyle(node).borderTopColor,
    getComputedStyle(document.body).backgroundColor,
  ]);
  expect(edge).not.toBe(background);
  await expect(cornerButton(page)).toHaveCSS('border-top-style', 'solid');
});
