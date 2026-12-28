import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { type APIResponse, type Page, expect, test } from '@playwright/test';
import {
  MOVED_PAGES,
  buildCsp,
  headersFor,
  inlineScriptHashes,
  parseHeaders,
  scriptHash,
} from '../../scripts/lib/headers.mjs';

import { catalog } from '../../content/catalog';
import { catalogBadges as enBadges } from '../../content/en';
import { pages as registry, publishedPages, v7OnlyPaths } from '../../content/pages';
import { catalogBadges as plBadges } from '../../content/pl';
import { bootScript } from '../../lib/boot';
import { sitemapEntries } from '../../lib/crawl';
import { locales } from '../../lib/i18n';
import { pathFor } from '../../lib/seo';
import { getClaimEvidence } from '../../scripts/lib/claim-evidence.mjs';
import { publicPages, v7Pages } from '../support/public-pages';
import { exportCopyIssues } from '../support/site-copy';

const out = join(process.cwd(), 'out');
// The look of the export under test; playwright.config.ts reads it from `out/`.
const v7 = process.env.NEXT_PUBLIC_SITE_DESIGN === 'v7';
const published = publicPages(v7);
const legal = published.find(({ page }) => page === 'legal')!;
const privacy = published.find(({ page }) => page === 'privacy')!;
/** The two pages about rules, whose structured data is breadcrumbs only. */
const policies = [legal.en, legal.pl, privacy.en, privacy.pl];
/** The pages that only v7 has: they end in questions (JSON-LD: breadcrumbs and FAQ). */
const newPages = v7 ? v7Pages : [];
const comparisonUrls = registry
  .filter(({ template }) => template === 'vs')
  .flatMap(({ id }) => locales.map((locale) => pathFor(locale, id)));
const publicUrls = published.flatMap(({ en, pl }) => [
  { locale: 'en' as const, url: en, other: pl, en, pl },
  { locale: 'pl' as const, url: pl, other: en, en, pl },
]);
const pages: string[] = publicUrls.map((u) => u.url);
// Old addresses that still answer: postbuild writes a stub file at each (ADR 0004), so they are built
// output without being pages.
const stubs: string[] = MOVED_PAGES.map(({ from }) => from);
const read = (path: string) => readFileSync(join(out, path, 'index.html'), 'utf8');

