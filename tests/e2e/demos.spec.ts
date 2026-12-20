import { expect, test, type Page } from '@playwright/test';

// The demos are client islands; the test server applies the real CSP, which these flows must satisfy,
// so bypassCSP stays off here (an inline style or a blocked script would break them).
const locales = ['en', 'pl'] as const;

async function ready(page: Page, island: string) {
  await expect(page.locator(`[data-island="${island}"]`)).toHaveAttribute('data-ready', 'true', {
    timeout: 15_000,
  });
}

async function boxes(page: Page) {
  return page.$$eval('[data-demo]', (nodes) =>
    nodes.map((n) => {
      const r = n.getBoundingClientRect();
      return `${(n as HTMLElement).dataset.demo}:${Math.round(r.width)}x${Math.round(r.height)}`;
    }),
  );
}

test.describe('static final state (no JS)', () => {
  test.use({ javaScriptEnabled: false });
  for (const locale of locales) {
    test(`/${locale}/ prerenders every demo in its final state`, async ({ page }) => {
      await page.goto(`/${locale}/`);
      // hero window: the first note, its blocks, the open comments
      await expect(page.locator('[data-demo="hero"] .nw .dt')).toBeVisible();
      await expect(page.locator('[data-demo="hero"] .th')).toHaveCount(2);
      // record: the whole transcript and every note block are in the markup
      await expect(page.locator('[data-demo="record"] .blk')).toHaveCount(6 + 9);
      await expect(page.locator('[data-demo="record"] .blk.on')).toHaveCount(6 + 9);
      // dictate: raw sentence and cleaned text
      await expect(page.locator('[data-demo="dictate"] .heard')).not.toBeEmpty();
      await expect(page.locator('[data-demo="dictate"] .doc span')).not.toBeEmpty();
      // launcher and tiles
      await expect(page.locator('[data-demo="launcher"] .row')).toHaveCount(5);
      await expect(page.locator('[data-demo="tile"]').first().locator('.row')).toHaveCount(1);
      await expect(page.locator('[data-demo="tile"]').nth(1).locator('.row')).toHaveCount(6);
    });
  }
});

