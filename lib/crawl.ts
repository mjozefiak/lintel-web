import type { MetadataRoute } from 'next';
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
