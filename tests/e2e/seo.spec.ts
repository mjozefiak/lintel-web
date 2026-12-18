import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { type APIResponse, type Page, expect, test } from '@playwright/test';
import {
  buildCsp,
  headersFor,
  inlineScriptHashes,
  parseHeaders,
  scriptHash,
} from '../../scripts/lib/headers.mjs';

import { publishedPages } from '../../content/pages';
import { BOOT_SCRIPT } from '../../lib/boot';
import { sitemapEntries } from '../../lib/crawl';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';

const out = join(process.cwd(), 'out');
// The public URLs (BC §1), written out on purpose: a moved URL has to change this table.
const home = { en: '/en/', pl: '/pl/' };
const legal = { en: '/en/legal/', pl: '/pl/informacje-prawne/' };
const publicUrls = [home, legal].flatMap(({ en, pl }) => [
  { locale: 'en' as const, url: en, other: pl, en, pl },
  { locale: 'pl' as const, url: pl, other: en, en, pl },
]);
const pages: string[] = publicUrls.map((u) => u.url);
const read = (path: string) => readFileSync(join(out, path, 'index.html'), 'utf8');

// These read the built export, so one project is enough (the other would repeat them).
test.describe('built output', () => {
  test.skip(({ isMobile }) => isMobile, 'run once');

  test('every page names a self canonical and the same reciprocal hreflang set', () => {
    for (const { url, other, en, pl } of publicUrls) {
      const html = read(url);
      expect(html.match(/<link rel="canonical"/g), url).toHaveLength(1);
      expect(html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], url).toBe(
        `https://lintelapp.com${url}`,
      );
      expect(html.match(/<meta property="og:url" content="([^"]+)"/)?.[1], url).toBe(
        `https://lintelapp.com${url}`,
      );
      const alternates = [
        ...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g),
      ].map((m) => `${m[1]} ${m[2]}`);
      expect(alternates.sort(), url).toEqual([
        `en https://lintelapp.com${en}`,
        `pl https://lintelapp.com${pl}`,
        `x-default https://lintelapp.com${en}`,
      ]);
      // the alternate in the other language is a built page that links back
      expect(read(other), other).toContain(`href="https://lintelapp.com${url}"`);
    }
  });

  test('links the other language and the legal page at their public URLs', () => {
    for (const { url, locale, other } of publicUrls) {
      const html = read(url);
      const otherLocale = locale === 'en' ? 'pl' : 'en';
      const language = [...html.matchAll(/<a\b[^>]*\bhrefLang="([^"]+)"[^>]*>/g)];
      expect(language, url).toHaveLength(1);
      expect(language[0]?.[1], url).toBe(otherLocale);
      expect(language[0]?.[0], url).toContain(`href="${other}"`);
      const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
      expect(footer, url).toContain(`href="${legal[locale]}"`);
    }
  });

  test('has a title, a description, Open Graph and Twitter tags that reference real images', () => {
    for (const page of pages) {
      const html = read(page);
      const locale = page.slice(1, 3);
      expect(html, page).toMatch(/<title>[^<]{10,}<\/title>/);
      expect(html).toMatch(/<meta name="description" content="[^"]{40,}"/);
      expect(html).toContain(
        `<meta property="og:image" content="https://lintelapp.com/og/${locale}.png"/>`,
      );
      expect(html).toContain('<meta property="og:image:width" content="1200"/>');
      expect(html).toContain('<meta property="og:image:height" content="630"/>');
      expect(html).toContain('<meta name="twitter:card" content="summary_large_image"/>');
      expect(html).toContain(
        `<meta property="og:locale" content="${locale === 'en' ? 'en_US' : 'pl_PL'}"/>`,
      );
      expect(existsSync(join(out, 'og', `${locale}.png`))).toBe(true);
      expect(html.match(/<h1\b/g)?.length, 'one H1').toBe(1);
    }
  });

  test('embeds JSON-LD that parses, with the home graph on the home pages', () => {
    for (const page of pages) {
      const blocks = [
        ...read(page).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      ];
      expect(blocks.length, page).toBeGreaterThan(0);
      const parsed = blocks.map((m) => JSON.parse(m[1] ?? ''));
      for (const data of parsed) expect(data['@context']).toBe('https://schema.org');
      const types = parsed
        .flatMap((d) => d['@graph'] ?? [d])
        .map((n: { '@type': string }) => n['@type']);
      if (page === legal.en || page === legal.pl) expect(types).toEqual(['BreadcrumbList']);
      else
        expect(types).toEqual([
          'Organization',
          'WebSite',
          'SoftwareApplication',
          'FAQPage',
          'BreadcrumbList',
        ]);
    }
  });

  test('covers every inline script with a CSP hash and has no inline style attributes', () => {
    const rules = parseHeaders(readFileSync(join(out, '_headers'), 'utf8'));
    const files = ['index.html', '404.html', ...pages.map((p) => `${p.slice(1)}index.html`)];
    for (const file of files) {
      const html = readFileSync(join(out, file), 'utf8');
      const path = file === '404.html' ? '/unknown/' : `/${file.replace('index.html', '')}`;
      const csp = headersFor(rules, path)['content-security-policy'] ?? '';
      for (const hash of inlineScriptHashes(html)) expect(csp, `${file} ${hash}`).toContain(hash);
      expect(html.match(/\sstyle="/g)?.length ?? 0, `${file} inline style`).toBe(0);
    }
  });

  test('has a sitemap entry for exactly the pages that exist in the export', () => {
    const urls = sitemapEntries('https://lintelapp.com').map((e) => new URL(e.url).pathname);
    expect(urls.sort()).toEqual([...pages].sort());
    for (const path of urls) expect(existsSync(join(out, path, 'index.html')), path).toBe(true);
  });

  test('builds exactly the published pages of the registry, plus / and the 404 page', () => {
    const registry = publishedPages.flatMap((p) => locales.map((l) => pathFor(l, p.id)));
    expect(registry.sort()).toEqual([...pages].sort());
    const built = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.html'))
      .map((f) => `/${f.replace(/index\.html$/, '')}`);
    expect(built.sort()).toEqual([...pages, '/', '/404.html'].sort());
  });

  test("links no other template's stylesheet", () => {
    // The stylesheets of the old pages, each with a rule that only it has.
    const marker = { home: '.nw .lights', legal: '.legal .lead' };
    const css = (page: string) =>
      [...read(page).matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g)]
        .map((m) => readFileSync(join(out, m[1] ?? ''), 'utf8'))
        .join('\n');
    for (const locale of ['en', 'pl'] as const) {
      expect(css(home[locale])).toContain(marker.home);
      // both old pages share app/globals.css, which holds the legal rules; only home has the demos
      expect(css(legal[locale])).toContain(marker.legal);
      expect(css(legal[locale])).not.toContain(marker.home);
    }
  });

  test('does not publish the 404 page under a URL that answers 200', () => {
    expect(existsSync(join(out, '404.html'))).toBe(true);
    expect(existsSync(join(out, '404', 'index.html'))).toBe(false);
    expect(existsSync(join(out, '_not-found', 'index.html'))).toBe(false);
  });

  test('ships the crawl files for a preview: disallow-all robots, no sitemap, security.txt, manifest', () => {
    expect(readFileSync(join(out, 'robots.txt'), 'utf8')).toMatch(/Disallow: \//);
    expect(existsSync(join(out, 'sitemap.xml'))).toBe(false);
    expect(readFileSync(join(out, '.well-known', 'security.txt'), 'utf8')).toMatch(/^Expires: /m);
    const manifest = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
    for (const icon of manifest.icons) expect(existsSync(join(out, icon.src)), icon.src).toBe(true);
    expect(readdirSync(out)).toContain('_redirects');
  });
});

