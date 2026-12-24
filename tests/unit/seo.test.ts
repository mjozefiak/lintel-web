import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en } from '@/content/en';
import { pageCopy, type FeatureCopy } from '@/content/copy';
import { pages, pagesOf, type PageId } from '@/content/pages';
import { pl } from '@/content/pl';
import { locales } from '@/lib/i18n';
import { languageAlternates, ogImagePath, pageMetadata, pathFor } from '@/lib/seo';
import { publicPages } from '../support/public-pages';

function meta(locale: (typeof locales)[number], page: PageId, env = {}, design?: 'v7' | 'legacy') {
  return pageMetadata({
    locale,
    page,
    title: en.meta.title,
    description: en.meta.description,
    siteName: 'Lintel',
    heading: 'heading',
    imageAlt: 'alt',
    env,
    design,
  });
}

describe('public URLs', () => {
  it('are exactly the pinned ones, as paths, canonicals, og:url and alternates', () => {
    const idsOf = (design?: string) =>
      pagesOf(design)
        .filter((p) => p.published)
        .map((p) => p.id);
    expect(idsOf('v7')).toEqual(publicPages(true).map((p) => p.page));
    expect(idsOf()).toEqual(publicPages(false).map((p) => p.page));
    for (const { page, en, pl } of publicPages(true))
      for (const [locale, url] of [
        ['en', en],
        ['pl', pl],
      ] as const) {
        expect(pathFor(locale, page)).toBe(url);
        const m = meta(locale, page);
        expect(m.alternates).toEqual({
          canonical: url,
          languages: { en, pl, 'x-default': en },
        });
        expect((m.openGraph as { url?: string }).url).toBe(url);
      }
  });
});

describe('page metadata', () => {
  it('has a self-referencing canonical on every page and locale', () => {
    for (const { id: page } of pages)
      for (const locale of locales)
        expect(meta(locale, page).alternates?.canonical, `${locale}/${page}`).toBe(
          pathFor(locale, page),
        );
  });

  it('lists the same reciprocal hreflang set on every locale of a page, with x-default on English', () => {
    for (const { id: page } of pages) {
      const sets = locales.map((l) => meta(l, page).alternates?.languages);
      for (const set of sets) expect(set).toEqual(languageAlternates(page));
      const languages = languageAlternates(page);
      expect(Object.keys(languages).sort()).toEqual(['en', 'pl', 'x-default']);
      expect(languages['x-default']).toBe(languages.en);
      // reciprocity: each locale's canonical is the alternate that locale declares for itself
      for (const locale of locales) expect(languages[locale]).toBe(pathFor(locale, page));
    }
  });

  it('is noindex unless SITE_LIVE=1', () => {
    expect(meta('en', 'home').robots).toEqual({ index: false, follow: false });
    expect(meta('en', 'home', { SITE_LIVE: '1' }).robots).toEqual({ index: true, follow: true });
  });

  it('describes Open Graph and Twitter cards per locale with the committed image', () => {
    for (const locale of locales) {
      // The look is named, because CI runs these tests with the design flag on.
      const m = meta(locale, 'home', {}, 'legacy');
      const og = m.openGraph as { locale?: string; alternateLocale?: string[]; images?: unknown[] };
      expect(og.locale).toBe(locale === 'en' ? 'en_US' : 'pl_PL');
      expect(og.alternateLocale).toEqual([locale === 'en' ? 'pl_PL' : 'en_US']);
      expect(og.images).toEqual([
        { url: `/og/${locale}.png`, width: 1200, height: 630, alt: 'alt' },
      ]);
      expect((m.twitter as { card?: string }).card).toBe('summary_large_image');
      expect(existsSync(new URL(`../../public/og/${locale}.png`, import.meta.url))).toBe(true);
    }
  });

  it('names the picture of the page and its heading in v7, and the one per locale before it', () => {
    expect(ogImagePath('pl', 'vs-granola', 'v7')).toBe('/og/v7/vs-granola-pl.png');
    expect(ogImagePath('pl', 'vs-granola', 'legacy')).toBe('/og/pl.png');
    const m = pageMetadata({
      locale: 'pl',
      page: 'dictation',
      title: 'Tytuł strony',
      description: 'Opis',
      siteName: 'Lintel',
      heading: 'Dyktowanie',
      imageAlt: 'alt',
      env: {},
      design: 'v7',
    });
    expect((m.openGraph as { images?: unknown[] }).images).toEqual([
      { url: '/og/v7/dictation-pl.png', width: 1200, height: 630, alt: 'Dyktowanie' },
    ]);
  });
});

describe('the title and text of a shared link', () => {
  const shared = (og?: { title?: string; description?: string }) => {
    const m = pageMetadata({
      locale: 'en',
      page: 'dictation',
      title: 'Page title',
      description: 'Page description',
      og,
      siteName: 'Lintel',
      heading: 'heading',
      imageAlt: 'alt',
      env: {},
    });
    expect([m.title, m.description]).toEqual(['Page title', 'Page description']);
    const pick = (card: unknown) => {
      const { title, description } = card as { title: string; description: string };
      return [title, description];
    };
    expect(pick(m.twitter)).toEqual(pick(m.openGraph));
    return pick(m.openGraph);
  };

  it('are those of the page, unless the page has its own', () => {
    expect(shared()).toEqual(['Page title', 'Page description']);
    expect(shared({ title: 'Shared' })).toEqual(['Shared', 'Page description']);
    expect(shared({ description: 'Shared text' })).toEqual(['Page title', 'Shared text']);
    expect(shared({ title: 'A', description: 'B' })).toEqual(['A', 'B']);
  });
});

describe('titles and descriptions of the v7 pages', () => {
  const metas = locales.flatMap((locale) =>
    Object.entries(pageCopy[locale]).flatMap(([id, copy]) =>
      'meta' in copy ? [{ where: `${locale}/${id}`, ...(copy as FeatureCopy).meta }] : [],
    ),
  );

  it('fit a search result and are unique on the site', () => {
    expect(metas.map(({ where }) => where)).toContain('pl/dictation');
    for (const { where, title, description } of metas) {
      expect(title.length, where).toBeLessThanOrEqual(60);
      expect(description.length, where).toBeLessThanOrEqual(160);
    }
    // Not the old home: the v7 home replaces it and keeps its approved title.
    const old = [en, pl].flatMap((m) => [
      { title: m.discovery.legalTitle, description: m.legal.description },
    ]);
    for (const field of ['title', 'description'] as const) {
      const all = [...metas, ...old].map((meta) => meta[field]);
      expect(new Set(all).size, field).toBe(all.length);
    }
  });
});
