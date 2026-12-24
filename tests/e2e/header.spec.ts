import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { menu, shellText } from '../../content/nav';

// The header and its menus (spec step 1.3) on the test pages, which show the whole menu. What is hidden
// while its page is not published is in tests/unit/header.test.ts.
const locales = ['en', 'pl'] as const;
type Locale = (typeof locales)[number];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const [product, compare, resources] = menu;
const legal = { en: '/en/legal/', pl: '/pl/informacje-prawne/' };

const trigger = (page: Page, group = product, locale: Locale = 'en') =>
  page.locator('.dnav').getByRole('button', { name: group!.label[locale], exact: true });
const panel = (page: Page, group = product) => page.locator(`#menu-${group!.id}`);
const link = (scope: Locator, name: string) => scope.getByRole('link', { name });

async function violations(page: Page) {
  const { violations, passes } = await new AxeBuilder({ page })
    .include('header')
    .withTags(tags)
    .analyze();
  expect(passes.length).toBeGreaterThan(0);
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

/** How far the page is wider than the screen, and what sticks out of the header. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return {
      page: document.documentElement.scrollWidth - width,
      nodes: [...document.querySelectorAll('header *')]
        .filter((node) => !node.closest('.sr') && node.checkVisibility())
        .filter((node) => node.getBoundingClientRect().right > width + 0.5)
        .map((node) => `${node.tagName} ${node.className}`),
    };
  });
const fits = { page: 0, nodes: [] };

/** Everything outside the header that has shifted since the page loaded, also right after a click. */
const shifted = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return resolve([]);
        type Shift = { sources: { node: Node | null }[] };
        new PerformanceObserver((list) =>
          resolve(
            (list.getEntries() as unknown as Shift[])
              .flatMap(({ sources }) => sources.map(({ node }) => node))
              .filter((node) => !(node instanceof Element && node.closest('header')))
              .map((node) => node?.nodeName ?? 'removed'),
          ),
        ).observe({ type: 'layout-shift', buffered: true });
        // No entry at all means that nothing has shifted.
        setTimeout(() => resolve([]), 300);
      }),
  );

async function open(page: Page, path = '/en/fixtures/') {
  await page.goto(path);
  // The panels work once React runs; the phone menu needs nothing.
  await page.waitForLoadState('networkidle');
}

