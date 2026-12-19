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

  it('leaves planned and assumption FAQ answers out of the FAQPage', () => {
    for (const messages of [en, pl]) {
      const faq = byType(homeGraph({ site, locale: 'en', messages, release: base }), 'FAQPage');
      const questions = (faq.mainEntity as Array<{ name: string }>).map((q) => q.name);
      messages.faq.items.forEach((item, i) => {
        expect(questions.includes(item.question), item.question).toBe(
          allowedInStructuredData('faq.items', i),
        );
      });
      expect(questions.length).toBeLessThan(messages.faq.items.length);
      expect(questions.length).toBeGreaterThan(0);
    }
  });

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

  it('keeps the claim list item indexes inside the FAQ', () => {
    for (const claim of claims.filter((c) => c.items)) {
      expect(claim.keys).toEqual(['faq.items']);
      for (const i of claim.items ?? []) expect(en.faq.items[i], `item ${i}`).toBeDefined();
    }
  });
});
