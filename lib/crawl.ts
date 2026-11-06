import type { MetadataRoute } from 'next';
import { locales } from '@/lib/i18n';
import { pagePaths, pathFor } from '@/lib/seo';
import { isLive, siteUrl } from '@/lib/site';

type Env = Record<string, string | undefined>;

/** One entry per page and locale, each listing every locale as an alternate (and `x-default`). */
export function sitemapEntries(site: string): MetadataRoute.Sitemap {
  return pagePaths.flatMap((page) =>
    locales.map((locale) => ({
      url: `${site}${pathFor(locale, page)}`,
      alternates: {
        languages: {
          ...Object.fromEntries(locales.map((l) => [l, `${site}${pathFor(l, page)}`])),
          'x-default': `${site}${pathFor('en', page)}`,
        },
      },
    })),
  );
}

export function robotsConfig(env: Env): MetadataRoute.Robots {
  return isLive(env)
    ? { rules: { userAgent: '*', allow: '/' }, sitemap: `${siteUrl(env)}/sitemap.xml` }
    : { rules: { userAgent: '*', disallow: '/' } };
}