// Step 0.5: the exact protected headers (BC §4) of every built page, `/` and an unknown URL, as served.
// `@deployed` tests also run against the Cloudflare preview (the `csp` job of preview.yml), with `out/`
// being the export that was uploaded.
test.describe('served headers', { tag: '@deployed' }, () => {
  test.skip(({ isMobile }) => isMobile, 'run once');

  const protectedNames = [
    'content-security-policy',
    'strict-transport-security',
    'x-content-type-options',
    'referrer-policy',
    'permissions-policy',
    'cross-origin-opener-policy',
    'x-robots-tag',
    'cache-control',
  ];
  const common = {
    'strict-transport-security': ['max-age=31536000; includeSubDomains'],
    'x-content-type-options': ['nosniff'],
    'referrer-policy': ['strict-origin-when-cross-origin'],
    'permissions-policy': ['camera=(), microphone=(), geolocation=()'],
    'x-robots-tag': ['noindex, nofollow'],
  };
  const htmlCache = { 'cache-control': ['public, max-age=0, must-revalidate'] };

  /** Every value of each protected header, so a header sent twice shows up as two values. */
  function served(response: APIResponse) {
    const found: Record<string, string[]> = {};
    for (const { name, value } of response.headersArray()) {
      const key = name.toLowerCase();
      if (protectedNames.includes(key)) (found[key] ??= []).push(value);
    }
    return found;
  }

  const htmlFiles = () =>
    readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
  // The policy with the hashes of exactly this file's inline scripts.
  const cspOf = (file: string) =>
    buildCsp(inlineScriptHashes(readFileSync(join(out, file), 'utf8')));

  test('every built page', async ({ request }) => {
    const built = htmlFiles().filter((f) => f !== '404.html' && f !== 'index.html');
    expect(built.map((f) => `/${f.replace(/index\.html$/, '')}`).sort()).toEqual([...pages].sort());
    for (const file of built) {
      const response = await request.get(`/${file.replace(/index\.html$/, '')}`);
      expect(response.status(), file).toBe(200);
      expect(served(response), file).toEqual({
        ...common,
        ...htmlCache,
        'content-security-policy': [cspOf(file)],
      });
    }
  });

  test('an unknown URL', async ({ request }) => {
    // The last one matches a rule with a long cache lifetime, which a 404 must not get.
    for (const path of ['/definitely/not/here/', '/nope/index.html', '/_next/static/nope.js']) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
      expect(served(response), path).toEqual({
        ...common,
        'cache-control': ['no-store'],
        'content-security-policy': [cspOf('404.html')],
      });
    }
  });

  // Cloudflare Pages serves a page at one URL only (ADR 0003).
  test('the other forms of a page URL redirect to it', async ({ request }) => {
    const forms = [
      ['/en', '/en/', 'en/index.html'],
      ['/pl/informacje-prawne', '/pl/informacje-prawne/', 'pl/informacje-prawne/index.html'],
      ['/en/index.html', '/en/', 'en/index.html'],
      [
        '/pl/informacje-prawne/index.html?ref=x',
        '/pl/informacje-prawne/?ref=x',
        'pl/informacje-prawne/index.html',
      ],
      ['/%65n', '/en/', 'en/index.html'],
      // then `/` redirects on to `/en/`
      ['/index.html', '/', 'en/index.html'],
    ] as const;
    for (const [from, to, file] of forms) {
      const redirect = await request.get(from, { maxRedirects: 0 });
      expect(redirect.status(), from).toBe(308);
      expect(redirect.headers().location, from).toBe(to);
      // No page rule matches this URL, so the redirect carries the `/*` policy.
      expect(served(redirect), from).toEqual({
        ...common,
        'content-security-policy': [cspOf('404.html')],
      });
      const response = await request.get(from);
      expect(response.status(), from).toBe(200);
      expect(served(response), from).toEqual({
        ...common,
        ...htmlCache,
        'content-security-policy': [cspOf(file)],
      });
    }
  });

  // Cloudflare joins repeated slashes before it looks up the file and the header rules (ADR 0003).
  test('repeated slashes answer as the single-slash URL does', async ({ request, baseURL }) => {
    // Absolute URLs: a relative `//en/` would name a host.
    const get = (path: string) => request.get(`${baseURL}${path}`, { maxRedirects: 0 });
    for (const [path, file] of [
      ['//en/', 'en/index.html'],
      ['/en//', 'en/index.html'],
      ['/pl//informacje-prawne/', 'pl/informacje-prawne/index.html'],
      ['//pl///informacje-prawne//?ref=x', 'pl/informacje-prawne/index.html'],
    ] as const) {
      const response = await get(path);
      expect(response.status(), path).toBe(200);
      expect(served(response), path).toEqual({
        ...common,
        ...htmlCache,
        'content-security-policy': [cspOf(file)],
      });
    }
    for (const [path, to] of [
      ['//', '/en/'],
      ['//en', '/en/'],
      ['/pl//informacje-prawne?ref=x//y', '/pl/informacje-prawne/?ref=x//y'],
      ['/en//index.html', '/en/'],
    ] as const) {
      const response = await get(path);
      expect(response.status(), path).toBe(path === '//' ? 302 : 308);
      expect(response.headers().location, path).toBe(to);
    }
    const unknown = await get('//not//here/');
    expect(unknown.status()).toBe(404);
    expect(served(unknown)['content-security-policy']).toEqual([cspOf('404.html')]);
  });

  test('the / redirect', async ({ request }) => {
    const response = await request.get('/', { maxRedirects: 0 });
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe('/en/');
    // `_headers` applies to the redirect too (ADR 0003).
    expect(served(response)).toEqual({
      ...common,
      ...htmlCache,
      'content-security-policy': [cspOf('index.html')],
    });
  });
});

