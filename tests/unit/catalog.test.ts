import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CatalogName } from '@/components/CatalogName';
import { catalog, catalogClaim, routes, type CatalogProduct } from '@/content/catalog';
import { claims, shippedCatalogNames, type Claim } from '@/content/claims';
import * as demos from '@/content/demos';
import { en } from '@/content/en';
import { findRouteFact, routeFacts } from '@/content/facts';
import { pl } from '@/content/pl';
import { llmsText } from '@/lib/crawl';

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
    native: { status: 'shipped', verifiedIn: 'v0.1.0-beta.2: recorded managed run' },
  } as const;
  for (const name of ['Gmail', 'Google Calendar']) {
    const native = catalog.find((entry) => entry.name === name)!;
    const product = { ...native, route: 'zapier' } as const;
    expect(findRouteFact(routeFacts, product.id, 'zapier')).toBeDefined();
    expect(catalogClaim({ ...native, route: 'native' }).status).toBe('shipped-at-launch');
    expect(catalogClaim(product, [provider], [])).toMatchObject({ status: 'shipped-at-launch' });
    expect(catalogClaim(product, [provider])).toMatchObject({
      status: 'shipped',
      route: 'zapier',
      verifiedIn: 'v0.1.0-beta.2: recorded managed run',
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
          native: { status: 'shipped' as const, verifiedIn: 'v0.1.0-beta.2: generic endpoint run' },
        }
      : entry,
  );
  const providers = catalog.filter(({ route }) => route === 'endpoint');
  for (const product of providers) {
    const fact = findRouteFact(routeFacts, product.id, 'endpoint')!;
    const verifiedIn = `v0.1.0-beta.2: recorded ${product.name} run`;
    const evidence = [{ ...fact, verifiedIn }];
    expect(catalogClaim(product, catalog, evidence).status, product.name).toBe('shipped-at-launch');
    expect(catalogClaim(product, shippedRoute).status, product.name).toBe('shipped-at-launch');
    expect(
      catalogClaim(product, shippedRoute, [{ ...fact, verifiedIn: 'TODO' }]).status,
      product.name,
    ).toBe('shipped-at-launch');
    const derived = providers.map((entry) => catalogClaim(entry, shippedRoute, evidence));
    expect(shippedCatalogNames(providers, derived), product.name).toEqual([product.name]);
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
    verifiedIn: 'v0.1.0-beta.2: test call',
  };
  expect(shippedCatalogNames([zoom], [proven])).toEqual(['Zoom']);
  expect(shippedCatalogNames([zoom], [catalogClaim(zoom)])).toEqual([]);
  expect(manifest).toContain('https://lintelapp.com/en/');
  expect(manifest).toContain('https://lintelapp.com/pl/');
  for (const { name } of catalog.filter(({ route }) => route === 'coming')) {
    expect(manifest).not.toContain(name);
  }
  expect(manifest).not.toContain('- ChatGPT\n');
});

// Owner decision 2026-11-06 (tests/unit/demos-content.test.ts before PR #26): demos and page copy
// name no AI model or vendor ("local model"), because a model name is a product claim.
//
// Narrowed on 2026-12-18 (L0 decision for PR #26) to: a model or vendor name may appear only when
// it has a catalogue entry and its claim is `shipped`. The later records that keep the names:
//  - docs/specs/2026-12-12-site-redesign.md:1443 and :1448 (owner decisions 1 and 6: v7 is the
//    accepted design, and Q1 and Q2 of 2026-12-15 adopt stage 1 and B1, "every name shows its route")
//  - docs/specs/2026-12-12-site-redesign.md:55 ("Product names: forbidden in copy and demos" becomes
//    "allowed when they come from the catalog"), :159-162 (R6) and :1079 (step 0.7: "Replace the ban
//    on product names with the rule of R6 and move it to `catalog.test.ts`")
//  - docs/decisions/0010-shown-as-available-and-launch-gate.md:7 and :11 (all 49 names, one claim
//    per name) and docs/redesign/STAGES-PROPOSAL.md:410-411 (owner answers Q1 and Q2)
//  - docs/redesign/BRIEF.md:57 ("naming Claude as an option needs a new claim and a scoped
//    exception in that test")
// The explicit "replace the ban" wording is in the spec; the owner's own records are the 49 names
// and B1. R6 also names ten competitors; that registry arrives in step 4.1, so it is not checked here.
const modelGroups = new Set<CatalogProduct['group']>(['mac', 'acc', 'own']);
const modelStems = [
  'Qwen',
  'Parakeet',
  'Whisper',
  'Llama',
  'GPT',
  'Claude',
  'Gemma',
  'Mistral',
  'Phi-?\\d',
  'Silero',
  'Ollama',
  'Anthropic',
  'OpenAI',
];