test.describe('the panels on a wide screen', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a click opens a panel, and a click on its button or outside closes it', async ({
    page,
  }) => {
    await open(page);
    await expect(panel(page)).toBeHidden();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await trigger(page).click();
    await expect(panel(page)).toBeVisible();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await trigger(page).click();
    await expect(panel(page)).toBeHidden();

    await trigger(page, compare).click();
    await expect(panel(page, compare)).toBeVisible();
    await trigger(page, resources).click();
    await expect(panel(page, compare)).toBeHidden();
    await expect(panel(page, resources)).toBeVisible();
    await page.mouse.click(640, 780);
    await expect(panel(page, resources)).toBeHidden();
    expect(await shifted(page)).toEqual([]);
  });

  test('Escape closes the panel and gives the focus back to its button', async ({ page }) => {
    await open(page);
    for (const start of ['button', 'link'] as const) {
      await trigger(page).focus();
      await page.keyboard.press('ArrowDown');
      await expect(link(panel(page), 'Meeting actions')).toBeFocused();
      if (start === 'button') await trigger(page).focus();
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeHidden();
      await expect(trigger(page)).toBeFocused();
    }
  });

  test('Enter and Space open it, and Tab goes into the panel and out of it', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari leaves links out of the Tab order by default');
    await open(page);
    await trigger(page).focus();
    await page.keyboard.press('Space');
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeHidden();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(link(panel(page), 'Meeting actions')).toBeFocused();
    await page.keyboard.press('End');
    await expect(link(panel(page), 'Changelog')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(trigger(page, compare)).toBeFocused();

    // Leaving the menu closes it.
    await trigger(page, resources).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page, resources)).toBeVisible();
    await page.locator('.tools a').first().focus();
    await expect(panel(page, resources)).toBeHidden();
  });

  test('arrow keys move along the bar, down the links and across the columns', async ({ page }) => {
    await open(page);
    const inProduct = (name: string) => link(panel(page), name);
    const direct = page.locator('.dnav > ul > li > a');
    await trigger(page).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(direct).toBeFocused();
    await page.keyboard.press('Home');
    await expect(trigger(page)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(inProduct('Changelog')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(inProduct('Meeting actions')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(inProduct('Meeting notes')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(inProduct('Integrations')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(inProduct('Meeting notes')).toBeFocused();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowUp');
    await expect(trigger(page)).toBeFocused();
    // With a panel open, the arrows switch panels.
    await page.keyboard.press('ArrowRight');
    await expect(trigger(page, compare)).toBeFocused();
    await expect(panel(page)).toBeHidden();
    await expect(panel(page, compare)).toBeVisible();
    // The row above the columns.
    await page.keyboard.press('ArrowDown');
    await expect(link(panel(page, compare), 'All comparisons')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(link(panel(page, compare), 'Best meeting notes apps')).toBeFocused();
    await trigger(page, compare).focus();
    await page.keyboard.press('End');
    await expect(direct).toBeFocused();
    await expect(panel(page, compare)).toBeHidden();
  });

  test('hover opens a panel after a moment and closes it later; Escape works without focus', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'no pointer that hovers');
    await open(page);
    await trigger(page).hover();
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await trigger(page, compare).hover();
    await expect(panel(page, compare)).toBeVisible();
    // The pointer can cross into the panel, and a click on the button keeps it open.
    await link(panel(page, compare), 'All comparisons').hover();
    await page.waitForTimeout(400);
    await expect(panel(page, compare)).toBeVisible();
    await page.mouse.move(640, 780);
    await expect(panel(page, compare)).toBeHidden();
    await trigger(page).hover();
    await expect(panel(page)).toBeVisible();
    await trigger(page).click();
    await page.mouse.move(640, 780);
    await page.waitForTimeout(400);
    await expect(panel(page)).toBeVisible();
    // The mouse moves on to another panel, and the click that follows does not close it.
    await trigger(page, compare).hover();
    await expect(panel(page, compare)).toBeVisible();
    await trigger(page, compare).click();
    await page.waitForTimeout(100);
    await expect(panel(page, compare)).toBeVisible();
    await trigger(page, compare).click();
    await expect(panel(page, compare)).toBeHidden();
    await trigger(page).click();
    // It never takes the focus away from a link in an open panel.
    await link(panel(page), 'Dictation').focus();
    await trigger(page, compare).hover();
    await page.waitForTimeout(400);
    await expect(link(panel(page), 'Dictation')).toBeFocused();
  });

  for (const locale of locales)
    for (const theme of ['dark', 'light'] as const)
      test(`/${locale}/ (${theme}): every panel is accessible and fits from 960 px on`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const width of [960, 1280]) {
          await page.setViewportSize({ width, height: 800 });
          await open(page, `/${locale}/fixtures/?theme=${theme}`);
          for (const group of menu) {
            await trigger(page, group, locale).click();
            await expect(panel(page, group)).toBeVisible();
            expect(await violations(page), group.id).toEqual([]);
            expect(await overflow(page), `${group.id} at ${width}`).toEqual(fits);
          }
        }
      });

  test('a panel scrolls when the window is low, and closes when it gets narrow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 300 });
    await open(page);
    await trigger(page, compare).focus();
    await page.keyboard.press('ArrowUp');
    await expect(link(panel(page, compare), 'Best follow-up apps')).toBeInViewport();
    await page.keyboard.press('Home');
    await expect(link(panel(page, compare), 'All comparisons')).toBeInViewport();
    await page.setViewportSize({ width: 800, height: 300 });
    await expect(page.locator('.dnav')).toBeHidden();
    // Closed by the script, not only hidden with the bar. It hears of the new width in the next frame, so
    // a window that gets wide again before that keeps its panel.
    await expect(panel(page, compare)).toHaveAttribute('hidden');
    await page.setViewportSize({ width: 1000, height: 300 });
    await expect(panel(page, compare)).toBeHidden();
  });

  test('forced colours: the open panel and its button keep their edges', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'only Chromium emulates forced colours');
    await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
    await open(page);
    await trigger(page).click();
    expect(await violations(page)).toEqual([]);
    await expect(panel(page)).toHaveCSS('border-bottom-style', 'solid');
    const icon = panel(page).locator('.mi-icon').first();
    expect(
      await icon.evaluate(
        (node) =>
          getComputedStyle(node).color === getComputedStyle(node.parentElement ?? node).color,
      ),
    ).toBe(true);
  });
});

