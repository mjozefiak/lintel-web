import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { about as en } from '../../content/en/about';
import { links } from '../../content/nav';
import { about as pl } from '../../content/pl/about';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { layoutShift, testCornerButton } from '../support/feature-page';

// The About page (step 3.5).
const copies = { en, pl };
const widths = [320, 390, 768, 1024, 1440];
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const sections = ['top', 'who', 'source', 'contact'];

/** The anchor of the source code stands below the sticky header, where a reader can see it. */
async function expectAtSource(page: Page, anchor: string) {
  await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
  const heading = page.locator(`#${anchor} h2`);
  await expect(heading).toBeInViewport();
  await expect
    .poll(() =>
      heading.evaluate(
        (node) =>
          node.getBoundingClientRect().top -
          (document.querySelector('header.nav')?.getBoundingClientRect().bottom ?? 0),
      ),
    )
    .toBeGreaterThanOrEqual(0);
}

for (const locale of locales) {
  const path = pathFor(locale, 'about');
  const copy = copies[locale];
  const anchor = links.source.anchor[locale];

  test.describe(path, () => {
    test('has every section, one h1, one Hum and no link to a page that does not exist', async ({
      page,
      request,
    }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title);
      await expect(page.getByText(copy.lead)).toBeVisible();
      for (const name of sections)
        await expect(page.locator(`section[data-section="${name}"]`)).toHaveCount(1);
      await expect(page.locator('.hum')).toHaveCount(1);
      await expect(page.locator('#page-seat .hum')).toHaveCount(1);
      for (const { title, text } of [copy.who.makers, copy.who.account, copy.who.server]) {
        const card = page.locator('.about-cards li', { hasText: title });
        await expect(card.locator('h3')).toHaveText(title);
        await expect(card.locator('p')).toHaveText(text);
      }
      const found = await page.$$eval('a[href^="/"]', (nodes) =>
        nodes.map((node) => node.getAttribute('href') ?? ''),
      );
      for (const link of new Set(found)) expect((await request.get(link)).status(), link).toBe(200);
    });

    test('links the repository, its issues and the security contact', async ({ page, request }) => {
      await page.goto(path);
      const source = page.locator(`#${anchor}`);
      await expect(source).toHaveAttribute('data-section', 'source');
      const repo = await source.getByRole('link', { name: copy.source.link }).getAttribute('href');
      expect(repo).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/);
      const contact = page.locator('[data-section="contact"]');
      await expect(contact.getByRole('link', { name: copy.contact.issues.title })).toHaveAttribute(
        'href',
        `${repo}/issues/new/choose`,
      );
      const security = contact.getByRole('link', { name: copy.contact.security.title });
      await expect(security).toHaveAttribute('href', links.security.href);
      expect((await request.get(links.security.href)).status()).toBe(200);
    });

    test('is where the menu and the footer lead for the source code', async ({ page }) => {
      const address = `${path}#${anchor}`;
      const label = links.source.label[locale];
      for (const from of [pathFor(locale, 'launcher'), path]) {
        await page.goto(from);
        await expect(page.locator(`header a[href="${address}"]`).first()).toBeAttached();
        const link = page.locator('footer').getByRole('link', { name: label, exact: true });
        await expect(link).toHaveAttribute('href', address);
        await link.click();
        await expectAtSource(page, anchor);
      }
      // Straight from the address bar, too.
      await page.goto(address);
      await expectAtSource(page, anchor);
    });

    test('says in its structured data who publishes Lintel, and asks no question', async ({
      page,
    }) => {
      await page.goto(path);
      const graph = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? '',
      )['@graph'] as Record<string, unknown>[];
      expect(graph.map((node) => node['@type'])).toEqual(['BreadcrumbList', 'Organization']);
      expect(graph[1]).toMatchObject({ name: 'Lintel', url: 'https://lintelapp.com/' });
      await expect(page.locator('main details')).toHaveCount(0);
    });

    testCornerButton(path);

    for (const theme of ['light', 'dark'] as const)
      test(`fits and is accessible at every width (${theme})`, async ({
        page,
        browserName,
      }, info) => {
        test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'run once');
        test.slow();
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path);
          await page.waitForLoadState('networkidle');
          const over = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(over, `${width}px`).toBe(0);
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

    test('does not shift while it loads and is scrolled through', async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium only');
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= height; y += 400) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(60);
      }
      expect(await layoutShift(page)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
    });

    test('has a still Hum with reduced motion, and all its text', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
      await expect(page.getByText(copy.source.text)).toBeVisible();
      expect(
        await page.evaluate(
          () => document.querySelector('#page-seat')!.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('shows all its text, and the anchor works', async ({ page }) => {
        await page.goto(`${path}#${anchor}`);
        await expectAtSource(page, anchor);
        const hidden = await page.$$eval('main *', (nodes) =>
          nodes
            .filter((n) => !n.closest('.sr, .hum, [aria-hidden]'))
            // The shared rows leave a link's hint out on a phone (`styles/base.css`).
            .filter((n) => !(innerWidth < 640 && n.matches('a.row .row-hint')))
            // The download button has two forms, and a device shows one of them.
            .filter(
              (n) => !(n.matches('a[data-download]') && getComputedStyle(n).display === 'none'),
            )
            .filter((n) => {
              const { opacity, visibility, display } = getComputedStyle(n);
              return opacity !== '1' || visibility !== 'visible' || display === 'none';
            })
            .map((n) => `${n.tagName} ${n.className}`),
        );
        expect(hidden).toEqual([]);
      });
    });
  });
}

test('says the same in both languages: the same sections, cards and links', async ({ page }) => {
  const shape = async (locale: 'en' | 'pl') => {
    await page.goto(pathFor(locale, 'about'));
    return {
      sections: await page.locator('main section').count(),
      cards: await page.locator('.about-cards li').count(),
      rows: await page.locator('main .rows li').count(),
      links: await page.locator('main a').count(),
    };
  };
  expect(await shape('pl')).toEqual(await shape('en'));
});
