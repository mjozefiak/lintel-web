import type { Locale } from '../lib/i18n';
import { pathFor } from '../lib/seo';
import { pageById, type PageId } from './pages';

type Text = { en: string; pl: string };

/** Menu and footer entries that are not pages. `page` is the page an anchor belongs to. */
export const links = {
  security: {
    label: { en: 'Security contact', pl: 'Zgłoś problem z bezpieczeństwem' },
    href: '/.well-known/security.txt',
  },
  source: {
    label: { en: 'Source code', pl: 'Kod źródłowy' },
    page: 'about',
    anchor: { en: 'source', pl: 'kod' },
  },
} as const;

export type NavId = PageId | keyof typeof links;
type Column = { title: Text; items: readonly NavId[] };
type MenuGroup = { id: string; label: Text; hub?: PageId; columns: readonly Column[] };

/** The menu panels on desktop and the accordions on a phone. Read it through `visibleMenu`. */
export const menu: readonly MenuGroup[] = [
  {
    id: 'product',
    label: { en: 'Product', pl: 'Produkt' },
    columns: [
      {
        title: { en: 'Features', pl: 'Funkcje' },
        items: ['meeting-actions', 'meeting-notes', 'dictation', 'launcher'],
      },
      { title: { en: 'Works with', pl: 'Modele i integracje' }, items: ['models', 'integrations'] },
      { title: { en: 'Get Lintel', pl: 'Pobierz Lintela' }, items: ['download', 'changelog'] },
    ],
  },
  {
    id: 'compare',
    label: { en: 'Compare', pl: 'Porównania' },
    hub: 'vs',
    columns: [
      {
        title: { en: 'Meeting notes and follow-ups', pl: 'Notatki i akcje po spotkaniu' },
        items: ['vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback'],
      },
      {
        title: { en: 'Dictation and launcher', pl: 'Dyktowanie i launcher' },
        items: [
          'vs-wispr-flow',
          'vs-superwhisper',
          'vs-macwhisper',
          'vs-aqua-voice',
          'vs-apple-dictation',
          'vs-raycast',
        ],
      },
      {
        title: { en: 'Alternatives', pl: 'Alternatywy' },
        items: ['alt-granola', 'alt-otter', 'alt-fireflies', 'alt-wispr-flow', 'alt-superwhisper'],
      },
      {
        title: { en: 'Best for Mac', pl: 'Najlepsze na Maca' },
        items: ['best-notes', 'best-dictation', 'best-follow-up'],
      },
    ],
  },
  {
    id: 'resources',
    label: { en: 'Resources', pl: 'Zasoby' },
    columns: [
      { title: { en: 'Help', pl: 'Pomoc' }, items: ['docs', 'faq'] },
      { title: { en: 'Trust', pl: 'Zaufanie' }, items: ['privacy', 'security', 'legal'] },
      { title: { en: 'Company', pl: 'O projekcie' }, items: ['about', 'source'] },
    ],
  },
];

/** Direct links next to the panels. Read it through `visibleDirect`. */
export const direct: readonly PageId[] = ['privacy'];

/** The footer: every page except home, which is the logo. Read it through `visibleFooter`. */
export const footer: readonly (Column & { id: string })[] = [
  {
    id: 'prod',
    title: { en: 'Product', pl: 'Produkt' },
    items: [
      'meeting-actions',
      'meeting-notes',
      'dictation',
      'launcher',
      'models',
      'integrations',
      'download',
      'changelog',
    ],
  },
  {
    id: 'cmp',
    title: { en: 'Compare', pl: 'Porównania' },
    items: [
      'vs',
      'vs-granola',
      'vs-otter',
      'vs-fireflies',
      'vs-circleback',
      'vs-wispr-flow',
      'vs-superwhisper',
      'vs-macwhisper',
      'vs-aqua-voice',
      'vs-apple-dictation',
      'vs-raycast',
    ],
  },
  {
    id: 'alt',
    title: { en: 'Alternatives and best', pl: 'Alternatywy i rankingi' },
    items: [
      'alt-granola',
      'alt-otter',
      'alt-fireflies',
      'alt-wispr-flow',
      'alt-superwhisper',
      'best-notes',
      'best-dictation',
      'best-follow-up',
    ],
  },
  {
    id: 'res',
    title: { en: 'Resources and trust', pl: 'Zasoby i zaufanie' },
    items: ['docs', 'faq', 'privacy', 'security', 'legal', 'about', 'source'],
  },
];

