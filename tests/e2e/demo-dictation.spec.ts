import { expect, test, type Page } from '@playwright/test';
import { dictation as en } from '../../content/en/dictation';
import { dictation as pl } from '../../content/pl/dictation';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, servedHtml, testFeaturePage } from '../support/feature-page';

const text = { en: en.demo, pl: pl.demo };
const demo = (page: Page) => page.locator('[data-demo="dictation"]');
const button = (page: Page, name: string) => demo(page).getByRole('button', { name });
/** How many characters are hidden. */
const hidden = (page: Page, part = '') => demo(page).locator(`${part} .c.h`).count();
const expectFinal = async (page: Page) => {
  await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 15_000 });
  expect(await hidden(page)).toBe(0);
};
/** The window of the demo without its buttons: what the server rendered, or what stands there now. */
const windowOf = (page: Page) =>
  demo(page)
    .locator('.compose')
    .evaluate((node) => node.outerHTML.replaceAll('class="c h"', 'class="c"'));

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
      const box = document.querySelector('[data-demo="dictation"]');
      if (box) window.scrollTo(0, window.scrollY + box.getBoundingClientRect().bottom + 100);
    });
  });
  await page.goto(path);
  await expect(page.locator('[data-island="dictation"]')).toHaveAttribute('data-ready', 'true');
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
  expect(await hidden(page)).toBe(0);
};

testFeaturePage('dictation');

