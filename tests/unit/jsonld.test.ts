import { catalog } from '@/content/catalog';
import { describe, expect, it } from 'vitest';
import { allowedInStructuredData, type Claim } from '@/content/claims';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import {
  answerAllowed,
  comparisonGraph,
  homeGraph,
  legalBreadcrumbs,
  pageGraph,
  serializeJsonLd,
} from '@/lib/jsonld';
import { answersFor, featureCopy, type Answer } from '@/content/copy';
import type { ReleaseInfo } from '@/lib/release';
import {
  appTest,
  releaseTag,
  taggedFileVerification,
  testProof,
  verification,
} from './evidence-fixture';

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

const localizedMessages = [
  ['en', en],
  ['pl', pl],
] as const;
const shipped: Claim = {
  id: 'checked',
  status: 'shipped',
  source: 'fixture',
  keys: ['faq.items'],
  items: [7],
  verifiedIn: testProof,
};

describe('comparison JSON-LD', () => {
  it.each(localizedMessages)('%s: speaks of the app of the home page, by its id', (locale, m) => {
    const home = byType(
      homeGraph({ site, locale, messages: m, release: base }),
      'SoftwareApplication',
    );
    for (const page of ['vs-granola', 'vs-raycast'] as const) {
      const graph = comparisonGraph({ site, locale, page, home: m.nav.brand, answers: [] });
      const app = byType(graph, 'SoftwareApplication');
      expect(app['@id']).toBe(home['@id']);
      expect(app.url).toBe(`${site}/${locale}/`);
    }
  });
});

