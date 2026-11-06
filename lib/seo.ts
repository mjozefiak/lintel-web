import type { Metadata } from 'next';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { robotsFor } from '@/lib/site';

type Env = Record<string, string | undefined>;

/** The pages of the site, as paths below the locale (`''` is the home page). */
export const pagePaths = ['', 'legal'] as const;
export type PagePath = (typeof pagePaths)[number];

const OG_LOCALE: Record<Locale, string> = { en: 'en_US', pl: 'pl_PL' };

export function pathFor(locale: Locale, page: PagePath): string {
  return page === '' ? `/${locale}/` : `/${locale}/${page}/`;
}

/** Reciprocal alternates for one page: every locale, plus `x-default` pointing at English. */
export function languageAlternates(page: PagePath): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [l, pathFor(l, page)])),
    'x-default': pathFor('en', page),
  };
}

export const ogImagePath = (locale: Locale) => `/og/${locale}.png`;

export const THEME_COLORS = { dark: '#161310' } as const;

/**
 * Metadata for one page. URLs are paths: `metadataBase` (set in the layout from `SITE_URL`) makes them
 * absolute, so canonical, hreflang, `og:url` and the image all follow the configured origin.
 */
export function pageMetadata(args: {
  locale: Locale;
  page: PagePath;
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
