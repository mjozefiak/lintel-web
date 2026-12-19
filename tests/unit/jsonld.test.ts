import { catalog } from '@/content/catalog';
import { describe, expect, it } from 'vitest';
import { allowedInStructuredData, claims } from '@/content/claims';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { homeGraph, legalBreadcrumbs, serializeJsonLd } from '@/lib/jsonld';
import type { ReleaseInfo } from '@/lib/release';

const site = 'https://lintelapp.com';
const base: ReleaseInfo = {
  repo: 'acme/lintel',
  version: '1.2.3',
  publishedAt: '2026-11-06T00:00:00Z',
  dmgUrl: 'https://github.com/acme/lintel/releases/download/v1.2.3/Lintel.dmg',
  dmgSizeBytes: 8_000_000,
  sha256: null,
  prerelease: false,
  notesUrl: 'https://github.com/acme/lintel/releases/tag/v1.2.3',
  source: 'github',
};

type Node = Record<string, unknown> & { '@type': string };
const nodes = (g: ReturnType<typeof homeGraph>) => g['@graph'] as unknown as Node[];
const byType = (g: ReturnType<typeof homeGraph>, type: string) =>
  nodes(g).find((n) => n['@type'] === type) as Node;

// In the order of the visible FAQ in both locales.
const faqClaims: readonly (readonly string[])[] = [
  ['cloud-models', 'local-first'],
  ['hero-notes', 'manifesto'],
  ['correct'],
  ['cloud-models'],
  ['languages'],
  ['free-mit', 'no-account'],
  ['requirements'],
  [],
  ['plugin-catalog'],
];

describe('home JSON-LD', () => {
  it('has the five schema types, unique ids and parses back as JSON', () => {
    const graph = homeGraph({ site, locale: 'en', messages: en, release: base });
    expect(nodes(graph).map((n) => n['@type'])).toEqual([
      'Organization',
      'WebSite',
      'SoftwareApplication',
      'FAQPage',
      'BreadcrumbList',
    ]);
    const ids = nodes(graph).map((n) => n['@id']);
    expect(new Set(ids).size).toBe(ids.length);
    expect(JSON.parse(serializeJsonLd(graph))).toEqual(JSON.parse(JSON.stringify(graph)));
    expect(graph['@context']).toBe('https://schema.org');
  });

  it('describes the app as free, MIT, macOS 26 on Apple silicon, without ratings', () => {
    const app = byType(
      homeGraph({ site, locale: 'en', messages: en, release: base }),
      'SoftwareApplication',
    );
    expect(app.operatingSystem).toBe('macOS 26');
    expect(app.processorRequirements).toBe('Apple silicon');
    expect(app.offers).toEqual({ '@type': 'Offer', price: 0, priceCurrency: 'USD' });
    expect(app.license).toBe('https://opensource.org/licenses/MIT');
    expect(app).not.toHaveProperty('aggregateRating');
    expect(app).not.toHaveProperty('review');
  });

  it('carries release facts only from a real GitHub release, never from the committed snapshot', () => {
    const real = byType(
      homeGraph({ site, locale: 'en', messages: en, release: base }),
      'SoftwareApplication',
    );
    expect(real.softwareVersion).toBe('1.2.3');
    expect(real.downloadUrl).toBe(base.dmgUrl);
    const offline = homeGraph({
      site,
      locale: 'en',
      messages: en,
      release: { ...base, source: 'snapshot' },
    });
    const app = byType(offline, 'SoftwareApplication');
    expect(app).not.toHaveProperty('softwareVersion');
    expect(app).not.toHaveProperty('downloadUrl');
    expect(byType(offline, 'Organization')).not.toHaveProperty('sameAs');
  });

  it.each([
    ['en', en],
    ['pl', pl],
  ] as const)(
    'publishes only FAQ answers with shipped claims or no claims in %s JSON-LD',
    (locale, messages) => {
      const graph = JSON.parse(
        serializeJsonLd(homeGraph({ site, locale, messages, release: base })),
      );
      const statuses = new Map(claims.map(({ id, status }) => [id, status]));
      const expected = messages.faq.items.flatMap(({ question, answer }, index) =>
        faqClaims[index]!.every((id) => statuses.get(id) === 'shipped')
          ? [
              {
                '@type': 'Question',
                name: question,
                acceptedAnswer: { '@type': 'Answer', text: answer },
              },
            ]
          : [],
      );
      expect(byType(graph, 'FAQPage').mainEntity).toEqual(expected);
    },
  );

  it('publishes shipped catalogue names and omits coming and unverified routes', () => {
    const graph = serializeJsonLd(
      homeGraph({ site, locale: 'en', messages: en, release: base, visibleProducts: catalog }),
    );
    // Zoom, Google Meet and Teams are not shipped without a real call (L0 decision 2026-12-18).
    for (const name of ['Google Meet', 'Zoom', 'Microsoft Teams'])
      expect(graph).not.toContain(name);
    expect(graph).not.toContain('OpenCode');
    expect(graph).not.toContain('MLX');
    expect(graph).not.toContain('ChatGPT');
  });

  it('keeps the catalog out of the legacy home graph while the page has no product list', () => {
    const graph = homeGraph({ site, locale: 'en', messages: en, release: base });
    expect(byType(graph, 'SoftwareApplication')).not.toHaveProperty('featureList');
  });

  it('uses the page locale and self URL', () => {
    const graph = homeGraph({ site, locale: 'pl', messages: pl, release: base });
    expect(byType(graph, 'SoftwareApplication').url).toBe(`${site}/pl/`);
    expect(byType(graph, 'WebSite').inLanguage).toBe('pl');
  });
});

describe('structured data hygiene', () => {
  it('scopes FAQ indexes to the FAQ when the same claim covers other visible copy', () => {
    expect(allowedInStructuredData('privacy.items', 1)).toBe(false);
  });

  it('escapes "<" so no text can close the script tag', () => {
    expect(serializeJsonLd({ a: '</script><script>x' })).not.toContain('<');
  });

  it('builds the legal breadcrumb trail', () => {
    const crumbs = legalBreadcrumbs({ site, locale: 'en', home: 'Lintel', legal: 'Legal' });
    expect(crumbs.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Lintel', item: `${site}/en/` },
      { '@type': 'ListItem', position: 2, name: 'Legal', item: `${site}/en/legal/` },
    ]);
    const polish = legalBreadcrumbs({ site, locale: 'pl', home: 'Lintel', legal: 'Prawne' });
    expect(polish.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Lintel', item: `${site}/pl/` },
      { '@type': 'ListItem', position: 2, name: 'Prawne', item: `${site}/pl/informacje-prawne/` },
    ]);
  });

  it('binds the visible FAQ answers in both locales to their product claims', () => {
    expect(en.faq.items).toHaveLength(faqClaims.length);
    expect(pl.faq.items).toHaveLength(faqClaims.length);
    for (const claim of claims.filter(({ keys, items }) => keys.includes('faq.items') || items)) {
      const expected = faqClaims.flatMap((ids, i) => (ids.includes(claim.id) ? [i] : []));
      expect(claim, claim.id).toMatchObject({
        keys: expect.arrayContaining(['faq.items']),
        items: expected,
      });
    }
    expect(
      claims
        .filter(({ keys }) => keys.includes('faq.items'))
        .map(({ id }) => id)
        .sort(),
    ).toEqual([...new Set(faqClaims.flat())].sort());
  });
});
