import { globSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CatalogItem } from '@/components/ui/CatalogItem';
import { Logo, LogoSprite } from '@/components/ui/Logo';
import { catalog, routes } from '@/content/catalog';
import { catalogBadges as en } from '@/content/en';
import { catalogBadges as pl } from '@/content/pl';
import { contrast } from '@/lib/contrast';
import { FILE_MARKS, generate, MARKS, OUTPUT, STYLES, withPalette } from '../../scripts/logos.mjs';
import { exportCopyIssues } from '../support/site-copy';

const css = readFileSync(STYLES, 'utf8');
const catalogCss = readFileSync(new URL('../../styles/catalog.css', import.meta.url), 'utf8');
const baseCss = readFileSync(new URL('../../styles/base.css', import.meta.url), 'utf8');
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
      if (FILE_MARKS.includes(logo[0])) {
        expect(svg, logo[0]).toMatch(/^<img [^>]*alt="" [^>]*loading="lazy"/);
        expect(ids, logo[0]).not.toContain(`lg-${logo[0]}`);
        continue;
      }
      const ref = /href="#([^"]+)"/.exec(svg)?.[1];
      expect(ids, logo[0]).toContain(ref);
    }
  });

  it('matches the generated sprite and paint declarations (run pnpm logos)', () => {
    const { sprite, palette } = generate();
    expect(readFileSync(OUTPUT, 'utf8')).toBe(sprite);
    expect(css).toBe(withPalette(css, palette));
  });

  // An <img> does not see the page's `light-dark`, its ids or its scripts: the file must stand alone.
  it('keeps the largest colour marks in files that match their sources', () => {
    const { marks, entries } = generate();
    expect(Object.keys(marks).toSorted()).toEqual([...FILE_MARKS]);
    for (const [slug, svg] of Object.entries(marks)) {
      expect(readFileSync(new URL(`${slug}.svg`, MARKS), 'utf8'), slug).toBe(svg);
      expect(svg, slug).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svg, slug).not.toMatch(/<script|<style|\son\w+=|currentColor|href="(?!#)/i);
      expect((entries as Record<string, unknown>)[slug], slug).toMatchObject({
        brand: null,
        file: true,
      });
      expect(renderToStaticMarkup(h(Logo, { slug, title: 'Name' })), slug).toContain('alt="Name"');
      expect(renderToStaticMarkup(h(Logo, { slug, variant: 'mono' })), slug).toContain('<use');
    }
  });

  // A mark is an <svg> or, for the largest ones, an <img>: a rule for `svg` would miss the second kind.
  it('is styled by its class, never by its element', () => {
    for (const file of globSync('styles/*.css'))
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/\.catalog-item[^{,]*> svg/);
  });

  it('includes only used symbols with unique ids and valid local references', () => {
    const logos = [
      { slug: 'gmail' },
      { slug: 'google-drive' },
      { slug: 'google-meet' },
      { slug: 'google-meet', variant: 'mono' as const },
      { slug: 'google-drive' },
      { slug: 'microsoft-teams' },
    ];
    const html = renderToStaticMarkup(h(LogoSprite, { logos }));
    const ids = assetIds(html);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...html.matchAll(/<symbol id="([^"]+)"/g)].map(([, id]) => id)).toEqual([
      'lg-gmail--brand',
      'lg-google-drive--brand',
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

  it('keeps monochrome and brand marks at 3:1 on the page and card, in light and dark', () => {
    const tokenRule = (theme: 'dark' | 'light') =>
      theme === 'dark' ? tokens.split('}')[0]! : tokens.split(":root[data-theme='light']")[1]!;
    const paints = new Map(
      [...css.matchAll(/--(logo-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        name!,
        value!.trim(),
      ]),
    );
    const rules = new Map(
      [...css.matchAll(/\.catalog-logo--brand\.logo-([\w-]+)\s*\{\s*color:\s*([^;]+);\s*\}/g)].map(
        ([, slug, color]) => [slug!, color!.trim()],
      ),
    );
    // Claude's official brand hex is #D97757 (color/claude.svg, Simple Icons 16.40.0 `claude`), 2.82:1
    // on the light page, below 3:1. ADR 0009 (L0 decision 2026-12-20) keeps that hex and shows the mono
    // mark in the light text colour instead of a tint.
    expect(paints.get('logo-claude')).toBe('#d97757');
    expect(rules.get('claude')).toBe('light-dark(var(--text-primary), var(--logo-claude))');
    expect(
      contrast(paints.get('logo-claude')!, property(tokenRule('light'), 'surface-page')),
    ).toBeLessThan(3);

    const resolve = (value: string, theme: 'dark' | 'light'): string => {
      const branches = /^light-dark\((.+), (.+)\)$/.exec(value);
      if (branches) return resolve((theme === 'light' ? branches[1] : branches[2])!, theme);
      const reference = /^var\(--([\w-]+)\)$/.exec(value);
      if (!reference) return value;
      const name = reference[1]!;
      const paint = paints.get(name);
      return paint ? resolve(paint, theme) : property(tokenRule(theme), name);
    };

    const marks = new Map<string, string>([['fg', 'var(--logo-fg)'], ...rules]);
    expect(marks.has('claude')).toBe(true);
    for (const theme of ['dark', 'light'] as const) {
      for (const [brand, color] of marks) {
        const paint = resolve(color, theme);
        for (const surface of ['surface-page', 'surface-card']) {
          expect(
            contrast(paint, property(tokenRule(theme), surface)),
            `${brand} / ${surface} / ${theme}`,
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
      // No name is reached through an endpoint since 2026-12-23, so one stands in for that badge.
      const viaEndpoint = { ...catalog[0]!, route: 'endpoint' as const };
      for (const product of [...catalog, viaEndpoint]) {
        // The five routes, as each entry will show once a release has it.
        const { notInRelease, ...released } = product;
        const html = renderToStaticMarkup(h(CatalogItem, { product: released, locale }));
        const name = locale === 'pl' ? (product.polishName ?? product.name) : product.name;
        // The badge right after the name, with no element between: what the name audit reads.
        const badge = (route: typeof product.route) =>
          `${name}<span class="catalog-badge" data-route="${route}">${labels[route]}</span>`;
        expect(html).toContain(badge(product.route));
        // Until then it says "coming", whatever its route is.
        if (notInRelease)
          expect(renderToStaticMarkup(h(CatalogItem, { product, locale }))).toContain(
            badge('coming'),
          );
        expect(html).not.toMatch(/\sstyle\s*=/i);
        if (!product.logo) expect(html).not.toContain('<svg');
        badges.add(product.route);
      }
      expect(badges).toEqual(new Set(routes));
    }
  });

  it('lets a v7 page name every product that it shows as a CatalogItem (B1, R26)', () => {
    const audit = exportCopyIssues();
    for (const [file, locale] of [
      ['en/models/index.html', 'en'],
      ['pl/modele/index.html', 'pl'],
    ] as const)
      for (const product of catalog) {
        const name = locale === 'pl' ? (product.polishName ?? product.name) : product.name;
        const item = renderToStaticMarkup(h(CatalogItem, { product, locale }));
        // The badge covers the name elsewhere on the same page too.
        expect(audit(`<body><ul><li>${item}</li></ul><p>${name}</p></body>`, file, locale)).toEqual(
          [],
        );
      }
  });

  it('uses badge tokens with at least 4.5:1 contrast on the page and card in each theme', () => {
    // The badge and the "Coming soon" sign share one rule in base.css; "coming" has its own colour.
    const sign = /\.soon,\n\.catalog-item \.catalog-badge \{[^}]*\}/.exec(baseCss)![0];
    const badgeText = [...(sign + catalogCss).matchAll(/color: var\(--([\w-]+)\)/g)].map(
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
