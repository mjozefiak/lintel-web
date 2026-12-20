import { expect, test, type Page } from '@playwright/test';

// The test server applies the real CSP (see seo.spec.ts); the wider-font test injects a style tag.
test.use({ bypassCSP: true });

const widths = [320, 390, 768, 1440];
const locales = ['en', 'pl'] as const;

async function boxes(page: Page) {
  return page.$$eval('[data-demo]', (nodes) =>
    nodes.map((n) => {
      const r = n.getBoundingClientRect();
      return {
        demo: (n as HTMLElement).dataset.demo,
        w: Math.round(r.width),
        h: Math.round(r.height),
      };
    }),
  );
}

for (const locale of locales) {
  for (const width of widths) {
    test.describe(`/${locale}/ at ${width}px`, () => {
      test.use({ viewport: { width, height: 900 } });

      test('has no horizontal overflow', async ({ page }) => {
        await page.goto(`/${locale}/`);
        await page.waitForLoadState('networkidle');
        const [scroll, client] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(scroll).toBeLessThanOrEqual(client);
      });

      test('keeps every reserved demo box the same size in every state', async ({ page }) => {
        await page.goto(`/${locale}/`);
        await page.waitForLoadState('networkidle');
        const initial = await boxes(page);
        expect(initial.map((b) => b.demo).sort()).toEqual(
          ['dictate', 'hero', 'launcher', 'record', 'tile', 'tile'].sort(),
        );
        for (const box of initial) expect(box.h, `${box.demo} height`).toBeGreaterThan(100);

        // states a visitor can reach: other theme, scrolled to the end, back to the top, pointer over the hero
        await page.goto(`/${locale}/?theme=light`);
        await page.waitForLoadState('networkidle');
        expect(await boxes(page)).toEqual(initial);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.mouse.move(width / 2, 200);
        expect(await boxes(page)).toEqual(initial);
        await page.evaluate(() => window.scrollTo(0, 0));
        expect(await boxes(page)).toEqual(initial);
      });
    });
  }
}

