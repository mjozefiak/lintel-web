import { expect, test, type Page } from '@playwright/test';
import { getFact } from '../../content/facts';
import { launcher as en } from '../../content/en/launcher';
import { launcher as pl } from '../../content/pl/launcher';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, testFeaturePage, servedHtml } from '../support/feature-page';

const text = { en, pl };
const demo = (page: Page) => page.locator('[data-demo="launcher"]');
const button = (page: Page, name: string) => demo(page).getByRole('button', { name });
/** How many characters of the query are hidden. */
const hidden = (page: Page) => demo(page).locator('.launch-query .c.h').count();
const selected = (page: Page) =>
  demo(page)
    .locator('.launch-row')
    .evaluateAll((rows) => rows.findIndex((row) => row.hasAttribute('data-selected')));
const expectFinal = async (page: Page) => {
  await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 15_000 });
  expect(await hidden(page)).toBe(0);
  expect(await selected(page)).toBe(0);
  await expect(demo(page).locator('[data-pressed]')).toHaveCount(0);
};
/** The panel without its buttons, as it stands now. */
const panelOf = (page: Page) =>
  demo(page)
    .locator('.launch-panel')
    .evaluate((node) => node.outerHTML.replaceAll('class="c h"', 'class="c"'));
/** The same panel in the HTML that the server sends, read apart from the page, which may be playing. */
const servedPanel = (page: Page, path: string) =>
  servedHtml(page, path, '[data-demo="launcher"] .launch-panel');

/** Presses Motion on or Paused in the footer without scrolling, so the demo stays out of view. */
const pressMotion = (page: Page, which: 'on' | 'paused') =>
  page.evaluate((value) => {
    const group = document.querySelector('footer .foot-tools [role="group"]');
    const buttons = group?.querySelectorAll('button') ?? [];
    (value === 'on' ? buttons[0] : buttons[1])?.click();
  }, which);

/**
 * Loads the page with the demo ready just above the screen: it is registered and waits to be seen, so
 * its story has not started and the demo stands in the final state of the server.
 */
const loadWaiting = async (page: Page, path: string) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.querySelector('[data-demo="launcher"]');
      if (box) window.scrollTo(0, window.scrollY + box.getBoundingClientRect().bottom + 100);
    });
  });
  await page.goto(path);
  await expect(page.locator('[data-island="launcher"]')).toHaveAttribute('data-ready', 'true');
  // Two idle moments: the effects of the mounted demo have run, and Boot has given the demo its turn.
  await page.evaluate(async () => {
    const idle = () =>
      new Promise<void>((resolve) =>
        window.requestIdleCallback
          ? window.requestIdleCallback(() => resolve())
          : window.setTimeout(resolve, 250),
      );
    await idle();
    await idle();
  });
  await expectFinal(page);
};

testFeaturePage('launcher');

