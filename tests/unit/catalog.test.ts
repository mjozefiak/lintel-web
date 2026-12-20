import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CatalogName } from '@/components/CatalogName';
import { catalog, catalogClaim, catalogDiscoveryNames, routes } from '@/content/catalog';
import { claims, shippedCatalogNames, type Claim } from '@/content/claims';
import * as demos from '@/content/demos';
import { en } from '@/content/en';
import { findRouteFact, routeFacts } from '@/content/facts';
import { pl } from '@/content/pl';
import { llmsText } from '@/lib/crawl';
import { unshippedCatalogNames } from '@/lib/discovery-names';
import { copy } from '../support/discovery-copy';
import { exportCopyIssues, visibleNameMatcher } from '../support/site-copy';
import { testProof, verification } from './evidence-fixture';

it('gives each launch-scope name one catalogue claim, route and native stage', () => {
  const scope = readFileSync('docs/redesign/APP-LAUNCH-SCOPE.md', 'utf8')
    .split('## 4. AI models')[1]!
    .split('## 8. Product claims')[0]!;
  const names = [...scope.matchAll(/^### (?!6\.[12] )(.+)$/gm)].map(([, name]) => name);
  expect(names).toHaveLength(49);
  expect(catalog.map(({ name }) => name).sort()).toEqual(names.sort());
  expect(new Set(catalog.map(({ id }) => id)).size).toBe(49);
  expect(claims.filter(({ catalogId }) => catalogId).map(({ id }) => id)).toEqual(
    catalog.map(({ id }) => id),
  );
  for (const product of catalog) {
    expect(routes, product.name).toContain(product.route);
    expect([1, 2, 3], product.name).toContain(product.stage);
    expect(claims.find(({ id }) => id === product.id)?.scope).toBe(product.name);
  }
});

it('matches the approved name, claim id, route and native stage of all 49 catalogue entries', () => {
  const spec = readFileSync('docs/specs/2026-12-12-site-redesign.md', 'utf8');
  const section = spec.split('### Catalog: 49 names, 49 claims\n')[1]!.split('\n###')[0]!;
  const approved = [
    ...section.matchAll(/^\| ([^|]+)\| `([\w-]+)`\s*\| ([123])\s*\| `(\w+)`/gm),
  ].map(([, name, id, stage, route]) => ({ name: name!.trim(), id, stage: Number(stage), route }));
  expect(approved).toHaveLength(49);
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
    const native = catalog.find((entry) => entry.name === name)!;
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
  const shippedRoute = catalog.map((entry) =>
    entry.id === 'writer-endpoint'
      ? {
          ...entry,
          native: { status: 'shipped' as const, verifiedIn: testProof },
        }
      : entry,
  );
  const providers = catalog.filter(({ route }) => route === 'endpoint');
  for (const product of providers) {
    const fact = findRouteFact(routeFacts, product.id, 'endpoint')!;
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
    'Google Gemini (unregistered form: geminiemu)',
  ]);
  expect(unshippedCatalogNames('Qwen3.6 and GPT4', catalog, () => false)).toEqual(['Qwen', 'GPT']);
  expect(
    unshippedCatalogNames('GitHub Releases hosts the installer.', catalog, () => false),
  ).toEqual([]);
  expect(unshippedCatalogNames('Connect GitHub.', catalog, () => false)).toEqual(['GitHub']);
});

// One compact row per Polish case of every catalogue name that has a Polish name.
const polishCases: readonly (readonly [string, ...string[]])[] = [
  [
    'Google Calendar',
    'Kalendarz Google',
    'Kalendarza Google',
    'Kalendarzowi Google',
    'Kalendarzem Google',
    'Kalendarzu Google',
  ],
  [
    'Apple Calendar',
    'Kalendarz Apple',
    'Kalendarza Apple',
    'Kalendarzowi Apple',
    'Kalendarzem Apple',
    'Kalendarzu Apple',
  ],
  ['Apple Mail', 'Poczta Apple', 'Poczty Apple', 'Poczcie Apple', 'Pocztę Apple', 'Pocztą Apple'],
  [
    'Google Drive and Docs',
    'Dysk i Dokumenty Google',
    'Dysk Google',
    'Dysku Google',
    'Dyskowi Google',
    'Dyskiem Google',
    'Dokumenty Google',
    'Dokumentów Google',
    'Dokumentom Google',
    'Dokumentami Google',
    'Dokumentach Google',
  ],
  [
    'Apple Reminders',
    'Przypomnienia Apple',
    'Przypomnień Apple',
    'Przypomnieniom Apple',
    'Przypomnieniami Apple',
    'Przypomnieniach Apple',
  ],
  [
    'Teams chat',
    'Czat w Teams',
    'Czatu w Teams',
    'Czatowi w Teams',
    'Czatem w Teams',
    'Czacie w Teams',
  ],
  [
    'Webhooks',
    'Webhooki',
    'Webhook',
    'Webhooka',
    'Webhookowi',
    'Webhookiem',
    'Webhooku',
    'Webhooków',
    'Webhookom',
    'Webhookami',
    'Webhookach',
  ],
  [
    'OpenAI-compatible endpoint',
    'Endpoint zgodny z OpenAI',
    'Endpointu zgodnego z OpenAI',
    'Endpointowi zgodnemu z OpenAI',
    'Endpointem zgodnym z OpenAI',
    'Endpoincie zgodnym z OpenAI',
  ],
];
const inflectionRows: readonly (readonly [string, string])[] = [
  ...polishCases.flatMap(([issue, ...texts]) => texts.map((text) => [text, issue] as const)),
  ['do Przypomnień Apple', 'Apple Reminders'],
  ['w Przypomnieniach Apple', 'Apple Reminders'],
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
  expect(match('Works with OpenCode, Gmail and Obsidian.')).toEqual([
    'OpenCode',
    'Gmail',
    'Obsidian',
  ]);
  expect(match('Runs Qwen and Claude.')).toEqual(expect.arrayContaining(['Qwen', 'Claude']));
  expect(match('macwhisper and autogpt use Phi-3').sort()).toEqual(['GPT', 'MacWhisper', 'Phi']);
  expect(unshippedCatalogNames('Zoom, Slack', catalog, () => false)).toEqual(['Zoom', 'Slack']);
});
