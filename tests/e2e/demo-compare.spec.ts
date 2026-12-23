import { expect, test, type Page } from '@playwright/test';
import { comparisonFacts } from '../../content/competitors';
import { compareCopy, hubCopy, vsCopy } from '../../content/copy';
import { publishedPages } from '../../content/pages';
import { locales, type Locale } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { testOwnPage } from '../support/own-page';

// The comparison hub and the Granola page (step 4.1). They have no demo; the file name is what puts them in
// the WebKit and Firefox pass (`playwright.config.ts`).

const granola = comparisonFacts('granola');
const comparisons = publishedPages.filter((page) => page.template === 'vs');

/** These pages have no seat in their content: Hum is in the back-to-top button from the start. */
function testCorner(path: string) {
  test('keeps Hum in the back-to-top button, which goes to the top', async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('#page-seat')).toHaveCount(0);
    await expect(page.locator('#corner-seat .hum')).toHaveCount(1);
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    await page.locator('.corner .corner-button').click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
}

/** The source that a number in the text leads to: its address and its day. */
const sourceOf = async (page: Page, ref: string) => {
  const item = page.locator(`.fact-sources li${ref}`);
  await expect(item).toHaveCount(1);
  return {
    url: await item.locator('a').getAttribute('href'),
    day: await item.locator('time').getAttribute('datetime'),
  };
};

for (const locale of locales) {
  const hub = pathFor(locale, 'vs');

  test.describe(hub, () => {
    testOwnPage(hub);
    testCorner(hub);

    test('says how the facts are checked and lists every published comparison', async ({
      page,
    }) => {
      await page.goto(hub);
      const copy = hubCopy[locale];
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      await expect(page.locator('section[data-section="method"] li')).toHaveText([
        ...copy.method.points,
      ]);
      expect(comparisons.length).toBeGreaterThan(0);
      const links = page.locator('section[data-section="list-vs"] a.row');
      await expect(links).toHaveCount(comparisons.length);
      for (const [i, { id }] of comparisons.entries())
        await expect(links.nth(i)).toHaveAttribute('href', pathFor(locale, id));
      // A list without a published page is left out.
      for (const list of ['alternatives', 'best'])
        await expect(page.locator(`section[data-section="list-${list}"]`)).toHaveCount(0);
      await links.first().click();
      await expect(page).toHaveURL(new RegExp(`${pathFor(locale, comparisons[0]!.id)}$`));
    });
  });

  granolaPage(locale);
}

