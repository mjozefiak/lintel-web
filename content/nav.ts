// @ts-expect-error TS5097: Plain Node loads this registry (pages.test.ts) and resolves the file by extension.
import { controlText } from './controls.ts';
import type { PageId } from './pages';

type Text = { en: string; pl: string };

/** Menu and footer entries that are not pages. `page` is the page an anchor belongs to. */
export const links = {
  security: {
    label: { en: 'Security contact', pl: 'Bezpieczeństwo' },
    href: '/.well-known/security.txt',
  },
  source: {
    label: { en: 'Source code', pl: 'Kod źródłowy' },
    page: 'about',
    anchor: { en: 'source', pl: 'kod' },
  },
} as const;

/** The anchor of the trademark note on the legal page, which a page with logos links to (ADR 0009). */
export const trademarksAnchor = { en: 'trademarks', pl: 'znaki' } as const;

export type NavId = PageId | keyof typeof links;
export type Column = { title: Text; items: readonly NavId[] };
export type MenuGroup = { id: string; label: Text; hub?: PageId; columns: readonly Column[] };

/** The name of the comparisons, in the menu and above their links on other pages. */
export const compareLabel: Text = { en: 'Compare', pl: 'Porównania' };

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
    label: compareLabel,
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

/**
 * The line under an entry of the menu panels, from the copy deck (`nav.page.*.desc`). `claims` are the
 * claims it rests on; a test asks for them in `content/claims.ts` once the entry is shown.
 */
export const descriptions: Partial<Record<NavId, { text: Text; claims?: readonly string[] }>> = {
  'meeting-actions': {
    text: {
      en: 'Follow-ups prepared for you to approve',
      pl: 'Dalsze kroki gotowe do zatwierdzenia',
    },
    claims: ['actions-prepare', 'actions-approve'],
  },
  'meeting-notes': {
    text: {
      en: 'Notes with speakers, on your Mac by default',
      pl: 'Notatki z podziałem na rozmówców, domyślnie na Twoim Macu',
    },
    claims: ['hero-notes', 'speakers', 'local-first'],
  },
  dictation: {
    text: {
      en: 'Speak, and the text lands in any app',
      pl: 'Mówisz, a tekst trafia do dowolnej aplikacji',
    },
    claims: ['dictate'],
  },
  launcher: {
    text: { en: 'Apps, files and clipboard history', pl: 'Aplikacje, pliki i historia schowka' },
    claims: ['files', 'clipboard'],
  },
  models: {
    text: {
      en: 'On this Mac, your own account or your endpoint',
      pl: 'Na tym Macu, przez Twoje konto albo własny endpoint',
    },
    claims: ['writer-choice', 'writer-own-endpoint'],
  },
  integrations: {
    text: {
      en: 'Calendars, mail, tickets, CRM and automations',
      pl: 'Kalendarze, poczta, zgłoszenia, CRM i automatyzacje',
    },
    claims: ['actions-prepare'],
  },
  download: {
    text: { en: 'macOS 26 · Apple silicon · Free', pl: 'macOS 26 · Apple silicon · Za darmo' },
    claims: ['requirements', 'free-mit'],
  },
  changelog: { text: { en: 'What shipped in each version', pl: 'Co nowego w każdej wersji' } },
  vs: {
    text: {
      en: 'How we compare, with sources and dates',
      pl: 'Jak porównujemy: ze źródłami i datami',
    },
    claims: ['competitor-registry'],
  },
  docs: {
    text: { en: 'Setup, permissions and shortcuts', pl: 'Instalacja, uprawnienia i skróty' },
  },
  faq: {
    text: { en: 'Short answers to common questions', pl: 'Krótkie odpowiedzi na częste pytania' },
  },
  privacy: {
    text: {
      en: 'What stays on this Mac, and what you send',
      pl: 'Co zostaje na tym Macu, a co wysyłasz Ty',
    },
    claims: ['local-first'],
  },
  security: { text: { en: 'Report a vulnerability', pl: 'Zgłoś lukę w zabezpieczeniach' } },
  legal: {
    text: {
      en: 'Terms, privacy policy and license',
      pl: 'Warunki, polityka prywatności i licencja',
    },
  },
  about: {
    text: {
      en: 'Who makes Lintel, and how to reach us',
      pl: 'Kto tworzy Lintela i jak się z nami skontaktować',
    },
  },
  source: {
    text: { en: 'MIT license, on GitHub', pl: 'Licencja MIT, na GitHubie' },
    claims: ['free-mit'],
  },
};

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

/** The claims that the line under the logo in the footer rests on, beyond the released features. */
export const brandClaims: readonly string[] = ['actions-prepare'];

/** Other text of the header, the menus and the footer. */
export const shellText = {
  ...controlText,
  download: { en: 'Download', pl: 'Pobierz' },
  allCmp: { en: 'All comparisons', pl: 'Wszystkie porównania' },
  menu: { en: 'Menu', pl: 'Menu' },
  menuOpen: { en: 'Open menu', pl: 'Otwórz menu' },
  menuClose: { en: 'Close menu', pl: 'Zamknij menu' },
  /** The sign beside what no release has yet; `components/ui/Soon.tsx`. */
  soon: { en: 'Coming soon', pl: 'Wkrótce' },
  /** What the sign is about, where the text around it names released things too. */
  soonFollowUps: { en: 'Follow-ups', pl: 'Dalsze kroki' },
  soonApiKeys: { en: 'API keys', pl: 'Klucze API' },
  soonOwnEndpoint: { en: 'Your endpoint', pl: 'Własny endpoint' },
  fbrand: {
    en: 'Meeting notes, follow-ups, dictation and a launcher, in one native Mac app.',
    pl: 'Notatki ze spotkań, dalsze kroki, dyktowanie i launcher w jednej natywnej aplikacji na Maca.',
  },
  toTop: { en: 'Back to top', pl: 'Wróć na górę' },
  /** `{year}` is the year of the build. */
  copyright: { en: '© {year} Lintel', pl: '© {year} Lintel' },
  fnote: {
    en: 'No cookies. No trackers. No third-party requests.',
    pl: 'Bez ciasteczek. Bez śledzenia. Bez zapytań do innych serwisów.',
  },
  credLlama: {
    en: 'llama.cpp logo: github.com/ggml-org/llama-brand',
    pl: 'Logo llama.cpp: github.com/ggml-org/llama-brand',
  },
  /** The credit in full, on the legal page (ADR 0009), as the licence of the logo words it. */
  credLlamaFull: {
    en: 'llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)',
    pl: 'Logo llama.cpp: github.com/ggml-org/llama-brand (CC BY-NC 4.0, z pozwoleniem z BRAND-USAGE.md)',
  },
  credMarks: {
    en: 'The ChatGPT logo is a mark of OpenAI. All other names and logos belong to their owners, who do not sponsor or endorse Lintel.',
    pl: 'Logo ChatGPT to znak OpenAI. Pozostałe nazwy i loga należą do swoich właścicieli, którzy nie sponsorują ani nie rekomendują Lintela.',
  },
  footNav: { en: 'Sitemap', pl: 'Mapa strony' },
  home: { en: 'Lintel, home', pl: 'Lintel, strona główna' },
  mainNav: { en: 'Main', pl: 'Menu główne' },
  /** Read after "EN PL", so it starts with a comma. */
  langHint: { en: ', switch to Polish', pl: ', przejdź na angielski' },
} as const satisfies Record<string, Text>;
