import { describe, expect, it } from 'vitest';
import { publishedPages } from '@/content/pages';
import { robotsConfig, sitemapEntries } from '@/lib/crawl';
import { isV7 } from '@/lib/design';
import { locales } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

const site = 'https://lintelapp.com';

describe('sitemap', () => {
  const entries = sitemapEntries(site);

  it('lists exactly the pinned public URLs with their alternates', () => {
    const home = { en: `${site}/en/`, pl: `${site}/pl/`, 'x-default': `${site}/en/` };
    const dictation = {
      en: `${site}/en/dictation/`,
      pl: `${site}/pl/dyktowanie/`,
      'x-default': `${site}/en/dictation/`,
    };
    const legal = {
      en: `${site}/en/legal/`,
      pl: `${site}/pl/informacje-prawne/`,
      'x-default': `${site}/en/legal/`,
    };
    expect(entries).toEqual([
      { url: home.en, alternates: { languages: home } },
      { url: home.pl, alternates: { languages: home } },
      // only in a v7 build (D1)
      ...(isV7
        ? [
            { url: dictation.en, alternates: { languages: dictation } },
            { url: dictation.pl, alternates: { languages: dictation } },
          ]
        : []),
      { url: legal.en, alternates: { languages: legal } },
      { url: legal.pl, alternates: { languages: legal } },
    ]);
  });

  it('has one entry per published page and locale, with unique absolute URLs', () => {
    expect(entries).toHaveLength(publishedPages.length * locales.length);
    expect(new Set(entries.map((e) => e.url)).size).toBe(entries.length);
    for (const entry of entries) expect(entry.url.startsWith(`${site}/`)).toBe(true);
  });

  it('lists every locale and x-default as alternates, reciprocally', () => {
    for (const entry of entries) {
      const languages = entry.alternates?.languages as Record<string, string>;
      expect(Object.keys(languages).sort()).toEqual(['en', 'pl', 'x-default']);
      // every URL an entry names as an alternate is itself an entry that names the same set
      for (const url of Object.values(languages)) {
        const other = entries.find((e) => e.url === url);
        expect(other, url).toBeDefined();
        expect(other?.alternates?.languages).toEqual(languages);
      }
    }
    for (const locale of locales)
      expect(entries.some((e) => e.url === `${site}${pathFor(locale, 'legal')}`)).toBe(true);
  });
});

describe('robots', () => {
  it('disallows everything unless SITE_LIVE=1, and then points at the sitemap', () => {
    expect(robotsConfig({})).toEqual({ rules: { userAgent: '*', disallow: '/' } });
    expect(robotsConfig({ SITE_LIVE: '1' })).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${site}/sitemap.xml`,
    });
  });
});
