import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CatalogName } from '@/components/CatalogName';
import { catalog, catalogClaim, routes } from '@/content/catalog';
import { claims, shippedCatalogNames, type Claim } from '@/content/claims';
import { findRouteFact, routeFacts } from '@/content/facts';
import { llmsText } from '@/lib/crawl';
import { unshippedCatalogNames } from '@/lib/discovery-names';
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
    const { id, name, polishName, aliases = [] } = product;
    for (const term of [name, polishName, ...aliases]) {
      if (!term) continue;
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
  ).toEqual(['Whisper', 'GPT', 'Jira', 'Google Gemini']);
  expect(unshippedCatalogNames('homemaker Slackbotany Jirafa', catalog, () => false)).toEqual([]);
});
