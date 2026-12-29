// The site's locales, with the pages: one registry, with no imports, so `scripts/postbuild.mjs`
// can read it with plain Node, which resolves neither the `@/` alias nor TS config.

export const locales = ['en', 'pl'] as const;
export type Locale = (typeof locales)[number];

export type TemplateId =
  | 'home'
  | 'feature'
  | 'models'
  | 'integrations'
  | 'download'
  | 'changelog'
  | 'vs-hub'
  | 'vs'
  | 'alternatives'
  | 'best'
  | 'docs'
  | 'faq'
  | 'privacy'
  | 'legal'
  | 'about';

export type Page = {
  id: string;
  template: TemplateId;
  /** Below the locale, without slashes at the ends; `''` is the home page. `pathFor` builds the URL. */
  path: { en: string; pl: string };
  label: { en: string; pl: string };
  published: boolean;
  /** Also in a build with the legacy look, so on production today. The other pages are v7 only. */
  legacy?: true;
};

/**
 * Every page of the site (spec step 0.6, ADR 0004). A page is named by its id, never by its path.
 * Ids, labels and paths match `docs/redesign/prototypes/v7/tools/sitemap-table.md` (checked by a test).
 * `published` turns true in the step that adds the page's route files; until then nothing links to it.
 * A build with the legacy look publishes only the pages marked `legacy` (D1): see `pagesOf`.
 * No runtime imports and erasable types only, so Node scripts can import this file as it is.
 */
