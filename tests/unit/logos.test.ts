import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CatalogItem } from '@/components/ui/CatalogItem';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { catalog, routes } from '@/content/catalog';
import { catalogBadges as en } from '@/content/en';
import { catalogBadges as pl } from '@/content/pl';
import { contrast } from '@/lib/contrast';
import { generate, OUTPUT, STYLES, withPalette } from '../../scripts/logos.mjs';

const css = readFileSync(STYLES, 'utf8');
const catalogCss = readFileSync(new URL('../../styles/catalog.css', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('../../styles/tokens.css', import.meta.url), 'utf8');
const requested = catalog.flatMap(({ logo }) => (logo ? [{ slug: logo[0] }] : []));

function property(rule: string, name: string) {
  const value = new RegExp(`(?:^|\\s)--${name}: ([^;]+);`).exec(rule)?.[1];
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}

function assetIds(html: string) {
  return [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
}

describe('logo sprite', () => {
  it('has a source and renders a symbol for every logo assigned by the catalogue', () => {
    const { entries } = generate();
    const ids = assetIds(renderToStaticMarkup(h(LogoSprite, { logos: requested })));
    const unassigned = requested.filter(({ slug }) => !Object.hasOwn(entries, slug));
    expect(unassigned).toEqual([]);

    for (const { logo } of catalog) {
      if (!logo) continue;
      const svg = renderToStaticMarkup(h(Logo, { slug: logo[0], className: logo[1] }));
      const ref = /href="#([^"]+)"/.exec(svg)?.[1];
      expect(ids, logo[0]).toContain(ref);
    }
  });

  it('matches the generated sprite and paint declarations (run pnpm logos)', () => {
    const { sprite, palette } = generate();
    expect(readFileSync(OUTPUT, 'utf8')).toBe(sprite);
    expect(css).toBe(withPalette(css, palette));
  });

  it('includes only used symbols with unique ids and valid local references', () => {
    const logos = [
      { slug: 'microsoft-outlook' },
      { slug: 'microsoft-teams' },
      { slug: 'google-meet' },
      { slug: 'google-meet', variant: 'mono' as const },
      { slug: 'microsoft-teams' },
    ];
    const html = renderToStaticMarkup(h(LogoSprite, { logos }));
    const ids = assetIds(html);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...html.matchAll(/<symbol id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'lg-microsoft-outlook--brand',
      'lg-microsoft-teams--brand',
      'lg-google-meet--brand',
      'lg-google-meet',
    ]);
    for (const [, ref] of html.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) {
      expect(ids).toContain(ref);
    }
  });

  it('contains no inline styles or hard-coded brand paints', () => {
    const { sprite } = generate();
    const html = renderToStaticMarkup(h(LogoSprite, { logos: requested }));
    expect(html).not.toMatch(/\sstyle\s*=/i);
    expect(sprite).not.toMatch(/(?:fill|stroke|stop-color)=\\"(?:#|white)/i);
    expect(tokens).not.toMatch(/--logo-/);
    for (const [paint] of css.matchAll(/#[\da-f]{6}\b/gi)) {
      // v7 uses white independently as a site surface, as well as a logo-chip paint.
      if (paint.toLowerCase() !== '#ffffff')
        expect(tokens.toLowerCase()).not.toContain(paint.toLowerCase());
    }
  });

  it('names standalone marks, hides decorative marks, and retains text for a missing mark', () => {
    const named = renderToStaticMarkup(h(Logo, { slug: 'apple', title: 'Kalendarz Apple' }));
    expect(named).toContain('role="img" aria-label="Kalendarz Apple"');
    const decorative = renderToStaticMarkup(h(Logo, { slug: 'apple' }));
    expect(decorative).toContain('aria-hidden="true"');
    expect(renderToStaticMarkup(h(Logo, { slug: 'mlx', title: 'MLX' }))).toBe('<span>MLX</span>');
    expect(renderToStaticMarkup(h(Logo, { slug: 'groq', variant: 'mono' }))).toBe('');
  });

  it('keeps monochrome brand and themed marks at 3:1 on the page and card, in light and dark', () => {
    const variants = new Set([
      'fg',
      ...[
        ...css.matchAll(/\.catalog-logo--brand\.logo-[\w-]+\s*\{\s*color: var\(--logo-([\w-]+)\)/g),
      ].map(([, name]) => name!),
    ]);
    expect(variants).toContain('claude');
    for (const [index, rule] of [
      tokens.split('}')[0]!,
      tokens.split(":root[data-theme='light']")[1]!,
    ].entries()) {
      for (const brand of variants) {
        const color = property(css, `logo-${brand}`);
        const themed = /^light-dark\((#[\da-f]+), (#[\da-f]+)\)$/i.exec(color);
        const paint = themed ? themed[index === 0 ? 2 : 1]! : color;
        for (const surface of ['surface-page', 'surface-card']) {
          expect(
            contrast(paint, property(rule, surface)),
            `${brand} / ${surface}`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});

describe('v7 catalogue items', () => {
  it('renders all names and localized, visible badges for each of the five routes', () => {
    for (const [locale, labels] of Object.entries({ en, pl }) as [
      ['en', typeof en],
      ['pl', typeof pl],
    ]) {
      const badges = new Set();
      for (const product of catalog) {
        const html = renderToStaticMarkup(h(CatalogItem, { product, locale }));
        const name = locale === 'pl' ? (product.polishName ?? product.name) : product.name;
        expect(html).toContain(`<span>${name}</span>`);
        expect(html).toContain(`data-route="${product.route}">${labels[product.route]}</span>`);
        expect(html).not.toMatch(/\sstyle\s*=/i);
        if (!product.logo) expect(html).not.toContain('<svg');
        badges.add(product.route);
      }
      expect(badges).toEqual(new Set(routes));
    }
  });

  it('uses badge tokens with at least 4.5:1 contrast on the page and card in each theme', () => {
    const badgeText = [...catalogCss.matchAll(/color: var\(--([\w-]+)\)/g)].map(
      ([, token]) => token,
    );
    expect(badgeText).toEqual(['accent-text', 'text-secondary']);
    for (const rule of [tokens.split('}')[0]!, tokens.split(":root[data-theme='light']")[1]!]) {
      for (const token of badgeText) {
        for (const surface of ['surface-page', 'surface-card']) {
          expect(contrast(property(rule, token!), property(rule, surface))).toBeGreaterThanOrEqual(
            4.5,
          );
        }
      }
    }
  });
});
