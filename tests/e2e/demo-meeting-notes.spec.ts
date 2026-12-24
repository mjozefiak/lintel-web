import { expect, test, type Page } from '@playwright/test';
import { meetingNotes as en } from '../../content/en/meeting-notes';
import { meetingNotes as pl } from '../../content/pl/meeting-notes';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import {
  gotoWithHeldDemo,
  layoutShift,
  servedHtml,
  testFeaturePage,
} from '../support/feature-page';

const text = { en: en.demo, pl: pl.demo };
const demo = (page: Page) => page.locator('[data-demo="notes"]');
const button = (page: Page, name: string) => demo(page).getByRole('button', { name });
const tab = (page: Page, name: string) => demo(page).getByRole('tab', { name });
const pane = (page: Page, name: 'notes' | 'transcript') =>
  demo(page).locator(`[role="tabpanel"][data-pane="${name}"]`);
const lit = (page: Page) => demo(page).locator('[data-lit]').count();
const expectFinal = async (page: Page) => {
  await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 15_000 });
  await expect(demo(page)).toHaveAttribute('data-tab', 'notes');
  expect(await lit(page)).toBe(0);
};
/** The window of the demo without its buttons: what the server rendered, or what stands there now. */
const windowOf = (page: Page) =>
  demo(page)
    .locator('.notes-win')
    .evaluate((node) => node.outerHTML);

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
      const box = document.querySelector('[data-demo="notes"]');
      if (box) window.scrollTo(0, window.scrollY + box.getBoundingClientRect().bottom + 100);
    });
  });
  await page.goto(path);
  await expect(page.locator('[data-island="meeting-notes"]')).toHaveAttribute('data-ready', 'true');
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
  await expect(demo(page)).toHaveAttribute('data-phase', 'done');
  expect(await lit(page)).toBe(0);
};

testFeaturePage('meeting-notes');

