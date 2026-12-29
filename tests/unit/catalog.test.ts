import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CatalogName } from '@/components/CatalogName';
import {
  canConnect,
  connectedInPicture,
  integrationGroups,
  integrationProducts,
  Integrations,
  stripProducts,
} from '@/components/demos/integrations';
import { Models } from '@/components/demos/models';
import {
  catalog,
  catalogBadge,
  catalogRoute,
  catalogClaim,
  catalogDiscoveryNames,
  routes,
  type CatalogProduct,
  catalogName,
} from '@/content/catalog';
import { claims, shippedCatalogNames, type Claim } from '@/content/claims';
import * as demos from '@/content/demos';
import { answerBlocks, pageCopy } from '@/content/copy';
import { integrations as integrationsEn } from '@/content/en/integrations';
import { competitorForms } from '@/content/competitors';
import { catalogBadges as enBadges, en } from '@/content/en';
import { findRouteFact, routeFacts } from '@/content/facts';
import { models as modelsEn } from '@/content/en/models';
import { models as modelsPl } from '@/content/pl/models';
import { descriptions } from '@/content/nav';
import { catalogBadges as plBadges, pl } from '@/content/pl';
import { integrations as integrationsPl } from '@/content/pl/integrations';
import { llmsText } from '@/lib/crawl';
import { catalogNameMatcher, unshippedCatalogNames } from '@/lib/discovery-names';
import { locales } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';
import { unknownNames } from '../support/copy-rules';
import { disclosedBy, disclosedNames, isDisclosed, privacyWords } from '../support/privacy-words';
import { copy, translatedCopy } from '../support/discovery-copy';
import { exportCopyIssues, visibleNameMatcher } from '../support/site-copy';
import { testProof, verification } from './evidence-fixture';

/** The entry as it will be once a release has it. */
const released = (entry: CatalogProduct): CatalogProduct => ({ ...entry, notInRelease: undefined });

