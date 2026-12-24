import { catalogName } from '@/content/catalog';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { catalog, catalogClaim, catalogRoute } from '../../content/catalog';
import { answersFor } from '../../content/copy';
import { catalogBadges as enBadges } from '../../content/en';
import { integrations as en } from '../../content/en/integrations';
import { trademarksAnchor } from '../../content/nav';
import { catalogBadges as plBadges } from '../../content/pl';
import { integrations as pl } from '../../content/pl/integrations';
import { locales, type Locale } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, testCornerButton } from '../support/feature-page';

const pages = { en, pl };
const badges = { en: enBadges, pl: plBadges };
const groups = { calls: 3, cards: 12, automations: 5, also: 12 } as const;
const inGroup = (group: string) => catalog.filter((product) => product.group === group);
const nameOf = (product: (typeof catalog)[number], locale: Locale) => catalogName(product, locale);
const widths = [320, 390, 768, 1024, 1440];
const CALLS = ['capture-zoom', 'capture-google-meet', 'capture-microsoft-teams'];
/** What a card says about a connection, in either state of its control. */
const connectWord = { en: /connect/i, pl: /połącz/i } as const;
// No release can connect anything today, so the controls and the story are driven on a test page: the
// Integrations page as it will be once a release has every name. A deployed export does not have it.
const releasedPath = (locale: Locale) => `/${locale}/fixtures/integrations/`;
const deployed = Boolean(process.env.E2E_BASE_URL);
const noFixture = 'Local fixture excluded from the deployed export.';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/** The connections that the picture shows as made, and that the story makes one after another. */
const MADE = [
  'actions-connector-gmail',
  'actions-connector-google-calendar',
  'actions-connector-calendar-mac',
];

/** The questions come when a release can connect something (`templates/integrations.tsx`). */
const inApp = [...inGroup('cards'), ...inGroup('automations')].some(
  (product) =>
    !product.notInRelease && catalogRoute(product, catalogClaim(product).status) !== 'coming',
);

const demo = (page: Page) => page.locator('[data-demo="integrations"]');
const strip = (page: Page) => demo(page).locator('.int-strip');
const track = (page: Page) => demo(page).locator('.int-strip-track');
const card = (page: Page, id: string) => demo(page).locator(`[data-product="${id}"]`);
const box = (page: Page, id: string) => card(page, id).locator('input');
/** The word on the control of a card, which is what a visitor presses. */
const control = (page: Page, id: string) => card(page, id).locator('.int-connect');
const button = (page: Page, name: string) => demo(page).getByRole('button', { name });
const checked = (page: Page) =>
  demo(page)
    .locator('input:checked')
    .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
/** What a reader may not see on a page without motion or a script: nothing of the text is held back. */
const hiddenText = (page: Page) =>
  page.$$eval('main *', (nodes) =>
    nodes
      // Left out: what is hidden on purpose. The second copy of the strip is inside `aria-hidden`.
      .filter((n) => !n.closest('.sr, .hum, [aria-hidden], details > :not(summary), input, svg'))
      // The download button has two forms, and a device shows one of them.
      .filter((n) => !(n.matches('a[data-download]') && getComputedStyle(n).display === 'none'))
      .filter((n) => {
        const { opacity, visibility, display } = getComputedStyle(n);
        return opacity !== '1' || visibility !== 'visible' || display === 'none';
      })
      .map((n) => `${n.tagName} ${n.className}`),
  );
const expectFinal = async (page: Page) => {
  await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 15_000 });
  expect(await checked(page)).toEqual(MADE);
};
/** The story watches the lowest of its three cards. */
const bringIntoView = (page: Page) => card(page, MADE.at(-1)!).scrollIntoViewIfNeeded();
const playState = (page: Page) =>
  track(page).evaluate((node) => getComputedStyle(node).animationPlayState);