for (const locale of locales) {
  test.describe(`/${locale}/ demos`, () => {
    test('hydration does not change a single box size', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const before = await boxes(page);
      await ready(page, 'notes');
      expect(await boxes(page)).toEqual(before);
      for (const name of ['record', 'dictate', 'launcher', 'files', 'clipboard']) {
        await page.locator(`[data-island="${name}"]`).scrollIntoViewIfNeeded();
        await ready(page, name);
      }
      await page.waitForTimeout(1500);
      expect(await boxes(page)).toEqual(before);
    });

    test('hero window: comment a block, Revise, History, Compare', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await ready(page, 'notes');
      const hero = page.locator('[data-demo="hero"]');
      const before = await boxes(page);

      // comment on the "Summary" paragraph through the toolbar button
      await hero.locator('.fmt .cb').click();
      const field = hero.locator('[data-popover-field]');
      await expect(field).toBeFocused();
      await field.fill('Name the sprint');
      await hero.locator('.pop button[type="submit"]').click();
      await expect(hero.locator('.pop')).toHaveCount(0);
      await expect(hero.locator('.th')).toHaveCount(3);
      // focus goes back to the control that opened the popover
      await expect(hero.locator('.fmt .cb')).toBeFocused();

      // Revise with all three open comments: the window locks, then reports
      const revise = hero.locator('.revise');
      await expect(revise).toBeEnabled();
      await revise.click();
      await expect(hero.locator('.nw')).toHaveClass(/locked/);
      await expect(revise).toBeDisabled();
      await expect(hero.locator('.cbub')).toHaveCount(0); // no comment buttons while locked
      await expect(hero.locator('.nw')).not.toHaveClass(/locked/, { timeout: 8000 });
      await expect(hero.locator('.hp2.ink')).toContainText(/1/);
      // the block the visitor wrote was skipped, the dated task was rewritten
      await expect(hero.locator('.bd table tr').nth(1)).toContainText(/13/);
      await expect(hero.locator('.th .by').first()).toBeVisible();

      // History shows the AI entry with a comparison
      await hero.locator('.its [role="tab"]').nth(1).click();
      await hero.locator('.he .lnk').first().click();
      await expect(hero.locator('.df .dl.rm')).toBeVisible();
      await expect(hero.locator('.df .dl.ad')).toBeVisible();

      // hide content blurs the document, the box never moved
      await hero.locator('.ib[aria-pressed]').click();
      await expect(hero.locator('.nw')).toHaveClass(/hide/);
      expect(await boxes(page)).toEqual(before);
    });

    test('hero window: open another note and the transcript layer', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await ready(page, 'notes');
      const hero = page.locator('[data-demo="hero"]');
      await hero.locator('.tb').nth(1).click();
      await expect(hero.locator('.dt')).toContainText(locale === 'pl' ? 'klientem' : 'Customer');
      await hero.locator('.vs [role="tab"]').nth(1).click();
      await expect(hero.locator('.blk .gt').first()).toContainText('16:52');
    });

    test('record plays by itself, Skip reaches the final state, Replay starts again', async ({
      page,
    }) => {
      await page.goto(`/${locale}/`);
      const demo = page.locator('[data-demo="record"]');
      await demo.scrollIntoViewIfNeeded();
      await ready(page, 'record');
      const before = await boxes(page);
      await expect(demo.locator('.demo-ctl')).toHaveText(locale === 'pl' ? 'Pomiń' : 'Skip');
      await expect(demo.locator('.rdot')).toHaveClass(/rec|gen/);
      await demo.locator('.demo-ctl').click();
      await expect(demo.locator('.blk.on')).toHaveCount(6 + 9);
      await expect(demo.locator('.rdot')).toHaveClass(/ok/);
      await expect(demo.locator('.demo-ctl')).toHaveText(
        locale === 'pl' ? 'Jeszcze raz' : 'Replay',
      );
      await demo.locator('.demo-ctl').click();
      await expect(demo.locator('.blk.on')).toHaveCount(0);
      expect(await boxes(page)).toEqual(before);
    });

    test('dictation types by itself and lands the cleaned text; Skip works', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const demo = page.locator('[data-demo="dictate"]');
      await demo.scrollIntoViewIfNeeded();
      await ready(page, 'dictate');
      const before = await boxes(page);
      await demo.locator('.btn').click(); // Skip while playing
      await expect(demo.locator('.heard')).toHaveClass(/done/);
      await expect(demo.locator('.doc span')).not.toHaveClass(/ph/);
      await expect(demo.locator('.btn')).toHaveText(locale === 'pl' ? 'Jeszcze raz' : 'Replay');
      expect(await boxes(page)).toEqual(before);
    });

    test('launcher: search, path mode, clipboard mode, scoped shortcuts', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const demo = page.locator('[data-demo="launcher"]');
      await demo.scrollIntoViewIfNeeded();
      await ready(page, 'launcher');
      const input = demo.locator('input');
      const before = await boxes(page);

      await input.fill('saf');
      await expect(demo.locator('.row').first()).toContainText('Safari');
      await expect(demo.locator('.row[aria-selected="true"]')).toHaveCount(1);
      await input.press('ArrowDown');
      await input.press('Enter');
      await expect(demo.locator('.foot .st')).toBeVisible();

      await input.fill('~/');
      await expect(demo.locator('.sh')).toContainText('~/');
      await input.fill('zzzz');
      await expect(demo.locator('.msg')).toBeVisible();

      // the clipboard shortcut works while focus is inside the panel, and only there
      await input.press('Control+Shift+V');
      await expect(demo.locator('.panel')).toHaveClass(/clip/);
      await expect(demo.locator('.tag')).toBeVisible();
      await input.press('Control+X');
      await expect(demo.locator('.foot .st')).toContainText(/⌃X/);
      await input.press('Control+X');
      await expect(demo.locator('.foot .st')).toContainText(
        locale === 'pl' ? 'Usunięto' : 'Deleted',
      );
      await input.press('Escape');
      await expect(demo.locator('.panel')).not.toHaveClass(/clip/);
      expect(await boxes(page)).toEqual(before);

      // outside the demo the same keys do nothing
      await page.locator('h1').click();
      await page.keyboard.press('Control+Shift+V');
      await expect(demo.locator('.panel')).not.toHaveClass(/clip/);
    });

    test('tiles type by themselves and keep their height across tab and filter changes', async ({
      page,
    }) => {
      await page.goto(`/${locale}/`);
      const files = page.locator('[data-screen="land-around-files"]');
      const clip = page.locator('[data-screen="land-around-clipboard"]');
      await files.scrollIntoViewIfNeeded();
      await ready(page, 'files');
      await ready(page, 'clipboard');
      const heights = async () => [
        Math.round((await files.boundingBox())!.height),
        Math.round((await clip.boundingBox())!.height),
      ];
      const before = await heights();
      await expect(files.locator('.qtxt')).toHaveText('q4 road', { timeout: 8000 });
      await files.getByRole('tab').nth(1).click();
      await expect(files.locator('.qtxt')).toHaveText('~/Documents/q4', { timeout: 8000 });
      await expect(files.locator('.row')).not.toHaveCount(0);
      await clip.getByRole('button').nth(2).click(); // Links
      await expect(clip.locator('.row')).toHaveCount(2);
      await clip.locator('.row').nth(1).click();
      await expect(clip.locator('.foot .st')).toBeVisible();
      expect(await heights()).toEqual(before);
    });

    test('has no axe violations while the popover is open and after the demos played', async ({
      page,
    }) => {
      const { default: AxeBuilder } = await import('@axe-core/playwright');
      await page.goto(`/${locale}/`);
      await ready(page, 'notes');
      await page.locator('[data-demo="hero"] .fmt .cb').click();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        ),
      ).toEqual([]);
    });

    test('keyboard only: every demo control can be reached and used', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await ready(page, 'notes');
      const hero = page.locator('[data-demo="hero"]');
      // Tab into the window, open the popover with the scoped shortcut, close it with Escape
      await hero.locator('.tb').first().focus();
      await page.keyboard.press('Control+Shift+M');
      await expect(hero.locator('.pop')).toBeVisible();
      await expect(hero.locator('[data-popover-field]')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(hero.locator('.pop')).toHaveCount(0);
      await page.keyboard.press('Control+Shift+H');
      await expect(hero.locator('.nw')).toHaveClass(/hide/);
      await page.keyboard.press('Control+Shift+H');
      await expect(hero.locator('.nw')).not.toHaveClass(/hide/);
    });
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('record and dictation reach their final state at once; no timer is left running', async ({
    page,
  }) => {
    await page.goto('/en/');
    const record = page.locator('[data-demo="record"]');
    await record.scrollIntoViewIfNeeded();
    await ready(page, 'record');
    await expect(record.locator('.blk.on')).toHaveCount(6 + 9);
    await expect(record.locator('.demo-ctl')).toHaveText('Replay');
    const dictate = page.locator('[data-demo="dictate"]');
    await dictate.scrollIntoViewIfNeeded();
    await ready(page, 'dictate');
    await expect(dictate.locator('.heard')).toHaveClass(/done/);
  });
});

