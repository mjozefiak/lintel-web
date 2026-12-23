import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { catalog, routes } from '../../content/catalog';
import { catalogBadges as en } from '../../content/en';
import { catalogBadges as pl } from '../../content/pl';
import { FILE_MARKS } from '../../scripts/logos.mjs';

test.skip(Boolean(process.env.E2E_BASE_URL), 'Local fixture excluded from the deployed export.');

const labels = { en, pl };
const widths = [320, 390, 768, 1024, 1440];
const logoCount = catalog.filter(({ logo }) => logo).length + 1;

/** The one-colour marks whose paint is not their own colour, which is the one the palette sets. */
const wrongPaint = (page: Page) =>
  page.locator('main .catalog-logo:not(.catalog-logo--multicolor)').evaluateAll((marks) => {
    if (!marks.length) return ['no one-colour mark'];
    return marks.flatMap((mark) => {
      const { fill, color } = getComputedStyle(mark.querySelector('use')!);
      return fill === color ? [] : [`${mark.getAttribute('class')}: ${fill}, not ${color}`];
    });
  });

for (const locale of ['en', 'pl'] as const) {
  const fixture = `/${locale}/fixtures/logos/`;
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`${locale} / ${colorScheme}`, () => {
      test.use({ colorScheme, javaScriptEnabled: false, reducedMotion: 'reduce' });

      test('renders all marks and badges, with no overflow or requests outside self', async ({
        page,
        baseURL,
      }) => {
        const offOrigin: string[] = [];
        const failures: string[] = [];
        page.on('request', (request) => {
          if (new URL(request.url()).origin !== new URL(baseURL!).origin)
            offOrigin.push(request.url());
        });
        // A context without JavaScript blocks the script preload that Next puts on every page (the
        // request fails as "csp", also on /en/ and /en/legal/); the next test reads the same page
        // with JavaScript on and counts scripts too. Everything else must load here.
        page.on('requestfailed', (request) => {
          if (request.resourceType() !== 'script') failures.push(request.url());
        });
        page.on('response', (response) => {
          if (!response.ok()) failures.push(response.url());
        });
        const response = await page.goto(fixture);
        expect(response?.ok()).toBe(true);
        expect(await response?.text()).not.toMatch(/<[^>]*\sstyle\s*=/i);

        const main = page.locator('main');
        await expect(main.getByRole('listitem')).toHaveCount(catalog.length);
        const logos = main.locator('.catalog-logo');
        await expect(logos).toHaveCount(logoCount);
        const broken = await logos.locator('use').evaluateAll((uses) =>
          uses.flatMap((element) => {
            const use = element as SVGUseElement;
            const href = use.getAttribute('href') ?? '';
            const box = use.getBBox();
            return href.startsWith('#') &&
              document.getElementById(href.slice(1)) &&
              box.width > 0 &&
              box.height > 0
              ? []
              : [href];
          }),
        );
        expect(broken).toEqual([]);
        expect(await wrongPaint(page)).toEqual([]);
        // The largest colour marks are lazy files: each must load once it is near the viewport.
        const files = main.locator('img.catalog-logo');
        await expect(files).toHaveCount(FILE_MARKS.length);
        for (const file of await files.all()) {
          await file.scrollIntoViewIfNeeded();
          await expect
            .poll(() => file.evaluate((node) => (node as HTMLImageElement).naturalWidth))
            .toBeGreaterThan(0);
          expect(await file.getAttribute('src')).toMatch(/^\/_next\/static\//);
        }
        const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((node) => node.id));
        expect(new Set(ids).size).toBe(ids.length);
        await expect(main.getByRole('img', { name: 'Slack' })).toBeVisible();

        for (const route of routes) {
          const badge = main.locator(`[data-route="${route}"]`).first();
          await expect(badge).toBeVisible();
          await expect(badge).toHaveText(labels[locale][route]);
        }
        const legal = locale === 'en' ? '/en/legal/' : '/pl/informacje-prawne/';
        await expect(page.locator(`footer a[href="${legal}"]`)).toBeVisible();

        for (const width of widths) {
          await page.setViewportSize({ width, height: 800 });
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
            `${width} px`,
          ).toBeLessThanOrEqual(width);
        }
        expect(offOrigin).toEqual([]);
        expect(failures).toEqual([]);
      });
    });

    test(`${locale} / ${colorScheme}: every request succeeds with JavaScript on, scripts too`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({ baseURL, colorScheme, javaScriptEnabled: true });
      const page = await context.newPage();
      const failures: string[] = [];
      page.on('requestfailed', (request) => failures.push(request.url()));
      page.on('response', (response) => {
        if (!response.ok()) failures.push(response.url());
      });
      await page.goto(fixture, { waitUntil: 'networkidle' });
      await expect(page.locator('main .catalog-logo')).toHaveCount(logoCount);
      expect(failures).toEqual([]);
      await context.close();
    });

    test(`${locale} / ${colorScheme}: catalogue passes axe`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(fixture);
      const { violations } = await new AxeBuilder({ page })
        .include('main')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations).toEqual([]);
    });
  }

  test(`${locale}: names, badges and marks are readable in forced colors at 320 px`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'only Chromium emulates forced colours');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(fixture);
    const main = page.locator('main');
    // The wrapper of `CatalogName`: the name is its own text, right before the badge (the name audit).
    const name = main.locator('.catalog-item > span').filter({ hasText: /^Claude/ });
    const badge = main.locator('[data-route="native"]').first();
    await expect(name).toBeVisible();
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText(labels[locale].native);
    const textColor = await name.evaluate((element) => getComputedStyle(element).color);
    await expect(badge).toHaveCSS('color', textColor);
    await expect(badge).toHaveCSS('border-top-color', textColor);
    await expect(main.getByRole('img', { name: 'Slack' })).toHaveCSS('color', textColor);
    // On a dark system palette black, the default paint, is not the text colour.
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ forcedColors: 'active', colorScheme });
      expect(await wrongPaint(page), colorScheme).toEqual([]);
      // The letters of AWS have a paint for each theme, and the chip under them stays white.
      const aws = main.locator('.catalog-logo--multicolor.logo-aws-bedrock').first();
      await expect(aws).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      const letters = await aws.evaluate((mark) => {
        const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        probe.setAttribute('fill', 'var(--logo-paint-1)');
        mark.append(probe);
        const { fill } = getComputedStyle(probe);
        probe.remove();
        return fill;
      });
      expect(letters, colorScheme).toBe('rgb(37, 47, 62)');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
}
