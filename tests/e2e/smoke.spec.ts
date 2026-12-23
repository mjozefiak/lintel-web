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
      // v7 has the link in the bar, in the closed phone menu and in the footer: take one that is shown.
      const link = page.locator(`a[href="/${other}/"]`).filter({ visible: true }).first();
      await expect(link).toBeVisible();
      // WCAG 2.5.3 Label in Name: the visible text ("PL", or "EN | PL" in v7) is part of the accessible name.
      await expect(link).toHaveAccessibleName(new RegExp(`(^|\\s)${other.toUpperCase()}\\b`));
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
    test('the live DOM has style only on Hum, with the four properties of ADR 0008', async ({
      page,
    }) => {
      type Log = typeof window & { styled: string[]; blocked: string[] };
      await page.addInitScript(() => {
        const log = window as Log;
        log.styled = [];
        log.blocked = [];
        document.addEventListener('securitypolicyviolation', (event) =>
          log.blocked.push(`${event.violatedDirective} ${event.sourceFile}:${event.lineNumber}`),
        );
        // Every style that is ever set, so one that is removed again is seen too.
        const note = (node: Node) => {
          if (!(node instanceof HTMLElement || node instanceof SVGElement)) return;
          if (node.matches('next-route-announcer')) return;
          const who = node.matches('.hum svg.mx-hum') ? 'Hum' : node.outerHTML.slice(0, 80);
          for (const name of node.style) log.styled.push(`${who} ${name}`);
        };
        new MutationObserver((records) => {
          for (const { target, addedNodes } of records) {
            note(target);
            for (const node of addedNodes) {
              note(node);
              if (node instanceof Element) node.querySelectorAll('[style]').forEach(note);
            }
          }
        }).observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['style'],
        });
      });
      await page.goto(`/${locale}/fixtures/`);
      const hum = page.locator('.hum svg');
      await hum.scrollIntoViewIfNeeded();
      await expect(hum).toHaveAttribute('data-live');
      await page.mouse.move(10, 10);
      await page.getByRole('button', { name: 'listening', exact: true }).click();
      await expect
        .poll(() => page.evaluate(() => [...new Set((window as Log).styled)].sort()))
        .toEqual(['Hum --amp', 'Hum --bd', 'Hum --lx', 'Hum --ly']);
      const others = await page.evaluate(() =>
        [...document.querySelectorAll('[style]:not(next-route-announcer, .hum svg.mx-hum)')].map(
          (node) => node.outerHTML,
        ),
      );
      expect(others).toEqual([]);
      expect(await page.evaluate(() => (window as Log).blocked)).toEqual([]);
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
  // CSSOM, allowed by `style-src 'self'`, see ADR 0001). The other exception is the four custom properties
  // that Hum's engine sets on its drawing (ADR 0008). Page content must have no other.
  const inline = await page.evaluate(() =>
    [...document.querySelectorAll('[style]:not(next-route-announcer)')]
      .filter(
        (node) =>
          !(
            node.matches('.hum svg.mx-hum') &&
            [...(node as SVGElement).style].every((name) =>
              ['--amp', '--bd', '--lx', '--ly'].includes(name),
            )
          ),
      )
      .map((node) => node.outerHTML.slice(0, 120)),
  );
  expect(inline).toEqual([]);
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