/** Collects every CSP violation the browser reports in this tab, across navigations. */
async function watchViolations(tab: Page) {
  const violations: string[] = [];
  await tab.exposeFunction('reportViolation', (v: string) => violations.push(v));
  await tab.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportViolation(v: string): void }).reportViolation(
        `${e.violatedDirective} ${e.blockedURI}`,
      ),
    );
  });
  return violations;
}

for (const page of pages) {
  test(
    `${page} is served with the security headers and breaks no CSP rule`,
    { tag: '@deployed' },
    async ({ page: tab }) => {
      const violations = await watchViolations(tab);
      const response = await tab.goto(page);
      const headers = response?.headers() ?? {};
      expect(headers['content-security-policy']).toContain("script-src 'self' 'sha256-");
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['cache-control']).toBe('public, max-age=0, must-revalidate');
      // Without SITE_LIVE the preview must also say noindex in the header.
      expect(headers['x-robots-tag']).toBe('noindex, nofollow');
      await tab.waitForLoadState('networkidle');
      await tab
        .getByRole('button', { name: /theme|motyw/i })
        .first()
        .click();
      expect(violations).toEqual([]);
    },
  );
}

test('the head script is in every page and in its CSP, and no policy allows unsafe-inline', () => {
  const rules = parseHeaders(readFileSync(join(out, '_headers'), 'utf8'));
  for (const path of [...pages, '/unknown/']) {
    const file = path === '/unknown/' ? '404.html' : `${path.slice(1)}index.html`;
    const html = readFileSync(join(out, file), 'utf8');
    const csp = headersFor(rules, path)['content-security-policy'] ?? '';
    // The legacy look (lib/design.ts) is dark from the server on, has one `theme-color` tag, and its 404
    // page has neither tag nor head script, as production has today.
    const legacy = /<html\b[^>]*\sdata-theme="dark"/.test(html);
    if (legacy && file === '404.html') {
      expect(html, file).not.toContain('lintel-theme');
      expect(html.match(/<meta name="theme-color"/g), file).toBeNull();
    } else {
      expect(html, file).toContain(`<script>${BOOT_SCRIPT}</script>`);
      // The head script changes the `theme-color` tags, so they must be above it.
      expect(html.match(/<meta name="theme-color"/g), file).toHaveLength(legacy ? 1 : 2);
      expect(html.lastIndexOf('<meta name="theme-color"'), file).toBeLessThan(
        html.indexOf(`<script>${BOOT_SCRIPT}`),
      );
      expect(csp, path).toContain(scriptHash(BOOT_SCRIPT));
    }
    expect(csp, path).not.toContain('unsafe-inline');
  }
});