for (const locale of locales) {
  const path = pathFor(locale, 'dictation');
  const copy = text[locale];

  // The names of the settings and of the permission, as the app writes them in each language.
  test(`${path} names the tidy-up settings and the Accessibility permission`, async ({ page }) => {
    await page.goto(path);
    // Rows of one list since web-s56: a lone pair and two single sentences.
    const cards = page.locator('[data-section="details"] li');
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(1)).toContainText(
      locale === 'en'
        ? '“Tidy up my text” to Off, Light or Standard'
        : '„Porządkuj mój tekst” ustawisz na Wyłączone, Lekkie albo Standardowe',
    );
    await expect(cards.nth(2)).toContainText(
      locale === 'en' ? 'Allow Accessibility' : 'Zezwól na Dostępność',
    );
  });

  test.describe(`the demo on ${path}`, () => {
    test('plays once by itself, ends in the state of the server and can be replayed', async ({
      page,
    }) => {
      await page.goto(path);
      const served = await servedHtml(page, path, '[data-demo="dictation"] .compose');
      await expect(demo(page)).toHaveAttribute('data-phase', 'listen', { timeout: 15_000 });
      expect(await hidden(page, '[data-part="result"]')).toBeGreaterThan(0);
      await expectFinal(page);
      expect(await windowOf(page)).toBe(served);
      await button(page, copy.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'listen');
    });

    test('swaps its texts at once, so none is hard to read on the way', async ({ page }) => {
      await page.goto(path);
      await button(page, copy.skip).waitFor({ timeout: 15_000 });
      const fading = await page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            const box = document.querySelector('[data-demo="dictation"]')!;
            const found: string[] = [];
            new MutationObserver(() => {
              for (const animation of box.getAnimations({ subtree: true }))
                if (
                  animation instanceof CSSTransition &&
                  /opacity|color/.test(animation.transitionProperty)
                )
                  found.push(animation.transitionProperty);
              if (box.getAttribute('data-phase') === 'done') resolve(found);
            }).observe(box, { attributeFilter: ['data-phase'] });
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
      expect(await hidden(page)).toBe(0);
      await expect(button(page, copy.replay)).toBeFocused();
      // and nothing goes on in the background: what is left of the story would bring back a phase within
      // two seconds, and it ends in the final state, so only the phases on the way tell.
      const phases = await demo(page).evaluate(
        (box) =>
          new Promise<(string | null)[]>((resolve) => {
            const seen: (string | null)[] = [];
            new MutationObserver(() => seen.push(box.getAttribute('data-phase'))).observe(box, {
              attributeFilter: ['data-phase'],
            });
            window.setTimeout(() => resolve(seen), 3000);
          }),
      );
      expect(phases).toEqual([]);
      await expectFinal(page);
    });

    for (const by of ['pointer', 'keyboard'] as const)
      test(`holding the shortcut listens until it is let go (${by})`, async ({ page }) => {
        await page.goto(path);
        await button(page, copy.skip).click({ timeout: 15_000 });
        const talk = button(page, copy.hold);
        if (by === 'pointer') {
          await talk.hover();
          await page.mouse.down();
        } else {
          await talk.focus();
          await page.keyboard.down('Space');
        }
        await expect(talk).toHaveAttribute('aria-pressed', 'true');
        // Everything has been heard, and it still waits.
        await expect.poll(() => hidden(page, '[data-part="heard"]'), { timeout: 10_000 }).toBe(0);
        await page.waitForTimeout(700);
        await expect(demo(page)).toHaveAttribute('data-phase', 'listen');
        if (by === 'pointer') await page.mouse.up();
        else await page.keyboard.up('Space');
        await expect(demo(page)).toHaveAttribute('data-phase', 'tidy');
        await expectFinal(page);
      });

    test('a very short press never shows the result before it is typed', async ({ page }) => {
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      const seen = await button(page, copy.hold).evaluate(
        (talk) =>
          new Promise<number>((resolve) => {
            const box = talk.closest('[data-demo="dictation"]')!;
            new MutationObserver(() => {
              if (box.getAttribute('data-phase') === 'tidy')
                resolve(box.querySelectorAll('[data-part="result"] .c:not(.h)').length);
            }).observe(box, { attributeFilter: ['data-phase'] });
            // Pressed and let go in one task, before anything can tell that the demo is in view.
            talk.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            talk.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
          }),
      );
      expect(seen).toBe(0);
      await expectFinal(page);
    });

    test('has one size in every state and at every width', async ({ page, browserName }) => {
      const size = () =>
        // Found and measured in one step: the island swaps the node when its script has loaded.
        page.evaluate(() => {
          const node = document.querySelector('[data-demo="dictation"]')!;
          const { width, height } = node.getBoundingClientRect();
          const body = node.querySelector('.compose-body')!;
          return { width, height, cut: body.scrollHeight - body.clientHeight };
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
        if (browserName === 'chromium') expect(await layoutShift(page), `${width}px`).toBe(0);
      }
    });

    test('cuts no text with the text spacing of WCAG 1.4.12', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const cut = await page.evaluate(() => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(
            '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
          );
          document.adoptedStyleSheets = [sheet];
          const box = document.querySelector('.compose')!;
          return [box.scrollHeight - box.clientHeight, box.scrollWidth - box.clientWidth];
        });
        expect(cut, `${width}px`).toEqual([0, 0]);
      }
    });

    test('Pause in the footer ends it in the final state and takes the buttons away', async ({
      page,
    }) => {
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-phase', 'listen', { timeout: 15_000 });
      // Pressed without scrolling there, so the demo stays in view.
      await page.evaluate(() => {
        const group = document.querySelector('footer .foot-tools [role="group"]');
        (group?.querySelectorAll('button')[1] as HTMLElement).click();
      });
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      expect(await hidden(page)).toBe(0);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(path);
        await button(page, copy.skip).click({ timeout: 15_000 });
        const talk = button(page, copy.hold);
        await talk.hover();
        await page.mouse.down();
        await expect(talk).toHaveAttribute('aria-pressed', 'true');
        // The demo leaves the view while it listens, and the answer waits for it to come back.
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
        await page.mouse.up();
        if (stop === 'Pause')
          // Pressed without scrolling there, so the demo stays out of view.
          await page.evaluate(() => {
            const group = document.querySelector('footer .foot-tools [role="group"]');
            (group?.querySelectorAll('button')[1] as HTMLElement).click();
          });
        else await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
        expect(await hidden(page)).toBe(0);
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
      expect(await hidden(page)).toBe(0);
      await pressMotion(page, 'on');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'listen', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('reduced motion on and off before it has played leave it free to start in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      expect(await hidden(page)).toBe(0);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-phase', 'listen', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('with reduced motion it stands in its final state, with nothing to control', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await expect(page.locator('[data-island="dictation"]')).toHaveAttribute('data-ready', 'true');
      await page.waitForTimeout(1000);
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows what was said and what was typed', async ({ page }) => {
        await page.goto(path);
        await expectFinal(page);
        await expect(demo(page).locator('[data-part="result"] .sr')).toHaveText(copy.result);
        await expect(demo(page).locator('.cut')).toHaveCount(2);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
      });
    });
  });
}