for (const locale of locales) {
  const path = pathFor(locale, 'launcher');
  const copy = text[locale].demo;

  test.describe(`the demo on ${path}`, () => {
    test('plays once by itself, ends in the state of the server and can be replayed', async ({
      page,
    }) => {
      await page.goto(path);
      const served = await servedPanel(page, path);
      await expect(demo(page)).toHaveAttribute('data-phase', 'type', { timeout: 15_000 });
      await expect(demo(page).locator('.launch-results')).toBeHidden();
      // The Return sign of the selected row goes with the results.
      await expect(demo(page).locator('.launch-row[data-selected] .launch-enter')).toBeHidden();
      await expect(demo(page)).toHaveAttribute('data-phase', 'walk');
      await expect(demo(page).locator('.launch-results')).toBeVisible();
      await expect.poll(() => selected(page), { timeout: 10_000 }).toBe(1);
      await expectFinal(page);
      expect(await panelOf(page)).toBe(served);
      await button(page, copy.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'type');
    });

    test('Skip goes to the end at once and the focus stays on the button', async ({ page }) => {
      await page.goto(path);
      const skip = button(page, copy.skip);
      await skip.focus({ timeout: 15_000 });
      await page.keyboard.press('Enter');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expectFinal(page);
      await expect(button(page, copy.replay)).toBeFocused();
      // and nothing goes on in the background
      await page.waitForTimeout(800);
      await expectFinal(page);
    });

    test('shows only the shortcuts and the results that the app has', async ({ page }) => {
      await page.goto(path);
      const panel = demo(page).locator('.launch-panel');
      await expect(panel.locator('kbd')).toHaveText(['↩', '↓']);
      await expect(panel.locator('.launch-group')).toHaveText([copy.groupFiles]);
      await expect(panel.locator('.launch-name')).toHaveText([copy.row1Name, copy.row2Name]);
      expect(await panel.innerText()).not.toMatch(/⌘|⌥|⌃|@/);
    });

    test('says that file search is an add-on, turned on in Settings', async ({ page }) => {
      await page.goto(path);
      await expect(
        page.locator('.steps').getByText(text[locale].steps[0].text, { exact: true }),
      ).toBeVisible();
    });

    test('shows the three measured numbers of the facts, with the date of their source', async ({
      page,
    }) => {
      await page.goto(path);
      const facts = page.locator('.launch-facts');
      const numbers = ['panel-open', 'file-search', 'memory'].map((id) => {
        const fact = getFact(id);
        return `${fact.value} ${fact.unit}`;
      });
      await expect(facts.locator('b')).toHaveText(numbers);
      const day = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(new Date(getFact('panel-open').measuredOn));
      await expect(facts.locator('.launch-measured')).toHaveText(
        copy.facts.measured.replace('{date}', day),
      );
      await expect(facts).toContainText(copy.facts.title);
    });

    test('has one size in every state and at every width, and cuts no text', async ({
      page,
      browserName,
    }) => {
      const size = (font = '') =>
        // Found and measured in one step: the island swaps the node when its script has loaded.
        page.evaluate((family) => {
          const panel = document.querySelector<HTMLElement>(
            '[data-demo="launcher"] .launch-panel',
          )!;
          panel.style.fontFamily = family;
          const { width, height } = panel.getBoundingClientRect();
          const cut = [
            ...panel.querySelectorAll('.launch-name, .launch-path, .launch-foot'),
          ].filter((node) => node.scrollWidth > node.clientWidth).length;
          panel.style.fontFamily = '';
          return { width, height, cut };
        }, font);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const before = await size();
        expect(before.cut, `${width}px`).toBe(0);
        // The system font of a visitor can be much wider than the one of a Mac, as on Linux.
        expect((await size('Verdana, sans-serif')).cut, `${width}px, wide font`).toBe(0);
        await button(page, copy.skip).waitFor({ timeout: 15_000 });
        expect(await size(), `${width}px`).toEqual(before);
        await button(page, copy.skip).click();
        expect(await size(), `${width}px`).toEqual(before);
        if (browserName === 'chromium') expect(await layoutShift(page), `${width}px`).toBe(0);
      }
    });

    test('loses no text to wider text spacing at 320 pixels (WCAG 1.4.12)', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(path);
      await expect(page.locator('[data-island="launcher"]')).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(
          '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
        );
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      });
      const cut = await demo(page)
        .locator('.launch-panel, .launch-panel *')
        .evaluateAll((nodes) =>
          nodes
            .filter(
              (node) =>
                getComputedStyle(node).overflowX === 'hidden' &&
                !node.classList.contains('sr') &&
                (node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight),
            )
            .map((node) => `${node.className}: ${node.textContent}`),
        );
      expect(cut).toEqual([]);
    });

    test('Pause in the footer ends it in the final state and takes the buttons away', async ({
      page,
    }) => {
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-phase', 'type', { timeout: 15_000 });
      // Pressed without scrolling there, so the demo stays in view.
      await pressMotion(page, 'paused');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(path);
        await expect(demo(page)).toHaveAttribute('data-phase', 'type', { timeout: 15_000 });
        // The demo leaves the view while it plays, and the story waits for it to come back.
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect
          .poll(() =>
            demo(page).evaluate((node) => {
              const { top, bottom } = node.getBoundingClientRect();
              return bottom <= 0 || top >= window.innerHeight;
            }),
          )
          .toBe(true);
        await page.waitForTimeout(150);
        if (stop === 'Pause') await pressMotion(page, 'paused');
        else await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
        await expectFinal(page);
        await demo(page).scrollIntoViewIfNeeded();
        // Nothing starts again, and there is nothing to control.
        await page.waitForTimeout(600);
        await expectFinal(page);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
      });

    test('Pause and Play before it has played leave it free to start on its own in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await pressMotion(page, 'paused');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
      await expectFinal(page);
      await pressMotion(page, 'on');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'type', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('reduced motion on and off before it has played leave it free to start in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
      await expectFinal(page);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'type', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('with reduced motion it stands in its final state, with nothing to control', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('[data-island="launcher"]')).toHaveAttribute('data-ready', 'true');
      await page.waitForTimeout(1000);
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows the search, the two files and the numbers', async ({ page }) => {
        await page.goto(path);
        await expectFinal(page);
        await expect(demo(page).getByText(copy.row1Name, { exact: true })).toBeVisible();
        await expect(demo(page).getByText(copy.row2Name, { exact: true })).toBeVisible();
        await expect(page.locator('.launch-facts b')).toHaveCount(3);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
      });
    });
  });
}
