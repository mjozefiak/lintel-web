import type { Metadata, Viewport } from 'next';
import { pageById, type PageId } from '@/content/pages';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { robotsFor } from '@/lib/site';
import { THEME_COLORS } from '@/lib/theme';

type Env = Record<string, string | undefined>;

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', pl: 'pl_PL' };

/** The URL of a page in one language. The only function that builds a page URL (ADR 0004). */
export function pathFor(locale: Locale, page: PageId): string {
  const path = pageById(page).path[locale];
  return path === '' ? `/${locale}/` : `/${locale}/${path}/`;
}

/** Reciprocal alternates for one page: every locale, plus `x-default` pointing at English. */
export function languageAlternates(page: PageId): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [l, pathFor(l, page)])),
    'x-default': pathFor('en', page),
  };
}

export const ogImagePath = (locale: Locale) => `/og/${locale}.png`;

/**
 * The theme tags of every page. The page follows the system, so there is one `theme-color` per system
 * theme; `ThemeControl` changes both when the visitor has picked a theme.
 */
export const siteViewport: Viewport = {
  colorScheme: 'dark light',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: THEME_COLORS.dark },
    { media: '(prefers-color-scheme: light)', color: THEME_COLORS.light },
  ],
};

/**
 * Metadata for one page. URLs are paths: `metadataBase` (set in the layout from `SITE_URL`) makes them
 * absolute, so canonical, hreflang, `og:url` and the image all follow the configured origin.
 */
export function pageMetadata(args: {
  locale: Locale;
  page: PageId;
  title: string;
  description: string;
  siteName: string;
  imageAlt: string;
  env: Env;
}): Metadata {
  const { locale, page, title, description, siteName, imageAlt, env } = args;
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
      title,
      description,
      url,
      locale: OG_LOCALE[locale],
      alternateLocale: [OG_LOCALE[otherLocale(locale)]],
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
