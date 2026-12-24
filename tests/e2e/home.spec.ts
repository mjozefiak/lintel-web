import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { answersFor, homeCopy } from '../../content/copy';
import { answerAllowed } from '../../lib/jsonld';
import { pathFor } from '../../lib/seo';
import { getClaimEvidence } from '../../scripts/lib/claim-evidence.mjs';

/** The home page of v7 (step 2.7). A build without the design flag keeps the old home (legacy.spec.ts). */
const locales = ['en', 'pl'] as const;

/** The sections in the order of the spec. */
const SECTIONS = [
  'top',
  'band',
  'how',
  'dictation',
  'notes',
  'privacy',
  'models',
  'integrations',
  'launcher',
  'compare',
  'faq',
  'download',
];

const hum = (page: Page) =>
  page.evaluate(() => {
    const nodes = document.querySelectorAll('.hum');
    return {
      count: nodes.length,
      seat: nodes[0]?.parentElement?.id ?? null,
      air: nodes[0]?.classList.contains('is-air') ?? false,
    };
  });

async function toTop(page: Page, selector: string) {
  await page.evaluate((s) => {
    document.querySelector(s)!.scrollIntoView({ behavior: 'instant', block: 'center' });
  }, selector);
}

/** Scrolls through the whole page, so every lazy demo loads. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(40);
  }
}

for (const locale of locales) {
  test.describe(`/${locale}/`, () => {
    const copy = homeCopy[locale];

    test('has the sections of the spec, in order', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const found = await page
        .locator('main > section[id], main > .sb-slot')
        .evaluateAll((nodes) => nodes.map((node) => node.id || 'band'));
      expect(found).toEqual(SECTIONS);
    });

    test('starts with the headline, and one Hum after it in the seat of the hero', async ({
      page,
    }) => {
      await page.goto(`/${locale}/`);
      await expect(page.locator('h1')).toHaveText(copy.title);
      await page.waitForLoadState('networkidle');
      expect(await hum(page)).toMatchObject({ count: 1, seat: 'mascot-slot' });
      // In the markup Hum comes after the headline, so it cannot be painted before it.
      const after = await page.evaluate(
        () =>
          !!(
            document.querySelector('h1')!.compareDocumentPosition(document.querySelector('.hum')!) &
            Node.DOCUMENT_POSITION_FOLLOWING
          ),
      );
      expect(after).toBe(true);
      // The headline does not change when the page has loaded.
      await expect(page.locator('h1')).toHaveText(copy.title);
    });

    test('keeps a word with a hyphen on one line in the headline', async ({ page }) => {
      const words = copy.title.match(/\S*-\S*/g) ?? [];
      test.skip(!words.length, 'no such word in this language');
      await page.goto(`/${locale}/`);
      for (const width of [320, 390, 768, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const lines = await page.locator('h1 .nw').evaluateAll((nodes) =>
          nodes.map((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return [node.textContent, range.getClientRects().length];
          }),
        );
        expect(lines, `${width}px`).toEqual(words.map((word) => [word, 1]));
      }
    });

    // The window is below the first screen here, so the focus is what scrolls it into view.
    test('the focus stays on a card of the hero that it scrolls into view', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      const focused = () =>
        page.evaluate(() => Boolean(document.activeElement?.closest('.hero-cards')));
      await page.goto(`/${locale}/`);
      const undo = page.locator('.hero-undo').first();
      // The button of the server HTML is hidden and takes no focus; the one of the demo does.
      await expect(undo).toBeVisible({ timeout: 15_000 });
      // Then it waits to be seen, so the focus itself has to stop it (`onCardFocus`).
      await page.waitForLoadState('networkidle');
      await undo.focus();
      await expect(undo).toBeInViewport();
      // Longer than the story needs to start and to take the cards away.
      await page.waitForTimeout(1500);
      expect(await focused()).toBe(true);
      await expect(page.locator('[data-demo="hero"]')).toHaveAttribute('data-phase', 'ready');
    });

    test('the focus stays on a card of the hero that takes it as soon as it can', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      // Before the demo has registered its story, so the focus event cannot stop it.
      await page.addInitScript(() => {
        const watch = new MutationObserver(() => {
          const button = document.querySelector<HTMLElement>('.hero-undo');
          button?.focus();
          if (button && button === document.activeElement) watch.disconnect();
        });
        watch.observe(document, { childList: true, subtree: true, attributes: true });
      });
      await page.goto(`/${locale}/`);
      await expect(page.locator('.hero-undo').first()).toBeFocused({ timeout: 15_000 });
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      await expect(page.locator('.hero-undo').first()).toBeFocused();
    });

    test('does not scroll sideways with the text spacing of WCAG 1.4.12', async ({ page }) => {
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}/`);
        await page.evaluate(() => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(
            '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }',
          );
          document.adoptedStyleSheets = [sheet];
        });
        const pill = page.locator('.pill').last();
        await pill.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const over = await page
          .locator('.home-how .pill')
          .evaluateAll(
            (pills) =>
              pills.filter((node) => node.getBoundingClientRect().right > innerWidth).length,
          );
        expect(over, `${width}`).toBe(0);
      }
    });

    test('paints the headline as its largest first content', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'the budget is measured in Chromium');
      await page.addInitScript(() => {
        const w = window as unknown as { lcp: string };
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            // Each sentence of the headline is an element of its own inside the h1.
            w.lcp =
              (entry as unknown as { element?: Element }).element?.closest('h1')?.tagName ?? '';
        }).observe({ type: 'largest-contentful-paint', buffered: true });
      });
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => (window as unknown as { lcp: string }).lcp)).toBe('H1');
    });

    test('takes Hum to the band, to the corner and back', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      for (const [target, seat] of [
        ['.sb-slot', 'band-seat'],
        ['#privacy', 'corner-seat'],
        ['#top h1', 'mascot-slot'],
      ] as const) {
        await toTop(page, target);
        await expect.poll(() => hum(page), target).toEqual({ count: 1, seat, air: false });
      }
    });

    test('has Hum listen and think along with the story in the hero', async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { poses: string[] };
        w.poses = [];
        new MutationObserver((records) => {
          for (const { target } of records) {
            const node = target as Element;
            if (node.matches('#mascot-slot .mx-hum'))
              w.poses.push(node.getAttribute('data-state')!);
          }
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-state'] });
      });
      await page.goto(`/${locale}/`);
      // The story starts when its window is on screen: on a small phone that takes a scroll. Where the
      // window is whole on screen, nothing scrolls: with the band in the first screen a scroll takes Hum there.
      // The demo replaces the server's markup once it has loaded, so wait for that before scrolling to it.
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => {
        const demo = document.querySelector('[data-demo="hero"]');
        if (demo && demo.getBoundingClientRect().bottom > window.innerHeight)
          demo.scrollIntoView({ block: 'center' });
      });
      await expect
        .poll(() => page.evaluate(() => (window as unknown as { poses: string[] }).poses), {
          timeout: 30_000,
        })
        .toEqual(expect.arrayContaining(['listening', 'thinking', 'acting']));
    });

    test('shows eight questions, and only those in its structured data', async ({ page }) => {
      const answers = answersFor(locale, copy.faq);
      expect(answers).toHaveLength(8);
      await page.goto(`/${locale}/`);
      const shown = await page
        .locator('#faq details')
        .evaluateAll((nodes) =>
          nodes.map((node) => [
            node.querySelector('summary')!.textContent,
            node.querySelector('p')!.textContent,
          ]),
        );
      expect(shown).toEqual(answers.map(({ question, answer }) => [question, answer]));

      const json = await page.locator('script[type="application/ld+json"]').textContent();
      const graph = JSON.parse(json!)['@graph'] as { '@type': string; mainEntity?: unknown }[];
      expect(graph.map((node) => node['@type'])).toEqual(
        expect.arrayContaining([
          'Organization',
          'WebSite',
          'SoftwareApplication',
          'BreadcrumbList',
        ]),
      );
      type Question = { name: string; acceptedAnswer: { text: string } };
      const faq = graph.find((node) => node['@type'] === 'FAQPage')?.mainEntity as
        Question[] | undefined;
      const verification = await getClaimEvidence();
      expect((faq ?? []).map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text])).toEqual(
        answers
          .filter((answer) => answerAllowed(answer, verification))
          .map(({ question, answer }) => [question, answer]),
      );
    });

    test('fetches the file with a mouse, and leads to the Download page on a phone', async ({
      page,
    }, info) => {
      const phone = info.project.use.hasTouch;
      const download = pathFor(locale, 'download');
      await page.goto(`/${locale}/`);
      for (const block of ['header .nav-bar .tools', '#top .actions', '#download']) {
        // One link only: the other is not shown, takes no focus and is not read out.
        const link = page.locator(block).getByRole('link', { name: /^(Download|Pobierz)/ });
        await expect(link, block).toHaveCount(1);
        await expect(link, block).toHaveAttribute('href', phone ? download : /\.dmg$/);
      }
      if (phone) await expect(page.locator('a[href$=".dmg"]:visible')).toHaveCount(0);
      // On the Download page a phone can still fetch the file; a build that knows no release leads to the list.
      await page.goto(download);
      const file = page.locator('#main .feature-actions a.btn');
      await expect(file).toHaveCount(1);
      await expect(file).toBeVisible();
      await expect(file).toHaveAttribute('href', /\.dmg$|\/releases$/);
    });

    test('has no Beta label on a download, and no upload counter', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const downloads = page.locator('a[href$=".dmg"]');
      // The header, the hero and the last section; the header has one more in its phone menu.
      expect(await downloads.count()).toBeGreaterThanOrEqual(3);
      for (const link of await downloads.all())
        expect(await link.textContent()).not.toMatch(/beta/i);
      const text = await page.locator('main').textContent();
      expect(text).not.toMatch(locale === 'en' ? /\b0 uploads\b/i : /\b0 wysyłek\b/i);
    });

    for (const colorScheme of ['dark', 'light'] as const) {
      test(`has no axe violations with a ${colorScheme} system (WCAG 2.2 AA)`, async ({ page }) => {
        test.setTimeout(90_000);
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto(`/${locale}/`);
        await scrollThrough(page);
        await page.waitForLoadState('networkidle');
        // Back to the top: axe calls a link obscured while it lies under the sticky header. The links of
        // the footer have a check of their own (target-size.spec.ts).
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          results.violations.map(
            (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
          ),
        ).toEqual([]);
      });
    }

    test('has no sideways scroll and no id twice, from 320 to 1440 pixels', async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, 'sets its own widths');
      test.setTimeout(120_000);
      for (const width of [320, 390, 768, 1024, 1440]) {
        for (const forcedColors of ['none', 'active'] as const) {
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({ forcedColors });
          await page.goto(`/${locale}/`);
          await scrollThrough(page);
          await page.waitForLoadState('networkidle');
          const found = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            twice: [...document.querySelectorAll('[id]')]
              .map((node) => node.id)
              .filter((id, i, all) => all.indexOf(id) !== i),
          }));
          expect(found, `${width}px, forced colours ${forcedColors}`).toEqual({
            overflow: 0,
            twice: [],
          });
          // The system font of a visitor can be much wider than the one of a Mac, as on Linux.
          const wide = await page.evaluate(() => {
            for (const node of document.querySelectorAll<HTMLElement>('main, main *'))
              if (!getComputedStyle(node).fontFamily.includes('mono'))
                node.style.fontFamily = 'Verdana, sans-serif';
            return document.documentElement.scrollWidth - document.documentElement.clientWidth;
          });
          expect(wide, `${width}px, wide font`).toBe(0);
        }
      }
    });

    test('moves nothing while it is scrolled through', async ({ page }) => {
      test.setTimeout(60_000);
      await page.addInitScript(() => {
        const w = window as unknown as { shifts: string[] };
        w.shifts = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const { value, hadRecentInput, sources } = entry as unknown as {
              value: number;
              hadRecentInput: boolean;
              sources: { node: Element | null }[];
            };
            if (!hadRecentInput)
              w.shifts.push(
                `${value}: ${sources.map((s) => `${s.node?.nodeName}.${s.node?.className}`).join(', ')}`,
              );
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      await scrollThrough(page);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => (window as unknown as { shifts: string[] }).shifts)).toEqual(
        [],
      );
    });

    test('runs no animation while motion is paused', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('lintel-motion', 'paused'));
      await page.goto(`/${locale}/`);
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused');
      await scrollThrough(page);
      await toTop(page, '#how');
      await page.waitForLoadState('networkidle');
      const running = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((animation) => animation.playState === 'running')
          .map((animation) => (animation as CSSAnimation).animationName ?? 'transition'),
      );
      expect(running).toEqual([]);
    });

    test('never lets Hum cover the control that has the focus', async ({ page, browserName }) => {
      test.setTimeout(120_000);
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      // WebKit, like Safari, tabs to form controls only; Option+Tab (Alt+Tab here) goes to links as well.
      const key = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      const covered: string[] = [];
      for (let i = 0; i < 150; i++) {
        await page.keyboard.press(key);
        await expect.poll(async () => (await hum(page)).air).toBe(false);
        const hit = await page.evaluate(() => {
          const focus = document.activeElement;
          const sq = document.querySelector('.hum-sq');
          if (!focus || focus === document.body || !sq || focus.closest('.corner, .hum'))
            return null;
          // The corner button gives way to a control that it would cover: it is not there to be seen, nor Hum.
          if (sq.closest('.corner[data-away]')) return null;
          const f = focus.getBoundingClientRect();
          const h = sq.getBoundingClientRect();
          return f.width > 0 &&
            h.left < f.right &&
            h.right > f.left &&
            h.top < f.bottom &&
            h.bottom > f.top
            ? focus.outerHTML.slice(0, 80)
            : null;
        });
        if (hit) covered.push(hit);
      }
      expect(covered).toEqual([]);
    });

    for (const javaScriptEnabled of [true, false]) {
      // What no release has yet is said on the first screen, on the window that shows it.
      test(`shows the sign of the demo on the first screen, ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async ({
        browser,
        isMobile,
      }) => {
        const context = await browser.newContext({
          javaScriptEnabled,
          // The height of a small phone with the bars of its browser.
          viewport: isMobile ? { width: 390, height: 664 } : { width: 1440, height: 800 },
        });
        const page = await context.newPage();
        await page.goto(`/${locale}/`);
        await page.waitForLoadState('networkidle');
        const sign = page.locator('.hero-story > .soon');
        await expect(sign).toBeInViewport({ ratio: 1 });
        await expect(sign).toHaveText(
          locale === 'en' ? 'Follow-ups: coming soon' : 'Dalsze kroki: wkrótce',
        );
        // Nothing lies over it, Hum neither: its ends and its middle are its own.
        const covered = await sign.evaluate((node) => {
          const { left, right, top, bottom } = node.getBoundingClientRect();
          const y = (top + bottom) / 2;
          return [left + 8, (left + right) / 2, right - 8].filter(
            (x) => !node.contains(document.elementFromPoint(x, y)),
          );
        });
        expect(covered).toEqual([]);
        const hum = await page
          .locator('.hero-story ~ .hum-seat, .home-stage > .hum-seat')
          .boundingBox();
        const box = (await sign.boundingBox())!;
        expect(
          hum!.x >= box.x + box.width || hum!.x + hum!.width <= box.x,
          'Hum beside the sign',
        ).toBe(true);
        await context.close();
      });
    }

    const step = (page: Page) => page.locator('.how-pill').getAttribute('data-step');
    /** The step's middle to the middle of the screen. */
    const reach = (page: Page, index: number) =>
      page
        .locator('#how .step')
        .nth(index)
        .evaluate((node) => {
          node.scrollIntoView({ behavior: 'instant', block: 'center' });
          window.scrollBy({ top: -40, behavior: 'instant' });
        });
    /** Which state shows, and the size of the box. */
    const pill = (page: Page) =>
      page.locator('.how-pill').evaluate((box) => ({
        shown: [...box.querySelectorAll('.pill-state')]
          .filter((state) => getComputedStyle(state).visibility === 'visible')
          .map((state) => state.getAttribute('data-n')),
        size: [box.clientWidth, box.clientHeight],
      }));

    test('has the pill follow the steps, in a box of one size', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      // The server renders the last state.
      expect((await pill(page)).shown).toEqual(['4']);
      const { size } = await pill(page);
      for (const index of [0, 1, 2, 3, 1]) {
        await reach(page, index);
        await expect.poll(() => step(page), `step ${index + 1}`).toBe(String(index + 1));
        expect(await pill(page)).toEqual({ shown: [String(index + 1)], size });
        // The state that speaks of follow-ups keeps its sign.
        await expect(page.locator(`.pill-state[data-n="${index + 1}"] .soon`)).toHaveCount(
          index < 3 ? 0 : 1,
        );
      }
    });

    test('keeps the pill in its final state for reduced motion and after Pause', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/${locale}/`);
      await reach(page, 1);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('.how-pill .island[data-ready="true"]')).toHaveCount(1);
      expect((await pill(page)).shown).toEqual(['4']);

      // Motion on again: it follows. Pause: it goes back to the end.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await reach(page, 0);
      await expect.poll(() => step(page)).toBe('1');
      await page
        .getByRole('contentinfo')
        .getByRole('button', { name: locale === 'en' ? 'Paused' : 'Wstrzymane' })
        .click();
      await reach(page, 0);
      await expect.poll(() => step(page)).toBe('4');
    });

    test('has the pill in its final state without JavaScript', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`/${locale}/`);
      await reach(page, 0);
      expect((await pill(page)).shown).toEqual(['4']);
      await context.close();
    });

    test('is complete without JavaScript', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`/${locale}/`);
      for (const id of SECTIONS.filter((id) => id !== 'band'))
        await expect(page.locator(`section#${id}`), id).toBeVisible();
      await expect(page.locator('#faq details')).toHaveCount(8);
      for (const demo of ['.hero-story', '.dict', '.notes', '.launch'])
        await expect(page.locator(demo), demo).toBeVisible();
      await context.close();
    });
  });
}