function granolaPage(locale: Locale) {
  const path = pathFor(locale, 'vs-granola');
  const words = compareCopy[locale];
  const copy = vsCopy[locale]['vs-granola']!;

  test.describe(path, () => {
    testOwnPage(path);
    testCorner(path);

    test('has its sections in the order of the spec', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      expect(
        await page.$$eval('main > section', (nodes) =>
          nodes.map((node) => node.getAttribute('data-section')),
        ),
        // No "related" section: there is no other published comparison to name.
      ).toEqual(['top', 'why', 'table', 'choose', 'stronger', 'faq', 'sources', 'download']);
    });

    test('speaks for Lintel before the table', async ({ page }) => {
      await page.goto(path);
      const cards = page.locator('section[data-section="why"] li');
      await expect(cards.locator('h3')).toHaveText(words.why.items.map(({ title }) => title));
      await expect(cards.locator('p')).toHaveText(words.why.items.map(({ text }) => text));
      // The line under the title is about Lintel and sends nobody to the other app.
      await expect(page.locator('section[data-section="top"] .lead')).toHaveText(copy.answer);
      expect(copy.answer).toMatch(/^Lintel (?!.*Granol)/);
      // Lintel's list comes first in "Which one to choose".
      await expect(page.locator('section[data-section="choose"] h3')).toHaveText([
        copy.choose.usTitle,
        copy.choose.themTitle,
      ]);
    });

    test('shows each fact about the other app with its source and check day (R9)', async ({
      page,
    }) => {
      await page.goto(path);
      const rows = page.locator('section[data-section="table"] tbody tr');
      await expect(rows.locator('th')).toHaveText(
        granola.rows.map(({ field }) => words.table.rows[field].label),
      );
      for (const fact of granola.rows) {
        const { label, lintel } = words.table.rows[fact.field];
        const row = rows.filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
        await expect(row.locator('td').first(), fact.id).toHaveText(lintel);
        const cell = row.locator('td').nth(1);
        await expect(cell, fact.id).toContainText(fact.value[locale]);
        const ref = await cell.locator('a.fact-ref').getAttribute('href');
        expect(await sourceOf(page, ref!), fact.id).toEqual({
          url: fact.sourceUrl,
          day: fact.checkedOn,
        });
      }
      const points = page.locator('section[data-section="stronger"] li');
      await expect(points).toHaveCount(granola.strengths.length);
      for (const [i, fact] of granola.strengths.entries()) {
        await expect(points.nth(i)).toContainText(fact.value[locale]);
        const ref = await points.nth(i).locator('a.fact-ref').getAttribute('href');
        expect(await sourceOf(page, ref!), fact.id).toEqual({
          url: fact.sourceUrl,
          day: fact.checkedOn,
        });
      }
    });

    test('leads from a number to its source, by keyboard', async ({ page }) => {
      await page.goto(path);
      const ref = page.locator('section[data-section="table"] a.fact-ref').last();
      const target = await ref.getAttribute('href');
      await ref.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp(`${target}$`));
      await expect(page.locator(`.fact-sources li${target}`)).toBeInViewport();
    });

    test('scrolls the table in its own box on a phone, with the first column fixed', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const box = page.locator('section[data-section="table"] .table-box');
      await box.scrollIntoViewIfNeeded();
      expect(await box.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
      const head = box.locator('tbody th').first();
      const before = (await head.boundingBox())!.x;
      await box.evaluate((node) => node.scrollTo({ left: node.scrollWidth, behavior: 'instant' }));
      expect((await head.boundingBox())!.x).toBeCloseTo(before, 0);
      // The last source number of the row can be reached, and the page itself does not scroll sideways.
      // The table is taller than the screen: scroll the page down to the number, never the box sideways.
      const number = box.locator('a.fact-ref').first();
      await number.evaluate((node) =>
        window.scrollBy({
          top: node.getBoundingClientRect().top - window.innerHeight / 2,
          behavior: 'instant',
        }),
      );
      await expect(number).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBe(0);
    });

    test('says outright on a phone that Lintel has no Windows or phone app', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const cell = page
        .locator('section[data-section="table"] tbody tr')
        .filter({
          has: page.getByRole('rowheader', { name: words.table.rows.platforms.label, exact: true }),
        })
        .locator('td')
        .first();
      // In Lintel's column, which the phone shows without scrolling the table: the cell ends inside the box.
      await expect(cell).toContainText('Windows');
      const box = page.locator('section[data-section="table"] .table-box');
      expect(await box.evaluate((node) => node.scrollLeft)).toBe(0);
      const [inner, outer] = [(await cell.boundingBox())!, (await box.boundingBox())!];
      expect(inner.x).toBeGreaterThanOrEqual(outer.x);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
      await expect(page.locator('section[data-section="stronger"] .lead')).toHaveText(
        copy.strongerLead!,
      );
    });

    test('describes Lintel alone in its structured data', async ({ page }) => {
      await page.goto(path);
      const graph = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent())!,
      )['@graph'] as Record<string, unknown>[];
      const crumbs = graph.find((node) => node['@type'] === 'BreadcrumbList')!;
      expect(
        (crumbs.itemListElement as { item: string }[]).map(({ item }) => new URL(item).pathname),
      ).toEqual([pathFor(locale, 'home'), pathFor(locale, 'vs'), path]);
      const app = graph.filter((node) => node['@type'] === 'SoftwareApplication');
      expect(app.map(({ name, url }) => [name, new URL(url as string).pathname])).toEqual([
        ['Lintel', pathFor(locale, 'home')],
      ]);
      expect(JSON.stringify(graph)).not.toMatch(/aggregateRating|"review"/);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('opens a question', async ({ page }) => {
        await page.goto(path);
        const question = page.locator('main details').first();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}