/** Where the first name of the strip is; it changes while the strip runs. */
const stripX = (page: Page) =>
  strip(page)
    .locator('li')
    .first()
    .evaluate((node) => node.getBoundingClientRect().x);
const expectMoving = async (page: Page) => {
  await expect(strip(page)).toHaveAttribute('data-live', '', { timeout: 15_000 });
  const from = await stripX(page);
  await expect.poll(() => stripX(page)).not.toBe(from);
};
const expectStill = async (page: Page) => {
  await expect.poll(() => playState(page)).toBe('paused');
  // WebKit stops a composited animation a frame or two after the style says so, so wait for two equal
  // places. A running strip moves over ten pixels in this time.
  await expect
    .poll(async () => {
      const from = await stripX(page);
      await page.waitForTimeout(300);
      return (await stripX(page)) - from;
    })
    .toBe(0);
};

/** Presses Motion on or Paused in the footer without scrolling, so the demo stays where it is. */
const pressMotion = (page: Page, which: 'on' | 'paused') =>
  page.evaluate((value) => {
    const group = document.querySelector('footer .foot-tools [role="group"]');
    const buttons = group?.querySelectorAll('button') ?? [];
    (value === 'on' ? buttons[0] : buttons[1])?.click();
  }, which);

/** Two idle moments: the effects of a mounted island have run, and Boot has given it its turn. */
const settle = (page: Page) =>
  page.evaluate(async () => {
    const idle = () =>
      new Promise<void>((resolve) =>
        window.requestIdleCallback
          ? window.requestIdleCallback(() => resolve())
          : window.setTimeout(resolve, 250),
      );
    await idle();
    await idle();
  });

/**
 * Loads the page with less of the watched card on the screen than the story needs: it is registered and
 * waits to be seen, so it has not started and the demo stands in the final state of the server.
 */
const loadWaiting = async (page: Page, path: string) => {
  await page.addInitScript((id) => {
    document.addEventListener('DOMContentLoaded', () => {
      const node = document.querySelector(`[data-demo="integrations"] [data-product="${id}"]`);
      if (!node) return;
      const { top, height } = node.getBoundingClientRect();
      // From below, so the control of the story above the cards is near the screen in every font.
      window.scrollTo(0, window.scrollY + top + height * 0.3 - window.innerHeight);
    });
  }, MADE.at(-1)!);
  await page.goto(path);
  await expect(page.locator('[data-island="integrations-connect"]')).toHaveAttribute(
    'data-ready',
    'true',
  );
  await settle(page);
  await expectFinal(page);
};

