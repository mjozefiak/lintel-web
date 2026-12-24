import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  checkedSince,
  comparisonFor,
  markWords,
  type CompareRow,
} from '../../content/compare-matrix';
import { competitorForms, competitorName, type CompetitorId } from '../../content/competitors';
import { compareCopy, hubCopy, vsCopy } from '../../content/copy';
import { shellText } from '../../content/nav';
import { publishedPages, type PageId } from '../../content/pages';
import { locales, type Locale } from '../../lib/i18n';
import { relatedTo } from '../../lib/related';
import { pathFor } from '../../lib/seo';
import { testOwnPage } from '../support/own-page';

// The comparison hub and the one-to-one comparisons (step 4.1). They have no demo; the file name is what puts
// them in the WebKit and Firefox pass (`playwright.config.ts`). One template makes all ten, so two pages get
// every test: Granola, the pattern the owner chose, and the dictation of macOS, with the fewest cards and
// rows. The others get what depends on their own words and data (`shortTests`).

const comparisons = publishedPages.filter((page) => page.template === 'vs');
const inFull: readonly PageId[] = ['vs-granola', 'vs-apple-dictation'];

/** What a comparison page is made of. */
function partsOf(locale: Locale, id: PageId) {
  const competitor = id.replace(/^vs-/, '') as CompetitorId;
  const { highlights, groups } = comparisonFor(competitor);
  const tableRows = groups.flatMap(({ rows }) => rows);
  return {
    path: pathFor(locale, id),
    copy: vsCopy[locale][id]!,
    them: competitorName(competitor, locale)!,
    /** The name and its Polish cases, none of which the line under the title says. */
    forms: competitorForms[competitor]!,
    highlights,
    groups,
    tableRows,
    allRows: [...highlights, ...tableRows],
  };
}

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

/** Sources in one order, whatever order they are written in. */
const byUrl = (sources: readonly { url: string | null; checkedOn: string | null }[]) =>
  [...sources].sort((a, b) => String(a.url).localeCompare(String(b.url)));

/** The sources that the numbers of an answer lead to: their addresses and their days. */
const sourcesBehind = async (page: Page, answer: Locator) => {
  const found: { url: string | null; checkedOn: string | null }[] = [];
  const numbers: number[] = [];
  for (const ref of await answer.locator('a.fact-ref').all()) {
    numbers.push(Number(await ref.textContent()));
    const item = page.locator(`.fact-sources li${await ref.getAttribute('href')}`);
    await expect(item).toHaveCount(1);
    found.push({
      url: await item.locator('a').getAttribute('href'),
      checkedOn: await item.locator('time').getAttribute('datetime'),
    });
  }
  expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  return byUrl(found);
};

/** The day under the table, as the page writes it: that of the oldest reading among its sources. */
const oldestReading = (locale: Locale, rows: readonly CompareRow[]) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(checkedSince(rows.flatMap(({ other }) => other.sources))));

/** The other comparisons a page links to. */
const relatedOf = (locale: Locale, id: PageId) =>
  relatedTo(
    comparisons.map((page) => page.id),
    id,
  ).map((other) => pathFor(locale, other));

/** What one answer shows: its sign, its note, and the word a screen reader gets. */
function answerText(locale: Locale, side: CompareRow['lintel']) {
  const word =
    side.mark === 'soon' ? shellText.soon[locale] : markWords[side.mark as 'yes'][locale];
  return { word, note: side.note?.[locale] };
}

const overflowsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Every box of text that is wider or taller than it may be: cut off, or a word broken in two. */
const clipped = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('main.vs :is(h1, h2, h3, p, li, th, td, span)')]
      .filter((node) => !node.closest('.sr') && !node.classList.contains('sr'))
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return box.width > 0 && (box.right > innerWidth + 1 || box.left < -1);
      })
      .map((node) => `${node.tagName}.${node.className} ${node.textContent?.slice(0, 40)}`),
  );

/** Words that stand on two lines inside the elements of a selector. A line may end after a hyphen. */
const brokenWords = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const broken: string[] = [];
    for (const element of document.querySelectorAll(selector)) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text) {
        for (const match of node.data.matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const tops = [...range.getClientRects()].map((rect) => Math.round(rect.top));
          if (new Set(tops).size > 1) broken.push(match[0]);
        }
      }
    }
    return broken;
  }, selector);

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
      // The lists come first, then how the facts are checked.
      expect(await sectionsOf(page)).toEqual(['top', 'list-vs', 'method', 'faq']);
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

  for (const { id } of comparisons)
    if (inFull.includes(id)) fullTests(locale, id);
    else shortTests(locale, id);
}

