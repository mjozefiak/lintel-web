import type { MetadataRoute } from 'next';
import { sitemapEntries } from '@/lib/crawl';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-static';

// `scripts/postbuild.mjs` deletes the generated file unless SITE_LIVE=1 (a preview has no sitemap).
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(siteUrl(process.env));
}
