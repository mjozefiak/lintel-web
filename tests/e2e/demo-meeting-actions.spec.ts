import { expect, test, type Page } from '@playwright/test';
import { meetingActions as en } from '../../content/en/meeting-actions';
import { meetingActions as pl } from '../../content/pl/meeting-actions';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, testFeaturePage } from '../support/feature-page';

const text = { en: en.demo, pl: pl.demo };
type Card = 'mail' | 'cal' | 'jira';
const cards: readonly Card[] = ['mail', 'cal', 'jira'];
/** Claim `actions-undo` and the spec, "Feature pages": the invite has guests. */
const undoSeconds: Record<Card, number> = { mail: 10, cal: 6, jira: 6 };

const demo = (page: Page) => page.locator('[data-demo="hero"]');
const card = (page: Page, name: Card) => demo(page).locator(`[data-card="${name}"]`);
const button = (page: Page, name: string) => demo(page).getByRole('button', { name, exact: true });
const inCard = (page: Page, name: Card, label: string) =>
  card(page, name).getByRole('button', { name: label, exact: true });
/** The one text that is shown of those that share a box. */
const shown = (page: Page, box: 'status' | 'count' | 'hint') =>
  demo(page).locator(`.hero-${box} > :not([data-off])`);

/** The end of the story: the mail is approved and the other two cards wait for a click. */
const expectFinal = async (page: Page, approved = 1) => {
  await expect(demo(page)).toHaveAttribute('data-phase', approved === 3 ? 'done' : 'ready', {
    timeout: 25_000,
  });
  await expect(demo(page)).not.toHaveAttribute('data-running');
  await expect(demo(page).locator('.hero-line[data-off], .hero-card[data-off]')).toHaveCount(0);
  await expect(demo(page).locator('[data-lit]')).toHaveCount(0);
  await expect(demo(page).locator('.hero-done:not([data-off])')).toHaveCount(approved);
  await expect(demo(page).locator('.hero-approve:not([data-off])')).toHaveCount(3 - approved);
};

/** Presses Motion on or Paused in the footer without scrolling, so the demo stays where it is. */
const pressMotion = (page: Page, which: 'on' | 'paused') =>
  page.evaluate((value) => {
    const group = document.querySelector('footer .foot-tools [role="group"]');
    const buttons = group?.querySelectorAll('button') ?? [];
    (value === 'on' ? buttons[0] : buttons[1])?.click();
  }, which);

const ready = (page: Page) =>
  expect(page.locator('[data-island="hero-story"]')).toHaveAttribute('data-ready', 'true');

/**
 * Loads the page with the demo ready just above the screen: it is registered and waits to be seen, so
 * its story has not started and the demo stands in the final state of the server.
 */
const loadWaiting = async (page: Page, path: string) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.querySelector('[data-demo="hero"]');
      if (box) window.scrollTo(0, window.scrollY + box.getBoundingClientRect().bottom + 100);
    });
  });
  await page.goto(path);
  await ready(page);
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
  await expect(demo(page)).toHaveAttribute('data-phase', 'ready');
  await expect(demo(page)).not.toHaveAttribute('data-running');
};

/** Writes down every phase of the demo, every state of the mail card and every `style` attribute. */
const record = (page: Page) =>
  page.addInitScript(() => {
    const seen = { phase: [] as string[], mail: [] as string[], styled: [] as string[] };
    Object.assign(window, { seen });
    const add = (list: string[], value: string | null | undefined) => {
      if (value && list.at(-1) !== value) list.push(value);
    };
    new MutationObserver((mutations) => {
      const box = document.querySelector('[data-demo="hero"]');
      if (!box) return;
      for (const { attributeName, target } of mutations)
        if (attributeName === 'style' && box.contains(target))
          add(seen.styled, (target as Element).outerHTML.slice(0, 120));
      add(seen.phase, box.getAttribute('data-phase'));
      add(seen.mail, box.querySelector('[data-card="mail"]')?.getAttribute('data-state'));
    }).observe(document, { attributes: true, childList: true, subtree: true });
  });
const seen = (page: Page) =>
  page.evaluate(
    () => (window as unknown as { seen: Record<'phase' | 'mail' | 'styled', string[]> }).seen,
  );

testFeaturePage('meeting-actions');

