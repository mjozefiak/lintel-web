import { expect, test, type Page } from '@playwright/test';

for (const locale of ['en', 'pl'] as const) {
  test.describe(`/${locale}/`, () => {
    test('renders the hero and sets the document language', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('main')).toBeVisible();
    });

    test('links to the other language with a real anchor', async ({ page }) => {
      await page.goto(`/${locale}/`);
      const other = locale === 'en' ? 'pl' : 'en';
      const link = page.locator(`a[href="/${other}/"]`).first();
      await expect(link).toBeVisible();
      // WCAG 2.5.3 Label in Name: the visible text ("PL" or "EN") must be part of the accessible name.
      await expect(link).toHaveAccessibleName(new RegExp(`^${other.toUpperCase()}`));
    });

    test('every form field has a name or an id (Chrome form-field issue)', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await page.waitForLoadState('networkidle');
      const unnamed = await page.evaluate(() =>
        [...document.querySelectorAll('input, textarea, select')]
          .filter((el) => !el.getAttribute('name') && !el.id)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(unnamed).toEqual([]);
    });

    test('is noindex while SITE_LIVE is unset', async ({ page }) => {
      await page.goto(`/${locale}/`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    });
  });
}

// The tests below are evidence for the claim `site-no-trackers`: the gate reads their results from the
// Playwright JSON report by cited file and title, so the `/en/` and `/pl/` tests are listed out
// separately rather than generated in a loop, and each cited title is a test of its own.
async function setsNoCookies(page: Page, path: string) {
  // "No cookies" in the footer is the claim `site-no-trackers` (subject: site, PR #26). This runs against the
  // preview server; cookies a host adds in front of it are covered by the manual check before launch.
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  expect(await page.context().cookies()).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).toBe('');
}

async function staysFirstParty(page: Page, path: string, baseURL: string | undefined) {
  const origin = new URL(baseURL ?? 'http://localhost:4173').origin;
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== origin) external.push(request.url());
  });
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
  // Next injects <next-route-announcer style="position:absolute"> at runtime (framework, set through the
  // CSSOM, allowed by `style-src 'self'`, see ADR 0001). Page content must have none.
  const inline = await page.evaluate(
    () => document.querySelectorAll('[style]:not(next-route-announcer)').length,
  );
  expect(inline).toBe(0);
}

test.describe('/en/', () => {
  test('sets no cookies [site-no-trackers]', async ({ page }) => {
    await setsNoCookies(page, '/en/');
  });

  test('makes no third-party requests and has no inline style attributes [site-no-trackers]', async ({
    page,
    baseURL,
  }) => {
    await staysFirstParty(page, '/en/', baseURL);
  });
});

test.describe('/pl/', () => {
  test('sets no cookies [site-no-trackers]', async ({ page }) => {
    await setsNoCookies(page, '/pl/');
  });

  test('makes no third-party requests and has no inline style attributes [site-no-trackers]', async ({
    page,
    baseURL,
  }) => {
    await staysFirstParty(page, '/pl/', baseURL);
  });
});

test('the preview server compresses text like the host does and leaves binaries alone', async ({
  request,
}) => {
  const page = await request.get('/en/', { headers: { 'accept-encoding': 'br, gzip' } });
  expect(page.headers()['content-encoding']).toBe('br');
  expect(page.headers()['vary']).toContain('accept-encoding');
  const plain = await request.get('/en/', { headers: { 'accept-encoding': 'identity' } });
  expect(plain.headers()['content-encoding']).toBeUndefined();
  const icon = await request.get('/apple-icon.png', { headers: { 'accept-encoding': 'br, gzip' } });
  expect(icon.headers()['content-encoding']).toBeUndefined();
});