function unshippedNames(
  text: string,
  products: readonly CatalogProduct[] = catalog,
  list: readonly Claim[] = claims,
): string[] {
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const catalogued = new Map<string, string>();
  for (const { group, route, name } of products) {
    if (modelGroups.has(group) || route === 'coming') catalogued.set(name.toLowerCase(), name);
  }
  for (const [alias, name] of [
    ['Gemini', 'Google Gemini'],
    ['Grok', 'xAI Grok'],
  ] as const) {
    if (catalogued.has(name.toLowerCase())) catalogued.set(alias.toLowerCase(), name);
  }
  const names = [...catalogued.keys()].sort((a, b) => b.length - a.length).map(escape);
  // Match a full catalogue name first, then check model stems inside names such as MacWhisper.
  const wholeNames = names.length
    ? `(?<![\\p{L}\\p{N}])(?:${names.join('|')})(?![\\p{L}\\p{N}])|`
    : '';
  const pattern = new RegExp(`${wholeNames}(?:${modelStems.join('|')})`, 'giu');
  const shipped = new Set(
    products
      .filter(({ id }) =>
        list.some((claim) => claim.catalogId === id && claim.status === 'shipped'),
      )
      .map(({ name }) => name.toLowerCase()),
  );
  return (text.match(pattern) ?? []).filter((name) => {
    const key = name.toLowerCase();
    return !shipped.has(catalogued.get(key)?.toLowerCase() ?? key);
  });
}

function copyStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(copyStrings);
  return [];
}

it('keeps unshipped models, vendors and coming names out of ordinary copy', () => {
  for (const copy of copyStrings([demos, en, pl])) {
    expect(unshippedNames(copy), copy).toEqual([]);
  }
});

it.each([
  ['\nClaude', 'Claude'],
  ['_Claude_', 'Claude'],
  ['MacWhisper', 'Whisper'],
  ['AutoGPT', 'GPT'],
  ['model:\tClaude', 'Claude'],
  ['Lintel works with Obsidian.', 'Obsidian'],
  ['Gemini and Grok', 'Gemini,Grok'],
])('flags unshipped names in %j', (copy, names) => {
  expect(unshippedNames(copy)).toEqual(names.split(','));
});

it('flags model names without a shipped catalogue claim, and keeps the longest catalogue name', () => {
  expect(unshippedNames('Qwen3.6 and Whisper run here, says Anthropic')).toEqual([
    'Qwen',
    'Whisper',
    'Anthropic',
  ]);
  expect(unshippedNames('MLX, Claude and ChatGPT are not shipped')).toEqual([
    'MLX',
    'Claude',
    'ChatGPT',
  ]);
  const claude = catalog.find(({ name }) => name === 'Claude')!;
  const shipped = claims.map((claim) =>
    claim.catalogId === claude.id ? { ...claim, status: 'shipped' as const } : claim,
  );
  expect(unshippedNames('Use claude or Claude Code', catalog, shipped)).toEqual([]);
  expect(unshippedNames('Use Claude with GPT-4o', catalog, shipped)).toEqual(['GPT']);
  expect(unshippedNames('An OpenAI-compatible endpoint')).toEqual(['OpenAI-compatible endpoint']);
  const allShipped = claims.map((claim) => ({ ...claim, status: 'shipped' as const }));
  expect(unshippedNames('An OpenAI-compatible endpoint', catalog, allShipped)).toEqual([]);
  // A name outside the catalogue never passes, whatever the claims say.
  expect(unshippedNames('OpenAI and Qwen', catalog, allShipped)).toEqual(['OpenAI', 'Qwen']);
});