// The home stats are four cards: one row of four from 861px, two columns of two below, as on production.
// The grid is `.stats` in the land-stats screen; the "around" strip is `.stats.mini-stats`
// (same class, its own rules) and is deliberately left out. L0 decision 2026-12-19: the "0 uploads" card stays.
for (const locale of locales) {
  test(`the four home stats are one row of four from 861px and two rows of two below, without overlap or sideways scroll (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto(`/${locale}/`);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    const sweep = new Set<number>([
      320, 359, 360, 390, 480, 481, 599, 600, 601, 768, 860, 861, 1440,
    ]);
    for (let w = 320; w <= 1440; w += 20) sweep.add(w);
    for (const width of [...sweep].sort((a, b) => a - b)) {
      await page.setViewportSize({ width, height: 900 });
      const grid = await page.evaluate(() => {
        const el = document.querySelector('[data-screen="land-stats"] .stats') as HTMLElement;
        const cards = [...el.children] as HTMLElement[];
        const rects = cards.map((c) => c.getBoundingClientRect());
        const overlap: string[] = [];
        rects.forEach((a, i) =>
          rects.forEach((b, j) => {
            if (j <= i) return;
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (w > 0.5 && h > 0.5) overlap.push(`${i}/${j}`);
          }),
        );
        return {
          columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
          cards: cards.length,
          rows: new Set(rects.map((r) => Math.round(r.top))).size,
          overlap,
          // Scoped to the stats: the PL header overflows by up to 19px at 910 to 929px on production too.
          scrollsSideways:
            el.scrollWidth > el.clientWidth ||
            rects.some((r) => r.left < -0.5 || r.right > window.innerWidth + 0.5),
          clipped: cards.flatMap((card, i) => {
            const tile = rects[i]!;
            return [card, ...card.querySelectorAll<HTMLElement>('*')]
              .filter((node) => {
                if (getComputedStyle(node).display === 'inline') return false;
                const box = node.getBoundingClientRect();
                return (
                  node.scrollWidth > node.clientWidth ||
                  box.left < tile.left - 0.5 ||
                  box.right > tile.right + 0.5
                );
              })
              .map((node) => node.className || node.tagName);
          }),
        };
      });
      const wide = width >= 861;
      expect(grid.cards, `${width}px cards`).toBe(4);
      expect(grid.columns, `${width}px columns`).toBe(wide ? 4 : 2);
      expect(grid.rows, `${width}px rows`).toBe(wide ? 1 : 2);
      expect(grid.overlap, `${width}px overlap`).toEqual([]);
      expect(grid.scrollsSideways, `${width}px sideways scroll`).toBe(false);
      expect(grid.clipped, `${width}px clipped`).toEqual([]);
    }
  });
}

test('the page height does not change while scrolling, even with a wider fallback font', async ({
  page,
}) => {
  // CI runners have no SF Pro: a wider font moves line breaks, which exposed a size guess once.
  await page.goto('/pl/');
  await page.addStyleTag({
    content: 'body,button{font-family:"DejaVu Sans",Verdana,sans-serif!important}',
  });
  await page.waitForLoadState('networkidle');
  const before = await page.evaluate(() => document.documentElement.scrollHeight);
  const steps = Math.ceil(before / 600);
  for (let i = 0; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), i * 600);
    await page.waitForTimeout(40);
  }
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(before);
});

// Here and not in blocks.spec.ts, because the cross-engine pass runs this file: Firefox uses the fallback.
test('the reveal of the new pages hides blocks below the screen and shows them all', async ({
  page,
}) => {
  await page.goto('/en/fixtures/');
  // The blocks that are not at their final state yet, and among them those that cannot be seen.
  const blocks = () =>
    page.$$eval('.rv, .rv-l, .rv-s', (nodes) => {
      let unfinished = 0;
      let hidden = 0;
      for (const node of nodes) {
        const { transform, opacity } = getComputedStyle(node);
        const { a, d, e, f } = new DOMMatrix(transform === 'none' ? '' : transform);
        const moved = [a - 1, d - 1, e, f].some((off) => Math.abs(off) > 0.01);
        if (moved || opacity !== '1') unfinished++;
        if (opacity === '0') hidden++;
      }
      return { unfinished, hidden };
    });
  await expect.poll(async () => (await blocks()).hidden).toBeGreaterThan(0);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 300) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await page.waitForTimeout(40);
  }
  await expect.poll(async () => (await blocks()).unfinished).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
});

test('the two tiles are the same height', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/');
  const tiles = (await boxes(page)).filter((b) => b.demo === 'tile');
  expect(tiles).toHaveLength(2);
  expect(tiles[0]?.h).toBe(tiles[1]?.h);
});

const DARK = { background: 'rgb(22, 19, 16)', tag: '#161310' };
const LIGHT = { background: 'rgb(246, 243, 237)', tag: '#F6F3ED' };
const COLORS = { dark: DARK, light: LIGHT };
const oldPages = ['/en/', '/pl/', '/en/legal/', '/pl/informacje-prawne/'];

/** What the page shows: its colours, the CSS `color-scheme`, and the theme tags for both systems. */
async function expectTheme(
  page: Page,
  shown: 'dark' | 'light',
  tags: { dark: string; light: string },
) {
  await expect(page.locator('body')).toHaveCSS('background-color', COLORS[shown].background);
  await expect(page.locator('html')).toHaveCSS('color-scheme', shown);
  await expect(page.locator('meta[name="color-scheme"]')).toHaveCount(1);
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
  for (const system of ['dark', 'light'] as const)
    await expect(
      page.locator(`meta[name="theme-color"][media="(prefers-color-scheme: ${system})"]`),
    ).toHaveAttribute('content', tags[system]);
}
const systemTags = { dark: DARK.tag, light: LIGHT.tag };
const themeButton = (page: Page) =>
  page.locator('header').getByRole('button', { name: /theme|motyw/i });
const storedTheme = (page: Page) => page.evaluate(() => localStorage.getItem('lintel-theme'));

for (const colorScheme of ['dark', 'light'] as const) {
  test(`a ${colorScheme} system gives a ${colorScheme} page until the visitor picks a theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const path of oldPages) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('html'), path).not.toHaveAttribute('data-theme');
      await expectTheme(page, colorScheme, systemTags);
    }
    // it also follows a change while the page is open
    const other = colorScheme === 'dark' ? 'light' : 'dark';
    await page.emulateMedia({ colorScheme: other });
    await expectTheme(page, other, systemTags);
  });

  test(`a ${colorScheme} system gives a ${colorScheme} page without JavaScript`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, colorScheme });
    const page = await context.newPage();
    for (const path of [...oldPages, '/missing/', '/en/fixtures/']) {
      await page.goto(path);
      await expectTheme(page, colorScheme, systemTags);
    }
    await context.close();
  });

  test(`the theme button goes through system, light and dark on a ${colorScheme} system`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/en/');
    const button = themeButton(page);
    await expect(button).toHaveAccessibleName('Theme: system. Change theme');
    for (const theme of ['light', 'dark'] as const) {
      await button.click();
      const tags = { dark: COLORS[theme].tag, light: COLORS[theme].tag };
      await expectTheme(page, theme, tags);
      expect(await storedTheme(page)).toBe(theme);
      // kept after a reload and on another page
      for (const path of ['/en/', '/en/legal/', '/en/']) {
        await page.goto(path);
        await expect(button).toHaveAccessibleName(`Theme: ${theme}. Change theme`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectTheme(page, theme, tags);
      }
    }
    await button.click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    await expectTheme(page, colorScheme, systemTags);
    expect(await storedTheme(page)).toBeNull();
  });
}

