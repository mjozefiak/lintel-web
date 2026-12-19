import type { MetadataRoute } from 'next';
import { shippedCatalogNames } from '@/content/claims';
import { publishedPages } from '@/content/pages';
import { locales } from '@/lib/i18n';
import { languageAlternates, pathFor } from '@/lib/seo';
import { isLive, siteUrl } from '@/lib/site';

type Env = Record<string, string | undefined>;

/** One entry per published page and locale, each listing every locale as an alternate (and `x-default`). */
export function sitemapEntries(site: string): MetadataRoute.Sitemap {
  return publishedPages.flatMap(({ id }) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(id)).map(([lang, path]) => [lang, `${site}${path}`]),
    );
    return locales.map((locale) => ({
      url: `${site}${pathFor(locale, id)}`,
      alternates: { languages },
    }));
  });
}

export function robotsConfig(env: Env): MetadataRoute.Robots {
  return isLive(env)
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: `${siteUrl(env)}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } };
}

// Step 5.1 will publish this manifest for live exports.
export function llmsText(site: string): string {
  const names = shippedCatalogNames();
  const lines = [
    '# Lintel',
    '',
    '> Lintel is a macOS app for meeting notes. The site is available in English and Polish.',
  ];
  if (names.length)
    lines.push('', '## Supported products', '', ...names.map((name) => `- ${name}`));
  for (const locale of locales) {
    lines.push('', locale === 'en' ? '## English' : '## Polski', '');
    for (const page of publishedPages) {
      lines.push(`- [${page.label[locale]}](${site}${pathFor(locale, page.id)})`);
    }
  }
  return `${lines.join('\n')}\n`;
}