for (const page of ['/en/fixtures/', '/pl/fixtures/']) {
  test(`the test page ${page} is served with its own CSP and breaks no rule`, async ({
    page: tab,
  }) => {
    const violations = await watchViolations(tab);
    const response = await tab.goto(page);
    expect(response?.status()).toBe(200);
    const html = (await response?.text()) ?? '';
    expect(response?.headers()['content-security-policy']).toBe(buildCsp(inlineScriptHashes(html)));
    await tab.waitForLoadState('networkidle');
    for (const button of await tab.getByRole('button').all()) await button.click();
    expect(violations).toEqual([]);
  });
}

test(
  'an unknown URL breaks no CSP rule, nor does the page its link opens',
  { tag: '@deployed' },
  async ({ page }) => {
    const violations = await watchViolations(page);
    const response = await page.goto('/definitely/not/here/');
    expect(response?.status()).toBe(404);
    await page.waitForLoadState('networkidle');
    expect(violations).toEqual([]);
    // Each page allows only its own scripts, so moving between pages must not need another page's.
    await page.locator('a[href="/en/"]').click();
    await expect(page).toHaveURL(/\/en\/$/);
    await page.waitForLoadState('networkidle');
    expect(violations).toEqual([]);
  },
);

test('redirects / to /en/ with a 302', async ({ request }) => {
  const response = await request.get('/', { maxRedirects: 0 });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toBe('/en/');
});