it('gives each launch-scope name one catalogue claim, route and native stage', () => {
  const scope = readFileSync('docs/redesign/APP-LAUNCH-SCOPE.md', 'utf8')
    .split('## 4. AI models')[1]!
    .split('## 8. Product claims')[0]!;
  // The scope names 49; six left the catalogue by an owner decision of 2026-12-23.
  const dropped = ['MLX', 'OpenCode', 'DeepSeek', 'Perplexity', 'Azure OpenAI', 'AWS Bedrock'];
  const scoped = [...scope.matchAll(/^### (?!6\.[12] )(.+)$/gm)].map(([, name]) => name!);
  expect(scoped).toHaveLength(49);
  const names = scoped.filter((name) => !dropped.includes(name));
  expect(catalog.map(({ name }) => name).sort()).toEqual(names.sort());
  expect(new Set(catalog.map(({ id }) => id)).size).toBe(43);
  expect(claims.filter(({ catalogId }) => catalogId).map(({ id }) => id)).toEqual(
    catalog.map(({ id }) => id),
  );
  for (const product of catalog) {
    expect(routes, product.name).toContain(product.route);
    expect([1, 2, 3], product.name).toContain(product.stage);
    expect(claims.find(({ id }) => id === product.id)?.scope).toBe(product.name);
  }
});

it('matches the approved name, claim id, route and native stage of all 43 catalogue entries', () => {
  const spec = readFileSync('docs/specs/2026-12-12-site-redesign.md', 'utf8');
  const section = spec.split('### Catalog: 43 names, 43 claims\n')[1]!.split('\n###')[0]!;
  const approved = [
    ...section.matchAll(/^\| ([^|]+)\| `([\w-]+)`\s*\| ([123])\s*\| `(\w+)`/gm),
  ].map(([, name, id, stage, route]) => ({ name: name!.trim(), id, stage: Number(stage), route }));
  expect(approved).toHaveLength(43);
  expect(catalog.map(({ name, id, stage, route }) => ({ name, id, stage, route }))).toEqual(
    approved,
  );
});

it('renders each coming name with a visible localized badge', () => {
  for (const product of catalog.filter(({ route }) => route === 'coming')) {
    for (const [locale, text] of [
      ['en', 'Coming'],
      ['pl', 'W planach'],
    ] as const) {
      const html = renderToStaticMarkup(createElement(CatalogName, { product, locale }));
      expect(html).toContain(product.name);
      expect(html).toContain(`data-route="coming">${text}</span>`);
      expect(html).not.toContain('hidden');
    }
  }
});

it('labels and derives Gmail and Google Calendar claims from their active route', () => {
  const zapier = catalog.find(({ name }) => name === 'Zapier')!;
  const provider = {
    ...zapier,
    native: { status: 'shipped', verifiedIn: testProof },
  } as const;
  for (const name of ['Gmail', 'Google Calendar']) {
    // The routes are what is tested here; what the release lacks is in tests/unit/coming-soon.test.ts.
    const native = released(catalog.find((entry) => entry.name === name)!);
    const product = { ...native, route: 'zapier' } as const;
    expect(findRouteFact(routeFacts, product.id, 'zapier')).toBeDefined();
    expect(catalogClaim({ ...native, route: 'native' }).status).toBe('shipped-at-launch');
    expect(catalogClaim(product, [provider], [])).toMatchObject({ status: 'shipped-at-launch' });
    expect(catalogClaim(product, [provider], undefined, verification)).toMatchObject({
      status: 'shipped',
      route: 'zapier',
      verifiedIn: testProof,
    });
    const badge = renderToStaticMarkup(createElement(CatalogName, { product, locale: 'pl' }));
    expect(badge).toContain('data-route="zapier">Przez Zapier</span>');
  }
});

it('ships each endpoint provider only with its own tagged run once the route ships', () => {
  const shippedRoute = catalog.map(released).map((entry) =>
    entry.id === 'writer-endpoint'
      ? {
          ...entry,
          native: { status: 'shipped' as const, verifiedIn: testProof },
        }
      : entry,
  );
  // No name is reached this way since 2026-12-23, so two entries stand in: the rule stays for the next.
  const providers = ['writer-chatgpt', 'writer-gemini'].map((id) => ({
    ...released(catalog.find((entry) => entry.id === id)!),
    route: 'endpoint' as const,
  }));
  for (const product of providers) {
    const fact = {
      catalogId: product.id,
      route: 'endpoint' as const,
      source: 'Docs',
      measuredOn: '2026-12-18',
    };
    const verifiedIn = testProof;
    const evidence = [{ ...fact, verifiedIn }];
    expect(catalogClaim(product, catalog, evidence).status, product.name).toBe('shipped-at-launch');
    expect(catalogClaim(product, shippedRoute).status, product.name).toBe('shipped-at-launch');
    expect(
      catalogClaim(product, shippedRoute, [{ ...fact, verifiedIn: 'TODO' }]).status,
      product.name,
    ).toBe('shipped-at-launch');
    const derived = providers.map((entry) =>
      catalogClaim(entry, shippedRoute, evidence, verification),
    );
    expect(shippedCatalogNames(providers, verification, derived), product.name).toEqual([
      product.name,
    ]);
    expect(derived.find(({ id }) => id === product.id)?.verifiedIn, product.name).toBe(verifiedIn);
  }
});

it('lists shipped products and published pages in llms.txt and omits all coming names', () => {
  const manifest = llmsText('https://lintelapp.com');
  // Discovery lists shipped names only. The three call-capture names are not shipped without a real call.
  for (const name of ['Google Meet', 'Zoom', 'Microsoft Teams']) {
    expect(manifest).not.toContain(`- ${name}\n`);
  }
  const zoom = catalog.find(({ id }) => id === 'capture-zoom')!;
  const proven: Claim = {
    ...catalogClaim(zoom),
    status: 'shipped',
    verifiedIn: testProof,
  };
  expect(shippedCatalogNames([zoom], verification, [proven])).toEqual(['Zoom']);
  expect(shippedCatalogNames([zoom], verification, [catalogClaim(zoom)])).toEqual([]);
  expect(manifest).toContain('https://lintelapp.com/en/');
  expect(manifest).toContain('https://lintelapp.com/pl/');
  for (const { name } of catalog.filter(({ route }) => route === 'coming')) {
    expect(manifest).not.toContain(name);
  }
  expect(manifest).not.toContain('- ChatGPT\n');
});

it('matches every catalogue entry, including aliases and compounds, with the same rule', () => {
  for (const product of catalog) {
    const { id, name, forms, polishName } = product;
    if (polishName) expect(forms, name).toContain(polishName);
    for (const term of forms) {
      expect(
        unshippedCatalogNames(
          `Przykład: _${term.replaceAll(' ', '\u00a0\t')}_`,
          catalog,
          () => false,
        ),
        term,
      ).toEqual([name]);
      expect(
        unshippedCatalogNames(`Przykład: ${term}`, catalog, (candidate) => candidate === id),
        term,
      ).toEqual([]);
    }
  }
  expect(
    unshippedCatalogNames(
      'MacWhisper, AutoGPT, MacJira i nowy Google\tGemini',
      catalog,
      () => false,
    ),
  ).toEqual(expect.arrayContaining(['MacWhisper', 'GPT', 'Jira', 'Google Gemini']));
  expect(unshippedCatalogNames('homemaker Slackbotany Jirafa', catalog, () => true)).toEqual([
    'Slack (unregistered form: slackbotany)',
    'Jira (unregistered form: jirafa)',
  ]);
  expect(
    unshippedCatalogNames(
      'Wyślij pytanie Grokowi. Więcej o webhookach i Geminiemu.',
      catalog,
      () => true,
    ),
  ).toEqual([
    'xAI Grok (unregistered form: grokowi)',
    'Webhooks (unregistered form: webhookach)',
    'Google Gemini (unregistered form: geminiemu)',
  ]);
  expect(unshippedCatalogNames('Qwen3.6 and GPT4', catalog, () => false)).toEqual(['Qwen', 'GPT']);
  expect(
    unshippedCatalogNames('GitHub Releases hosts the installer.', catalog, () => false),
  ).toEqual([]);
  expect(unshippedCatalogNames('Connect GitHub.', catalog, () => false)).toEqual(['GitHub']);
});

// Polish case endings (nominative, genitive, dative, accusative, instrumental, locative,
// vocative) for both numbers, keyed by declension class. A final `t` becomes `c` before an
// ending that starts with `i` (czat/czacie, poczta/poczcie, dokument/dokumencie).
const polishEndings: Record<string, { singular: readonly string[]; plural: readonly string[] }> = {
  kalendarz: {
    singular: ['', 'a', 'owi', '', 'em', 'u', 'u'],
    plural: ['e', 'y', 'om', 'e', 'ami', 'ach', 'e'],
  },
  dysk: {
    singular: ['', 'u', 'owi', '', 'iem', 'u', 'u'],
    plural: ['i', 'ów', 'om', 'i', 'ami', 'ach', 'i'],
  },
  dokument: {
    singular: ['', 'u', 'owi', '', 'em', 'ie', 'ie'],
    plural: ['y', 'ów', 'om', 'y', 'ami', 'ach', 'y'],
  },
  poczta: {
    singular: ['a', 'y', 'ie', 'ę', 'ą', 'ie', 'o'],
    plural: ['y', '', 'om', 'y', 'ami', 'ach', 'y'],
  },
  przypomnienie: {
    singular: ['enie', 'enia', 'eniu', 'enie', 'eniem', 'eniu', 'enie'],
    plural: ['enia', 'eń', 'eniom', 'enia', 'eniami', 'eniach', 'enia'],
  },
  czat: {
    singular: ['', 'u', 'owi', '', 'em', 'ie', 'ie'],
    plural: ['y', 'ów', 'om', 'y', 'ami', 'ach', 'y'],
  },
  webhook: {
    singular: ['', 'a', 'owi', '', 'iem', 'u', 'u'],
    plural: ['i', 'ów', 'om', 'i', 'ami', 'ach', 'i'],
  },
  endpoint: {
    singular: ['', 'u', 'owi', '', 'em', 'ie', 'ie'],
    plural: ['y', 'ów', 'om', 'y', 'ami', 'ach', 'y'],
  },
};
const polishAdjectives = {
  singular: ['y', 'ego', 'emu', 'y', 'ym', 'ym', 'y'],
  plural: ['e', 'ych', 'ym', 'e', 'ymi', 'ych', 'e'],
} as const;
type PolishEntry = {
  issue: string;
  stems: readonly (readonly [stem: string, endings: string])[];
  brand?: string;
  brands?: readonly string[];
  preposition?: string;
  endpoint?: boolean;
};
const polishEntries: readonly PolishEntry[] = [
  { issue: 'Google Calendar', stems: [['Kalendarz', 'kalendarz']], brand: 'Google' },
  { issue: 'Apple Calendar', stems: [['Kalendarz', 'kalendarz']], brand: 'Apple' },
  { issue: 'Apple Mail', stems: [['Poczt', 'poczta']], brand: 'Apple' },
  {
    issue: 'Google Drive and Docs',
    stems: [
      ['Dysk', 'dysk'],
      ['Dokument', 'dokument'],
    ],
    brand: 'Google',
  },
  { issue: 'Apple Reminders', stems: [['Przypomni', 'przypomnienie']], brand: 'Apple' },
  {
    issue: 'Teams chat',
    stems: [['Czat', 'czat']],
    brands: ['Teams', 'Teamsach', 'Teamsem'],
    preposition: ' w ',
  },
  { issue: 'Webhooks', stems: [['Webhook', 'webhook']] },
  { issue: 'OpenAI-compatible endpoint', stems: [['Endpoint', 'endpoint']], endpoint: true },
];
const polishInflections: readonly (readonly [string, string])[] = polishEntries.flatMap((entry) =>
  entry.stems.flatMap(([stem, endings]) =>
    (['singular', 'plural'] as const).flatMap((number) =>
      polishEndings[endings]![number].flatMap((ending, caseIndex) => {
        const noun = `${ending.startsWith('i') ? stem.replace(/t$/u, 'c') : stem}${ending}`;
        const phrases = entry.endpoint
          ? [`${noun} zgodn${polishAdjectives[number][caseIndex]!} z OpenAI`]
          : (entry.brands ?? [entry.brand ?? '']).map(
              (brand) => `${noun}${brand ? `${entry.preposition ?? ' '}${brand}` : ''}`,
            );
        return phrases.map((phrase) => [phrase, entry.issue] as const);
      }),
    ),
  ),
);
const polishRows: readonly (readonly [string, string])[] = [
  ...new Map(
    polishInflections.flatMap(([text, issue]) =>
      [text, `${text}'s`].map((value) => [value, [value, issue] as const] as const),
    ),
  ).values(),
];
const inflectionRows: readonly (readonly [string, string])[] = [
  ['do Przypomnień Apple', 'Apple Reminders (unregistered form: przypomnień apple)'],
  ['w Przypomnieniach Apple', 'Apple Reminders (unregistered form: przypomnieniach apple)'],
  ['Granolą', 'Granola (unregistered form: granolą)'],
  ['Otterem', 'Otter (unregistered form: otterem)'],
  ['Firefliesa', 'Fireflies (unregistered form: firefliesa)'],
  ['Circlebackiem', 'Circleback (unregistered form: circlebackiem)'],
  ['Wispr Flowem', 'Wispr Flow (unregistered form: wispr flowem)'],
  ['Superwhisperem', 'Superwhisper (unregistered form: superwhisperem)'],
  ['MacWhisperem', 'MacWhisper (unregistered form: macwhisperem)'],
  ["Aqua Voice'a", 'Aqua Voice'],
  ['Apple Dictationem', 'Apple Dictation (unregistered form: apple dictationem)'],
  ['z Raycastem', 'Raycast (unregistered form: raycastem)'],
  ['Raycasta', 'Raycast (unregistered form: raycasta)'],
  ['w Raycaście', 'Raycast'],
  ['w Todoiście', 'Todoist'],
  ['Notion', 'Notion'],
  ['Notionie', 'Notion'],
  ['Obsidian', 'Obsidian'],
  ['Obsidianie', 'Obsidian'],
  ['Slack', 'Slack'],
  ['Slacku', 'Slack'],
  ['Zoom', 'Zoom'],
  ['Zoomie', 'Zoom'],
];
it.each(inflectionRows)('catches the inflected name in %j as %j', (text, issue) => {
  expect(
    unshippedCatalogNames(text, catalog, () => false),
    text,
  ).toContain(issue);
});

const flaggedIssues = (text: string) => unshippedCatalogNames(text, catalog, () => false);
const flaggedAs = (issues: readonly string[], name: string) =>
  issues.some((issue) => issue === name || issue.startsWith(`${name} (unregistered form: `));

it.each(polishRows)('catches the generated Polish form %j as %j', (text, issue) => {
  const issues = flaggedIssues(text);
  expect(flaggedAs(issues, issue), `${text}: ${issues.join(', ')}`).toBe(true);
});

const possessiveRows: readonly (readonly [string, string])[] = catalog.flatMap(
  ({ name, polishName }) =>
    [name, ...(polishName ? [polishName] : [])].map((text) => [`${text}'s`, name] as const),
);
it.each(possessiveRows)('catches the English possessive %j as %j', (text, issue) => {
  const issues = flaggedIssues(text);
  expect(flaggedAs(issues, issue), `${text}: ${issues.join(', ')}`).toBe(true);
});

const inflectedSentences: readonly (readonly [string, string])[] = [
  ['do kalendarzy Google', 'Google Calendar'],
  ['z kalendarzami Apple', 'Apple Calendar'],
  ['kilka dysków Google', 'Google Drive and Docs'],
  ['w dokumencie Google', 'Google Drive and Docs'],
  ['przypomnienie Apple', 'Apple Reminders'],
  ['do kilku czatów w Teams', 'Teams chat'],
  ['do czatu w Teamsach', 'Teams chat'],
  ['na czatach w Teamsach', 'Teams chat'],
  ['Połącz swoje kalendarze Google.', 'Google Calendar'],
];
it.each(inflectedSentences)('detects the inflected name in %j as %j', (text, issue) => {
  const issues = flaggedIssues(text);
  expect(flaggedAs(issues, issue), `${text}: ${issues.join(', ')}`).toBe(true);
});

const ordinaryPolish = [
  'Napisz na czacie.',
  'Wyślij to do czatu zespołu.',
  'Kalendarz na tym Macu',
  'Dodaj do kalendarza',
  'Zapisz na dysku i w dokumentach',
  'poczta i dokumenty',
  'Przypomnienia o spotkaniu',
  'endpoint zgodny z API',
  'Spotkanie w Teams',
  'Rozmowa w Microsoft Teams',
  'przypomnienie o spotkaniu',
  'czat w zespole',
];
const matchVisible = visibleNameMatcher();
it.each(ordinaryPolish)('does not flag ordinary Polish %j', (text) => {
  expect(matchVisible(text), text).toEqual([]);
  expect(
    unshippedCatalogNames(text, catalog, () => true),
    text,
  ).toEqual([]);
});

it('preserves words across inline tags and keeps separate text boxes apart in exported HTML', () => {
  const audit = exportCopyIssues();
  const issues = audit(
    '<body><p>Clau<span class="accent">de</span> and Ji<em>ra</em></p></body>',
    'home',
    'en',
  );
  expect(issues).toEqual([
    'home: visible name Claude in "Claude and Jira"',
    'home: visible name Jira in "Claude and Jira"',
  ]);
  expect(
    audit('<body><p>Please <strong>write</strong> a note.</p><p>Ji<br>ra</p></body>', 'home', 'en'),
  ).toEqual([]);
  expect(
    audit('<body><p><span>NEW</span><strong>Obsidian</strong></p></body>', 'home', 'en'),
  ).toEqual(['home: visible name Obsidian in "Obsidian"']);
  expect(audit('<body><p><b>Beta</b><i>Notion</i></p></body>', 'home', 'en')).toEqual([
    'home: visible name Notion in "BetaNotion"',
    'home: visible name Notion in "Notion"',
  ]);
  expect(
    audit('<body><p><span>NEW</span> <strong>notes</strong></p></body>', 'home', 'en'),
  ).toEqual([]);
});

it('keeps unavailable catalogue names and unlisted models out of localized page and demo copy', () => {
  const match = visibleNameMatcher();
  const sources = [...copy(en, 'en'), ...copy(pl, 'pl'), ...copy({ demos }, 'en')];
  const issues = sources.flatMap(({ path, value, locale }) =>
    // This generated map supplies the canonical names when a verified claim reaches discovery.
    path.startsWith('discovery.catalogNames.') &&
    catalogDiscoveryNames[path.slice('discovery.catalogNames.'.length)] === value
      ? []
      : match(value).map((name) => `${locale} ${path}: ${name} in ${JSON.stringify(value)}`),
  );
  expect(issues).toEqual([]);
});

// B1 (ADR 0010): a v7 page may name every product of the catalogue, whatever its status, if it shows the
// badge of the route (checked on the exported page by the test below and by seo.spec.ts). A model, vendor or
// competitor outside the catalogue stays out.
it('names no model, vendor or competitor outside the catalogue in the copy of the v7 pages', () => {
  const match = catalogNameMatcher(catalog, () => true);
  expect(match('Runs Qwen next to Claude and Obsidian.')).toEqual(['Qwen']);
  // Step 4.1: only the hub and the comparison pages name a competitor of the registry.
  const compared = catalogNameMatcher(catalog, () => true, Object.values(competitorForms));
  const granola = catalogNameMatcher(catalog, () => true, [competitorForms.granola!]);
  expect(granola('Granola i Granoli, not Otter.')).toEqual(['Otter']);
  const issues = locales.flatMap((locale) =>
    copy({ pages: pageCopy[locale], answers: answerBlocks[locale] }, locale).flatMap(
      ({ path, value }) =>
        (/^pages\.(?:vs(?:-[\w-]+)?|compare)\./.test(path) ? compared : match)(value)
          // The privacy policy names who receives data (tests/support/privacy-words.ts).
          .filter(
            (name) =>
              !(path.startsWith('pages.privacy.') && isDisclosed(name)) &&
              !disclosedBy(value, name),
          )
          .map((name) => `${locale} ${path}: ${name}`),
    ),
  );
  expect(issues).toEqual([]);
});

it.each([
  ['Summarize with Cohere Command R.', ['Cohere', 'Command', 'R']],
  ['Podsumuj notatki z Cohere Command R.', ['Cohere', 'Command', 'R']],
  ['Connect Claude, Kimi or Google Assistant.', ['Kimi', 'Assistant']],
  ['Wyślij tekst do Kimiego.', ['Kimiego']],
  ['Choose a transcription provider: Deepgram.', ['Deepgram']],
  ['Wybierz model: Bielik.', ['Bielik']],
  ['Use a model — Deepgram.', ['Deepgram']],
  ['Model - Bielik.', ['Bielik']],
  ['Deepgram', ['Deepgram']],
  ['Cohere Command R', ['Cohere', 'Command', 'R']],
  ['z DeepL-em', ['DeepL']],
  ['w Deepgramie', ['Deepgramie']],
  ['MIT license, on GitHub', []],
  ['Licencja MIT, na GitHubie', []],
  ['Lintel works on your Mac. Notes go to Obsidian.', []],
  ['Lintelem na Macu, z Kasią, we wtorek. Zapisz w Notionie.', []],
])('finds the names in %j that nobody has checked', (text, names) => {
  expect(unknownNames(text)).toEqual(names);
});

// Polish endings and the English ’s / -s plural generated from the stem table: an unlisted name is
// caught in every case, in both scanners, while ordinary and catalogue stems stay known.
const uncheckedStemTable = [
  { stem: 'DeepL', endings: ['', '-em', '-a', '-owi', '-ach', "'s", 's'] },
  { stem: 'Deepgram', endings: ['', 'ie', 'y', 'u', 'em', 'ach', "'s", 's'] },
  { stem: 'Bielik', endings: ['', 'a', 'iem', 'i', 'ów', "'s", 's'] },
  { stem: 'AssemblyAI', endings: ['', '-em', '-a', "'s"] },
  { stem: 'Falcon', endings: ['', 'a', 'em', 'y', "'s", 's'] },
  { stem: 'Cohere', endings: ['', '-a', '-em', "'s"] },
] as const;
const uncheckedForms = uncheckedStemTable.flatMap(({ stem, endings }) =>
  endings.map((ending) => stem + ending),
);

it.each(uncheckedForms)(
  'catches the unlisted name %j in the module scanner and the rendered audit',
  (text) => {
    expect(unknownNames(text), text).not.toEqual([]);
    const audit = exportCopyIssues();
    for (const [file, locale] of [
      ['en/models/index.html', 'en'],
      ['pl/modele/index.html', 'pl'],
    ] as const) {
      const issues = audit(`<body><p>${text}</p></body>`, file, locale);
      expect(
        issues.some((issue) => issue.includes('visible name')),
        `${text}: ${issues.join('; ')}`,
      ).toBe(true);
    }
  },
);

it.each([
  ['Lintel', ['Lintela', 'Lintelowi', 'Lintelem', 'Lintelu']],
  ['Mac', ['Maca', 'Macowi', 'Macem', 'Macu']],
  ['Mak', ['Maka', 'Makiem', 'Makowi']],
  ['Kasi', ['Kasia', 'Kasi', 'Kasiu', 'Kasią', 'Kasię']],
] as const)('keeps the ordinary stem %s with its Polish cases and English ’s', (_, forms) => {
  for (const form of forms) {
    expect(unknownNames(form), form).toEqual([]);
    expect(unknownNames(`${form}’s`), `${form}’s`).toEqual([]);
  }
});
it.each(['Obsidian', 'Notion', 'Zapier', 'GitHub'])(
  'keeps the catalogue name %s with the English possessive',
  (name) => {
    expect(unknownNames(`${name}’s`), name).toEqual([]);
  },
);

it.each([
  ['en', 'Summarize with Cohere Command R.'],
  ['pl', 'Podsumuj z Cohere Command R.'],
  ['en', 'Transcribe with AssemblyAI.'],
  ['pl', 'Przetwarzaj z AssemblyAI.'],
  ['en', 'Run Falcon locally.'],
  ['pl', 'Uruchom Falcon lokalnie.'],
  ['en', 'Choose a model: Bielik.'],
  ['pl', 'Wybierz model: Bielik.'],
  ['en', 'Translate with DeepL.'],
  ['pl', 'Przetłumacz z DeepL-em.'],
  ['en', 'Choose a transcription provider: Deepgram.'],
  ['pl', 'Wyszukaj w Deepgramie.'],
] as const)('the rendered audit catches the unlisted name in %s %j', (locale, text) => {
  const file = locale === 'en' ? 'en/models/index.html' : 'pl/modele/index.html';
  const issues = exportCopyIssues()(`<body><p>${text}</p></body>`, file, locale);
  expect(
    issues.some((issue) => issue.includes('visible name')),
    issues.join('; '),
  ).toBe(true);
});

// A sentence opens with a capital letter whatever the word is, so a name there is only caught by the
// same `ordinaryWords` list as inside a sentence (R24, B1). After a full stop is a sentence start too.
it.each([
  ['en', 'Deepgram transcribes your meetings.', ['Deepgram']],
  ['en', 'Bring your own key. Deepgram works too.', ['Deepgram']],
  ['pl', 'Bielik podsumuje Twoje notatki.', ['Bielik']],
  ['pl', 'DeepL tłumaczy notatki.', ['DeepL']],
  ['pl', 'Wybierz klucz. Deepgram też działa.', ['Deepgram']],
])('finds the unlisted name at the start of a sentence (%s): %j', (_, text, names) => {
  expect(unknownNames(text)).toEqual(names);
});

it.each(uncheckedStemTable)(
  'catches the unlisted stem %s with every ending at the start of a sentence and after a full stop',
  ({ stem, endings }) => {
    for (const ending of endings) {
      const form = stem + ending;
      expect(unknownNames(`${form} transcribes meetings.`), form).not.toEqual([]);
      expect(unknownNames(`Choose a model. ${form} transcribes meetings.`), form).not.toEqual([]);
    }
  },
);

it.each([
  ['en', 'Deepgram transcribes your meetings.', 'Deepgram'],
  ['en', 'Bring your own key. Deepgram works too.', 'Deepgram'],
  ['pl', 'Bielik podsumuje Twoje notatki.', 'Bielik'],
] as const)(
  'the rendered audit catches the unlisted name at a sentence start in %s %j',
  (locale, text, name) => {
    const file = locale === 'en' ? 'en/models/index.html' : 'pl/modele/index.html';
    const issues = exportCopyIssues()(`<body><p>${text}</p></body>`, file, locale);
    expect(
      issues.some((issue) => issue.includes(`visible name ${name}`)),
      issues.join('; '),
    ).toBe(true);
  },
);

it('uses no unchecked name in the copy of the v7 pages', () => {
  const issues = locales.flatMap((locale) =>
    translatedCopy(locale)
      .filter(({ path }) => /^(?:pages|answers)\./.test(path))
      .flatMap(({ path, value }) => {
        const also = path.startsWith('pages.privacy.')
          ? new Set([...privacyWords, ...disclosedNames])
          : undefined;
        return unknownNames(value, also)
          .filter((name) => !disclosedBy(value, name))
          .map((name) => `${locale} ${path}: ${name}`);
      }),
  );
  expect(issues).toEqual([]);
});

it('lets a v7 page name a product only when it shows the badge of its route', () => {
  const audit = exportCopyIssues();
  for (const [file, locale] of [
    ['en/models/index.html', 'en'],
    ['pl/modele/index.html', 'pl'],
  ] as const)
    for (const product of catalog) {
      const name = catalogName(product, locale);
      const badged = renderToStaticMarkup(createElement(CatalogName, { product, locale }));
      const page = (body: string) => audit(`<body>${body}</body>`, file, locale);
      expect(page(`<li>${badged}</li><p>${name}</p>`), name).toEqual([]);
      // The recorded exceptions (Slack, GitHub, Zoom) are for the old pages only.
      const alone = [`${file}: visible name ${product.name} in "${name}"`];
      expect(page(`<p>${name}</p>`), name).toEqual(alone);
      // Neither the badge of another route nor that of the other language will do.
      const route = /data-route="([\w-]+)"/.exec(badged)![1]!;
      const wrongRoute = route === 'native' ? 'coming' : 'native';
      const labels = { en: enBadges, pl: plBadges };
      const own = `data-route="${route}">${labels[locale][route as keyof typeof enBadges]}<`;
      expect(badged).toContain(own);
      for (const wrong of [
        `data-route="${wrongRoute}">${labels[locale][wrongRoute]}<`,
        `data-route="${route}">${labels[locale][wrongRoute]}<`,
        `data-route="${route}">${labels[locale === 'en' ? 'pl' : 'en'][route as keyof typeof enBadges]}<`,
      ])
        expect(page(`<p>${badged.replace(own, wrong)}</p>`), `${name}: ${wrong}`).toEqual([
          `${file}: visible name ${product.name} in "${name} "`,
        ]);
      // The badge of one product does not cover another, and the old pages stay as strict as they were.
      const other = catalog.find(
        ({ name }) => name === (product.name === 'Things' ? 'Obsidian' : 'Things'),
      )!;
      expect(page(`<li>${badged}</li><p>${other.name}</p>`), name).toEqual([
        `${file}: visible name ${other.name} in "${other.name}"`,
      ]);
    }
  expect(audit('<body><p>Obsidian</p></body>', 'en/index.html', 'en')).toHaveLength(1);
  // The header and the footer link to the source on GitHub. Only its exact shell text stays
  // unbadged; another sentence in either region is checked like the rest of the page.
  const v7 = (html: string) => audit(`<body>${html}</body>`, 'en/models/index.html', 'en');
  const plV7 = (html: string) => audit(`<body>${html}</body>`, 'pl/modele/index.html', 'pl');
  const source = descriptions.source!.text;
  expect(
    v7(
      `<header class="nav"><a><span>Source code</span><span>${source.en}</span></a></header><main><p>Notes</p></main>`,
    ),
  ).toEqual([]);
  expect(
    v7(`<footer class="foot"><a><span>Source code</span><span>${source.en}</span></a></footer>`),
  ).toEqual([]);
  expect(
    plV7(`<header class="nav"><a><span>Kod źródłowy</span><span>${source.pl}</span></a></header>`),
  ).toEqual([]);
  for (const region of ['header class="nav"', 'footer class="foot"']) {
    const tag = region.split(' ')[0]!;
    expect(
      v7(`<${region}><p>Create GitHub issues.</p></${tag}><main><p>Notes</p></main>`),
      region,
    ).toEqual(['en/models/index.html: visible name GitHub in "Create GitHub issues."']);
    expect(plV7(`<${region}><p>Zgłoś problem na GitHub.</p></${tag}>`), region).toEqual([
      'pl/modele/index.html: visible name GitHub in "Zgłoś problem na GitHub."',
    ]);
  }
  expect(
    v7('<main><p>Create GitHub issues.</p></main><footer class="foot">GitHub</footer>'),
  ).toEqual([
    'en/models/index.html: visible name GitHub in "Create GitHub issues."',
    'en/models/index.html: visible name GitHub in "GitHub"',
  ]);
  expect(v7('<main></main><footer class="foot"><p>Send directly to Slack.</p></footer>')).toEqual([
    'en/models/index.html: visible name Slack in "Send directly to Slack."',
  ]);
});

it('applies a name exception only with a nonblank reason', () => {
  const obsidian = catalog.find(({ name }) => name === 'Obsidian')!;
  const exception = (reason: string) => ({
    ...obsidian,
    ignoreWords: [{ word: 'Obsidian', inText: 'Export to Obsidian', reason }],
  });
  expect(unshippedCatalogNames('Export to Obsidian', [exception(' ')], () => false)).toEqual([
    'Obsidian',
  ]);
  expect(
    unshippedCatalogNames('Export to Obsidian', [exception('Menu label.')], () => false),
  ).toEqual([]);
});

it('allows name exceptions only in visible copy and catches the legacy model spellings', () => {
  const match = visibleNameMatcher();
  expect(match('Zoomem, Teams, Google Meet, Slack and GitHub')).toEqual([]);
  expect(match('Works with Trello, Gmail and Obsidian.')).toEqual(['Trello', 'Gmail', 'Obsidian']);
  expect(match('Runs Qwen and Claude.')).toEqual(expect.arrayContaining(['Qwen', 'Claude']));
  expect(match('macwhisper and autogpt use Phi-3').sort()).toEqual(['GPT', 'MacWhisper', 'Phi']);
  expect(unshippedCatalogNames('Zoom, Slack', catalog, () => false)).toEqual(['Zoom', 'Slack']);
});

describe('Models page', () => {
  const names = catalog.filter(({ group }) => ['mac', 'acc', 'own'].includes(group));

  it.each([
    ['en', enBadges],
    ['pl', plBadges],
  ] as const)(
    'shows exactly the 11 model names in %s, in catalogue order, each with the badge of its route',
    (locale, labels) => {
      expect(names).toHaveLength(11);
      const html = renderToStaticMarkup(createElement(Models, { locale }));
      const shown = [
        ...html.matchAll(
          /([^<>]+)<span class="catalog-badge" data-route="([\w-]+)">([^<]*)<\/span>/g,
        ),
      ].map(([, name, route, badge]) => [name, route, badge]);
      expect(shown).toEqual(
        names.map((product) => {
          const route = catalogBadge(product, catalogClaim(product).status);
          return [catalogName(product, locale), route, labels[route]];
        }),
      );
    },
  );

  it('names OpenAI in the approved texts about ChatGPT and nowhere else', () => {
    const match = catalogNameMatcher(catalog, () => true);
    const chatgpt = catalog.find(({ id }) => id === 'writer-chatgpt')!;
    const { en: english, pl: polish } = chatgpt.description!;
    // The card, and the sentence of the settings picture that says who gets the transcript.
    const picture = [modelsEn, modelsPl].map((copy) => copy.demo.where.to['writer-chatgpt']);
    for (const sentence of [english, polish, ...picture]) {
      expect(sentence).toContain('OpenAI');
      expect(match(sentence), sentence).toEqual([]);
      // The same words in another sentence, a changed sentence and a second mention are all flagged.
      expect(match(`${sentence} OpenAI.`), sentence).toEqual(['OpenAI']);
      expect(match(sentence.replace('API', 'api-key')), sentence).toEqual(['OpenAI']);
    }
    // Since 2026-12-23 no card names Anthropic: a key field of its own is not in the app.
    expect(match('Bring an Anthropic or OpenAI key.').sort()).toEqual(['Anthropic', 'OpenAI']);
    expect(match('Z kluczem API Anthropic.')).toEqual(['Anthropic']);
  });

  it.each(locales)(
    'passes the audit of the export with its cards, and no other mention of a company (%s)',
    (locale) => {
      const audit = exportCopyIssues(verification);
      const file = `${pathFor(locale, 'models').slice(1)}index.html`;
      const demo = renderToStaticMarkup(createElement(Models, { locale }));
      const companies = (html: string) =>
        audit(`<body><main>${html}</main></body>`, file, locale).filter((issue) =>
          /Anthropic|OpenAI/.test(issue.split(' in "')[0]!),
        );
      expect(demo).toContain('OpenAI');
      expect(demo).not.toContain('Anthropic');
      expect(companies(demo)).toEqual([]);
      expect(companies(`${demo}<p>Anthropic</p>`)).not.toEqual([]);
      expect(companies(`${demo}<p>OpenAI API.</p>`)).not.toEqual([]);
    },
  );

  it('keeps every model that no release has out of the structured data and llms.txt', () => {
    const unreleased = names.filter(({ notInRelease }) => notInRelease);
    expect(unreleased.length).toBeGreaterThan(0);
    expect(shippedCatalogNames(unreleased, verification)).toEqual([]);
  });
});

describe('Integrations page', () => {
  const copies = { en: integrationsEn, pl: integrationsPl };
  const served = (locale: 'en' | 'pl', products?: readonly CatalogProduct[]) =>
    renderToStaticMarkup(createElement(Integrations, { locale, products }));
  /** The names as they will be once a release has every one of them. */
  const after = integrationProducts.map(released);
  /** What each card holds, by product id, as the server renders it. */
  const cardsOf = (html: string) =>
    new Map(
      [...html.matchAll(/<li class="int-card[^"]*" data-product="([^"]+)">(.*?)<\/li>/g)].map(
        ([, id, card]) => [id!, card!] as const,
      ),
    );
  const inputsOf = (html: string) =>
    [...html.matchAll(/<input type="checkbox"[^>]*>/g)].map(([tag]) => ({
      id: /value="([^"]+)"/.exec(tag)![1]!,
      checked: /\schecked=""/.test(tag),
    }));
  const STORY = 'data-island="integrations-connect"';
  const CALLS = ['capture-zoom', 'capture-google-meet', 'capture-microsoft-teams'];
  /** The part of the page that lists one group, without the other groups. */
  const listOf = (html: string, group: string) =>
    html.split(`data-group="${group}"`)[1]!.split('data-group="')[0]!;

  it('has the 32 names: three call apps and 29 integrations and automations', () => {
    expect(
      integrationGroups.map((group) => catalog.filter((entry) => entry.group === group).length),
    ).toEqual([3, 12, 5, 12]);
    expect(integrationProducts).toHaveLength(32);
    expect(integrationProducts).toEqual(
      catalog.filter(({ group }) => (integrationGroups as readonly string[]).includes(group)),
    );
  });

  it.each([
    ['en', enBadges],
    ['pl', plBadges],
  ] as const)(
    'lists all 32 names in %s, in catalogue order, each with the badge of its route',
    (locale, labels) => {
      const shown = [
        ...served(locale).matchAll(
          /([^<>]+)<span class="catalog-badge" data-route="([\w-]+)">([^<]*)<\/span>/g,
        ),
      ].map(([, name, route, badge]) => [name, route, badge]);
      expect(shown).toHaveLength(32);
      expect(shown).toEqual(
        integrationProducts.map((product) => {
          // The sign of the group says whether it is there; the badge says how. "Native" would say that
          // it is in Lintel, so a native name that no release has is `coming`.
          const route =
            product.route === 'native' && product.notInRelease
              ? 'coming'
              : catalogRoute(product, catalogClaim(product).status);
          return [catalogName(product, locale), route, labels[route]];
        }),
      );
    },
  );

  it.each(locales)('describes the call apps as recording, never as integrations (%s)', (locale) => {
    const calls = listOf(served(locale), 'calls');
    expect(calls).toContain(copies[locale].demo.calls);
    expect(copies[locale].demo.calls).toMatch(/^(Records|Nagrywa) /);
    for (const name of ['Zoom', 'Google Meet', 'Microsoft Teams']) expect(calls).toContain(name);
    const text = calls.replace(/<[^>]*>/g, ' ');
    expect(text).not.toMatch(/integrat|integracj|connect|połącz/i);
    expect(calls).not.toContain('<input');
    for (const product of catalog.filter(({ group }) => group === 'calls')) {
      expect(canConnect(product)).toBe(false);
      expect(stripProducts).not.toContain(product);
    }
  });

  it.each(locales)('says about a product what the catalogue says (%s)', (locale) => {
    const described = integrationProducts.filter(({ description }) => description);
    expect(Object.entries(copies[locale].demo.about)).toEqual(
      described.map(({ id, description }) => [id, description![locale]]),
    );
  });

  // Today no release can connect anything. Every card is read, so a new name is held to this too.
  it.each([
    ['en', enBadges, /connect/i],
    ['pl', plBadges, /połącz/i],
  ] as const)(
    'shows nothing as connected, and only the call apps as native (%s)',
    (locale, labels, word) => {
      const { connect, connected } = copies[locale].demo;
      expect(connect).toMatch(word);
      expect(connected).toMatch(word);
      const cards = cardsOf(served(locale));
      expect(cards.size).toBe(integrationProducts.length);
      for (const [id, card] of cards) {
        expect(card, id).not.toMatch(word);
        expect(card, id).not.toContain('<input');
      }
      expect(
        [...cards]
          .filter(([, card]) => card.includes(`data-route="native">${labels.native}<`))
          .map(([id]) => id),
      ).toEqual(CALLS);
    },
  );

  it.each(locales)('is served in its final state, with the strip hidden (%s)', (locale) => {
    const html = served(locale);
    expect(html).toContain('data-phase="done"');
    expect(html).toContain('<div class="int-strip" aria-hidden="true">');
    expect(html).not.toMatch(/\sstyle\s*=/);
    // Nothing to connect, so no story and no box for Skip and Replay.
    expect(inputsOf(html)).toEqual([]);
    expect(html).not.toContain(STORY);
    expect(html).not.toContain('int-controls');
  });

  it.each([
    ['en', enBadges],
    ['pl', plBadges],
  ] as const)(
    'serves the controls, the three connections and the story once a release has them (%s)',
    (locale, labels) => {
      const html = served(locale, after);
      expect(inputsOf(html).map(({ id }) => id)).toEqual(
        after.filter(canConnect).map(({ id }) => id),
      );
      expect(inputsOf(html)).toHaveLength(16);
      expect(
        inputsOf(html)
          .filter(({ checked }) => checked)
          .map(({ id }) => id),
      ).toEqual(connectedInPicture);
      expect(html).toContain(STORY);
      expect(cardsOf(html).get('actions-connector-gmail')).toContain(
        `data-route="native">${labels.native}<`,
      );
    },
  );

  it('gives the control to a released name alone, and the story only to one of the picture', () => {
    const only = (id: string) =>
      served(
        'en',
        integrationProducts.map((product) => (product.id === id ? released(product) : product)),
      );
    const linear = only('actions-connector-linear');
    expect(inputsOf(linear)).toEqual([{ id: 'actions-connector-linear', checked: false }]);
    // The story connects the three of the picture, so without one of them Replay would do nothing.
    expect(linear).not.toContain(STORY);
    const gmail = only('actions-connector-gmail');
    expect(inputsOf(gmail)).toEqual([{ id: 'actions-connector-gmail', checked: true }]);
    expect(gmail).toContain(STORY);
  });

  it('holds a name that is added to the catalogue to the same rule', () => {
    const gmail = catalog.find(({ id }) => id === 'actions-connector-gmail')!;
    const added = { ...gmail, id: 'actions-connector-added', name: 'Added', polishName: undefined };
    const card = (product: CatalogProduct) =>
      cardsOf(served('en', [...integrationProducts, product])).get(added.id)!;
    expect(card(added)).not.toMatch(/connect|<input/i);
    expect(card(added)).toContain(`data-route="coming">${enBadges.coming}<`);
    expect(card(released(added))).toContain('<input');
    expect(card(released(added))).toContain(`data-route="native">${enBadges.native}<`);
  });

  it('connects and moves only what is not merely coming', () => {
    const coming = integrationProducts.filter(({ route }) => route === 'coming');
    expect(coming.map(({ name }) => name)).toEqual(['MCP', 'Things', 'Obsidian']);
    for (const product of coming) {
      expect(canConnect(released(product)), product.name).toBe(false);
      expect(stripProducts, product.name).not.toContain(product);
    }
    expect(shippedCatalogNames(coming, verification)).toEqual([]);
    for (const id of connectedInPicture) {
      const product = catalog.find((entry) => entry.id === id)!;
      expect(canConnect(released(product)), id).toBe(true);
      expect(canConnect({ ...product, notInRelease: 'v0' }), id).toBe(false);
    }
    // The strip moves the names with a mark, whether a release has them or not.
    expect(stripProducts).toEqual(
      integrationProducts.filter(
        ({ group, route, logo }) =>
          ['cards', 'automations'].includes(group) && route !== 'coming' && logo,
      ),
    );
    expect(stripProducts).toHaveLength(15);
  });
});