const sectionsOf = (page: Page) =>
  page.$$eval('main > section', (nodes) => nodes.map((node) => node.getAttribute('data-section')));
const sections = [
  'top',
  'cards',
  'table',
  'choose',
  'faq',
  'sources',
  ...(comparisons.length > 1 ? ['related'] : []),
  'download',
];

/**
 * The first screen shows the cards. On a phone an answer "partly" takes a line more, so there a page may show
 * two whole cards and the start of the third; Granola, the pattern, shows all four.
 */
async function expectCardsAtOnce(page: Page, id: PageId) {
  const { width, height } = page.viewportSize()!;
  const cards = page.locator('.vs-card');
  const all = width >= 640 || id === 'vs-granola';
  const whole = (await (all ? cards.last() : cards.nth(1)).boundingBox())!;
  expect(whole.y + whole.height, `${width}px`).toBeLessThanOrEqual(height);
  const title = (await cards.nth(2).locator('h3').boundingBox())!;
  expect(title.y + title.height, `${width}px`).toBeLessThanOrEqual(height);
}

function fullTests(locale: Locale, id: PageId) {
  const { path, copy, them, forms, highlights, groups, tableRows, allRows } = partsOf(locale, id);
  const words = compareCopy[locale];

  test.describe(path, () => {
    testOwnPage(path);
    testCorner(path);

    test('has its sections in the order of the owner', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      expect(await sectionsOf(page)).toEqual(sections);
      // The line under the title is about Lintel and sends nobody to the other app.
      await expect(page.locator('section[data-section="top"] .lead')).toHaveText(copy.answer);
      expect(copy.answer).toMatch(/^Lintel /);
      for (const form of forms) expect(copy.answer).not.toContain(form);
      // Lintel's list comes first in "Which one to choose".
      await expect(page.locator('section[data-section="choose"] h3')).toHaveText([
        copy.choose.usTitle,
        copy.choose.themTitle,
      ]);
    });

    test('opens with the biggest differences as a list of cards', async ({ page }) => {
      await page.goto(path);
      const cards = page.getByRole('list', { name: words.cards }).locator(':scope > li');
      await expect(cards).toHaveCount(highlights.length);
      await expect(cards.locator('h3')).toHaveText(highlights.map(({ label }) => label[locale]));
      for (const [i, row] of highlights.entries()) {
        const sides = cards.nth(i).getByRole('listitem');
        for (const [n, [name, side]] of [
          ['Lintel', row.lintel],
          [them, row.other],
        ].entries() as IterableIterator<[number, [string, CompareRow['lintel']]]>) {
          const { word, note } = answerText(locale, side);
          const half = sides.nth(n);
          await expect(half, row.id).toContainText(name);
          await expect(half.locator('.sr, .soon, .vs-word'), row.id).toHaveText(word);
          if (note) await expect(half.locator('.vs-note'), row.id).toHaveText(note);
        }
        // A screen reader hears the name and the answer before the number of the source.
        const [name, ref] = [sides.nth(1).locator('.vs-name'), sides.nth(1).locator('.vs-refs')];
        await expect(sides.nth(1).locator(':scope > *').last()).toHaveClass('vs-refs');
        // And the eye finds the number beside the name, or under the words where the name leaves no room.
        const [at, beside] = [(await ref.locator('a').boundingBox())!, (await name.boundingBox())!];
        if (them.length > 7) {
          // On a phone the sign stands beside the words; the number's margin takes up to 4 px of the last line.
          const words = (await sides.nth(1).locator('.vs-name, .vs-note').last().boundingBox())!;
          expect(at.y, row.id).toBeGreaterThanOrEqual(words.y + words.height - 4);
        } else {
          expect(at.x, row.id).toBeGreaterThanOrEqual(beside.x + beside.width - 2);
          expect(Math.abs(at.y - beside.y), row.id).toBeLessThan(beside.height);
        }
      }
    });

    test('has the rest of the rows in one table, and no row twice', async ({ page }) => {
      await page.goto(path);
      const table = page.getByRole('table', { name: words.table.title });
      await expect(table).toHaveCount(1);
      await expect(page.locator('main table')).toHaveCount(1);
      await expect(table.getByRole('columnheader')).toHaveText([words.table.topic, 'Lintel', them]);
      await expect(table.locator('tr.vs-group th')).toHaveText(
        groups.map(({ title }) => title[locale]),
      );
      await expect(table.locator('tbody th[scope="row"]')).toHaveText(
        tableRows.map(({ label }) => label[locale]),
      );
      for (const row of tableRows) {
        const cells = table.locator(`tr[data-row="${row.id}"] td`);
        for (const [n, side] of [row.lintel, row.other].entries()) {
          const { word, note } = answerText(locale, side);
          await expect(cells.nth(n).locator('.sr, .soon, .vs-word'), row.id).toHaveText(word);
          if (note) await expect(cells.nth(n).locator('.vs-note'), row.id).toContainText(note);
        }
      }
      // The four rows of the cards are not repeated.
      for (const { id } of highlights)
        await expect(table.locator(`tr[data-row="${id}"]`), id).toHaveCount(0);
    });

    test('says what Lintel lacks, and leads to the rows where the other app is stronger', async ({
      page,
    }) => {
      await page.goto(path);
      const line = page.locator('section[data-section="cards"] .vs-but');
      await expect(line).toContainText(copy.strongerLead);
      // A link to every group with such a row, so nothing the line names is out of reach.
      const behind = groups.filter(({ rows }) =>
        rows.some(
          ({ lintel, other }) => ['no', 'soon'].includes(lintel.mark) && other.mark === 'yes',
        ),
      );
      await expect(line.getByRole('link')).toHaveText(behind.map(({ title }) => title[locale]));
      for (const [i, { id }] of behind.entries())
        await expect(line.getByRole('link').nth(i)).toHaveAttribute('href', `#group-${id}`);
      await line.getByRole('link').last().click();
      const group = page.locator(`#group-${behind.at(-1)!.id}`);
      await expect(group).toBeInViewport();
      // Below the column heads, not under them.
      const head = page.locator('.vs-table thead th').first();
      await expect
        .poll(async () => {
          const [at, above] = [(await group.boundingBox())!, (await head.boundingBox())!];
          return at.y - (above.y + above.height);
        })
        .toBeGreaterThanOrEqual(-1);
    });

    test('shows each fact about the other app with its source and check day (R9)', async ({
      page,
    }) => {
      await page.goto(path);
      for (const row of allRows) {
        const at = highlights.includes(row)
          ? page.locator(`.vs-card[data-row="${row.id}"] li[data-who="other"]`)
          : page.locator(`tr[data-row="${row.id}"] td[data-who="other"]`);
        expect(await sourcesBehind(page, at), row.id).toEqual(byUrl(row.other.sources));
      }
      await expect(page.locator('#vs-checked')).toContainText(oldestReading(locale, allRows));
      // Numbered as the reader meets them, and every entry is used.
      const used = await page.$$eval('main a.fact-ref', (links) =>
        links.map((link) => Number(link.getAttribute('href')!.replace('#source-', ''))),
      );
      expect([...new Set(used)]).toEqual(
        [...new Set(allRows.flatMap(({ other }) => other.sources.map(({ url }) => url)))].map(
          (_, i) => i + 1,
        ),
      );
      await expect(page.locator('.fact-sources li')).toHaveCount(new Set(used).size);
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

    test('shows the cards in the first screen', async ({ page }) => {
      for (const size of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        await page.setViewportSize(size);
        await page.goto(path);
        await expectCardsAtOnce(page, id);
      }
    });

    for (const width of [320, 375, 390, 768, 1024, 1120, 1440]) {
      test(`fits a ${width}px screen, also with the text spacing of WCAG 1.4.12`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(path);
        expect(await overflowsSideways(page)).toBe(0);
        expect(await clipped(page)).toEqual([]);
        expect(await brokenWords(page, '.vs-word')).toEqual([]);
        // No word of a card is cut in two; only the wider spacing below may force that.
        expect(await brokenWords(page, '.vs-card :is(h3, .vs-name, .vs-note)')).toEqual([]);
        // Added as a style element of the test, which the CSP of the page would refuse.
        await page.evaluate(() => {
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(
            '* { line-height: 1.5 !important; letter-spacing: 0.12em !important;' +
              ' word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
          );
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        });
        expect(await overflowsSideways(page)).toBe(0);
        expect(await clipped(page)).toEqual([]);
        expect(await brokenWords(page, '.vs-word')).toEqual([]);
      });
    }

    // The column of the other app is at the right, where the corner button waits. The page scrolls below
    // the button, so what matters is that it never hides the column for good.
    test('never hides the column of the other app for good behind the corner button', async ({
      page,
    }) => {
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(path);
        const button = (await page.locator('.corner').boundingBox())!;
        const column = (await page.locator('.vs-table thead th[data-who="other"]').boundingBox())!;
        expect(column.x + column.width - button.x, `${width}px`).toBeLessThan(column.width / 2);
        // Every sign can be scrolled clear of everything that is fixed to the screen.
        const signs = page.locator('td[data-who="other"] :is(.vs-mark, .vs-word)');
        for (const sign of await signs.all()) {
          const covered = await sign.evaluate((node) => {
            window.scrollBy({
              top: node.getBoundingClientRect().top - window.innerHeight / 2,
              behavior: 'instant',
            });
            const box = node.getBoundingClientRect();
            const at = document.elementFromPoint(box.right - 2, box.top + box.height / 2);
            return !at || !node.contains(at);
          });
          expect(covered, `${width}px`).toBe(false);
        }
      }
    });

    for (const scheme of ['light', 'dark'] as const) {
      test(`has no axe violation (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
        ).toEqual([]);
      });
    }

    test('keeps the signs apart in forced colours', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.goto(path);
      // A circle keeps its edge, and a tick and a dash keep their shapes.
      for (const mark of ['yes', 'no']) {
        const sign = page.locator(`main td[data-mark="${mark}"] .vs-mark`).first();
        await expect(sign.locator('svg')).toBeVisible();
        const edge = await sign.evaluate((node) => getComputedStyle(node).borderTopWidth);
        expect(parseFloat(edge), mark).toBeGreaterThan(0);
      }
      const shapes = await page.$$eval('main td .vs-mark path', (paths) => [
        ...new Set(paths.map((node) => node.getAttribute('d'))),
      ]);
      expect(shapes).toHaveLength(2);
    });

    test('does not shift as it loads', async ({ page }) => {
      await page.addInitScript(() => {
        const state = window as unknown as { shift: number };
        state.shift = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as {
            value: number;
            hadRecentInput: boolean;
          }[])
            if (!entry.hadRecentInput) state.shift += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
            requestAnimationFrame(() => requestAnimationFrame(() => done()));
          }),
      );
      expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBe(0);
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
      test('shows the cards and the table, and opens a question', async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('.vs-card')).toHaveCount(highlights.length);
        await expect(page.locator('main tbody th[scope="row"]')).toHaveCount(tableRows.length);
        for (const sign of await page.locator('.vs-card .vs-mark').all())
          await expect(sign).toBeVisible();
        const question = page.locator('main details').first();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}

/**
 * Where the numbers of the sources are wrong: on the name of the app, past the half of a card that names it,
 * or on one another.
 */
const misplacedNumbers = (page: Page) =>
  page.evaluate(() => {
    const textBox = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    };
    const overlap = (a: DOMRect, b: DOMRect) =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const wrong: string[] = [];
    for (const half of document.querySelectorAll('.vs-card li[data-who="other"]')) {
      const name = textBox(half.querySelector('.vs-name')!);
      const edge = half.getBoundingClientRect();
      const row = half.closest('.vs-card')!.getAttribute('data-row');
      for (const ref of half.querySelectorAll('a.fact-ref')) {
        if (overlap(name, textBox(ref))) wrong.push(`${row}: on the name`);
        const box = ref.getBoundingClientRect();
        if (box.left < edge.left - 0.5 || box.right > edge.right + 0.5)
          wrong.push(`${row}: past its half`);
      }
    }
    const refs = [...document.querySelectorAll('main a.fact-ref')];
    for (const [i, ref] of refs.entries())
      for (const other of refs.slice(i + 1))
        if (overlap(ref.getBoundingClientRect(), other.getBoundingClientRect()))
          wrong.push(`${ref.textContent} on ${other.textContent}`);
    return wrong;
  });

/** For the pages that only bring their own words and data to the template. */
function shortTests(locale: Locale, id: PageId) {
  const { path, copy, them, forms, highlights, tableRows, allRows } = partsOf(locale, id);
  const words = compareCopy[locale];

  test.describe(path, () => {
    test('has its sections, its cards, its rows and a source for each fact', async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      expect(await sectionsOf(page)).toEqual(sections);
      await expect(page.locator('section[data-section="top"] .lead')).toHaveText(copy.answer);
      for (const form of forms) expect(copy.answer).not.toContain(form);
      await expect(page.locator('.vs-card h3')).toHaveText(
        highlights.map(({ label }) => label[locale]),
      );
      const table = page.getByRole('table', { name: words.table.title });
      await expect(table.getByRole('columnheader')).toHaveText([words.table.topic, 'Lintel', them]);
      await expect(table.locator('tbody th[scope="row"]')).toHaveText(
        tableRows.map(({ label }) => label[locale]),
      );
      for (const row of allRows) {
        const at = highlights.includes(row)
          ? page.locator(`.vs-card[data-row="${row.id}"] li[data-who="other"]`)
          : page.locator(`tr[data-row="${row.id}"] td[data-who="other"]`);
        await expect(at.locator('.sr, .soon, .vs-word'), row.id).toHaveText(
          answerText(locale, row.other).word,
        );
        expect(await sourcesBehind(page, at), row.id).toEqual(byUrl(row.other.sources));
      }
      await expect(page.locator('#vs-checked')).toContainText(oldestReading(locale, allRows));
      const related = page.locator('section[data-section="related"] a.row');
      expect(
        await related.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
      ).toEqual(relatedOf(locale, id));
    });

    test('shows the cards in the first screen and fits every width', async ({ page }) => {
      for (const { width, height, first } of [
        { width: 320, height: 844, first: false },
        { width: 360, height: 844, first: false },
        { width: 375, height: 844, first: false },
        { width: 390, height: 844, first: true },
        { width: 393, height: 844, first: false },
        { width: 412, height: 844, first: false },
        { width: 768, height: 900, first: false },
        { width: 1120, height: 900, first: false },
        { width: 1280, height: 900, first: false },
        { width: 1440, height: 900, first: true },
      ]) {
        await page.setViewportSize({ width, height });
        await page.goto(path);
        expect(await overflowsSideways(page), `${width}px`).toBe(0);
        expect(await clipped(page), `${width}px`).toEqual([]);
        expect(
          await brokenWords(page, '.vs-app, .vs-word, .vs-card :is(h3, .vs-name, .vs-note)'),
          `${width}px`,
        ).toEqual([]);
        expect(await misplacedNumbers(page), `${width}px`).toEqual([]);
        if (first) await expectCardsAtOnce(page, id);
      }
    });

    test('has no axe violation', async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual(
        [],
      );
    });
  });
}

// The links to the comparisons on other pages (spec, Home 10 and Feature pages 6).
const notes: readonly PageId[] = ['vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback'];
const linking: readonly (readonly [PageId, readonly PageId[]])[] = [
  ['home', ['vs-granola', 'vs-wispr-flow', 'vs-raycast', 'vs']],
  ['meeting-actions', notes],
  ['meeting-notes', notes],
  [
    'dictation',
    [
      'vs-wispr-flow',
      'vs-superwhisper',
      'vs-macwhisper',
      'vs-aqua-voice',
      'vs-apple-dictation',
      'vs-raycast',
    ],
  ],
  ['launcher', ['vs-raycast']],
];

for (const locale of locales) {
  test(`${locale}: home and each feature page link to their comparisons`, async ({ page }) => {
    for (const [from, to] of linking) {
      await page.goto(pathFor(locale, from));
      // One comparison is a link under the details, more make a band of their own.
      const links = page.locator(
        to.length > 1
          ? 'section[data-section="compare"] a.row'
          : 'section[data-section="details"] section[data-section="compare"] a.more',
      );
      await expect(page.locator('section[data-section="compare"]')).toHaveCount(1);
      expect(
        await links.evaluateAll((all) => all.map((link) => link.getAttribute('href'))),
        from,
      ).toEqual(to.map((id) => pathFor(locale, id)));
    }
  });
}