for (const locale of locales) {
  const path = pathFor(locale, 'meeting-actions');
  const copy = text[locale];
  const approveLabel: Record<Card, string> = {
    mail: copy.mailApprove,
    cal: copy.calApprove,
    jira: copy.jiraApprove,
  };

  test.describe(`the demo on ${path}`, () => {
    test('plays once by itself, approves, takes back, ends and can be replayed', async ({
      page,
      browserName,
    }) => {
      test.slow();
      await record(page);
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-running', 'true', { timeout: 15_000 });
      await expect(button(page, copy.skip)).toBeVisible();
      await expectFinal(page);
      const { phase, mail, styled } = await seen(page);
      // It starts from the state of the server (`ready`) and goes through the story once.
      expect(phase).toEqual(['ready', 'rec', 'think', 'act', 'ready']);
      // Approved, taken back with Undo and approved again.
      expect(mail.slice(mail.indexOf('waiting'))).toEqual([
        'waiting',
        'approved',
        'waiting',
        'approved',
      ]);
      // ADR 0008: nothing in the demo ever gets a `style` attribute.
      expect(styled).toEqual([]);
      await expect(demo(page).locator('[style]')).toHaveCount(0);
      await expect(shown(page, 'status')).toHaveText(copy.statusReady);
      await expect(shown(page, 'count')).toHaveText(copy.countReview.replace('{n}', '2'));
      await expect(shown(page, 'hint')).toHaveText(copy.hint);
      if (browserName === 'chromium') expect(await layoutShift(page)).toBe(0);
      // Nothing goes on, and it does not start again by itself.
      await page.waitForTimeout(1500);
      await expectFinal(page);
      await button(page, copy.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'rec');
      await expect(shown(page, 'status')).toHaveText(copy.statusRecording);
    });

    test('Skip goes to the end at once and the focus stays on the button', async ({ page }) => {
      await page.goto(path);
      await button(page, copy.skip).focus({ timeout: 15_000 });
      await page.keyboard.press('Enter');
      await expect(demo(page)).not.toHaveAttribute('data-running', { timeout: 500 });
      await expect(button(page, copy.replay)).toBeFocused();
      await expect(shown(page, 'hint')).toHaveText(copy.hintSkipped);
      await page.waitForTimeout(900);
      await expectFinal(page);
    });

    test('a card can be taken back and approved with the pointer or the touch', async ({
      page,
    }, info) => {
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      const press = async (name: Card, label: string) => {
        const target = inCard(page, name, label);
        if (info.project.use.hasTouch) await target.tap();
        else await target.click();
      };
      await press('mail', copy.undo);
      for (const name of cards)
        await expect(card(page, name)).toHaveAttribute('data-state', 'waiting');
      await expect(demo(page)).toHaveAttribute('data-phase', 'ready');
      await expect(shown(page, 'status')).toHaveText(copy.statusReady);
      await expect(shown(page, 'count')).toHaveText(copy.countReview.replace('{n}', '3'));
      for (const [index, name] of cards.entries()) {
        // The button says what it does, never "Confirm".
        await press(name, approveLabel[name]);
        await expect(card(page, name)).toHaveAttribute('data-state', 'approved');
        const left = 2 - index;
        const said = left ? copy.hintLeft.replace('{n}', String(left)) : copy.countAll;
        await expect(demo(page).getByRole('status')).toHaveText(said);
      }
      await expectFinal(page, 3);
      await expect(shown(page, 'status')).toHaveText(copy.statusDone);
      await expect(shown(page, 'hint')).toHaveText(copy.hintDone);
    });

    test('the keyboard approves and takes back, and the focus is never lost', async ({ page }) => {
      await page.clock.install();
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      for (const name of cards) {
        // The story leaves the mail approved; the other two are approved first.
        if (name !== 'mail') {
          await inCard(page, name, approveLabel[name]).focus();
          await page.keyboard.press('Enter');
        }
        await inCard(page, name, copy.undo).focus();
        await page.keyboard.press('Enter');
        await expect(inCard(page, name, approveLabel[name])).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(inCard(page, name, copy.undo)).toBeFocused();
      }
      // The window of the focused Undo ends: the focus goes to what stands in its place.
      await page.clock.fastForward(undoSeconds.jira * 1000 + 100);
      await expect(card(page, 'jira')).toHaveAttribute('data-state', 'done');
      await expect(card(page, 'jira').locator('.hero-done')).toBeFocused();
    });

    test('keeps Undo for as long as the card allows', async ({ page }) => {
      await page.clock.install();
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
      for (const name of cards) {
        if (name === 'mail') await inCard(page, name, copy.undo).click();
        await inCard(page, name, approveLabel[name]).click();
        await expect(inCard(page, name, copy.undo)).toBeVisible();
        await page.clock.runFor(undoSeconds[name] * 1000 - 100);
        await expect(inCard(page, name, copy.undo), `${name} before the end`).toBeVisible();
        await page.clock.runFor(200);
        await expect(inCard(page, name, copy.undo), `${name} after the end`).toHaveCount(0);
        await expect(card(page, name)).toHaveAttribute('data-state', 'done');
      }
    });

    test('approving a card while the story plays takes it over', async ({ page }) => {
      await page.clock.install();
      await page.goto(path);
      // The button is there as soon as the story has made the card, well before its own pointer.
      await inCard(page, 'mail', copy.mailApprove).click({ timeout: 20_000 });
      await expect(demo(page)).not.toHaveAttribute('data-running');
      await expect(demo(page)).toHaveAttribute('data-phase', 'ready');
      await expect(demo(page).locator('.hero-line[data-off], .hero-card[data-off]')).toHaveCount(0);
      await expect(card(page, 'mail')).toHaveAttribute('data-state', 'approved');
      await expect(shown(page, 'hint')).toHaveText(copy.hintLeft.replace('{n}', '2'));
      // Longer than the rest of the story: it would undo the mail and approve all three.
      await page.clock.runFor(15_000);
      await expect(card(page, 'mail')).toHaveAttribute('data-state', 'done');
      await expect(card(page, 'cal')).toHaveAttribute('data-state', 'waiting');
      await expect(card(page, 'jira')).toHaveAttribute('data-state', 'waiting');
    });

    test('has one size in every state and at every width', async ({ page, browserName }) => {
      test.slow();
      const size = () =>
        // Found and measured in one step: the island swaps the node when its script has loaded.
        page.evaluate(() => {
          const box = document.querySelector('[data-demo="hero"]')!;
          const { width, height } = box.getBoundingClientRect();
          // Nothing is wider than the window or cut off at its side.
          const inner = box.querySelector('.hero-win')!.getBoundingClientRect();
          const out = [...box.querySelectorAll('.hero-body *, .hero-bar *')].filter((node) => {
            const at = node.getBoundingClientRect();
            return at.width > 1 && (at.left < inner.left - 0.5 || at.right > inner.right + 0.5);
          });
          return { width, height, out: out.map((node) => node.className) };
        });
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const before = await size();
        expect(before.out, `${width}px`).toEqual([]);
        await button(page, copy.skip).waitFor({ timeout: 15_000 });
        expect(await size(), `${width}px playing`).toEqual(before);
        await button(page, copy.skip).click();
        expect(await size(), `${width}px skipped`).toEqual(before);
        await inCard(page, 'cal', copy.calApprove).click();
        expect(await size(), `${width}px approved`).toEqual(before);
        await inCard(page, 'cal', copy.undo).click();
        expect(await size(), `${width}px undone`).toEqual(before);
        await button(page, copy.replay).click();
        expect(await size(), `${width}px replayed`).toEqual(before);
        if (browserName === 'chromium') expect(await layoutShift(page), `${width}px`).toBe(0);
      }
    });

    test('in forced colours the buttons have an edge and no line looks marked', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'only Chromium emulates forced colours');
      await page.goto(path);
      await button(page, copy.skip).click({ timeout: 15_000 });
      await page.emulateMedia({ forcedColors: 'active' });
      const approve = inCard(page, 'cal', copy.calApprove);
      await expect(approve).toHaveCSS('border-top-style', 'solid');
      await expect(approve).not.toHaveCSS('border-top-width', '0px');
      const lines = await demo(page)
        .locator('.hero-said')
        .evaluateAll((nodes) => {
          const probe = document.body.appendChild(document.createElement('i'));
          probe.style.setProperty('color', 'Canvas');
          const canvas = getComputedStyle(probe).color;
          probe.remove();
          return nodes.filter((node) => getComputedStyle(node).borderBottomColor !== canvas).length;
        });
      expect(lines).toBe(0);
    });

    test('cuts and covers no text at 320 pixels, also with wide text spacing (WCAG 1.4.12) or a wide font', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 320, height: 900 });
      await page.goto(path);
      await expect(page.locator('[data-island="hero-story"]')).toHaveAttribute(
        'data-ready',
        'true',
      );
      const spacing =
        '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
      // The system font of a visitor can be much wider than the one of a Mac, as on Linux.
      const font = '.hero-win * { font-family: Verdana, sans-serif !important; }';
      for (const css of ['', font, spacing, font + spacing]) {
        const problems = await page.evaluate((text) => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(text);
          document.adoptedStyleSheets = [sheet];
          const win = document.querySelector('.hero-win')!;
          const { right } = win.getBoundingClientRect();
          const out = [...win.querySelectorAll('.hero-bar *, .hero-body *')]
            .filter((node) => node.getBoundingClientRect().right > right + 0.5)
            .map((node) => `out: ${node.className}`);
          const title = win.querySelector('.hero-title')!;
          const words = document.createRange();
          words.selectNodeContents(title);
          const a = words.getBoundingClientRect();
          const b = win.querySelector('.hero-status')!.getBoundingClientRect();
          const covered = a.right > b.left && a.bottom > b.top && a.top < b.bottom;
          return covered ? [...out, 'the status covers the title'] : out;
        }, css);
        expect(problems, css).toEqual([]);
      }
    });

    test('Pause in the footer ends it in the final state and takes Skip away', async ({ page }) => {
      await page.goto(path);
      await expect(demo(page)).toHaveAttribute('data-running', 'true', { timeout: 15_000 });
      await pressMotion(page, 'paused');
      await expect(demo(page)).not.toHaveAttribute('data-running', { timeout: 500 });
      await expectFinal(page);
      await expect(button(page, copy.skip)).toHaveCount(0);
      await expect(button(page, copy.replay)).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(path);
        await expect(demo(page)).toHaveAttribute('data-running', 'true', { timeout: 15_000 });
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
        await expect(demo(page)).not.toHaveAttribute('data-running', { timeout: 500 });
        await demo(page).scrollIntoViewIfNeeded();
        // Nothing starts again.
        await page.waitForTimeout(900);
        await expectFinal(page);
        await expect(button(page, copy.replay)).toHaveCount(0);
      });

    test('Pause and Play before it has played leave it free to start on its own in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await pressMotion(page, 'paused');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
      await expect(demo(page)).toHaveAttribute('data-phase', 'ready');
      await pressMotion(page, 'on');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-running', 'true', { timeout: 15_000 });
    });

    test('reduced motion on and off before it has played leave it free to start in view', async ({
      page,
    }) => {
      await loadWaiting(page, path);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
      await expect(demo(page)).toHaveAttribute('data-phase', 'ready');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await demo(page).scrollIntoViewIfNeeded();
      await expect(demo(page)).toHaveAttribute('data-running', 'true', { timeout: 15_000 });
    });

    test('with reduced motion it stands in its final state, and the cards still work', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await ready(page);
      await page.waitForTimeout(1000);
      await expectFinal(page);
      await expect(button(page, copy.skip)).toHaveCount(0);
      await expect(button(page, copy.replay)).toHaveCount(0);
      // No hint that names a button which is not there.
      await expect(shown(page, 'hint')).toHaveText(copy.hint);
      await inCard(page, 'mail', copy.undo).click();
      await inCard(page, 'mail', copy.mailApprove).click();
      await expectFinal(page);
      expect(
        await demo(page).evaluate((node) => node.getAnimations({ subtree: true }).length),
      ).toBe(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows the whole story in its final state, with no control', async ({ page }) => {
        await page.goto(path);
        await expectFinal(page);
        for (const said of [copy.line1, copy.line2, copy.line3, copy.line4, copy.line5])
          await expect(demo(page).getByText(said, { exact: true })).toBeVisible();
        for (const quote of [copy.mailQuote, copy.calQuote, copy.jiraQuote])
          await expect(demo(page).locator('.hero-quote', { hasText: quote })).toBeVisible();
        await expect(demo(page).getByText(copy.mailDone, { exact: true })).toBeVisible();
        for (const approve of [copy.calApprove, copy.jiraApprove])
          await expect(demo(page).getByText(approve, { exact: true })).toBeVisible();
        for (const done of [copy.calDone, copy.jiraDone])
          await expect(demo(page).getByText(done, { exact: true })).toBeHidden();
        await expect(demo(page).getByText(copy.trust)).toBeVisible();
        await expect(demo(page).getByRole('button')).toHaveCount(0);
      });
    });
  });
}