test('?theme= wins over the stored theme for one page view and is not stored', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/en/?theme=dark');
  await expectTheme(page, 'dark', { dark: DARK.tag, light: DARK.tag });
  expect(await storedTheme(page)).toBeNull();
  await page.evaluate(() => localStorage.setItem('lintel-theme', 'dark'));
  await page.goto('/en/?theme=light');
  await expectTheme(page, 'light', { dark: LIGHT.tag, light: LIGHT.tag });
  expect(await storedTheme(page)).toBe('dark');
  await page.goto('/en/');
  await expectTheme(page, 'dark', { dark: DARK.tag, light: DARK.tag });
});

test('with blocked storage the page follows the system and the button still works', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    }),
  );
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/en/');
  await expectTheme(page, 'dark', systemTags);
  await themeButton(page).click();
  await expectTheme(page, 'light', { dark: LIGHT.tag, light: LIGHT.tag });
  await page.reload();
  await expectTheme(page, 'dark', systemTags);
  expect(errors).toEqual([]);
});

const tagsOf = (theme: 'dark' | 'light') => ({ dark: COLORS[theme].tag, light: COLORS[theme].tag });

test('the 404 page takes a stored or requested theme, theme-color tags included', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => localStorage.setItem('lintel-theme', 'light'));
  await page.goto('/missing/');
  await page.waitForLoadState('networkidle');
  await expectTheme(page, 'light', tagsOf('light'));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/missing/?theme=dark');
  await page.waitForLoadState('networkidle');
  await expectTheme(page, 'dark', tagsOf('dark'));
});