for (const locale of locales) {
  const path = pathFor(locale, 'integrations');
  const released = releasedPath(locale);
  const copy = pages[locale];
  const text = copy.demo;
  const titles = {
    calls: text.calls,
    cards: text.followups,
    automations: text.automations,
    also: text.also,
  };

  test.describe(path, () => {
    test('has every section, one h1, one Hum and no link to a page that does not exist', async ({
      page,
      request,
    }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      for (const name of ['top', 'demo', 'how', 'routes', 'download'])
        await expect(page.locator(`section[data-section="${name}"]`)).toHaveCount(1);
      await expect(page.locator('section[data-section="faq"]')).toHaveCount(inApp ? 1 : 0);
      await expect(page.locator('.hum')).toHaveCount(1);
      await expect(page.locator('#page-seat .hum')).toHaveCount(1);
      await expect(page.locator('.steps > li')).toHaveCount(copy.steps.length);
      await expect(page.locator('main details')).toHaveCount(
        inApp ? answersFor(locale, copy.faq).length : 0,
      );
      await expect(page.getByRole('link', { name: copy.trademarks })).toHaveAttribute(
        'href',
        `${pathFor(locale, 'legal')}#${trademarksAnchor[locale]}`,
      );
      const links = await page.$$eval('a[href^="/"]', (nodes) =>
        nodes.map((node) => node.getAttribute('href') ?? ''),
      );
      for (const link of new Set(links)) expect((await request.get(link)).status(), link).toBe(200);
      expect(await page.locator('main').innerText()).not.toMatch(/\bAI\b/);
    });

    testCornerButton(path);

    test('says on the first screen that the connections are coming soon', async ({ page }) => {
      for (const [width, height] of [
        [390, 664],
        [1440, 800],
      ] as const) {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        await expect(page.locator('[data-section="top"] .soon')).toBeInViewport({ ratio: 1 });
      }
      for (const group of Object.keys(groups))
        await expect(demo(page).locator(`[data-group="${group}"] .soon`), group).toHaveCount(
          group === 'calls' ? 0 : 1,
        );
    });

    for (const state of ['today', 'after a release'] as const)
      test(`shows the 32 names in four lists, each with one visible badge (${state})`, async ({
        page,
      }) => {
        test.skip(state !== 'today' && deployed, noFixture);
        await page.goto(state === 'today' ? path : released);
        await expect(demo(page).locator('.int-card')).toHaveCount(32);
        for (const [group, count] of Object.entries(groups)) {
          const list = demo(page).locator(`[data-group="${group}"]`);
          await expect(list.getByRole('heading', { level: 2 })).toHaveText(
            titles[group as keyof typeof titles],
          );
          const items = list.locator('.int-card');
          await expect(items).toHaveCount(count);
          for (const [index, product] of inGroup(group).entries()) {
            // "Native" would say that a name is in Lintel, so one that no release has is `coming`.
            const route =
              state === 'today' && product.route === 'native' && product.notInRelease
                ? 'coming'
                : catalogRoute(product, catalogClaim(product).status);
            const item = items.nth(index);
            await expect(item).toHaveAttribute('data-product', product.id);
            await expect(item.locator('.catalog-item')).toContainText(nameOf(product, locale));
            const badge = item.locator('.catalog-badge');
            await expect(badge).toHaveCount(1);
            await expect(badge).toHaveText(badges[locale][route]);
            await expect(badge).toBeVisible();
          }
        }
        // Only the badges that stand beside a name are explained.
        await expect(page.locator('[data-section="routes"] .catalog-badge')).toHaveText([
          badges[locale].native,
          badges[locale].zapier,
          badges[locale].webhook,
          badges[locale].coming,
        ]);
      });

    for (const url of [path, pathFor(locale, 'home')])
      test(`offers nothing to connect and shows nothing as connected on ${url}`, async ({
        page,
      }) => {
        await page.goto(url);
        const cards = demo(page).locator('.int-card');
        await cards.first().scrollIntoViewIfNeeded();
        await settle(page);
        // Every card is read, so a name that is added later is held to this too. `textContent` has the
        // words that are hidden as well.
        const shown = await cards.evaluateAll((nodes) =>
          nodes.map((node) => ({
            id: node.getAttribute('data-product')!,
            text: node.textContent!,
            route: node.querySelector('.catalog-badge')!.getAttribute('data-route'),
            badge: node.querySelector('.catalog-badge')!.textContent,
          })),
        );
        // Home has one row of each list, the page has every name.
        expect(shown.length).toBeGreaterThanOrEqual(url === path ? 32 : 12);
        for (const { id, text: words } of shown) expect(words, id).not.toMatch(connectWord[locale]);
        for (const native of [
          shown.filter(({ route }) => route === 'native'),
          shown.filter(({ badge }) => badge === badges[locale].native),
        ])
          expect(native.map(({ id }) => id)).toEqual(CALLS);
        await expect(demo(page).locator('.int-card input, .int-connect')).toHaveCount(0);
        await expect(page.locator('[data-island="integrations-connect"]')).toHaveCount(0);
        await expect(demo(page).locator('.int-controls')).toHaveCount(0);
        for (const name of [text.skip, text.replay])
          await expect(button(page, name)).toHaveCount(0);
        await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows all its text, with nothing to connect', async ({ page }) => {
        await page.goto(path);
        await expect(page.getByText(copy.answer)).toBeVisible();
        expect(await hiddenText(page)).toEqual([]);
        await expect(demo(page).locator('.catalog-item')).toHaveCount(32);
        await expect(demo(page).locator('input, button')).toHaveCount(0);
      });
    });

    test('describes the call apps as recording a call, never as something to connect', async ({
      page,
    }) => {
      await page.goto(path);
      const calls = demo(page).locator('[data-group="calls"]');
      await expect(calls.getByRole('heading')).toHaveText(text.calls);
      for (const product of inGroup('calls'))
        await expect(card(page, product.id)).toContainText(
          text.about[product.id as keyof typeof text.about],
        );
      expect(await calls.innerText()).not.toMatch(/integrat|integracj|connect|połącz/i);
      await expect(calls.locator('input, button')).toHaveCount(0);
      // Nor do they move in the strip of what can be connected.
      for (const product of inGroup('calls'))
        await expect(strip(page)).not.toContainText(product.name);
    });

    test('keeps the coming names out of the structured data and llms.txt, with nothing to connect', async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const jsonLd = (
        await page.locator('script[type="application/ld+json"]').allTextContents()
      ).join('\n');
      expect(jsonLd).toContain('BreadcrumbList');
      const llms = await (await request.get('/llms.txt')).text();
      const coming = catalog.filter(
        (product) => Object.keys(groups).includes(product.group) && product.route === 'coming',
      );
      expect(coming.length).toBeGreaterThan(0);
      for (const { id, name } of coming) {
        expect(jsonLd, name).not.toContain(name);
        expect(llms, name).not.toContain(name);
        await expect(box(page, id)).toHaveCount(0);
        await expect(strip(page)).not.toContainText(name);
      }
    });

    for (const { state, theme } of (['today', 'after a release'] as const).flatMap((state) =>
      (['light', 'dark'] as const).map((theme) => ({ state, theme })),
    ))
      test(`fits and is accessible at every width (${theme}, ${state})`, async ({
        page,
        browserName,
      }, info) => {
        test.skip(state !== 'today' && deployed, noFixture);
        test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
        test.slow();
        // Without motion, so no block is caught while it fades in.
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(state === 'today' ? path : released);
          await page.waitForLoadState('networkidle');
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(over, `${width}px`).toBe(0);
          // Nothing of a card may hang out of it, and the control keeps clear of the mark.
          const spilled = await demo(page)
            .locator('.int-card')
            .evaluateAll((cards) =>
              cards
                .filter((node) => {
                  const edge = node.getBoundingClientRect();
                  const mark = node.querySelector('.catalog-logo, .int-glyph');
                  const word = node.querySelector('.int-connect');
                  const overlap =
                    mark &&
                    word &&
                    word.getBoundingClientRect().left < mark.getBoundingClientRect().right;
                  return (
                    overlap ||
                    [...node.querySelectorAll('.catalog-badge, .int-connect, .int-about')].some(
                      (part) => part.getBoundingClientRect().right > edge.right,
                    )
                  );
                })
                .map((node) => node.getAttribute('data-product')),
            );
          expect(spilled, `${width}px`).toEqual([]);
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

    test('keeps the height of its title when the button comes, also in a wide font', async ({
      page,
    }) => {
      test.skip(deployed, noFixture);
      const head = demo(page).locator('[data-group="cards"] .int-group-head');
      for (const width of [320, 412]) {
        await page.setViewportSize({ width, height: 900 });
        // Without motion there is no button, as in the HTML of the server.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(released);
        await page.evaluate(() => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync('body, button { font-family: Verdana, sans-serif !important; }');
          document.adoptedStyleSheets = [sheet];
        });
        await expect(head.getByRole('button')).toHaveCount(0);
        const before = (await head.boundingBox())!.height;
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expect(head.getByRole('button')).toBeVisible({ timeout: 15_000 });
        expect((await head.boundingBox())!.height, `${width}px`).toBe(before);
      }
    });

    for (const state of ['today', 'after a release'] as const)
      test(`does not shift while it loads, plays and is scrolled through (${state})`, async ({
        page,
        browserName,
      }) => {
        test.skip(state !== 'today' && deployed, noFixture);
        test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
        await page.goto(state === 'today' ? path : released);
        await page.waitForLoadState('networkidle');
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        await bringIntoView(page);
        if (state !== 'today') {
          await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
          await expectFinal(page);
        }
        for (let y = 0; y <= height; y += 400) {
          await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
          await page.waitForTimeout(60);
        }
        expect(await layoutShift(page)).toBe(0);
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
      });
  });

  test.describe(`the strip on ${path}`, () => {
    test('is not in the accessibility tree; only its button is', async ({ page }) => {
      await page.goto(path);
      await expect(button(page, text.pause)).toHaveCount(1);
      await expect(strip(page)).toHaveAttribute('aria-hidden', 'true');
      expect(await demo(page).locator('.int-strip-wrap').ariaSnapshot()).toBe(
        `- button "${text.pause}"`,
      );
    });

    test('moves, and the keyboard reaches its button, which pauses and resumes it', async ({
      page,
      browserName,
    }) => {
      await page.goto(path);
      await expectMoving(page);
      const toggle = button(page, text.pause);
      // Off screen until it has the focus, in the same box.
      await expect(toggle).toHaveCSS('clip-path', 'inset(50%)');
      await page.locator('section[data-section="top"] .actions a:visible').focus();
      // WebKit, like Safari, tabs to form controls only; Option+Tab (Alt+Tab here) goes to links as well.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveCSS('clip-path', 'none');
      await page.keyboard.press('Enter');
      const resume = button(page, text.resume);
      await expect(resume).toBeFocused();
      await expect(strip(page)).not.toHaveAttribute('data-live');
      await expectStill(page);
      // The button pauses the strip alone, not the motion of the page.
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');
      await page.keyboard.press('Space');
      await expect(button(page, text.pause)).toBeFocused();
      await expectMoving(page);
    });

    test('stands still while motion is paused in the footer, with no button, and keeps its own pause', async ({
      page,
    }) => {
      await page.goto(path);
      await expectMoving(page);
      await pressMotion(page, 'paused');
      await expectStill(page);
      await expect(demo(page).locator('.int-strip-control button')).toHaveCount(0);
      await pressMotion(page, 'on');
      await expectMoving(page);
      await button(page, text.pause).focus();
      await page.keyboard.press('Enter');
      await pressMotion(page, 'paused');
      await pressMotion(page, 'on');
      await expect(button(page, text.resume)).toHaveCount(1);
      await expectStill(page);
    });

    test('stops off screen and in a hidden tab', async ({ page }) => {
      await page.goto(path);
      await expectMoving(page);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(strip(page)).not.toHaveAttribute('data-live');
      await expect.poll(() => playState(page)).toBe('paused');
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectMoving(page);
      const hide = (hidden: boolean) =>
        page.evaluate((value) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
          document.dispatchEvent(new Event('visibilitychange'));
        }, hidden);
      await hide(true);
      await expect(strip(page)).not.toHaveAttribute('data-live');
      await expectStill(page);
      await hide(false);
      await expectMoving(page);
    });

    test('motion paused and played before it started does not keep it from moving', async ({
      page,
    }) => {
      await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
      await page.goto(path);
      await expect(page.locator('[data-island="integrations-strip"]')).toHaveAttribute(
        'data-ready',
        'true',
      );
      await settle(page);
      await expectStill(page);
      await pressMotion(page, 'on');
      await expectMoving(page);
    });

    for (const still of ['reduced motion', 'forced colours', 'no JavaScript'] as const)
      test.describe(`with ${still}`, () => {
        test.use({ javaScriptEnabled: still !== 'no JavaScript' });
        test('stands as a list of whole names, with nothing to pause', async ({
          page,
          browserName,
        }) => {
          test.skip(
            still === 'forced colours' && browserName === 'webkit',
            'WebKit has no forced colours',
          );
          if (still === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
          if (still === 'forced colours') await page.emulateMedia({ forcedColors: 'active' });
          await page.goto(path);
          await expect(track(page)).toHaveCSS('animation-name', 'none');
          const names = strip(page).locator('li').filter({ visible: true });
          await expect(names).toHaveCount(15);
          const edge = await page.evaluate(() => document.documentElement.clientWidth);
          for (const { left, right } of await names.evaluateAll((nodes) =>
            nodes.map((node) => node.getBoundingClientRect().toJSON()),
          )) {
            expect(left).toBeGreaterThanOrEqual(0);
            expect(right).toBeLessThanOrEqual(edge);
          }
          await expect(demo(page).locator('.int-strip-control button')).toHaveCount(0);
        });
      });
  });

  test.describe(`the demo on ${released}`, () => {
    test.skip(deployed, noFixture);

    test('a coming name has nothing to connect, released or not', async ({ page }) => {
      await page.goto(released);
      await expect(demo(page).locator('.int-card input')).toHaveCount(16);
      for (const product of catalog.filter(({ route }) => route === 'coming')) {
        await expect(box(page, product.id)).toHaveCount(0);
        await expect(strip(page)).not.toContainText(product.name);
      }
    });

    test('plays once by itself, ends in the state of the server and can be replayed', async ({
      page,
    }) => {
      await page.goto(released);
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      // One connection after another. The default waits of `poll` are longer than a beat.
      const soon = { intervals: [50] };
      for (const made of [0, 1, 2])
        await expect.poll(() => checked(page), soon).toEqual(MADE.slice(0, made));
      await expectFinal(page);
      await button(page, text.replay).click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing');
      await expectFinal(page);
    });

    test('Replay plays at once on a small phone, where the last card is below the screen', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.goto(released);
      await bringIntoView(page);
      // The story that plays by itself has to be over, or it waits off screen with Skip in this place.
      await button(page, text.skip).click({ timeout: 15_000 });
      const replay = button(page, text.replay);
      await expect(replay).toBeVisible();
      // In the upper part of the screen: the last card starts about 500 px below the button.
      await replay.evaluate((node) =>
        window.scrollBy({ top: node.getBoundingClientRect().top - 200, behavior: 'instant' }),
      );
      await expect(card(page, MADE.at(-1)!)).not.toBeInViewport();
      await replay.click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 1000 });
      await expectFinal(page);
    });

    test('its title fits 320 px in a wide font with the text spacing of WCAG 1.4.12', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(released);
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(
          '* { font-family: Verdana, sans-serif !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
        );
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBe(0);
    });

    test('a card is connected and disconnected with the pointer and the keyboard', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(released);
      const id = 'actions-connector-linear';
      const word = control(page, id);
      const name = text.connectName.replace('{name}', 'Linear');
      await expect(card(page, id).getByRole('checkbox', { name })).not.toBeChecked();
      await expect(word.getByText(text.connect, { exact: true })).toBeVisible();
      await expect(word.getByText(text.connected, { exact: true })).toBeHidden();
      // The size only: a press may scroll the card into view.
      const size = () =>
        card(page, id).evaluate((node) => {
          const { width, height } = node.getBoundingClientRect();
          return { width, height };
        });
      const before = await size();
      // The keyboard first: after a click, Firefox shows no ring on the box that already has the focus.
      await box(page, id).focus();
      await page.keyboard.press('Space');
      await expect(box(page, id)).toBeChecked();
      await expect(word.locator('input + span')).toHaveCSS('outline-style', 'solid');
      await page.keyboard.press('Space');
      await expect(box(page, id)).not.toBeChecked();
      await word.click();
      await expect(box(page, id)).toBeChecked();
      await expect(word.getByText(text.connected, { exact: true })).toBeVisible();
      await expect(word.getByText(text.connect, { exact: true })).toBeHidden();
      expect(await size()).toEqual(before);
    });

    test('Skip goes to the end at once and the focus stays on the button', async ({ page }) => {
      await page.goto(released);
      await bringIntoView(page);
      const skip = button(page, text.skip);
      await skip.focus({ timeout: 15_000 });
      await page.keyboard.press('Enter');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      expect(await checked(page)).toEqual(MADE);
      await expect(button(page, text.replay)).toBeFocused();
      // and nothing goes on in the background
      await page.waitForTimeout(2200);
      await expectFinal(page);
    });

    test('a card pressed while the story plays takes it over and stays', async ({ page }) => {
      await page.goto(released);
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      await control(page, 'actions-connector-linear').click();
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      const chosen = await checked(page);
      expect(chosen).toContain('actions-connector-linear');
      await page.waitForTimeout(2200);
      expect(await checked(page)).toEqual(chosen);
    });

    test('a card pressed before the story could start stays', async ({ page }) => {
      await loadWaiting(page, released);
      // Pressed from a script, so the page does not scroll the story into view first.
      await box(page, 'actions-connector-gmail').evaluate((node) => (node as HTMLElement).click());
      await bringIntoView(page);
      await page.waitForTimeout(2500);
      await expect(box(page, 'actions-connector-gmail')).not.toBeChecked();
      await expect(demo(page)).toHaveAttribute('data-phase', 'done');
      expect(await checked(page)).toEqual(MADE.slice(1));
    });

    test('Pause in the footer ends it in the final state and takes the button away', async ({
      page,
    }) => {
      await page.goto(released);
      await bringIntoView(page);
      await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
      await pressMotion(page, 'paused');
      await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
      expect(await checked(page)).toEqual(MADE);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    for (const stop of ['Pause', 'reduced motion'] as const)
      test(`${stop} while it waits off screen ends it in the final state`, async ({ page }) => {
        await page.goto(released);
        await bringIntoView(page);
        await expect(demo(page)).toHaveAttribute('data-phase', 'playing', { timeout: 15_000 });
        // The cards leave the view while it plays, and the story waits for them to come back.
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(150);
        if (stop === 'Pause') await pressMotion(page, 'paused');
        else await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(demo(page)).toHaveAttribute('data-phase', 'done', { timeout: 500 });
        expect(await checked(page)).toEqual(MADE);
        await bringIntoView(page);
        // Nothing starts again, and there is nothing to control.
        await page.waitForTimeout(600);
        await expectFinal(page);
        await expect(demo(page).getByRole('button', { name: text.replay })).toHaveCount(0);
      });

    test('Pause and Play before it has played leave it free to start on its own in view', async ({
      page,
    }) => {
      await loadWaiting(page, released);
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
      await loadWaiting(page, released);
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
      await page.goto(released);
      await bringIntoView(page);
      await expect(page.locator('[data-island="integrations-connect"]')).toHaveAttribute(
        'data-ready',
        'true',
      );
      await page.waitForTimeout(1500);
      await expectFinal(page);
      await expect(demo(page).getByRole('button')).toHaveCount(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows all its text and the three connections, and a card still follows a press', async ({
        page,
      }) => {
        await page.goto(released);
        await expect(page.getByText(copy.answer)).toBeVisible();
        expect(await hiddenText(page)).toEqual([]);
        await expect(demo(page).locator('.catalog-item')).toHaveCount(32);
        await expectFinal(page);
        await expect(demo(page).getByRole('button')).toHaveCount(0);
        await control(page, 'actions-connector-linear').click();
        await expect(box(page, 'actions-connector-linear')).toBeChecked();
        const question = page.locator('main details').first();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}
