import { readFileSync } from 'node:fs';
import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import type { Metadata, Viewport } from 'next';
import { afterEach, expect, it, vi } from 'vitest';
import { catalog } from '@/content/catalog';
import { allowedInDiscovery, claimsForKey, discoveryClaims } from '@/content/claims';
import { homeCopy } from '@/content/copy';
import { pagesOf } from '@/content/pages';
import { ogCopyKeys } from '@/content/og';
import { getMessages, locales, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';
import { catalogNameMatcher } from '@/lib/discovery-names';
import { fromSnapshot, type ReleaseInfo } from '@/lib/release';
import {
  claimsOfKey,
  copy,
  copyKeys,
  graphText,
  htmlText,
  jsonLdBlocks,
  strings,
  translatedCopy,
  visibleHtmlText,
  type Text,
} from '../support/discovery-copy';
import { isTechnical } from '../support/discovery-fields';
import { taggedFileVerification } from './evidence-fixture';
import { comparisons, visibleNameMatcher } from '../support/site-copy';
import type { EvidenceContext } from '@/content/evidence';

const state = vi.hoisted(() => ({ release: undefined as ReleaseInfo | undefined, tagged: false }));
const githubRelease: ReleaseInfo = {
  repo: 'mjozefiak/lintel',
  source: 'github',
  version: '0.1.0-beta.2',
  publishedAt: '2026-12-19T10:00:00Z',
  notesUrl: 'https://github.com/mjozefiak/lintel/releases/tag/v0.1.0-beta.2',
  dmgUrl: 'https://github.com/mjozefiak/lintel/releases/download/v0.1.0-beta.2/Lintel.dmg',
  dmgSizeBytes: 18791971,
  prerelease: true,
  sha256: null,
};

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => state.release ?? release.fromSnapshot() };
});
vi.mock('@/scripts/lib/claim-evidence.mjs', () => ({
  getClaimEvidence: async () => (state.tagged ? taggedFileVerification : {}),
}));
afterEach(() => vi.unstubAllEnvs());

const site = 'https://lintelapp.com';
type RouteProps = { children?: ReactNode; params?: Promise<Record<string, string>> };
type RouteModule = {
  default: ComponentType<RouteProps>;
  metadata?: Metadata;
  generateStaticParams?: () => Record<string, string>[];
  generateMetadata?: (props: RouteProps) => Metadata | Promise<Metadata>;
  viewport?: Viewport;
  generateViewport?: () => Viewport | Promise<Viewport>;
};

const metadataText = (metadata: Metadata, locale: Locale) =>
  strings(metadata, '', locale, 'metadata');

function llmsCopy(markdown: string): Text[] {
  let locale: Locale = 'en';
  return markdown.split('\n').flatMap((line, index) => {
    const value = line
      .trim()
      .replace(/^(?:#{1,6}|>|[-*+])\s+/, '')
      .trim();
    const language = locales.find(
      (lang) => line.startsWith('## ') && getMessages(lang).discovery.language === value,
    );
    if (language) locale = language;
    const text = value.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, url: string) => {
      isTechnical('llms.link', url);
      return label;
    });
    return text ? [{ value: text, locale, path: `llms.txt:${index + 1}` }] : [];
  });
}