const registry = [
  {
    id: 'home',
    template: 'home',
    path: { en: '', pl: '' },
    label: { en: 'Home', pl: 'Strona główna' },
    published: true,
    legacy: true,
  },
  {
    id: 'meeting-actions',
    template: 'feature',
    path: { en: 'meeting-actions', pl: 'akcje-po-spotkaniu' },
    label: { en: 'Meeting actions', pl: 'Akcje po spotkaniu' },
    published: true,
  },
  {
    id: 'meeting-notes',
    template: 'feature',
    path: { en: 'meeting-notes', pl: 'notatki-ze-spotkan' },
    label: { en: 'Meeting notes', pl: 'Notatki ze spotkań' },
    published: true,
  },
  {
    id: 'dictation',
    template: 'feature',
    path: { en: 'dictation', pl: 'dyktowanie' },
    label: { en: 'Dictation', pl: 'Dyktowanie' },
    published: true,
  },
  {
    id: 'launcher',
    template: 'feature',
    path: { en: 'launcher', pl: 'launcher' },
    label: { en: 'Launcher', pl: 'Launcher' },
    published: true,
  },
  {
    id: 'models',
    template: 'models',
    path: { en: 'models', pl: 'modele' },
    label: { en: 'Models', pl: 'Modele' },
    published: true,
  },
  {
    id: 'integrations',
    template: 'integrations',
    path: { en: 'integrations', pl: 'integracje' },
    label: { en: 'Integrations', pl: 'Integracje' },
    published: true,
  },
  {
    id: 'download',
    template: 'download',
    path: { en: 'download', pl: 'pobierz' },
    label: { en: 'Download', pl: 'Pobierz' },
    published: true,
  },
  {
    id: 'changelog',
    template: 'changelog',
    path: { en: 'changelog', pl: 'lista-zmian' },
    label: { en: 'Changelog', pl: 'Lista zmian' },
    published: true,
  },
  {
    id: 'vs',
    template: 'vs-hub',
    path: { en: 'vs', pl: 'porownania' },
    label: { en: 'All comparisons', pl: 'Wszystkie porównania' },
    published: true,
  },
  {
    id: 'vs-granola',
    template: 'vs',
    path: { en: 'vs/granola', pl: 'porownania/granola' },
    label: { en: 'Lintel vs Granola', pl: 'Lintel vs Granola' },
    published: true,
  },
  {
    id: 'vs-otter',
    template: 'vs',
    path: { en: 'vs/otter', pl: 'porownania/otter' },
    label: { en: 'Lintel vs Otter', pl: 'Lintel vs Otter' },
    published: true,
  },
  {
    id: 'vs-fireflies',
    template: 'vs',
    path: { en: 'vs/fireflies', pl: 'porownania/fireflies' },
    label: { en: 'Lintel vs Fireflies', pl: 'Lintel vs Fireflies' },
    published: true,
  },
  {
    id: 'vs-circleback',
    template: 'vs',
    path: { en: 'vs/circleback', pl: 'porownania/circleback' },
    label: { en: 'Lintel vs Circleback', pl: 'Lintel vs Circleback' },
    published: true,
  },
  {
    id: 'vs-wispr-flow',
    template: 'vs',
    path: { en: 'vs/wispr-flow', pl: 'porownania/wispr-flow' },
    label: { en: 'Lintel vs Wispr Flow', pl: 'Lintel vs Wispr Flow' },
    published: true,
  },
  {
    id: 'vs-superwhisper',
    template: 'vs',
    path: { en: 'vs/superwhisper', pl: 'porownania/superwhisper' },
    label: { en: 'Lintel vs Superwhisper', pl: 'Lintel vs Superwhisper' },
    published: true,
  },
  {
    id: 'vs-macwhisper',
    template: 'vs',
    path: { en: 'vs/macwhisper', pl: 'porownania/macwhisper' },
    label: { en: 'Lintel vs MacWhisper', pl: 'Lintel vs MacWhisper' },
    published: true,
  },
  {
    id: 'vs-aqua-voice',
    template: 'vs',
    path: { en: 'vs/aqua-voice', pl: 'porownania/aqua-voice' },
    label: { en: 'Lintel vs Aqua Voice', pl: 'Lintel vs Aqua Voice' },
    published: true,
  },
  {
    id: 'vs-apple-dictation',
    template: 'vs',
    path: { en: 'vs/apple-dictation', pl: 'porownania/dyktowanie-macos' },
    label: { en: 'Lintel vs Apple Dictation', pl: 'Lintel vs dyktowanie w macOS' },
    published: true,
  },
  {
    id: 'vs-raycast',
    template: 'vs',
    path: { en: 'vs/raycast', pl: 'porownania/raycast' },
    label: { en: 'Lintel vs Raycast', pl: 'Lintel vs Raycast' },
    published: true,
  },
  {
    id: 'alt-granola',
    template: 'alternatives',
    path: { en: 'alternatives/granola', pl: 'alternatywy/granola' },
    label: { en: 'Granola alternatives', pl: 'Granola: alternatywy' },
    published: false,
  },
  {
    id: 'alt-otter',
    template: 'alternatives',
    path: { en: 'alternatives/otter', pl: 'alternatywy/otter' },
    label: { en: 'Otter alternatives', pl: 'Otter: alternatywy' },
    published: false,
  },
  {
    id: 'alt-fireflies',
    template: 'alternatives',
    path: { en: 'alternatives/fireflies', pl: 'alternatywy/fireflies' },
    label: { en: 'Fireflies alternatives', pl: 'Fireflies: alternatywy' },
    published: false,
  },
  {
    id: 'alt-wispr-flow',
    template: 'alternatives',
    path: { en: 'alternatives/wispr-flow', pl: 'alternatywy/wispr-flow' },
    label: { en: 'Wispr Flow alternatives', pl: 'Wispr Flow: alternatywy' },
    published: false,
  },
  {
    id: 'alt-superwhisper',
    template: 'alternatives',
    path: { en: 'alternatives/superwhisper', pl: 'alternatywy/superwhisper' },
    label: { en: 'Superwhisper alternatives', pl: 'Superwhisper: alternatywy' },
    published: false,
  },
  {
    id: 'best-notes',
    template: 'best',
    path: {
      en: 'best/meeting-notes-apps-mac',
      pl: 'najlepsze/aplikacje-do-notatek-ze-spotkan-mac',
    },
    label: { en: 'Best meeting notes apps', pl: 'Najlepsze do notatek ze spotkań' },
    published: false,
  },
  {
    id: 'best-dictation',
    template: 'best',
    path: { en: 'best/dictation-apps-mac', pl: 'najlepsze/aplikacje-do-dyktowania-mac' },
    label: { en: 'Best dictation apps', pl: 'Najlepsze do dyktowania' },
    published: false,
  },
  {
    id: 'best-follow-up',
    template: 'best',
    path: {
      en: 'best/meeting-follow-up-apps-mac',
      pl: 'najlepsze/aplikacje-do-akcji-po-spotkaniu-mac',
    },
    label: { en: 'Best follow-up apps', pl: 'Najlepsze do akcji po spotkaniu' },
    published: false,
  },
  {
    id: 'docs',
    template: 'docs',
    path: { en: 'docs', pl: 'dokumentacja' },
    label: { en: 'Docs', pl: 'Dokumentacja' },
    published: true,
  },
  {
    id: 'faq',
    template: 'faq',
    path: { en: 'faq', pl: 'pytania' },
    label: { en: 'FAQ', pl: 'Pytania i odpowiedzi' },
    published: true,
  },
  {
    id: 'privacy',
    template: 'privacy',
    path: { en: 'privacy', pl: 'prywatnosc' },
    label: { en: 'Privacy', pl: 'Prywatność' },
    published: true,
    // LIN-117: on production before the redesign launches, because Google's verification asks for it.
    legacy: true,
  },
  {
    id: 'legal',
    template: 'legal',
    path: { en: 'legal', pl: 'informacje-prawne' },
    label: { en: 'Legal', pl: 'Informacje prawne' },
    published: true,
    legacy: true,
  },
  {
    id: 'about',
    template: 'about',
    path: { en: 'about', pl: 'o-lintelu' },
    label: { en: 'About', pl: 'O Lintelu' },
    published: true,
  },
] as const satisfies readonly Page[];

