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

test('the two tiles are the same height', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/en/');
  const tiles = (await boxes(page)).filter((b) => b.demo === 'tile');
  expect(tiles).toHaveLength(2);
  expect(tiles[0]?.h).toBe(tiles[1]?.h);
});

test('the theme toggle switches and remembers the theme', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Toggle theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/en/?theme=dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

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
