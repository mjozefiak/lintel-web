import type { MetadataRoute } from 'next';
import type { EvidenceContext } from '@/content/evidence';
import { shippedCatalogNames } from '@/content/claims';
import { publishedPages } from '@/content/pages';
import { getMessages, locales } from '@/lib/i18n';
import { pendingKey } from '@/lib/soon';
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
export function llmsText(site: string, verification?: EvidenceContext): string {
  const names = shippedCatalogNames(undefined, verification);
  const { nav, discovery } = getMessages('en');
  const lines = [`# ${nav.brand}`, '', `> ${discovery.summary}`];
  if (names.length)
    lines.push('', `## ${discovery.supportedProducts}`, '', ...names.map((name) => `- ${name}`));
  for (const locale of locales) {
    lines.push('', `## ${getMessages(locale).discovery.language}`, '');
    // A page whose feature no release has is left out: the manifest says what Lintel does.
    for (const page of publishedPages.filter(({ id }) => !pendingKey(`pages.${id}.title`).length)) {
      lines.push(`- [${page.label[locale]}](${site}${pathFor(locale, page.id)})`);
    }
  }
  return `${lines.join('\n')}\n`;
}