const phoneMenu = (page: Page) => page.locator('.mnav');
const menuButton = (page: Page) => page.locator('.mnav > summary');
const phoneGroup = (page: Page, group = product, locale: Locale = 'en') =>
  phoneMenu(page).locator('details').filter({ hasText: group!.label[locale] }).first();

test.describe('the phone menu', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  for (const javaScriptEnabled of [true, false])
    test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
      test.use({ javaScriptEnabled });

      for (const locale of locales)
        test(`/${locale}/ at 320 px: opens, fits and leads to a page`, async ({ page }) => {
          await page.setViewportSize({ width: 320, height: 700 });
          await page.goto(`/${locale}/fixtures/`);
          expect(await overflow(page)).toEqual(fits);
          // The bar keeps its side margin too.
          const [bar, tools] = await Promise.all(
            ['.nav-bar', '.tools'].map((selector) => page.locator(selector).boundingBox()),
          );
          expect((tools?.x ?? 0) + (tools?.width ?? 0)).toBeLessThanOrEqual((bar?.width ?? 0) - 20);
          await expect(menuButton(page)).toHaveText(shellText.menuOpen[locale], {
            useInnerText: true,
          });
          await menuButton(page).click();
          await expect(menuButton(page)).toHaveText(shellText.menuClose[locale], {
            useInnerText: true,
          });
          for (const group of menu) {
            const details = phoneGroup(page, group, locale);
            await expect(details.locator('ul').first()).toBeHidden();
            await details.locator('summary').click();
            await expect(details.locator('ul').first()).toBeVisible();
          }
          expect(await overflow(page)).toEqual(fits);

          // Every row is tall enough for a finger.
          const heights = await phoneMenu(page)
            .locator('nav :is(a, button, summary):visible')
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
          expect(heights.length).toBeGreaterThan(30);
          expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);

          // The page behind is out of reach.
          await expect(page.locator('main')).toBeHidden();
          await phoneMenu(page).locator(`a[href="${legal[locale]}"]`).click();
          await expect(page).toHaveURL(new RegExp(`${legal[locale]}$`));
        });
    });

  test('Escape closes the menu and gives the focus back to its button', async ({ page }) => {
    await open(page);
    await menuButton(page).click();
    await phoneGroup(page).locator('summary').click();
    await link(phoneMenu(page), 'Dictation').focus();
    await page.keyboard.press('Escape');
    await expect(phoneMenu(page)).not.toHaveAttribute('open');
    await expect(menuButton(page)).toBeFocused();
    await expect(page.locator('main')).toBeVisible();
    expect(await shifted(page)).toEqual([]);
  });

  test('the page behind does not scroll, and the menu does', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
    // With the mouse itself: `locator.click()` scrolls the page in WebKit before it clicks.
    const press = async (target: Locator) => {
      const box = await target.boundingBox();
      await page.mouse.click((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
    };
    await press(menuButton(page));
    await expect(page.locator('html')).toHaveCSS('overflow-y', 'hidden');
    await press(phoneGroup(page, compare).locator('summary'));
    const list = phoneMenu(page).locator('nav');
    await expect(list.locator('a, button').last()).not.toBeInViewport();
    await list.evaluate((node) => node.scrollTo({ top: node.scrollHeight, behavior: 'instant' }));
    await expect(list.locator('a, button').last()).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
  });

  test('it closes when a link in it is followed and when the window gets wide', async ({
    page,
  }) => {
    await open(page);
    await menuButton(page).click();
    // Keeps this page, as a link to a section of it does.
    await page.evaluate(() =>
      document.addEventListener('click', (event) => event.preventDefault()),
    );
    await phoneMenu(page).getByRole('link', { name: 'Privacy' }).last().click();
    await expect(phoneMenu(page)).not.toHaveAttribute('open');
    await page.reload();
    await page.waitForLoadState('networkidle');
    await menuButton(page).click();
    await page.setViewportSize({ width: 1280, height: 800 });
    // Before the window gets narrow again: a page that never saw it wide has nothing to close.
    await expect(phoneMenu(page)).not.toHaveAttribute('open');
    await expect(page.locator('main')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(phoneMenu(page)).not.toHaveAttribute('open');
  });

  for (const locale of locales)
    for (const theme of ['dark', 'light'] as const)
      test(`/${locale}/ (${theme}): the open menu is accessible`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, `/${locale}/fixtures/?theme=${theme}`);
        await menuButton(page).click();
        for (const group of menu) await phoneGroup(page, group, locale).locator('summary').click();
        expect(await violations(page)).toEqual([]);
      });
});

