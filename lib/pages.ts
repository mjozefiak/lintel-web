// The site's pages, with no imports: `scripts/postbuild.mjs` reads this file directly with Node, which
// resolves neither the `@/` alias nor anything else the rest of `lib/` depends on.

export const locales = ['en', 'pl'] as const;
export type Locale = (typeof locales)[number];

/** The pages of the site, as paths below the locale (`''` is the home page). */
export const pagePaths = ['', 'legal'] as const;
export type PagePath = (typeof pagePaths)[number];

export function pathFor(locale: Locale, page: PagePath): string {
  return page === '' ? `/${locale}/` : `/${locale}/${page}/`;
}

/** The URL path of every page in every locale. */
export const sitePaths: string[] = pagePaths.flatMap((page) =>
  locales.map((locale) => pathFor(locale, page)),
);