test.describe('before hydration, under the real CSP', () => {
  test.use({ bypassCSP: false });

  // What the document held when its body was inserted and at its first frame, both before React.
  type Shot = { theme?: string; background: string; tags: string[] };
  type Shots = { __body?: Shot; __frame?: Shot };

  for (const theme of ['light', 'dark'] as const) {
    test(`a stored ${theme} theme is there from the start, on every page`, async ({ page }) => {
      const other = theme === 'light' ? 'dark' : 'light';
      await page.emulateMedia({ colorScheme: other });
      // No script file ever arrives, so React never hydrates: only the head script has run.
      await page.route('**/*.js', (route) => route.abort());
      await page.addInitScript((value) => {
        localStorage.setItem('lintel-theme', value);
        const shot = () => ({
          theme: document.documentElement.dataset.theme,
          background: getComputedStyle(document.body).backgroundColor,
          tags: [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map(
            (tag) => tag.content,
          ),
        });
        const shots = window as unknown as Shots;
        new MutationObserver((_, observer) => {
          if (!document.body) return;
          observer.disconnect();
          shots.__body = shot();
        }).observe(document, { childList: true, subtree: true });
        const frame = () => {
          if (document.body) shots.__frame = shot();
          else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }, theme);
      const tags = [COLORS[theme].tag, COLORS[theme].tag];
      for (const path of [...oldPages, '/missing/']) {
        await page.goto(path);
        await page.waitForFunction(() => (window as unknown as Shots).__frame);
        const { __body, __frame } = await page.evaluate(() => {
          const { __body, __frame } = window as unknown as Shots;
          return { __body, __frame };
        });
        expect(__body, path).toMatchObject({ theme, tags });
        expect(__frame, path).toEqual({ theme, background: COLORS[theme].background, tags });
        await expectTheme(page, theme, tagsOf(theme));
      }
    });
  }
});

// L0 decision 2026-12-18: with reduced motion the footer's motion buttons are disabled and none is chosen
// (the page says why next to them). The server renders them as if motion were on, and React corrects that
// after it hydrates; the head script sets `data-motion` first, so the stylesheet must give the right look at
// once, not only after hydration. Chunks are blocked in the first case, so only that look is tested there.
for (const locale of ['en', 'pl'] as const) {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const hydrated of [false, true]) {
      test(`/${locale}/fixtures/: with reduced motion no motion button looks chosen, ${colorScheme}, ${hydrated ? 'after' : 'before'} hydration`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
        if (!hydrated) await page.route('**/*.js', (route) => route.abort());
        await page.goto(`/${locale}/fixtures/`);
        await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
        if (hydrated) await page.waitForLoadState('networkidle');

        const look = (selector: string) =>
          page.locator(selector).evaluateAll((nodes) =>
            nodes.map((node) => {
              const style = getComputedStyle(node);
              return {
                background: style.backgroundColor,
                color: style.color,
                weight: style.fontWeight,
                opacity: style.opacity,
                outline: style.outlineStyle,
              };
            }),
          );
        const motion = await look('footer .pick-motion button');
        expect(motion).toHaveLength(2);
        const [first, second] = motion;
        // Neither is filled, bold or accent coloured, and both are dimmed like a `:disabled` button.
        expect(first).toEqual(second);
        expect(first?.background).toBe('rgba(0, 0, 0, 0)');
        expect(first?.weight).toBe('400');
        expect(first?.opacity).toBe('0.5');
        expect(first?.outline).toBe('none');
        // The same check does tell a chosen button apart: the footer's theme control has one.
        const chosen = await look('footer .pick:not(.pick-motion) [aria-pressed="true"]');
        expect(chosen).toHaveLength(1);
        expect(chosen[0]?.background).not.toBe('rgba(0, 0, 0, 0)');
        expect(chosen[0]?.color).not.toBe(first?.color);
        expect(chosen[0]?.weight).toBe('600');

        if (hydrated) {
          for (const button of await page.locator('footer .pick-motion button').all()) {
            await expect(button).toBeDisabled();
            await expect(button).toHaveAttribute('aria-pressed', 'false');
          }
        }
      });
    }
  }
}