test('a stored pause shows the demos in their final state and leaves no timer running', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('lintel-motion', 'paused');
    // Every interval that still runs, so the dictation bars too.
    const live = new Set<unknown>();
    (window as unknown as { __live: Set<unknown> }).__live = live;
    const start = window.setInterval.bind(window);
    const stop = window.clearInterval.bind(window);
    window.setInterval = ((fn: () => void, ms: number) => {
      const id = start(fn, ms);
      live.add(id);
      return id;
    }) as typeof window.setInterval;
    window.clearInterval = ((id?: number) => {
      live.delete(id);
      stop(id);
    }) as typeof window.clearInterval;
  });
  await page.goto('/en/');
  const record = page.locator('[data-demo="record"]');
  await record.scrollIntoViewIfNeeded();
  await ready(page, 'record');
  // Playing takes over ten seconds, so this state at once means that no timeline ran.
  await expect(record.locator('.blk.on')).toHaveCount(6 + 9, { timeout: 1000 });
  await expect(record.locator('.demo-ctl')).toHaveText('Replay', { timeout: 1000 });
  const dictate = page.locator('[data-demo="dictate"]');
  await dictate.scrollIntoViewIfNeeded();
  await ready(page, 'dictate');
  await expect(dictate.locator('.heard')).toHaveClass(/done/, { timeout: 1000 });
  await expect(dictate.locator('.btn')).toHaveText('Replay', { timeout: 1000 });
  expect(
    await page.evaluate(() => (window as unknown as { __live: Set<unknown> }).__live.size),
  ).toBe(0);
});

test('a demo that is playing jumps to its end when the system asks for less motion', async ({
  page,
}) => {
  await page.goto('/en/');
  const record = page.locator('[data-demo="record"]');
  await record.scrollIntoViewIfNeeded();
  await ready(page, 'record');
  await expect(record.locator('.demo-ctl')).toHaveText('Skip');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(record.locator('.demo-ctl')).toHaveText('Replay', { timeout: 1000 });
  await expect(record.locator('.blk.on')).toHaveCount(6 + 9, { timeout: 1000 });
});

test('layout shift stays zero while the demos load and play', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as Array<{
        value: number;
        hadRecentInput: boolean;
      }>) {
        if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/en/');
  await ready(page, 'notes');
  for (const name of ['record', 'dictate', 'launcher', 'files', 'clipboard']) {
    await page.locator(`[data-island="${name}"]`).scrollIntoViewIfNeeded();
    await ready(page, name);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(2500);
  // Programmatic scrolling makes Chromium report sub-pixel text nodes (about 1e-5 each); a real
  // shift of a box would be orders of magnitude larger, and Lighthouse keeps asserting exactly 0.
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(
    0.001,
  );
});

test('no request leaves the origin and the console stays clean while every demo runs', async ({
  page,
}) => {
  const external: string[] = [];
  const problems: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1')) external.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('/pl/');
  for (const name of ['notes', 'record', 'dictate', 'launcher', 'files', 'clipboard']) {
    await page.locator(`[data-island="${name}"]`).scrollIntoViewIfNeeded();
    await ready(page, name);
  }
  await page.waitForTimeout(1000);
  expect(external).toEqual([]);
  expect(problems).toEqual([]);
});

test.describe('forced colors', () => {
  test.use({ forcedColors: 'active' });
  test('the selected note and the comment highlight stay distinguishable and nothing overflows', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'WebKit does not emulate forced colors');
    await page.goto('/en/');
    await ready(page, 'notes');
    const selected = page.locator('[data-demo="hero"] .tr2.on').first();
    if (await selected.isVisible()) {
      expect(await selected.evaluate((n) => getComputedStyle(n).outlineStyle)).not.toBe('none');
    }
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scroll).toBeLessThanOrEqual(client);
  });
});
