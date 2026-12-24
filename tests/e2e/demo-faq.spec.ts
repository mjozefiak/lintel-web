import { expect, test } from '@playwright/test';
import { answerBlocks } from '../../content/copy';
import { faq as en } from '../../content/en/faq';
import { faq as pl } from '../../content/pl/faq';
import { faqGroups } from '../../lib/faq';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { testOwnPage } from '../support/own-page';

const copies = { en, pl };

// The name puts the spec in the subset that WebKit and Firefox run (playwright.config.ts).
for (const locale of locales) {
  const path = pathFor(locale, 'faq');
  const copy = copies[locale];
  const groups = faqGroups(Object.values(answerBlocks[locale]).flat());

  test.describe(path, () => {
    testOwnPage(path);

    test('has its groups with every question, and opens one from the keyboard', async ({
      page,
      browserName,
    }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      await expect(page.locator('main h2')).toHaveText(groups.map(({ id }) => copy.groups[id]));
      for (const { id, answers } of groups)
        await expect(page.locator(`#${id} summary`)).toHaveText(answers.map((a) => a.question));
      const first = page.locator('main details').first();
      await first.locator('summary').focus();
      await page.keyboard.press(browserName === 'webkit' ? 'Space' : 'Enter');
      await expect(first.locator('p')).toBeVisible();
    });

    test('has the name of a group beside its questions on a wide screen, over them on a narrow one', async ({
      page,
    }) => {
      // Also with a font as wide as the one a Linux runner has.
      for (const [width, beside] of [
        [1440, true],
        [1080, true],
        [1079, false],
        [320, false],
      ] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        for (const font of [false, true]) {
          // The CSP refuses a <style>, as it should; a constructed sheet is no inline style.
          if (font)
            await page.evaluate(() => {
              const sheet = new CSSStyleSheet();
              sheet.replaceSync('* { font-family: Verdana !important; }');
              document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
            });
          const wrong = await page.locator('.faq-groups section').evaluateAll(
            (sections, side) =>
              sections
                .filter((section) => {
                  const title = section.querySelector('h2')!.getBoundingClientRect();
                  const list = section.querySelector('details')!.getBoundingClientRect();
                  return side ? title.right > list.left : title.bottom > list.top;
                })
                .map((section) => section.id),
            beside,
          );
          expect(wrong, `${width}px`).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        }
      }
    });

    test('has in its structured data only questions that it shows, word for word', async ({
      page,
    }) => {
      await page.goto(path);
      const data = await page
        .locator('script[type="application/ld+json"]')
        .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '')));
      const asked = data
        .flatMap((graph) => graph['@graph'])
        .filter((node) => node['@type'] === 'FAQPage')
        .flatMap((node) => node.mainEntity);
      const shown = await page.$$eval('main details', (nodes) =>
        nodes.map((node) => [
          node.querySelector('summary')!.textContent,
          node.querySelector('p')!.textContent,
        ]),
      );
      for (const question of asked)
        expect(shown).toContainEqual([question.name, question.acceptedAnswer.text]);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('opens a question', async ({ page }) => {
        await page.goto(path);
        const question = page.locator('main details').last();
        await question.locator('summary').click();
        await expect(question.locator('p')).toBeVisible();
      });
    });
  });
}