// The footer's tools are the motion group, the line that says why it is off, the theme group and the language
// link. At no width may a group break (its buttons on one row, each label on one line), the line part from its
// group, or the page scroll sideways. Where the language link goes when the row is full is not tested: as in the
// v7 prototype it may drop to a row of its own at in-between widths (1024px, for one).
for (const locale of ['en', 'pl'] as const) {
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`/${locale}/fixtures/: the footer tools stay whole from 320 to 1280px (${reducedMotion})`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(`/${locale}/fixtures/`);
      await page.waitForLoadState('networkidle');
      const widths = [320, 390, 768, 1024, 1440];
      for (let width = 320; width <= 1280; width += 16) widths.push(width);

      const broken: string[] = [];
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        const found = await page.evaluate(() => {
          const rect = (element: Element) => element.getBoundingClientRect();
          const tools = document.querySelector('.foot-tools');
          const [motion, theme] = [...(tools?.querySelectorAll('.pick') ?? [])];
          const note = tools?.querySelector('.pick-note');
          if (!tools || !motion || !theme || !note) return ['missing parts'];
          const problems: string[] = [];
          const root = document.documentElement;
          if (root.scrollWidth > root.clientWidth) problems.push('page scrolls sideways');
          for (const group of [motion, theme]) {
            const buttons = [...group.querySelectorAll('button')].map(rect);
            if (new Set(buttons.map((box) => Math.round(box.top))).size !== 1)
              problems.push('a group is on two rows');
            if (buttons.some((box) => box.height > 40)) problems.push('a label is on two lines');
          }
          const shown = getComputedStyle(note).display !== 'none';
          if (shown) {
            const [group, line] = [rect(motion), rect(note)];
            const beside = line.top < group.bottom && line.bottom > group.top;
            const under = Math.abs(line.left - group.left) < 2 && line.top - group.bottom < 20;
            if (!beside && !under) problems.push('the line is apart from its group');
          }
          return problems;
        });
        for (const problem of found) broken.push(`${width}px: ${problem}`);
      }
      expect(broken).toEqual([]);
    });
  }
}

// L0 decision 2026-12-19 (look sign-off, P8 and P9): the touch targets stay 44 px, but the word "Lintel" is
// as large as in the v7 prototype (19 px, -0.01em, `.brand`) on every width, and the footer takes the line
// of the page (1.55, so 23.25 px at 15 px). The footer's helper colour is `text-secondary` and stays: its
// 4.5:1 on every web background is pinned by `tests/unit/contrast.test.ts`.
for (const locale of ['en', 'pl'] as const) {
  test(`/${locale}/fixtures/: the wordmark and the footer text have the size and the line of the prototype`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    await page.waitForLoadState('networkidle');
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(() => {
        const style = (selector: string) => {
          const node = document.querySelector(selector)!;
          return { css: getComputedStyle(node), box: node.getBoundingClientRect() };
        };
        const brand = style('.nav .brand');
        const description = style('.foot-brand p');
        const link = style('.foot-map a');
        return {
          wordmark: [brand.css.fontSize, brand.css.letterSpacing, brand.css.fontWeight],
          target: brand.box.height,
          description: description.css.lineHeight,
          link: link.css.lineHeight,
        };
      });
      expect(found.wordmark, `${width}px wordmark`).toEqual(['19px', '-0.19px', '700']);
      expect(found.target, `${width}px target`).toBeGreaterThanOrEqual(44);
      expect(found.description, `${width}px footer description`).toBe('23.25px');
      expect(found.link, `${width}px footer link`).toBe('23.25px');
    }
  });
}

test('the language link leads to the other locale', async ({ page }) => {
  await page.goto('/en/');
  await page.getByRole('link', { name: 'PL, Polski' }).click();
  await expect(page).toHaveURL(/\/pl\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rozmawiaj');
});

test('the FAQ is native details and has nine questions', async ({ page }) => {
  await page.goto('/en/');
  const details = page.locator('#faq details');
  await expect(details).toHaveCount(9);
  await details.first().locator('summary').click();
  await expect(details.first()).toHaveAttribute('open', '');
});

test('has one h1, a main landmark and the in-page anchors resolve', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('main')).toHaveCount(1);
  for (const id of ['top', 'features', 'privacy', 'install', 'faq', 'main']) {
    await expect(page.locator(`#${id}`), `#${id}`).toHaveCount(1);
  }
});
