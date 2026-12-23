import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// WCAG 2.2 AA 2.5.8 (axe `target-size`) and every other axe rule, on the header and on the whole footer, at the
// five widths of the review (320, 390, 768, 1024, 1440), in both languages and both themes (L0 2026-12-19, P10).
//
// The footer is taller than a phone, so it is walked from its top to its end. Content that is scrolled under
// the sticky header is covered by it, and axe rightly calls such a target obscured. So at each step only the
// targets that lie fully in the free part of the screen, between the header and the bottom edge (where the
// round "back to the top" button sits too), are checked. The steps overlap, and the test fails if one target
// has not been checked in any step, so that nothing is left out.
const locales = ['en', 'pl'] as const;
const themes = ['light', 'dark'] as const;
const widths = [320, 390, 768, 1024, 1440];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Removing a width from the list above must turn the run red, not quietly test four of the five widths.
test('checks the five widths of the review', () => {
  expect(widths).toEqual([320, 390, 768, 1024, 1440]);
});

const describe = (violations: { id: string; nodes: { target: unknown[] }[] }[]) =>
  violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);

async function checkHeader(page: Page, label: string) {
  const { violations, passes } = await new AxeBuilder({ page })
    .include('header')
    .withTags(tags)
    .analyze();
  expect(
    passes.map((p) => p.id),
    label,
  ).toContain('target-size');
  return describe(violations);
}

/** Walks the footer; returns what axe found and how many targets were checked, against how many there are. */
async function checkFooter(page: Page) {
  const total = await page.evaluate(() => {
    const all = [...document.querySelectorAll('footer a, footer button')].filter((n) =>
      n.checkVisibility(),
    );
    all.forEach((n, i) => n.setAttribute('data-target', String(i)));
    return all.length;
  });
  const checked = new Set<number>();
  const found: string[] = [];
  // The first step starts above the footer: the logo in its corner sits a little higher than its top edge.
  let top = await page.evaluate(
    () =>
      document.querySelector('footer')!.getBoundingClientRect().top +
      window.scrollY -
      document.querySelector('header')!.getBoundingClientRect().height -
      24,
  );
  const ends = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  for (let steps = 0; checked.size < total && steps < 40; steps++) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
    const free = await page.evaluate(() => {
      const header = document.querySelector('header')!.getBoundingClientRect();
      const [from, to] = [header.bottom + 2, innerHeight - 2];
      document.querySelectorAll('[data-axe]').forEach((n) => n.removeAttribute('data-axe'));
      const ids: number[] = [];
      document.querySelectorAll('[data-target]').forEach((n) => {
        const box = n.getBoundingClientRect();
        if (box.top >= from && box.bottom <= to) {
          n.setAttribute('data-axe', '');
          ids.push(Number(n.getAttribute('data-target')));
        }
      });
      return { ids, height: to - from };
    });
    if (free.ids.length) {
      const { violations, passes } = await new AxeBuilder({ page })
        .include('[data-axe]')
        .withTags(tags)
        .analyze();
      expect(passes.map((p) => p.id)).toContain('target-size');
      found.push(...describe(violations));
      free.ids.forEach((id) => checked.add(id));
    }
    if (top >= ends) break;
    // The next step starts where the last free part ends, less the height of a link of three lines, so that
    // none falls between.
    top = Math.min(top + Math.max(free.height - 96, 80), ends);
  }
  const missed = await page.evaluate(
    (done) =>
      [...document.querySelectorAll('[data-target]')]
        .filter((n) => !done.includes(Number(n.getAttribute('data-target'))))
        .map(
          (n) =>
            `${n.tagName} ${n.textContent?.trim().slice(0, 30)} ${JSON.stringify(n.getBoundingClientRect())}`,
        ),
    [...checked],
  );
  return { found, checked: checked.size, total, missed };
}

for (const locale of locales)
  for (const theme of themes)
    for (const width of widths)
      test(`/${locale}/fixtures/ (${theme}, ${width}px): the header and the footer have no axe violation, target size included`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: width < 800 ? 700 : 900 });
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'no-preference' });
        await page.goto(`/${locale}/fixtures/?theme=${theme}`);
        await page.waitForLoadState('networkidle');

        expect(await checkHeader(page, 'the bar')).toEqual([]);
        // On a phone the menu is a second part of the header, and its rows are targets too.
        const menu = page.locator('.mnav > summary');
        if (await menu.isVisible()) {
          await menu.click();
          for (const row of await page.locator('.mnav details > summary').all()) await row.click();
          expect(await checkHeader(page, 'the phone menu')).toEqual([]);
          await menu.click();
        }

        const { found, checked, total, missed } = await checkFooter(page);
        expect(total).toBeGreaterThan(30);
        expect(missed, 'every link and button of the footer was checked').toEqual([]);
        expect(checked).toBe(total);
        expect(found).toEqual([]);
      });