for (const locale of locales) {
  const path = pathFor(locale, 'meeting-notes');
  const copy = text[locale];

  test.describe(`the demo on ${path}`, () => {
    test('plays once by itself, ends in the state of the server and can be replayed', async ({
      page,
    }) => {
      await page.goto(path);
      const served = await servedHtml(page, path, '[data-demo="notes"] .notes-win');
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      await expect(demo(page)).toHaveAttribute('data-tab', 'transcript');
      await expect.poll(() => lit(page), { timeout: 10_000 }).toBeGreaterThan(0);
      await expect(demo(page)).toHaveAttribute('data-phase', 'notes');
      await expect(demo(page)).toHaveAttribute('data-tab', 'notes');
      await expect.poll(() => lit(page), { timeout: 10_000 }).toBeGreaterThan(0);
      await expectFinal(page);
      expect(await windowOf(page)).toBe(served);
      await button(page, copy.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript');
    });

    test('swaps its texts at once, so none is hard to read on the way', async ({ page }) => {
      await page.goto(path);
      await button(page, copy.skip).waitFor({ timeout: 15_000 });
      const fading = await page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            const box = document.querySelector('[data-demo="notes"]')!;
            const found: string[] = [];
            new MutationObserver(() => {
              for (const animation of box.getAnimations({ subtree: true }))
                if (
                  animation instanceof CSSTransition &&
                  /opacity|color|visibility/.test(animation.transitionProperty)
                )
                  found.push(animation.transitionProperty);
              if (box.getAttribute('data-phase') === 'done') resolve(found);
            }).observe(box, {
              attributes: true,
              attributeFilter: ['data-phase', 'data-tab', 'data-lit'],
              subtree: true,
            });
          }),
      );
      expect(fading).toEqual([]);
    });

    test('Skip goes to the end at once and the focus stays on the button', async ({ page }) => {
      await page.goto(path);
      const skip = button(page, copy.skip);
      await skip.focus({ timeout: 15_000 });
      await page.keyboard.press('Enter');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expect(demo(page)).toHaveAttribute('data-tab', 'notes');
      expect(await lit(page)).toBe(0);
      await expect(button(page, copy.replay)).toBeFocused();
      // and nothing goes on in the background
      await page.waitForTimeout(600);
      await expectFinal(page);
    });

    test('the tabs work with the pointer, the touch and the keyboard', async ({ page }, info) => {
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      const notes = tab(page, copy.tabNotes);
      const transcript = tab(page, copy.tabTranscript);
      await expect(notes).toHaveAttribute('aria-selected', 'true');
      await expect(transcript).toHaveAttribute('aria-selected', 'false');
      await expect(pane(page, 'notes')).toBeVisible();
      await expect(pane(page, 'transcript')).toBeHidden();
      const press = async (locator: typeof notes) => {
        if (info.project.use.hasTouch) await locator.tap();
        else await locator.click();
      };
      await press(transcript);
      await expect(transcript).toHaveAttribute('aria-selected', 'true');
      await expect(notes).toHaveAttribute('aria-selected', 'false');
      await expect(notes).toHaveAttribute('tabindex', '-1');
      await expect(pane(page, 'transcript')).toBeVisible();
      await expect(pane(page, 'notes')).toBeHidden();
      await expect(pane(page, 'transcript').getByText(copy.tr1)).toBeVisible();
      await press(notes);
      await expect(notes).toHaveAttribute('aria-selected', 'true');
      await expect(pane(page, 'notes')).toBeVisible();
      await expect(pane(page, 'notes').getByText(copy.decision1)).toBeVisible();

      await notes.focus();
      await page.keyboard.press('ArrowRight');
      await expect(transcript).toBeFocused();
      await expect(transcript).toHaveAttribute('aria-selected', 'true');
      await expect(pane(page, 'transcript')).toBeVisible();
      // The focus ring of the tab is drawn.
      const outline = await transcript.evaluate((node) => getComputedStyle(node).outlineStyle);
      expect(outline).toBe('solid');
      await page.keyboard.press('ArrowLeft');
      await expect(notes).toBeFocused();
      await expect(notes).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('End');
      await expect(transcript).toBeFocused();
      await expect(transcript).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Home');
      await expect(notes).toBeFocused();
      await expect(notes).toHaveAttribute('aria-selected', 'true');
      // Nothing starts over after the visitor chose a tab.
      await page.waitForTimeout(800);
      await expectFinal(page);
    });

    test('a tab keeps the focus when the demo takes the place of the server HTML', async ({
      page,
    }) => {
      const release = await gotoWithHeldDemo(page, path);
      const island = page.locator('[data-island="meeting-notes"]');
      await tab(page, copy.tabNotes).focus();
      await expect(island).toHaveAttribute('data-ready', 'false');
      release();
      await expect(island).toHaveAttribute('data-ready', 'true');
      await expect(tab(page, copy.tabNotes)).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(tab(page, copy.tabTranscript)).toBeFocused();
      await expect(demo(page)).toHaveAttribute('data-tab', 'transcript');
    });

    for (const [width, height] of [
      [1440, 900],
      [375, 667],
    ] as const)
      test(`the panel keeps the focus that comes before the story, ${width}x${height}`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        const release = await gotoWithHeldDemo(page, path);
        const panel = demo(page).locator('[data-pane="notes"]');
        await panel.focus();
        release();
        const island = page.locator('[data-island="meeting-notes"]');
        await expect(island).toHaveAttribute('data-ready', 'true');
        // Longer than the story needs to start and to hide the panel.
        await page.waitForTimeout(1500);
        await expect(panel).toBeFocused();
        await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      });

    test('going into the panel while the story plays takes it over', async ({ page }) => {
      await page.goto(path);
      await page.locator('[data-island="meeting-notes"]').scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      const panel = demo(page).locator('[data-pane="transcript"]');
      await panel.focus();
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await page.waitForTimeout(3000);
      await expect(panel).toBeFocused();
    });

    test('loses no text to wider text spacing (WCAG 1.4.12)', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('[data-island="meeting-notes"]')).toHaveAttribute(
        'data-ready',
        'true',
      );
      const cut = (name: 'notes' | 'transcript') =>
        pane(page, name).evaluate((node) => node.scrollHeight - node.clientHeight);
      expect(await cut('notes')).toBeLessThanOrEqual(0);
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(
          '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
        );
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      });
      // The list beside the panes does not scroll, so everything in it has to fit. A phone has no list.
      expect(
        await demo(page)
          .locator('.notes-list')
          .evaluate((node) => node.scrollHeight - node.clientHeight),
      ).toBeLessThanOrEqual(0);
      for (const [name, label] of [
        ['notes', copy.tabNotes],
        ['transcript', copy.tabTranscript],
      ] as const) {
        await tab(page, label).click();
        expect(await cut(name)).toBeGreaterThan(0);
        // The end can be reached with the keyboard alone.
        await pane(page, name).focus();
        await page.keyboard.press('End');
        await expect
          .poll(() =>
            pane(page, name).evaluate(
              (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
            ),
          )
          .toBeLessThanOrEqual(1);
      }
    });

    test('choosing a tab while the story plays takes it over', async ({ page }) => {
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      await tab(page, copy.tabNotes).click();
      await expectFinal(page);
      await expect(tab(page, copy.tabNotes)).toHaveAttribute('aria-selected', 'true');
      await page.waitForTimeout(800);
      await expectFinal(page);
    });

    test('has one size in every state and at every width', async ({ page, browserName }) => {
      const size = () =>
        // Found and measured in one step: the island swaps the node when its script has loaded.
        page.evaluate(() => {
          const window_ = document.querySelector('[data-demo="notes"] .notes-win')!;
          const { width, height } = window_.getBoundingClientRect();
          const cut = (node: Element) => node.scrollHeight - node.clientHeight;
          const panes = [...window_.querySelectorAll('.notes-pane')].map(cut);
          const list = window_.querySelector('.notes-list')!;
          const listCut = getComputedStyle(list).display === 'none' ? 0 : cut(list);
          return { width, height, cut: Math.max(0, ...panes, listCut) };
        });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const before = await size();
        expect(before.cut, `${width}px`).toBe(0);
        await button(page, copy.skip).waitFor({ timeout: 15_000 });
        expect(await size(), `${width}px`).toEqual(before);
        await button(page, copy.skip).click();
        expect(await size(), `${width}px`).toEqual(before);
        await tab(page, copy.tabTranscript).click();
        expect(await size(), `${width}px`).toEqual(before);
        expect((await size()).cut, `${width}px transcript`).toBe(0);
        await tab(page, copy.tabNotes).click();
        expect(await size(), `${width}px`).toEqual(before);
        if (browserName === 'chromium') expect(await layoutShift(page), `${width}px`).toBe(0);
      }
    });

    test('Pause in the footer ends it in the final state and takes the buttons away', async ({
      page,
    }) => {
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      // Pressed without scrolling there, so the demo stays in view.
      await page.evaluate(() => {
        const group = document.querySelector('footer .foot-tools [role="group"]');
        (group?.querySelectorAll('button')[1] as HTMLElement).click();
      });
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expect(demo(page)).toHaveAttribute('data-tab', 'notes');
      expect(await lit(page)).toBe(0);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(path);
        await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', {
          timeout: 15_000,
        });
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
        if (stop === 'Pause')
          // Pressed without scrolling there, so the demo stays out of view.
          await page.evaluate(() => {
            const group = document.querySelector('footer .foot-tools [role="group"]');
            (group?.querySelectorAll('button')[1] as HTMLElement).click();
          });
        else await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
        await expect(demo(page)).toHaveAttribute('data-tab', 'notes');
        expect(await lit(page)).toBe(0);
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
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      expect(await lit(page)).toBe(0);
      await pressMotion(page, 'on');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('reduced motion on and off before it has played leave it free to start in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      expect(await lit(page)).toBe(0);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'transcript', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('with reduced motion it stands in its final state, with nothing to control', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('[data-island="meeting-notes"]')).toHaveAttribute(
        'data-ready',
        'true',
      );
      await page.waitForTimeout(1000);
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows the notes and the transcript, one after the other', async ({ page }) => {
        await page.goto(path);
        await expectFinal(page);
        await expect(pane(page, 'notes').getByText(copy.decision1)).toBeVisible();
        await expect(pane(page, 'notes').getByText(copy.step1)).toBeVisible();
        await expect(pane(page, 'transcript').getByText(copy.tr1)).toBeVisible();
        await expect(pane(page, 'transcript').getByText(copy.tr5)).toBeVisible();
        await expect(demo(page).getByRole('tab')).toHaveCount(2);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
      });
    });
  });
}
