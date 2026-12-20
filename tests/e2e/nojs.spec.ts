import { expect, test } from '@playwright/test';

// R16: pages work without JavaScript.
test.use({ javaScriptEnabled: false });

for (const locale of ['en', 'pl'] as const)
  test(`/${locale}/fixtures/: every block is readable and works without JavaScript`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/fixtures/`);
    const blocks = page.locator('[data-block]');
    await expect(blocks).toHaveCount(10);

    // Nothing waits for a script: no text is transparent, moved away or cut off.
    // A phone does without the hint of a linked row, as in v7.
    const phone = (page.viewportSize()?.width ?? 0) < 640;
    const hidden = await page.$$eval(
      '[data-block] *',
      (nodes, phone) =>
        nodes
          .filter((node) => !node.closest('.sr') && !node.closest('details > :not(summary)'))
          // Hum holds the parts of every state, and shows those of one.
          .filter((node) => !node.closest('.mx-hum'))
          .filter((node) => {
            const style = getComputedStyle(node);
            const dropped = phone && node.matches('a.row .row-hint');
            return (
              style.opacity !== '1' ||
              style.visibility !== 'visible' ||
              (style.display === 'none' && !dropped)
            );
          })
          .map((node) => `${node.tagName} ${node.className}`),
      phone,
    );
    expect(hidden).toEqual([]);
    await expect(page.locator('.rv, .rv-l, .rv-s').first()).toHaveCSS('transform', 'none');

    // The split text reads as one sentence.
    await expect(page.getByTestId('typed').locator('[aria-hidden]')).toHaveText(
      locale === 'en' ? 'I’ll bring the release checklist.' : 'Przyniosę listę kontrolną wydania.',
    );

    // Questions open, and links lead to a page.
    const question = page.locator('[data-block] details').first();
    await expect(question.locator('p')).toBeHidden();
    await question.locator('summary').click();
    await expect(question.locator('p')).toBeVisible();
    await page.locator('[data-block="rows"] a').first().click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/$`));
  });
