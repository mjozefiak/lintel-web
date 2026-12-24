import { catalogName } from '@/content/catalog';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { catalog, catalogBadge, catalogClaim, routes } from '../../content/catalog';
import { answersFor } from '../../content/copy';
import { catalogBadges as enBadges } from '../../content/en';
import { models as en } from '../../content/en/models';
import { getFact } from '../../content/facts';
import { catalogBadges as plBadges } from '../../content/pl';
import { models as pl } from '../../content/pl/models';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, testCornerButton } from '../support/feature-page';

const pages = { en, pl };
const badges = { en: enBadges, pl: plBadges };
const names = catalog.filter(({ group }) => ['mac', 'acc', 'own'].includes(group));
const badgeOf = (product: (typeof catalog)[number]) =>
  catalogBadge(product, catalogClaim(product).status);
/** The models with a radio: every name but a planned one, also the ones that no release has yet. */
const choosable = names.filter(({ route }) => route !== 'coming').map(({ id }) => id);
const widths = [320, 390, 768, 1024, 1440];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BUILT_IN = 'writer-llama-cpp';

const demo = (page: Page) => page.locator('[data-demo="models"]');
const picture = (page: Page) => demo(page).locator('.models-win');
const button = (page: Page, name: string) => demo(page).getByRole('button', { name });
const card = (page: Page, id: string) => demo(page).locator(`[data-product="${id}"] .model-card`);
const chosen = (page: Page) => demo(page).locator('input:checked');
/** What the picture shows in a row: the one text of it that is visible. */
const shown = (page: Page, row: string) =>
  demo(page).locator(`${row} .models-swap > *`).filter({ visible: true });
const notes = (page: Page) => shown(page, '[data-row="notes"]');
const where = (page: Page) => shown(page, '.models-where');
const expectFinal = async (page: Page) => {
  await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 15_000 });
  await expect(chosen(page)).toHaveValue(BUILT_IN);
};
const bringIntoView = (page: Page) => picture(page).scrollIntoViewIfNeeded();

/** Presses Motion on or Paused in the footer without scrolling, so the demo stays where it is. */
const pressMotion = (page: Page, which: 'on' | 'paused') =>
  page.evaluate((value) => {
    const group = document.querySelector('footer .foot-tools [role="group"]');
    const buttons = group?.querySelectorAll('button') ?? [];
    (value === 'on' ? buttons[0] : buttons[1])?.click();
  }, which);

/**
 * Loads the page with the demo ready just above the screen: it is registered and waits to be seen, so its
 * story has not started and the demo stands in the final state of the server.
 */
const loadWaiting = async (page: Page, path: string) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const box = document.querySelector('[data-demo="models"]');
      if (box) window.scrollTo(0, window.scrollY + box.getBoundingClientRect().bottom + 100);
    });
  });
  await page.goto(path);
  await expect(page.locator('[data-island="models"]')).toHaveAttribute('data-ready', 'true');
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