for (const locale of locales)
  test(`the language link of /${locale}/ leads to the same page in the other language`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/${locale}/fixtures/`);
    const language = page.locator('.tools > .lang');
    await expect(language).toHaveAccessibleName(
      new RegExp(`^EN PL ?${shellText.langHint[locale]}$`),
    );
    await language.click();
    const other = locale === 'en' ? 'pl' : 'en';
    await expect(page).toHaveURL(new RegExp(`${legal[other]}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', other);
  });

test.describe('without JavaScript on a wide screen', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });

  test('the phone menu takes the place of the panels, which need a script', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'only Chromium reports the emulated setting to CSS');
    await page.goto('/en/fixtures/');
    await expect(page.locator('.dnav')).toBeHidden();
    await expect(page.locator('.theme-btn:visible')).toHaveCount(0);
    await menuButton(page).click();
    await phoneGroup(page, resources).locator('summary').click();
    await phoneMenu(page).locator(`a[href="${legal.en}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${legal.en}$`));
  });
});

test('the header stays in place, whatever has the focus, and never covers the target of the skip link', async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  expect((await page.locator('header').boundingBox())?.y).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  // Focus in the bar, which is always in view, does not move the page.
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  for (const control of await page.locator('header :is(a, button, summary):visible').all()) {
    await control.focus();
    expect(await page.evaluate(() => window.scrollY)).toBe(600);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const skip = page.locator('a[href="#main"]');
  await skip.focus();
  await expect(skip).toBeInViewport();
  await skip.press('Enter');
  const bar = await page.locator('header').boundingBox();
  const main = await page.locator('main').boundingBox();
  expect(main?.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
});

// Owner decision 2026-12-19: "Beta" appears nowhere in the v7 look, on the download button, the release
// line or in the header. With it gone the word "Lintel" has room next to the logo on the narrowest phones.
for (const locale of locales) {
  test(`/${locale}/fixtures/: no Beta label on the download buttons or the release line`, async ({
    page,
  }) => {
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/fixtures/`);
      // The bar and the phone menu, which is in the page whether it is open or not.
      await expect(page.locator('.chip-beta')).toHaveCount(0);
      const downloads = page.locator('header a.btn');
      expect(await downloads.count(), `${width}px`).toBe(2);
      for (const block of ['buttons', 'release'])
        expect(
          await page.locator(`[data-block="${block}"]`).innerText(),
          `${width}px ${block}`,
        ).not.toContain('Beta');
      await expect(page.locator('[data-block="release"] .release')).toContainText('0.3.0');
    }
  });

  test(`/${locale}/fixtures/: the word next to the logo stays from 320 to 1440px, and the bar fits`, async ({
    page,
  }) => {
    for (const width of [320, 360, 389, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/fixtures/`);
      const found = await page.evaluate(() => {
        const box = (selector: string) => {
          const node = document.querySelector(selector);
          return node && node.checkVisibility() ? node.getBoundingClientRect() : null;
        };
        const root = document.documentElement;
        return {
          sideways: root.scrollWidth - root.clientWidth,
          width: root.clientWidth,
          name: box('.nav .brand-name'),
          brand: box('.nav .brand'),
          download: box('.nav .tools a.btn'),
          menu: box('.nav .mnav > summary'),
        };
      });
      const where = `${width}px`;
      expect(found.sideways, where).toBeLessThanOrEqual(0);
      expect(found.name, `${where}: the word is shown`).not.toBeNull();
      expect(found.name!.right, `${where}: the word is inside the link`).toBeLessThanOrEqual(
        found.brand!.right + 0.5,
      );
      expect(found.download, `${where}: download button`).not.toBeNull();
      // From the logo to the right edge nothing overlaps and nothing sticks out.
      expect(found.brand!.right, `${where}: logo before the button`).toBeLessThanOrEqual(
        found.download!.left,
      );
      if (found.menu)
        expect(found.download!.right, `${where}: button before the menu`).toBeLessThanOrEqual(
          found.menu.left + 0.5,
        );
      expect(
        (found.menu ?? found.download!).right,
        `${where}: inside the screen`,
      ).toBeLessThanOrEqual(found.width);
    }
  });
}