test('serves a bilingual noindex 404 with a 404 status', async ({ page }) => {
  const response = await page.goto('/definitely/not/here/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.getByText('Nie znaleziono strony')).toBeVisible();
  await expect(page.locator('a[href="/en/"]')).toBeVisible();
  await expect(page.locator('a[href="/pl/"]')).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);
});

for (const from of ['/pl/legal/', '/pl/legal', '/pl/legal/index', '/pl/legal/index.html']) {
  test(`redirects ${from} to ${legal.pl} with a 301`, async ({ request, page }) => {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(legal.pl);
    const landed = await page.goto(from);
    expect(landed?.status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(`${legal.pl}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Informacje prawne');
  });
}

test('keeps the query string on the moved Polish legal redirect', async ({ request }) => {
  const response = await request.get('/pl/legal/?theme=light', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe(`${legal.pl}?theme=light`);
});

test('answers 404 for a path of the other language and for an unpublished page', async ({
  request,
}) => {
  for (const path of [
    '/pl/vs/',
    '/en/porownania/',
    '/en/informacje-prawne/',
    '/en/vs/',
    '/pl/porownania/',
    '/en/privacy/',
  ])
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
});

for (const locale of ['en', 'pl'] as const) {
  test(`${legal[locale]} exists, is linked from the footer of /${locale}/ and links the third-party notices`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/`);
    const link = page
      .locator('footer')
      .getByRole('link', { name: locale === 'en' ? /^legal$/i : /^informacje prawne$/i });
    await expect(link).toHaveAttribute('href', legal[locale]);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${legal[locale]}$`));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href$="THIRD_PARTY_NOTICES.txt"]')).toBeVisible();
    // the nav on this page links back to the home sections and to the same page in the other language
    await expect(page.locator(`header a[href="/${locale}/#faq"]`)).toHaveCount(1);
    const other = locale === 'en' ? 'pl' : 'en';
    await expect(page.locator(`header a[href="${legal[other]}"]`)).toBeVisible();
  });
}

test('serves security.txt, the manifest and robots with the right content types', async ({
  request,
}) => {
  const security = await request.get('/.well-known/security.txt');
  expect(security.status()).toBe(200);
  expect(await security.text()).toMatch(/^Contact: https:\/\//m);
  expect((await request.get('/manifest.webmanifest')).headers()['content-type']).toContain(
    'manifest+json',
  );
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /');
});