async function collectDiscovery(verification: EvidenceContext): Promise<Text[]> {
  const [
    { default: manifest },
    { llmsText },
    { faqCandidates },
    { renderOg },
    { buildMovedStub, MOVED_PAGES },
  ] = await Promise.all([
    import('@/app/manifest'),
    import('@/lib/crawl'),
    import('@/lib/jsonld'),
    import('@/scripts/lib/asset-html.mjs'),
    import('@/scripts/lib/headers.mjs'),
  ]);
  const visibleNames = visibleNameMatcher(verification);
  const files = import.meta.glob<RouteModule>('/app/**/{page,layout,global-not-found}.tsx');
  // A leaf route (`[leaf]`) serves one page for each of its static params.
  const routes = await Promise.all(
    Object.entries(files).map(async ([file, load]) => {
      const route = await load();
      if (!route.generateStaticParams) return [{ path: file, route, props: {} as RouteProps }];
      return route.generateStaticParams().map((params) => ({
        path: Object.entries(params).reduce(
          (path, [name, value]) => path.replace(`[${name}]`, value),
          file,
        ),
        route,
        props: { params: Promise.resolve(params) } as RouteProps,
      }));
    }),
  ).then((all) => all.flat());
  for (const locale of locales) {
    for (const { id } of pagesOf('v7').filter(({ published }) => published)) {
      const path = `/app${pathFor(locale, id)}`;
      expect(
        routes.map((route) => route.path),
        path,
      ).toContain(`${path}page.tsx`);
    }
  }
  // Walk the actual route modules, also covering root, error and layout metadata.
  const routeCopy = await Promise.all(
    routes.map(async ({ path, route, props }) => {
      const locale = locales.find((lang) => path.startsWith(`/app/${lang}/`)) ?? 'en';
      const metadata = route.generateMetadata
        ? await route.generateMetadata(props)
        : route.metadata;
      const viewport = route.generateViewport ? await route.generateViewport() : route.viewport;
      const texts = metadata
        ? metadataText(metadata, locale).map((text) => ({ ...text, path: `${path}:${text.path}` }))
        : [];
      texts.push(...strings(viewport, `${path}:viewport`, locale, 'viewport'));
      if (route.default) {
        const stream = await renderToReadableStream(createElement(route.default, props));
        await stream.allReady;
        const html = await new Response(stream).text();
        // The old home shows no product name yet. The v7 home shows the catalogue (B1, ADR 0010).
        if (
          process.env.NEXT_PUBLIC_SITE_DESIGN !== 'v7' &&
          path === `/app${pathFor(locale, 'home')}page.tsx`
        ) {
          const issues = visibleHtmlText(`<body>${html}</body>`).flatMap((text) =>
            visibleNames(text).map((name) => `visible name ${name} in ${JSON.stringify(text)}`),
          );
          expect(issues, path).toEqual([]);
        }
        texts.push(...htmlText(html, path, locale));
        for (const data of jsonLdBlocks(html)) {
          const graph = data['@graph'];
          for (const node of Array.isArray(graph) ? graph : [data]) {
            if (node['@type'] === 'FAQPage') {
              expect(Array.isArray(node.mainEntity) && node.mainEntity.length > 0, path).toBe(true);
            }
          }
          texts.push(...graphText(data, `${path}:JSON-LD`, locale));
        }
      }
      return texts;
    }),
  );
  const candidates = locales.flatMap((locale) => {
    const { items } = getMessages(locale).faq;
    const questions = faqCandidates(items);
    expect(questions).toHaveLength(items.length);
    return items.flatMap((item, faqIndex) =>
      [
        // Include both the locale source and the actual generated Question before filtering.
        ...copy(item, locale),
        ...graphText(questions[faqIndex], 'FAQ JSON-LD candidate', locale),
      ].map((text) => ({ ...text, faqIndex, path: `faq.items.${faqIndex}:${text.path}` })),
    );
  });
  const images = locales.flatMap((locale) => htmlText(renderOg(locale), 'OG image', locale, true));
  const moved = MOVED_PAGES.flatMap(({ to, from }) =>
    htmlText(buildMovedStub({ to, site }), `moved ${from}`, 'pl', true),
  );
  const webManifest = strings(manifest(), 'manifest', 'en', 'manifest', '');
  return [
    ...routeCopy.flat(),
    ...candidates,
    ...images,
    ...moved,
    ...webManifest,
    ...llmsCopy(llmsText(site, verification)),
  ];
}

const modes = [
  { name: 'preview without a release', design: 'v7', live: false, release: fromSnapshot() },
  { name: 'preview with a GitHub release', design: 'v7', live: false, release: githubRelease },
  { name: 'live with a GitHub release', design: 'v7', live: true, release: githubRelease },
  // What production builds until the redesign launches (`lib/design.ts`).
  { name: 'the legacy look', design: undefined, live: true, release: githubRelease },
] as const;