export type PageId = (typeof registry)[number]['id'];
type RegisteredPage = Page & { id: PageId };

/**
 * The registry as a build with this `NEXT_PUBLIC_SITE_DESIGN` sees it (the rule of `designOf` in
 * `lib/design.ts`, which plain Node cannot import). Without `v7` a page that only the new look has is not
 * published: nothing links to it, it is in no list, and `scripts/postbuild.mjs` moves it out of `out/`.
 * Step 5.5 removes this function and the `legacy` fields with the flag.
 */
export function pagesOf(design: string | undefined): RegisteredPage[] {
  const registered: readonly RegisteredPage[] = registry;
  return registered.map((page) => ({
    ...page,
    published: page.published && (design === 'v7' || page.legacy === true),
  }));
}

/** The pages of this build. `published` already follows the look, so every list built from it does too. */
export const pages: readonly RegisteredPage[] = pagesOf(process.env.NEXT_PUBLIC_SITE_DESIGN);
export const publishedPages = pages.filter((page) => page.published);

/** The URL of a page in one language. The only function that builds a page URL (ADR 0004). */
export function pathFor(locale: Locale, page: PageId): string {
  const path = pageById(page).path[locale];
  return path === '' ? `/${locale}/` : `/${locale}/${path}/`;
}

/** The URL path of every published page in every locale. */
export const sitePaths: string[] = publishedPages.flatMap((page) =>
  locales.map((locale) => pathFor(locale, page.id)),
);

/** The paths of the pages that have routes but are not part of this build. Empty in a v7 build. */
export const v7OnlyPaths: string[] = pagesOf('v7')
  .filter((page) => page.published && !pageById(page.id).published)
  .flatMap((page) => locales.map((locale) => pathFor(locale, page.id)));

export function pageById(id: PageId): RegisteredPage {
  const page = pages.find((p) => p.id === id);
  if (!page) throw new Error(`no page with the id ${id}`);
  return page;
}