describe('home JSON-LD', () => {
  it('has the expected schema types in order, unique ids and parses back as JSON', () => {
    const graph = homeGraph({ site, locale: 'en', messages: en, release: base });
    expect(nodes(graph).map((n) => n['@type'])).toEqual([
      'Organization',
      'WebSite',
      'SoftwareApplication',
      'BreadcrumbList',
    ]);
    const ids = nodes(graph).map((n) => n['@id']);
    expect(new Set(ids).size).toBe(ids.length);
    expect(JSON.parse(serializeJsonLd(graph))).toEqual(JSON.parse(JSON.stringify(graph)));
    expect(graph['@context']).toBe('https://schema.org');
  });

  it('lists the verified OS, processor and license while omitting unverified price and ratings', () => {
    const options = { site, locale: 'en', messages: en, release: base } as const;
    const app = byType(
      homeGraph({ ...options, verification: taggedFileVerification }),
      'SoftwareApplication',
    );
    expect(app.operatingSystem).toBe('macOS 26');
    expect(app.processorRequirements).toBe('Apple silicon');
    expect(app.license).toBe('https://opensource.org/licenses/MIT');
    expect(app).not.toHaveProperty('offers');
    const unverified = byType(homeGraph(options), 'SoftwareApplication');
    for (const field of ['operatingSystem', 'processorRequirements', 'license', 'offers'])
      expect(unverified).not.toHaveProperty(field);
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

  it.each(localizedMessages)(
    'omits FAQ questions without verified shipped claims in %s JSON-LD',
    (locale, messages) => {
      const graph = JSON.parse(
        serializeJsonLd(homeGraph({ site, locale, messages, release: base })),
      );
      expect(nodes(graph).map((node) => node['@type'])).not.toContain('FAQPage');
    },
  );

  it.each(localizedMessages)(
    'publishes exactly the verified FAQ answers in %s JSON-LD',
    (locale, messages) => {
      const graph = homeGraph({
        site,
        locale,
        messages,
        release: base,
        verification,
        claims: [
          { ...shipped, items: [7, 2, 1] },
          { ...shipped, id: 'still-unreleased', items: [1], status: 'unreleased' },
          { ...shipped, id: 'unverified', items: [3], verifiedIn: 'TODO' },
        ],
      });
      expect(nodes(graph).map((node) => node['@type'])).toEqual([
        'Organization',
        'WebSite',
        'SoftwareApplication',
        'FAQPage',
        'BreadcrumbList',
      ]);
      expect(byType(graph, 'FAQPage')).toEqual({
        '@type': 'FAQPage',
        '@id': `${site}/${locale}/#faq`,
        inLanguage: locale,
        mainEntity: [2, 7].map((index) => ({
          '@type': 'Question',
          name: messages.faq.items[index]!.question,
          acceptedAnswer: { '@type': 'Answer', text: messages.faq.items[index]!.answer },
        })),
      });
    },
  );

  it.each(localizedMessages)(
    'never publishes an empty FAQPage for any subset of verified %s answers',
    (locale, messages) => {
      const availableClaims = messages.faq.items.map((_, index) => ({
        ...shipped,
        id: `checked-${index}`,
        items: [index],
      }));
      for (let subset = 0; subset < 2 ** availableClaims.length; subset++) {
        const claims = availableClaims.filter((_, index) => (subset & (1 << index)) !== 0);
        const graph = homeGraph({ site, locale, messages, release: base, verification, claims });
        const faqs = nodes(graph).filter((node) => node['@type'] === 'FAQPage');
        expect(faqs, `claim subset ${subset}`).toHaveLength(claims.length ? 1 : 0);
        if (claims.length) expect(faqs[0]?.mainEntity).toHaveLength(claims.length);
      }
    },
  );

  it('publishes an indexed FAQ item only if every covering claim is shipped and verified', () => {
    expect(allowedInStructuredData('faq.items', 7, verification, [shipped])).toBe(true);
    expect(allowedInStructuredData('faq.items', 8, verification, [shipped])).toBe(false);
    expect(
      allowedInStructuredData('faq.items', 7, verification, [{ ...shipped, items: undefined }]),
    ).toBe(false);
    expect(
      allowedInStructuredData(
        'faq.items',
        7,
        { ...verification, pathExists: (tag, file) => tag === releaseTag && file !== appTest },
        [shipped],
      ),
    ).toBe(false);
    expect(
      allowedInStructuredData('faq.items', 7, verification, [
        shipped,
        { ...shipped, status: 'unreleased' },
      ]),
    ).toBe(false);
  });

  it('publishes shipped catalogue names and omits coming and unverified routes', () => {
    const graph = serializeJsonLd(
      homeGraph({ site, locale: 'en', messages: en, release: base, visibleProducts: catalog }),
    );
    // Zoom, Google Meet and Teams are not shipped without a real call (L0 decision 2026-12-18).
    for (const name of ['Google Meet', 'Zoom', 'Microsoft Teams'])
      expect(graph).not.toContain(name);
    expect(graph).not.toContain('Things');
    expect(graph).not.toContain('MCP');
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
});

describe('the JSON-LD of a feature page', () => {
  const graph = (locale: 'en' | 'pl', verification = {}, list?: readonly Claim[]) =>
    nodes(
      pageGraph({
        site,
        locale,
        page: 'dictation',
        home: 'Lintel',
        answers: answersFor(locale, featureCopy(locale, 'dictation').faq),
        verification,
        claims: list,
      }),
    );

  it('has breadcrumbs from home to the page, and no FAQPage while no answer is verified', () => {
    expect(graph('pl')).toEqual([
      {
        '@type': 'BreadcrumbList',
        '@id': `${site}/pl/dyktowanie/#breadcrumbs`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Lintel', item: `${site}/pl/` },
          { '@type': 'ListItem', position: 2, name: 'Dyktowanie', item: `${site}/pl/dyktowanie/` },
        ],
      },
    ]);
  });

  it('carries the visible answers whose claims are all verified, in the order of the page', () => {
    const questions = (nodes: Node[]) =>
      (nodes.find((n) => n['@type'] === 'FAQPage')?.mainEntity as { name: string }[]).map(
        ({ name }) => name,
      );
    // Today's claims: the license and the processor are verified, encryption and the price are not.
    expect(questions(graph('en', taggedFileVerification))).toEqual([
      'What license does Lintel use?',
      'What kind of Mac does Lintel run on?',
    ]);
    // Once every claim has shipped, the structured data has exactly the questions on the page.
    const all: Claim[] = [
      'license-mit',
      'requirements-processor',
      'requirements-system',
      'free-mit',
      'encrypted-at-rest',
    ].map((id) => ({ ...shipped, id }));
    const visible = answersFor('en', featureCopy('en', 'dictation').faq);
    expect(questions(graph('en', verification, all))).toEqual(visible.map((a) => a.question));
  });

  it('needs every claim of an answer, and at least one', () => {
    const answer = (...claims: string[]): Answer => ({
      id: 'x',
      question: 'q',
      answer: 'a',
      faq: false,
      claims,
    });
    const list: Claim[] = [shipped, { ...shipped, id: 'later', status: 'unreleased' }];
    expect(answerAllowed(answer('checked'), verification, list)).toBe(true);
    expect(answerAllowed(answer('checked', 'later'), verification, list)).toBe(false);
    expect(answerAllowed(answer('unknown'), verification, list)).toBe(false);
    expect(answerAllowed(answer(), verification, list)).toBe(false);
  });
});