// Step 0.7 also requires a claim key for each discovery string produced by the site.
it.each(modes)('binds every discovery string in $name', async ({ design, live, release }) => {
  vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', design);
  vi.stubEnv('SITE_LIVE', live ? '1' : undefined);
  state.release = release;
  state.tagged = release.source === 'github';
  // Re-evaluate the route graph and the other discovery producers after setting the mode.
  vi.resetModules();
  // As `next.config.ts` does at build time: a v7 build takes the v7 home and legal page.
  vi.doMock('@/templates/home-route', () =>
    design === 'v7' ? import('@/templates/home') : import('@/templates/home-v5'),
  );
  vi.doMock('@/templates/legal-route', () =>
    design === 'v7' ? import('@/templates/legal') : import('@/templates/legal-v5'),
  );
  const { getClaimEvidence } = await import('@/scripts/lib/claim-evidence.mjs');
  const verification = await getClaimEvidence();
  const claims = discoveryClaims(verification);
  const translations = Object.fromEntries(
    locales.map((locale) => [locale, translatedCopy(locale)]),
  );
  for (const key of Object.values(ogCopyKeys))
    expect(claimsForKey(claims, key), `OG copy key ${key}`).not.toHaveLength(0);

  // Step 4.1: a comparison page names its competitor, and so does the line that links it in llms.txt.
  const compared = comparisons();
  const links = new Set(compared.pages.flatMap(({ label }) => [label.en, label.pl]));
  const routes = new Set(
    compared.pages.flatMap(({ id }) => locales.map((l) => `/app${pathFor(l, id)}page.tsx`)),
  );
  const names = catalogNameMatcher(catalog, (id) =>
    claims.some((claim) => claim.catalogId === id && allowedInDiscovery(claim, verification)),
  );
  const competitorNames = catalogNameMatcher(
    catalog,
    (id) =>
      claims.some((claim) => claim.catalogId === id && allowedInDiscovery(claim, verification)),
    compared.competitors,
  );
  const reviewedCopy = new Set<string>();
  const missing: string[] = [];
  const unshipped: string[] = [];
  const entries = await collectDiscovery(verification);
  for (const entry of entries) {
    const { value, locale, path, faqIndex } = entry;
    const { keys, covered } = copyKeys(entry, translations[locale]!, claims);
    if (!covered.length) {
      missing.push(
        `${locale} ${path}: ${JSON.stringify(value)}${keys.length ? ` (${keys.map(({ key }) => key).join(', ')})` : ' (no matching copy key)'}`,
      );
    }
    if (entry.surface === 'graph' && faqIndex === undefined) {
      // These destination-specific labels and the approved description also appear on the page.
      // Every other descriptive graph field is limited to verified shipped claims.
      const pinned =
        (entry.field === 'SoftwareApplication.description' &&
          // The v7 home describes itself with sentences of the same approved description.
          (value === getMessages(locale).meta.description ||
            value === homeCopy[locale].meta.description)) ||
        (/^(?:Organization|WebSite|SoftwareApplication|ListItem)\.name$/.test(entry.field ?? '') &&
          value === getMessages(locale).nav.brand) ||
        (entry.field === 'ListItem.name' &&
          [
            getMessages(locale).legal.title,
            getMessages(locale).discovery.homeLabel,
            // The name of the page in the registry, which its breadcrumbs end with.
            ...pagesOf('v7').flatMap((page) => (page.published ? [page.label[locale]] : [])),
          ].includes(value));
      if (
        !pinned &&
        !covered.some(({ key, index }) =>
          claimsOfKey(claims, key, index).every((claim) => allowedInDiscovery(claim, verification)),
        )
      )
        unshipped.push(`${locale} ${path}: unverified copy ${JSON.stringify(value)}`);
    }
    for (const { key, index } of covered) {
      const address = index === undefined ? key : `${key}.${index}`;
      reviewedCopy.add(`${locale} ${path} ← ${address} ${value}`);
    }
    const linked = path.startsWith('llms.txt:') && links.has(value);
    const named = linked || routes.has(path.split(':')[0]!) ? competitorNames : names;
    for (const name of named(value)) unshipped.push(`${locale} ${path}: ${name}`);
  }
  expect({ missing, unshipped }).toEqual({ missing: [], unshipped: [] });
  expect([...reviewedCopy].sort()).toMatchSnapshot();
});

it('checks every catalogue and competitor name through each discovery collector', () => {
  const match = catalogNameMatcher(catalog, () => false);
  const matchVisible = visibleNameMatcher();
  const spec = readFileSync('docs/specs/2026-12-12-site-redesign.md', 'utf8');
  const competitors = [...spec.matchAll(/^\| vs-[\w-]+\s*\|[^|]+\| Lintel vs ([^|]+)\|/gm)].map(
    ([, name]) => name!.trim(),
  );
  expect(competitors).toHaveLength(10);
  const splitSpellings: Record<string, string> = {
    Circleback: 'Circle back',
    Superwhisper: 'Super Whisper',
    MacWhisper: 'Mac Whisper',
    Raycast: 'Ray cast',
  };
  const registered = [
    ...catalog.map(({ name, forms }) => ({ name, forms, competitor: false })),
    ...competitors.map((name) => {
      const split = splitSpellings[name] ?? name;
      return {
        name,
        forms: [name, split, split.replaceAll(' ', ''), split.replaceAll(' ', '-')],
        competitor: true,
      };
    }),
  ];
  for (const { name, forms, competitor } of registered) {
    for (const form of new Set(forms)) {
      for (const locale of locales) {
        const value = form.toLowerCase().replaceAll(' ', '\u00a0\t');
        const text = [
          ...metadataText(
            {
              title: value,
              openGraph: { description: value },
              twitter: { description: value },
              keywords: [value],
              applicationName: value,
              authors: [{ name: value, url: 'https://example.com/author' }],
              category: value,
              appleWebApp: { title: value },
            },
            locale,
          ),
          ...htmlText(`<meta NAME='Description' content="${value}">`, 'page HTML', locale),
          ...htmlText(`<link rel="author" href="/author" title="${value}">`, 'page HTML', locale),
          ...graphText({ '@type': 'SoftwareApplication', description: value }, 'graph', locale),
          ...graphText({ '@type': 'Answer', text: value }, 'FAQ JSON-LD', locale),
          ...htmlText(`<h1>${value}</h1>`, 'OG image', locale, true),
          ...htmlText(`<title>${value}</title><p>${value}</p>`, 'moved page', locale, true),
          ...strings({ name: value }, 'manifest', locale, 'manifest'),
          ...llmsCopy(`- ${value}`),
        ];
        expect(text).toHaveLength(17);
        for (const entry of text)
          expect(match(entry.value), `${entry.path}: ${form}`).toContain(name);
        if (competitor) {
          const visible = visibleHtmlText(`<body><p>Try ${value}.</p></body>`);
          expect(visible.flatMap(matchVisible), form).toContain(name);
        }
      }
    }
  }
});