// These read the built export, so one project is enough (the other would repeat them).
test.describe('built output', () => {
  test.skip(({ isMobile }) => isMobile, 'run once');

  // The old name of the app stands in its release notes, which no page shows. `appcast.xml` is left out: it is
  // the app's signed feed, copied byte for byte.
  test('no file names the app by its old name', () => {
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter(
      (file) => file !== 'appcast.xml' && statSync(join(out, file)).isFile(),
    );
    expect(files.length).toBeGreaterThan(20);
    expect(
      files.filter((file) => /pounce/i.test(file + readFileSync(join(out, file), 'utf8'))),
    ).toEqual([]);
  });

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
      // An old page has one; a v7 page has one in the bar, in the phone menu and in the footer.
      // Home, the legal page and the privacy policy are in both looks, and a v7 build has the new ones
      // (steps 2.7, 3.8 and 3.1).
      const isNew =
        newPages.some((page) => page[locale] === url) ||
        (v7 && [`/${locale}/`, legal[locale], privacy[locale]].includes(url));
      expect(language, url).toHaveLength(isNew ? 3 : 1);
      for (const [link, lang] of language) {
        expect(lang, url).toBe(otherLocale);
        expect(link, url).toContain(`href="${other}"`);
        // the link names the language of the page it opens, for a screen reader
        expect(link, url).toContain(`lang="${otherLocale}"`);
      }
      const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
      expect(footer, url).toContain(`href="${legal[locale]}"`);
    }
  });

  test('sets the document language of every page and links no unpublished page', () => {
    const unpublished = registry
      .filter((page) => !page.published)
      .flatMap((page) => locales.map((locale) => pathFor(locale, page.id)));
    expect(unpublished.length).toBeGreaterThan(0);
    for (const { url, locale } of publicUrls) {
      const html = read(url);
      expect(html.match(/<html\b[^>]*>/)?.[0], url).toContain(`lang="${locale}"`);
      // Navigation, footer, the language link and every URL in the structured data (JSON-LD).
      for (const path of unpublished) {
        expect(html, `${url} names ${path}`).not.toContain(`"${path}"`);
        expect(html, `${url} names ${path}`).not.toContain(`https://lintelapp.com${path}`);
      }
    }
  });

  test('has a title, a description, Open Graph and Twitter tags that reference real images', () => {
    for (const { page: id, ...urls } of published)
      for (const locale of ['en', 'pl'] as const) {
        const page = urls[locale];
        const html = read(page);
        const image = v7 ? `/og/v7/${id}-${locale}.png` : `/og/${locale}.png`;
        expect(html, page).toMatch(/<title>[^<]{10,}<\/title>/);
        expect(html).toMatch(/<meta name="description" content="[^"]{40,}"/);
        expect(html).toContain(
          `<meta property="og:image" content="https://lintelapp.com${image}"/>`,
        );
        expect(html).toContain('<meta property="og:image:width" content="1200"/>');
        expect(html).toContain('<meta property="og:image:height" content="630"/>');
        expect(html).toContain('<meta name="twitter:card" content="summary_large_image"/>');
        expect(html).toContain(
          `<meta property="og:locale" content="${locale === 'en' ? 'en_US' : 'pl_PL'}"/>`,
        );
        expect(existsSync(join(out, image))).toBe(true);
        expect(html.match(/<h1\b/g)?.length, 'one H1').toBe(1);
        // D1: a build with the legacy look deploys none of the v7 pictures and icons.
        for (const folder of ['og/v7', 'icons/v7'])
          expect(existsSync(join(out, folder)), folder).toBe(v7);
        // In v7 every document names the Hum icons, and none of those of the legacy look.
        expect(html.includes('href="/icons/v7/icon-small.svg"'), page).toBe(v7);
        expect(html.includes('href="/icons/v7/apple-icon.png"'), page).toBe(v7);
        expect(html.includes('href="/icon.svg'), page).toBe(!v7);
        expect(html.includes('href="/apple-icon.png'), page).toBe(!v7);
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
      if (policies.includes(page)) expect(types).toEqual(['BreadcrumbList']);
      else if (/\/(about|o-lintelu)\/$/.test(page))
        expect(types).toEqual(['BreadcrumbList', 'Organization']);
      else if (newPages.some(({ en, pl }) => page === en || page === pl)) {
        // The Download page also names the application, when the build has a release from GitHub.
        const download = newPages.find((row) => row.page === 'download');
        const rest =
          page === download?.en || page === download?.pl
            ? types.filter((type) => type !== 'SoftwareApplication')
            : types;
        // A one-to-one comparison also describes Lintel (`comparisonGraph`).
        const base = comparisonUrls.includes(page)
          ? ['BreadcrumbList', 'SoftwareApplication']
          : ['BreadcrumbList'];
        // FAQPage only with a verified answer, which a build without the release data does not have.
        expect([base, [...base, 'FAQPage']]).toContainEqual(rest);
      } else {
        const home = ['Organization', 'WebSite', 'SoftwareApplication', 'BreadcrumbList'];
        // FAQPage only with a verified answer, which a build without the release data does not have.
        expect([home, [...home.slice(0, 3), 'FAQPage', 'BreadcrumbList']]).toContainEqual(types);
      }
    }
  });

  test('a v7 page has in its structured data only questions and answers that it shows', async () => {
    const { answerAllowed } = await import('../../lib/jsonld');
    const { answersFor, pageCopy } = await import('../../content/copy');
    const { catalog } = await import('../../content/catalog');
    const verification = await getClaimEvidence();
    // The Integrations page asks nothing until a release has a connection (`templates/integrations.tsx`).
    const connects = catalog.some(
      ({ group, notInRelease, route }) =>
        (group === 'cards' || group === 'automations') && !notInRelease && route !== 'coming',
    );
    const faqOf = (locale: 'en' | 'pl', page: string) =>
      (pageCopy[locale] as Record<string, { faq?: readonly string[] }>)[page]!.faq;
    for (const { page, locale, url } of newPages.flatMap(({ page, en, pl }) => [
      { page, locale: 'en' as const, url: en },
      { page, locale: 'pl' as const, url: pl },
    ])) {
      // A page without questions (About) has no FAQPage; `about.spec.ts` checks its graph.
      const ids = faqOf(locale, page);
      if (!ids) continue;
      const html = read(url);
      // The hub shows questions but its structured data is its breadcrumbs only (spec, "Structured data").
      const inGraph = page !== 'vs';
      const answers = page === 'integrations' && !connects ? [] : answersFor(locale, ids);
      const shown = [
        ...html.matchAll(/<summary class="row">([^<]+)<svg[\s\S]*?<\/summary><p>([^<]+)<\/p>/g),
      ].map(([, question, answer]) => [question, answer]);
      expect(shown).toEqual(answers.map(({ question, answer }) => [question, answer]));
      const graph = JSON.parse(
        html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '',
      )['@graph'] as { '@type': string; mainEntity?: unknown }[];
      type Question = { name: string; acceptedAnswer: { text: string } };
      const faq = graph.find((node) => node['@type'] === 'FAQPage')?.mainEntity as
        Question[] | undefined;
      expect((faq ?? []).map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text])).toEqual(
        answers
          .filter((answer) => inGraph && answerAllowed(answer, verification))
          .map(({ question, answer }) => [question, answer]),
      );
    }
  });

  test('a legacy build has none of the pages that only v7 has (D1)', () => {
    const only = v7Pages.flatMap(({ en, pl }) => [en, pl]);
    expect(only).toContain('/en/dictation/');
    expect(v7OnlyPaths).toEqual(v7 ? [] : only);
    for (const path of only) expect(existsSync(join(out, path)), path).toBe(v7);
  });

  test('covers every inline script with a CSP hash and has no inline style attributes', () => {
    const rules = parseHeaders(readFileSync(join(out, '_headers'), 'utf8'));
    const files = [
      'index.html',
      '404.html',
      ...[...pages, ...stubs].map((p) => `${p.slice(1)}index.html`),
    ];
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

  test('builds exactly the published pages of the registry, plus /, the 404 page and the moved-page stubs', () => {
    const registry = publishedPages.flatMap((p) => locales.map((l) => pathFor(l, p.id)));
    expect(registry.sort()).toEqual([...pages].sort());
    const built = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.html'))
      .map((f) => `/${f.replace(/index\.html$/, '')}`);
    expect(built.sort()).toEqual([...pages, ...stubs, '/', '/404.html'].sort());
  });

  test('checks names in visible copy and claim keys in metadata and JSON-LD across the export', async () => {
    const audit = exportCopyIssues(await getClaimEvidence());
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html'),
    );
    expect(files).toContain('en/index.html');
    expect(files).toContain('pl/index.html');
    const issues = files.flatMap((file) => {
      const locale = file.startsWith('pl/') ? 'pl' : 'en';
      return audit(readFileSync(join(out, file), 'utf8'), file, locale);
    });
    expect(issues).toEqual([]);
  });

  test("links no other template's stylesheet", () => {
    // The stylesheets of home, the legal page and the privacy policy, each with a rule that only it has.
    const marker = {
      home: v7 ? '.home-stage' : '.nw .lights',
      legal: v7 ? '.legal-doc' : '.legal .lead',
      privacy: v7 ? '.policy-table' : '.privacy .tbl',
    };
    const css = (page: string) =>
      [...read(page).matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g)]
        .map((m) => readFileSync(join(out, m[1] ?? ''), 'utf8'))
        .join('\n');
    for (const locale of ['en', 'pl'] as const) {
      expect(css(`/${locale}/`)).toContain(marker.home);
      // in the legacy look both pages share app/globals.css, which holds the legal rules; only home has
      // the demos
      expect(css(legal[locale])).toContain(marker.legal);
      expect(css(legal[locale])).not.toContain(marker.home);
      expect(css(legal[locale])).not.toContain(marker.privacy);
      // the privacy policy has its table: on top of the old rules today, on the v7 base in a v7 build
      expect(css(privacy[locale])).toContain(marker.privacy);
      expect(css(privacy[locale])).not.toContain(marker.home);
      if (v7) expect(css(privacy[locale])).not.toContain(marker.legal);
    }
  });

  // Steps 0.7 and 0.8 add the product catalogue, its route badges and the launch gate, but no page of the
  // legacy look uses them (L0 decision 2026-12-18, PR #26). So this covers the build that production gets.
  // The v7 pages show names and badges from step 2.5 on (B1, ADR 0010), and a legacy build never has those
  // pages (D1). Step 5.1 publishes llms.txt for live exports only.
  test('renders no catalogue markup, route badge or catalogue descriptions in a legacy build', () => {
    test.skip(v7, 'v7 pages may show the catalogue');
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter((f) =>
      /\.(html|txt|js|css|json|xml|webmanifest|svg)$/.test(f),
    );
    expect(files.filter((f) => f.endsWith('.html')).length).toBeGreaterThanOrEqual(6);
    const markers = [
      'catalog-badge',
      'data-route',
      'data-catalog',
      ...Object.values(enBadges),
      ...Object.values(plBadges),
      ...catalog.flatMap(({ description }) => Object.values(description ?? {})),
      ...catalog.flatMap(({ polishName }) => (polishName ? [polishName] : [])),
    ];
    // The catalogue stylesheet rules ship with globals.css; they style nothing yet, so they are the one
    // allowed trace.
    const unusedRules = /\.catalog-badge(?:\[data-route=[a-z]+\])?\{[^}]*\}/g;
    const found: string[] = [];
    for (const file of files) {
      const text = readFileSync(join(out, file), 'utf8').replace(unusedRules, '');
      for (const marker of markers) if (text.includes(marker)) found.push(`${file}: ${marker}`);
    }
    expect(found).toEqual([]);
    expect(existsSync(join(out, 'llms.txt'))).toBe(false);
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
    const built = htmlFiles().filter(
      (f) =>
        f !== '404.html' &&
        f !== 'index.html' &&
        !stubs.includes(`/${f.replace(/index\.html$/, '')}`),
    );
    expect(built.map((f) => `/${f.replace(/index\.html$/, '')}`).sort()).toEqual([...pages].sort());
    for (const file of built) {
      // Directly, with no redirect to follow: a page that only answers after a hop is not at its URL.
      const response = await request.get(`/${file.replace(/index\.html$/, '')}`, {
        maxRedirects: 0,
      });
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
      // The target answers at once. `/` is the exception: it redirects on to `/en/` (next test).
      if (to === '/') continue;
      const response = await request.get(to, { maxRedirects: 0 });
      expect(response.status(), to).toBe(200);
      expect(served(response), to).toEqual({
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

  // A known limit, measured on purpose (ADR 0003, "Known limit"; accepted by the orchestrator as a
  // technical decision on 2026-12-18, which the owner can reverse). Cloudflare decodes a path to find
  // the file but matches `_headers` against the path as sent, so a page URL with an encoded character
  // and a trailing slash is served in full under the policy of the 404 page: exactly one policy, as
  // strict as ever, and the page's own scripts are blocked. Nothing links to these URLs. When the limit
  // is lifted (the fallback in ADR 0003), this test fails and must be turned into "no violation".
  //
  // Each address must show the page it decodes to, not merely some page: the canonical and the h1 are
  // those of that page's built file. The old `/pl/legal/` is not a page any more, so its encoded forms
  // reach the stub (ADR 0004), which has no script to block.
  const encodedPages = [
    { path: '/%65n/', page: '/en/' },
    { path: '/%65n/?ref=x', page: '/en/' },
    { path: '/%65n/legal/', page: '/en/legal/' },
    { path: '/p%6C/', page: '/pl/' },
    { path: '/p%6C/informacje-prawne/', page: '/pl/informacje-prawne/' },
  ];
  const encodedStubs = ['/p%6C/legal/', '/pl%2Flegal/', '/pl/legal%2F'];

  test('percent-encoded page URLs show the page, blocked from running its scripts', async ({
    request,
    context,
  }) => {
    const notFoundPolicy = cspOf('404.html');
    const h1Of = (html: string) =>
      (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '')
        .replace(/<[^>]*>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];

    for (const { path, page: target } of encodedPages) {
      const built = read(target);
      const canonical = canonicalOf(built);
      // The expected values come from the built page, and the table pins which page that is.
      expect(canonical, `${path}: the built page names its own canonical`).toMatch(
        new RegExp(`${target}$`),
      );
      expect(h1Of(built), `${path}: the built page has an h1`).toBeTruthy();

      // Served at once (no redirect to follow), as the page, under the policy of the 404 page.
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const policy = served(response)['content-security-policy'];
      expect(policy, path).toEqual([notFoundPolicy]);
      expect(policy?.[0], path).not.toContain('unsafe-inline');
      const html = await response.text();
      expect(canonicalOf(html), `${path} is the page ${target}`).toBe(canonical);
      expect(h1Of(html), `${path} is the page ${target}`).toBe(h1Of(built));

      // A new tab each time: `watchViolations` registers its function once per tab.
      const tab = await context.newPage();
      const violations = await watchViolations(tab);
      await tab.goto(path);
      expect(new URL(tab.url()).pathname, `${path} stays at its address`).toBe(path.split('?')[0]);
      await expect(tab.getByRole('heading', { level: 1 }).first(), path).toHaveText(h1Of(built));
      await expect(tab.locator('link[rel="canonical"]'), path).toHaveAttribute('href', canonical!);
      await tab.waitForLoadState('networkidle');
      // The page's own inline scripts are the ones refused, not just anything.
      expect(violations, `${path} runs its scripts under the 404 policy`).toContain(
        'script-src-elem inline',
      );
      // So the page is not interactive: the theme button does nothing.
      const root = tab.locator('html');
      const theme = await root.getAttribute('data-theme');
      // The old look names its button "Toggle theme", v7 names it after the current choice (step 1.1).
      await tab
        .getByRole('button', {
          name: /Toggle theme|Przełącz motyw|Theme: .*Change theme|Motyw: .*Zmień motyw/,
        })
        .click();
      // v7 follows the system and has no `data-theme` until a choice is made: it must still have none.
      if (theme === null)
        await expect(root, `${path}: the theme button does nothing`).not.toHaveAttribute(
          'data-theme',
          /.*/,
        );
      else
        await expect(root, `${path}: the theme button does nothing`).toHaveAttribute(
          'data-theme',
          theme,
        );
      await tab.close();
    }
  });

  test('percent-encoded forms of the moved page answer with its stub, which has no script', async ({
    request,
    context,
  }) => {
    const notFoundPolicy = cspOf('404.html');
    for (const path of encodedStubs) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      expect(served(response)['content-security-policy'], path).toEqual([notFoundPolicy]);
      const html = await response.text();
      expect(html, path).toContain(
        `<link rel="canonical" href="https://lintelapp.com${legal.pl}">`,
      );
      expect(html, path).toContain(`<meta http-equiv="refresh" content="0; url=${legal.pl}">`);
      expect(html, path).not.toMatch(/<script/i);

      const tab = await context.newPage();
      const violations = await watchViolations(tab);
      await tab.goto(path);
      await expect(tab, path).toHaveURL(new RegExp(`${legal.pl}$`));
      await tab.waitForLoadState('networkidle');
      expect(violations, `${path} and the page it moves to break no rule`).toEqual([]);
      await tab.close();
    }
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
      // On a phone the theme control of a v7 page is in the menu.
      const theme = tab.getByRole('button', { name: /theme|motyw/i });
      if ((await theme.count()) === 0) await tab.locator('.mnav > summary').click();
      await theme.first().click();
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
    const script = bootScript(legacy ? 'legacy' : 'v7');
    if (legacy && file === '404.html') {
      expect(html, file).not.toContain('lintel-theme');
      expect(html.match(/<meta name="theme-color"/g), file).toBeNull();
    } else {
      expect(html, file).toContain(`<script>${script}</script>`);
      // The head script changes the `theme-color` tags, so they must be above it.
      expect(html.match(/<meta name="theme-color"/g), file).toHaveLength(legacy ? 1 : 2);
      expect(html.lastIndexOf('<meta name="theme-color"'), file).toBeLessThan(
        html.indexOf(`<script>${script}`),
      );
      expect(csp, path).toContain(scriptHash(script));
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

// The old address of the Polish legal page (BC §1, ADR 0004). All of this is `@deployed`: Cloudflare, not
// our own redirect parser, decides which forms match a `_redirects` rule and which only find a file.
test.describe('the moved Polish legal page', { tag: '@deployed' }, () => {
  test.skip(({ isMobile }) => isMobile, 'run once');

  const queries = ['', '?ref=x'];
  // Every form a `_redirects` rule matches: Cloudflare compares the path as sent.
  const plain = ['/pl/legal/', '/pl/legal', '/pl/legal/index', '/pl/legal/index.html'];
  // Encoded forms: Cloudflare decodes them to find a file, but no rule matches them, so they are
  // answered by the stub postbuild writes at /pl/legal/ (a 404 here was the case this guards).
  const encoded = ['/p%6C/legal/', '/pl%2Flegal/', '/pl/legal%2F'];

  for (const from of plain)
    for (const query of queries)
      test(`${from}${query} answers 301 to ${legal.pl}${query}, which answers 200`, async ({
        request,
      }) => {
        const response = await request.get(`${from}${query}`, { maxRedirects: 0 });
        expect(response.status()).toBe(301);
        expect(response.headers().location).toBe(`${legal.pl}${query}`);
        // The target itself answers at once, with no second hop.
        const target = await request.get(response.headers().location ?? '', { maxRedirects: 0 });
        expect(target.status()).toBe(200);
      });

  for (const from of encoded)
    for (const query of queries)
      test(`${from}${query} is not a 404: it answers 200 with a stub that moves on to ${legal.pl}`, async ({
        request,
      }) => {
        const response = await request.get(`${from}${query}`, { maxRedirects: 0 });
        expect(response.status()).toBe(200);
        const html = await response.text();
        expect(html).toContain(`<meta http-equiv="refresh" content="0; url=${legal.pl}">`);
        expect(html).toContain(`<link rel="canonical" href="https://lintelapp.com${legal.pl}">`);
        // No page rule matches an encoded address: it is served under the policy of the 404 page.
        expect(response.headers()['content-security-policy']).toBe(
          buildCsp(inlineScriptHashes(readFileSync(join(out, '404.html'), 'utf8'))),
        );
        const target = await request.get(legal.pl, { maxRedirects: 0 });
        expect(target.status()).toBe(200);
      });

  for (const from of [...plain, ...encoded])
    test(`a visitor of ${from} lands on ${legal.pl}`, async ({ page }) => {
      const landed = await page.goto(from);
      expect(landed?.status()).toBeLessThan(400);
      await expect(page).toHaveURL(new RegExp(`${legal.pl}$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Informacje prawne');
    });
});

test(
  'answers 404 for a path of the other language and for an unpublished page',
  { tag: '@deployed' },
  async ({ request }) => {
    for (const path of [
      '/pl/vs/',
      '/en/porownania/',
      '/en/informacje-prawne/',
      '/en/vs/dyktowanie-macos/',
      '/pl/porownania/apple-dictation/',
    ])
      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  },
);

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
    await expect(
      page.locator('main a[href$="/blob/main/Resources/THIRD_PARTY_NOTICES.txt"]'),
    ).toBeVisible();
    const other = locale === 'en' ? 'pl' : 'en';
    // The old header also links back to the sections of home.
    if (!v7) await expect(page.locator(`header a[href="/${locale}/#faq"]`)).toHaveCount(1);
    // On a phone the v7 header keeps the language link in its menu.
    if (v7 && !(await page.locator(`header a[href="${legal[other]}"]`).first().isVisible()))
      await page.locator('.mnav > summary').click();
    await expect(page.locator(`header a[href="${legal[other]}"]:visible`)).toBeVisible();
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
