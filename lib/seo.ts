import type { Metadata, Viewport } from 'next';
import { type Design } from '@/lib/design';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { pathFor, type PageId } from '@/content/pages';
import { robotsFor } from '@/lib/site';

type Env = Record<string, string | undefined>;

// `pathFor` is defined once, in the page registry, so plain Node can read it too (ADR 0004); the
// rest of the site imports it from here.
export { pathFor };

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', pl: 'pl_PL' };

/** Reciprocal alternates for one page: every locale, plus `x-default` pointing at English. */
export function languageAlternates(page: PageId): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [l, pathFor(l, page)])),
    'x-default': pathFor('en', page),
  };
}

export const ogImagePath = (locale: Locale) => `/og/${locale}.png`;

/**
 * What the page says about its colour schemes (`color-scheme` meta). The v7 page follows the system, so
 * it offers both; the legacy page is dark only. The `theme-color` tags are not here: see
 * `components/shell/ThemeColorTags.tsx`.
 */
export const siteViewport: Viewport = {
  colorScheme: 'dark light',
};

export const legacyViewport: Viewport = {
  colorScheme: 'dark',
};

/** The viewport of the pages that have a layout of their own for the locale (see `lib/design.ts`). */
export const viewportFor = (design: Design): Viewport =>
  design === 'v7' ? siteViewport : legacyViewport;

/**
 * Metadata for one page. URLs are paths: `metadataBase` (set in the layout from `SITE_URL`) makes them
 * absolute, so canonical, hreflang, `og:url` and the image all follow the configured origin. `og` is for a
 * page that says something else when it is shared; each missing part falls back to the page's own.
 */
export function pageMetadata(args: {
  locale: Locale;
  page: PageId;
  title: string;
  description: string;
  og?: { title?: string; description?: string };
  siteName: string;
  imageAlt: string;
  env: Env;
}): Metadata {
  const { locale, page, title, description, og, siteName, imageAlt, env } = args;
  const shared = { title: og?.title ?? title, description: og?.description ?? description };
  const url = pathFor(locale, page);
  const image = { url: ogImagePath(locale), width: 1200, height: 630, alt: imageAlt };
  return {
    title,
    description,
    robots: robotsFor(env),
    alternates: { canonical: url, languages: languageAlternates(page) },
    openGraph: {
      type: 'website',
      siteName,
      ...shared,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: [OG_LOCALE[otherLocale(locale)]],
      images: [image],
    },
    twitter: { card: 'summary_large_image', ...shared, images: [image] },
  };
}