for (const locale of locales) {
  const path = pathFor(locale, 'models');
  const copy = pages[locale];
  const text = copy.demo;
  const local = text.where.local;
  const cloud = text.where.to['writer-claude'];
  /** The line under the rows: the sentence, and under it the sign of what no release has yet. */
  const sign = locale === 'en' ? 'Coming soon' : 'Wkrótce';
  const cloudLine = cloud;

  test.describe(path, () => {
    test('has every section, one h1, one Hum and no link to a page that does not exist', async ({
      page,
      request,
    }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      for (const name of ['top', 'demo', 'how', 'routes', 'leaves', 'faq', 'download'])
        await expect(page.locator(`section[data-section="${name}"]`)).toHaveCount(1);
      await expect(page.locator('.hum')).toHaveCount(1);
      await expect(page.locator('#page-seat .hum')).toHaveCount(1);
      await expect(page.locator('.steps > li')).toHaveCount(copy.steps.length);
      await expect(page.locator('main details')).toHaveCount(answersFor(locale, copy.faq).length);
      const links = await page.$$eval('a[href^="/"]', (nodes) =>
        nodes.map((node) => node.getAttribute('href') ?? ''),
      );
      for (const link of new Set(links)) expect((await request.get(link)).status(), link).toBe(200);
    });

    testCornerButton(path);

    test('shows the 11 model names, each with one visible badge of its route', async ({ page }) => {
      await page.goto(path);
      const items = demo(page).locator('.catalog-item');
      await expect(items).toHaveCount(11);
      for (const [index, product] of names.entries()) {
        const route = badgeOf(product);
        const name = catalogName(product, locale);
        const item = items.nth(index);
        await expect(item.locator('.catalog-badge')).toHaveCount(1);
        await expect(item.locator('.catalog-badge')).toHaveText(badges[locale][route]);
        await expect(item.locator('.catalog-badge')).toBeVisible();
        await expect(item).toContainText(name);
      }
      // Only the badges that stand beside a name are explained.
      await expect(page.locator('[data-section="routes"] .catalog-badge')).toHaveText(
        routes
          .filter((route) => names.some((product) => badgeOf(product) === route))
          .map((route) => badges[locale][route]),
      );
    });

    test('says under the list how much memory local follow-ups need, outside the demo', async ({
      page,
    }) => {
      await page.goto(path);
      const { value, unit } = getFact('local-follow-up-memory');
      const note = page.locator('[data-section="demo"] .models-note');
      await expect(note).toHaveText(copy.followUps.replace('{memory}', `${value} ${unit}`));
      await expect(note).toBeVisible();
      // Home shows the demo too, so the line is not part of it.
      await expect(demo(page).locator('.models-note')).toHaveCount(0);
      const list = await demo(page).locator('.models-list').boundingBox();
      const box = await note.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(list!.y + list!.height);
    });

    test('keeps the coming names out of the structured data', async ({ page }) => {
      await page.goto(path);
      const jsonLd = (
        await page.locator('script[type="application/ld+json"]').allTextContents()
      ).join('\n');
      expect(jsonLd).toContain('BreadcrumbList');
      for (const product of names) {
        const { name } = product;
        if (badgeOf(product) !== 'coming') continue;
        expect(jsonLd, name).not.toContain(name);
      }
    });

    for (const theme of ['light', 'dark'] as const)
      test(`fits and is accessible at every width (${theme})`, async ({
        page,
        browserName,
      }, info) => {
        test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
        test.slow();
        // Without motion, so no block is caught while it fades in.
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path);
          await page.waitForLoadState('networkidle');
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(over, `${width}px`).toBe(0);
          // The corner button lies over whatever is under it by design; the footer tests cover it.
          const { violations } = await new AxeBuilder({ page })
            .withTags(tags)
            .exclude('.corner')
            .analyze();
          expect(
            violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
            `${width}px`,
          ).toEqual([]);
        }
      });

    test('draws each one-colour mark in its own colour, in both themes', async ({ page }) => {
      for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(path);
        const marks = await demo(page)
          .locator('.catalog-logo:not(.catalog-logo--multicolor)')
          .evaluateAll((nodes) =>
            nodes.map((node) => {
              const { color, fill } = getComputedStyle(node);
              return { mark: node.getAttribute('class'), color, fill };
            }),
          );
        expect(marks.length).toBeGreaterThan(0);
        for (const { mark, color, fill } of marks) expect(fill, `${theme} ${mark}`).toBe(color);
      }
    });

    test('has no text that waits half transparent on the first screen', async ({ page }) => {
      for (const [width, height] of [
        [1350, 940],
        [1440, 900],
        [412, 823],
      ] as const) {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        const waiting = await page.$$eval('.rv, .rv-l, .rv-s', (nodes) =>
          nodes
            .filter((node) => node.getBoundingClientRect().top < innerHeight)
            .map((node) => node.textContent),
        );
        expect(waiting, `${width}x${height}`).toEqual([]);
      }
    });

    test('does not shift while it loads, plays and is scrolled through', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= height; y += 400) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(60);
      }
      await bringIntoView(page);
      await expectFinal(page);
      expect(await layoutShift(page)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    });
  });

  test.describe(`the demo on ${path}`, () => {
    test('plays once by itself, ends in the state of the server and can be replayed', async ({
      page,
    }) => {
      await page.goto(path);
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      await expect(chosen(page)).toHaveValue('writer-claude');
      await expect(notes(page)).toHaveText(['Claude']);
      await expect(where(page)).toHaveText([cloudLine]);
      await expectFinal(page);
      await expect(notes(page)).toHaveText([text.builtin]);
      await expect(where(page)).toHaveText([local]);
      await button(page, text.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing');
    });

    test('a choice changes the notes row and the line below it, never the dictation row', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      const tidy = demo(page).locator('[data-row="tidy"]');
      const before = await tidy.innerText();
      const to: Readonly<Record<string, string>> = text.where.to;
      for (const product of [...names.filter(({ id }) => choosable.includes(id))].reverse()) {
        const { id, group } = product;
        const name = catalogName(product, locale);
        const value = id === BUILT_IN ? text.builtin : group === 'own' ? text.endpoint : name;
        const line = group === 'mac' ? local : group === 'own' ? text.where.own : to[id]!;
        const lineSign = id === BUILT_IN || id === 'writer-claude' ? '' : ` ${sign}`;
        await card(page, id).click();
        await expect(chosen(page)).toHaveValue(id);
        await expect(notes(page), id).toHaveText([value]);
        await expect(where(page), id).toHaveText([`${line}${lineSign}`]);
      }
      expect(await tidy.innerText()).toBe(before);
    });

    test('the choice works with the keyboard, and where it is stays visible', async ({
      page,
      browserName,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      const ring = (id: string) =>
        card(page, id).evaluate((node) => {
          const { boxShadow, outlineStyle } = getComputedStyle(node);
          return { boxShadow, outlineStyle };
        });
      await demo(page).locator(`input[value="${BUILT_IN}"]`).focus();
      await page.keyboard.press('ArrowDown');
      const next = choosable[1]!;
      await expect(chosen(page)).toHaveValue(next);
      await expect(chosen(page)).toBeFocused();
      await expect(notes(page)).toHaveText(['Ollama']);
      // The ring of the chosen card moves with the arrows.
      expect((await ring(next)).boxShadow).not.toBe('none');
      expect((await ring(BUILT_IN)).boxShadow).toBe('none');
      // WebKit does not count a radio reached with the arrows as `:focus-visible`, not even for its own
      // outline; there the ring above is what shows the place.
      if (browserName !== 'webkit') expect((await ring(next)).outlineStyle).toBe('solid');
    });

    test('Skip goes to the end at once and the focus stays on the button', async ({ page }) => {
      await page.goto(path);
      await bringIntoView(page);
      const skip = button(page, text.skip);
      await skip.focus({ timeout: 15_000 });
      await page.keyboard.press('Enter');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expect(chosen(page)).toHaveValue(BUILT_IN);
      await expect(button(page, text.replay)).toBeFocused();
      // and nothing goes on in the background
      await page.waitForTimeout(2200);
      await expectFinal(page);
    });

    test('a choice while the story plays takes it over and stays', async ({ page }) => {
      await page.goto(path);
      await bringIntoView(page);
      // The story has chosen Claude and would end 1.6 s later; the visitor chooses the built-in model.
      await expect(chosen(page)).toHaveValue('writer-claude', { timeout: 15_000 });
      // A screen reader hears the choices of the visitor, not those of the story.
      const where = demo(page).locator('.models-where');
      await expect(where).toHaveAttribute('aria-live', 'off');
      await card(page, BUILT_IN).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expect(where).toHaveAttribute('aria-live', 'polite');
      await page.waitForTimeout(2200);
      await expect(chosen(page)).toHaveValue(BUILT_IN);
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
    });

    // No `change` is sent then, so the story would go on and choose over the visitor.
    for (const how of ['click', 'Space', 'Enter'] as const)
      test(`${how} on the model that the story has just chosen takes it over`, async ({ page }) => {
        await page.goto(path);
        await bringIntoView(page);
        await expect(chosen(page)).toHaveValue('writer-claude', { timeout: 15_000 });
        if (how === 'click') await card(page, 'writer-claude').click();
        else await demo(page).locator('input[value="writer-claude"]').press(how);
        await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
        await page.waitForTimeout(2200);
        await expect(chosen(page)).toHaveValue('writer-claude');
        await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      });

    test('a choice made before the story could start stays', async ({ page }) => {
      // The scripts arrive only after the click.
      let release = () => {};
      const clicked = new Promise<void>((resolve) => (release = resolve));
      await page.route('**/*.js', async (route) => {
        await clicked;
        await route.continue();
      });
      await page.goto(path, { waitUntil: 'commit' });
      await card(page, 'writer-claude').click();
      release();
      await bringIntoView(page);
      await expect(page.locator('[data-island="models"]')).toHaveAttribute('data-ready', 'true');
      await page.waitForTimeout(2500);
      await expect(chosen(page)).toHaveValue('writer-claude');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
    });

    test('has one size whatever is chosen, at every width', async ({ page, browserName }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const size = () =>
        picture(page).evaluate((node) => {
          const { width, height } = node.getBoundingClientRect();
          // Firefox gives the same box a few hundred-thousandths of a pixel more or less after a scroll.
          const round = (value: number) => Math.round(value * 100) / 100;
          return { width: round(width), height: round(height) };
        });
      /** How many parts of the picture end outside it, where the window cuts them off. */
      const sticksOut = (font: string) =>
        picture(page).evaluate((node, family) => {
          const win = node as HTMLElement;
          win.style.fontFamily = family;
          const { right } = win.getBoundingClientRect();
          const out = [...win.querySelectorAll('*')].filter(
            (part) => part.getBoundingClientRect().right > right,
          ).length;
          win.style.fontFamily = '';
          return out;
        }, font);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const before = await size();
        // Also in a system font much wider than the one of a Mac, as on Linux.
        for (const font of ['', 'Verdana, sans-serif'])
          expect(await sticksOut(font), `${width}px ${font}`).toBe(0);
        for (const id of [...choosable].reverse()) {
          await card(page, id).click();
          expect(await size(), `${width}px ${id}`).toEqual(before);
        }
        if (browserName === 'chromium') expect(await layoutShift(page), `${width}px`).toBe(0);
      }
    });

    test('Pause in the footer ends it in the final state and takes the button away', async ({
      page,
    }) => {
      await page.goto(path);
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      await pressMotion(page, 'paused');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      await expect(chosen(page)).toHaveValue(BUILT_IN);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(path);
        await bringIntoView(page);
        await expect(chosen(page)).toHaveValue('writer-claude', { timeout: 15_000 });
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
        await expect(chosen(page)).toHaveValue(BUILT_IN);
        await bringIntoView(page);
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
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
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
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      await expectFinal(page);
    });

    test('with reduced motion it stands in its final state, with nothing to control', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await bringIntoView(page);
      await expect(page.locator('[data-island="models"]')).toHaveAttribute('data-ready', 'true');
      await page.waitForTimeout(1500);
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows all its text, the built-in model, and still follows a choice', async ({
        page,
      }) => {
        await page.goto(path);
        await expect(page.getByText(copy.answer)).toBeVisible();
        const hidden = await page.$$eval('main *', (nodes) =>
          nodes
            .filter(
              (n) =>
                !n.closest('.sr, .hum, [aria-hidden], details > :not(summary), .models-swap > *'),
            )
            // The sprite holds the shapes of the marks, not text.
            .filter((n) => !n.closest('svg'))
            // The download button has two forms, and a device shows one of them.
            .filter(
              (n) => !(n.matches('a[data-download]') && getComputedStyle(n).display === 'none'),
            )
            .filter((n) => {
              const { opacity, visibility, display } = getComputedStyle(n);
              return opacity !== '1' || visibility !== 'visible' || display === 'none';
            })
            .map((n) => `${n.tagName} ${n.className}`),
        );
        expect(hidden).toEqual([]);
        await expect(demo(page).locator('.catalog-item')).toHaveCount(11);
        await expectFinal(page);
        await expect(notes(page)).toHaveText([text.builtin]);
        await expect(where(page)).toHaveText([local]);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
        await card(page, 'writer-claude').click();
        await expect(notes(page)).toHaveText(['Claude']);
        await expect(where(page)).toHaveText([cloudLine]);
        const question = page.locator('main details').first();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}