/** Other text of the header, the menus and the footer. */
export const shellText = {
  download: { en: 'Download', pl: 'Pobierz' },
  allCmp: { en: 'All comparisons', pl: 'Wszystkie porównania' },
  menu: { en: 'Menu', pl: 'Menu' },
  menuOpen: { en: 'Open menu', pl: 'Otwórz menu' },
  menuClose: { en: 'Close menu', pl: 'Zamknij menu' },
  fbrand: {
    en: 'Meeting notes, follow-ups, dictation and a launcher, in one native Mac app.',
    pl: 'Notatki ze spotkań, dalsze kroki, dyktowanie i launcher w jednej natywnej aplikacji na Maca.',
  },
  toTop: { en: 'Back to top', pl: 'Wróć na górę' },
  fnote: {
    en: 'No cookies. No trackers. No third-party requests.',
    pl: 'Bez ciasteczek. Bez śledzenia. Bez zapytań do innych serwisów.',
  },
  credLlama: {
    en: 'llama.cpp logo: github.com/ggml-org/llama-brand',
    pl: 'Logo llama.cpp: github.com/ggml-org/llama-brand',
  },
  credMarks: {
    en: 'The ChatGPT logo is a mark of OpenAI. All other names and logos belong to their owners, who do not sponsor or endorse Lintel.',
    pl: 'Logo ChatGPT to znak OpenAI. Pozostałe nazwy i loga należą do ich właścicieli, którzy nie sponsorują ani nie wspierają Lintela.',
  },
  motion: { en: 'Motion', pl: 'Ruch' },
  mOn: { en: 'Motion on', pl: 'Ruch włączony' },
  mPaused: { en: 'Paused', pl: 'Wstrzymany' },
  theme: { en: 'Theme', pl: 'Motyw' },
  tSys: { en: 'System', pl: 'Systemowy' },
  tLight: { en: 'Light', pl: 'Jasny' },
  tDark: { en: 'Dark', pl: 'Ciemny' },
  footNav: { en: 'Sitemap', pl: 'Mapa strony' },
  home: { en: 'Lintel, home', pl: 'Lintel, strona główna' },
  mainNav: { en: 'Main', pl: 'Menu główne' },
  motionPause: { en: 'Pause motion', pl: 'Wstrzymaj ruch' },
  motionPlay: { en: 'Play motion', pl: 'Wznów ruch' },
  themeSys: { en: 'Theme: system. Change theme', pl: 'Motyw: systemowy. Zmień motyw' },
  themeLight: { en: 'Theme: light. Change theme', pl: 'Motyw: jasny. Zmień motyw' },
  themeDark: { en: 'Theme: dark. Change theme', pl: 'Motyw: ciemny. Zmień motyw' },
} as const satisfies Record<string, Text>;

const isLink = (id: NavId): id is keyof typeof links => id in links;

/** Where an entry leads and what it says. */
export function navItem(locale: Locale, id: NavId): { label: string; href: string } {
  if (!isLink(id)) return { label: pageById(id).label[locale], href: pathFor(locale, id) };
  const link = links[id];
  const href = 'href' in link ? link.href : `${pathFor(locale, link.page)}#${link.anchor[locale]}`;
  return { label: link.label[locale], href };
}

/** No link may lead to a page that does not exist yet; an anchor exists when its page does. */
export function isVisible(id: NavId): boolean {
  if (!isLink(id)) return pageById(id).published;
  const link = links[id];
  return !('page' in link) || pageById(link.page).published;
}

const visibleColumns = <C extends Column>(columns: readonly C[]): C[] =>
  columns
    .map((column) => ({ ...column, items: column.items.filter(isVisible) }))
    .filter((column) => column.items.length > 0);

/** The menu without unpublished entries. A column or a group with nothing left is dropped. */
export function visibleMenu(): MenuGroup[] {
  return menu
    .map(({ hub, ...group }) => ({
      ...group,
      ...(hub && isVisible(hub) ? { hub } : {}),
      columns: visibleColumns(group.columns),
    }))
    .filter((group) => group.columns.length > 0 || 'hub' in group);
}

export const visibleDirect = (): PageId[] => direct.filter(isVisible);

export const visibleFooter = () => visibleColumns(footer);
