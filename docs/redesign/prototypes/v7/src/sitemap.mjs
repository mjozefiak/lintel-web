// Phase 3f: the one source for the v7 mega-menu, the mobile menu, the footer sitemap and the
// NOTES.md mapping table (rendered by src/nav.mjs, called from tools/build.mjs).
//
// Paths have no locale prefix and no slashes at the ends: '' is the home page. The renderer adds
// /en/ or /pl/ and the trailing slash. A path that starts with '/' is absolute (not localized).
// `src` says where the page comes from: 'SHAPE #n' is the row in SHAPE-v6 §2, anything else is new.
// PL slugs are a PROPOSAL (SHAPE-v6 Q13 keeps English slugs in both locales until the owner decides
// and an ADR adds a per-locale path map). ASCII only, competitor names untranslated.

const P = (id, src, en, pl, extra = {}) => ({ id, src, en: { label: en[0], path: en[1] }, pl: { label: pl[0], path: pl[1] }, ...extra });
const D = (en, pl) => ({ desc: { en, pl } });

export const PAGES = [
  P('home', 'SHAPE #1', ['Home', ''], ['Strona główna', '']),
  // Product
  P('meeting-actions', 'SHAPE #2', ['Meeting actions', 'meeting-actions'], ['Akcje po spotkaniu', 'akcje-po-spotkaniu'], { icon: 'i-ticket', ...D('Follow-ups prepared for you to approve', 'Dalsze kroki gotowe do zatwierdzenia') }),
  P('meeting-notes', 'SHAPE #3', ['Meeting notes', 'meeting-notes'], ['Notatki ze spotkań', 'notatki-ze-spotkan'], { icon: 'i-file', ...D('Notes with speakers, written on your Mac', 'Notatki z podziałem na osoby, pisane na Twoim Macu') }),
  P('dictation', 'SHAPE #4', ['Dictation', 'dictation'], ['Dyktowanie', 'dyktowanie'], { icon: 'i-mic', ...D('Speak, and clean text lands in any app', 'Mówisz, a czysty tekst trafia do każdej aplikacji') }),
  P('launcher', 'SHAPE #5', ['Launcher', 'launcher'], ['Launcher', 'launcher'], { icon: 'i-search', ...D('Apps, files and clipboard history', 'Aplikacje, pliki i historia schowka') }),
  P('models', 'new (E §8.3; v7 section 4)', ['Models', 'models'], ['Modele', 'modele'], { icon: 'i-chip', ...D('On this Mac, your own account or your endpoint', 'Na tym Macu, przez Twoje konto albo Twój serwer') }),
  P('integrations', 'new (E §8.3, SHAPE Q9; v7 section 5)', ['Integrations', 'integrations'], ['Integracje', 'integracje'], { icon: 'i-app', ...D('Calendars, mail, tickets, CRM and automations', 'Kalendarze, poczta, zgłoszenia, CRM i automatyzacje') }),
  P('download', 'SHAPE #7', ['Download', 'download'], ['Pobierz', 'pobierz'], { icon: 'i-down', ...D('macOS 26 · Apple silicon · Free', 'macOS 26 · Apple silicon · Za darmo') }),
  P('changelog', 'SHAPE #9', ['Changelog', 'changelog'], ['Lista zmian', 'lista-zmian'], { icon: 'i-replay', ...D('What shipped in each version', 'Co weszło w każdej wersji') }),
  // Compare
  P('vs', 'SHAPE #11', ['All comparisons', 'vs'], ['Wszystkie porównania', 'porownania'], D('How we compare, with sources and dates', 'Jak porównujemy: ze źródłami i datami')),
  ...[
    ['granola', 'Granola'], ['otter', 'Otter'], ['fireflies', 'Fireflies'], ['circleback', 'Circleback'],
    ['wispr-flow', 'Wispr Flow'], ['superwhisper', 'Superwhisper'], ['macwhisper', 'MacWhisper'], ['aqua-voice', 'Aqua Voice'],
  ].map(([s, n], i) => P('vs-' + s, `SHAPE #${12 + i}`, [`Lintel vs ${n}`, `vs/${s}`], [`Lintel vs ${n}`, `porownania/${s}`])),
  P('vs-apple-dictation', 'SHAPE #20', ['Lintel vs Apple Dictation', 'vs/apple-dictation'], ['Lintel vs dyktowanie w macOS', 'porownania/dyktowanie-macos']),
  P('vs-raycast', 'SHAPE #21', ['Lintel vs Raycast', 'vs/raycast'], ['Lintel vs Raycast', 'porownania/raycast']),
  ...[['granola', 'Granola'], ['otter', 'Otter'], ['fireflies', 'Fireflies'], ['wispr-flow', 'Wispr Flow'], ['superwhisper', 'Superwhisper']]
    .map(([s, n], i) => P('alt-' + s, `SHAPE #${22 + i}`, [`${n} alternatives`, `alternatives/${s}`], [`${n}: alternatywy`, `alternatywy/${s}`])),
  P('best-notes', 'SHAPE #27', ['Best meeting notes apps', 'best/meeting-notes-apps-mac'], ['Najlepsze do notatek ze spotkań', 'najlepsze/aplikacje-do-notatek-ze-spotkan-mac']),
  P('best-dictation', 'SHAPE #28', ['Best dictation apps', 'best/dictation-apps-mac'], ['Najlepsze do dyktowania', 'najlepsze/aplikacje-do-dyktowania-mac']),
  P('best-follow-up', 'SHAPE #29', ['Best follow-up apps', 'best/meeting-follow-up-apps-mac'], ['Najlepsze do akcji po spotkaniu', 'najlepsze/aplikacje-do-akcji-po-spotkaniu-mac']),
  // Resources, trust and company
  P('docs', 'new (E §8.2 Phase 2)', ['Docs', 'docs'], ['Dokumentacja', 'dokumentacja'], { icon: 'i-info', ...D('Setup, permissions and shortcuts', 'Instalacja, uprawnienia i skróty') }),
  P('faq', 'new (E §8.2 Phase 2)', ['FAQ', 'faq'], ['Pytania i odpowiedzi', 'pytania'], { icon: 'i-people', ...D('Short answers to common questions', 'Krótkie odpowiedzi na częste pytania') }),
  P('privacy', 'SHAPE #6', ['Privacy', 'privacy'], ['Prywatność', 'prywatnosc'], { icon: 'i-lock', ...D('What stays on this Mac, and what you send', 'Co zostaje na tym Macu, a co wysyłasz Ty') }),
  P('security', 'crawl layer (security.txt)', ['Security contact', '/.well-known/security.txt'], ['Zgłoś problem z bezpieczeństwem', '/.well-known/security.txt'], { icon: 'i-shield', ...D('Report a vulnerability', 'Kontakt w sprawie podatności') }),
  P('legal', 'SHAPE #10', ['Legal', 'legal'], ['Informacje prawne', 'informacje-prawne'], { icon: 'i-checkc', ...D('Terms, privacy policy and licence', 'Warunki, polityka prywatności i licencja') }),
  P('about', 'SHAPE #8', ['About', 'about'], ['O Lintelu', 'o-lintelu'], { icon: 'i-person', ...D('Who makes Lintel, and how to reach us', 'Kto tworzy Lintela i jak się skontaktować') }),
  P('source', 'SHAPE §4 footer (About anchor)', ['Source code', 'about/#source'], ['Kod źródłowy', 'o-lintelu/#kod'], { icon: 'i-key', ...D('MIT licence, on GitHub', 'Licencja MIT, na GitHubie') }),
];
export const byId = Object.fromEntries(PAGES.map((p) => [p.id, p]));

const T = (en, pl) => ({ en, pl });
/** Desktop mega-menu: three disclosure panels plus two direct links. Mobile uses the same groups as accordions. */
export const MENU = [
  { id: 'product', label: T('Product', 'Produkt'), cols: [
    { title: T('Features', 'Funkcje'), rich: true, ids: ['meeting-actions', 'meeting-notes', 'dictation', 'launcher'] },
    { title: T('Works with', 'Modele i integracje'), rich: true, ids: ['models', 'integrations'] },
    { title: T('Get Lintel', 'Pobierz Lintela'), rich: true, ids: ['download', 'changelog'] },
  ] },
  { id: 'compare', label: T('Compare', 'Porównania'), hub: 'vs', cols: [
    { title: T('Meeting notes and follow-ups', 'Notatki i akcje po spotkaniu'), ids: ['vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback'] },
    { title: T('Dictation and launcher', 'Dyktowanie i launcher'), ids: ['vs-wispr-flow', 'vs-superwhisper', 'vs-macwhisper', 'vs-aqua-voice', 'vs-apple-dictation', 'vs-raycast'] },
    { title: T('Alternatives', 'Alternatywy'), ids: ['alt-granola', 'alt-otter', 'alt-fireflies', 'alt-wispr-flow', 'alt-superwhisper'] },
    { title: T('Best for Mac', 'Najlepsze na Maca'), ids: ['best-notes', 'best-dictation', 'best-follow-up'] },
  ] },
  { id: 'resources', label: T('Resources', 'Zasoby'), cols: [
    { title: T('Help', 'Pomoc'), rich: true, ids: ['docs', 'faq'] },
    { title: T('Trust', 'Zaufanie'), rich: true, ids: ['privacy', 'security', 'legal'] },
    { title: T('Company', 'O projekcie'), rich: true, ids: ['about', 'source'] },
  ] },
];
export const DIRECT = ['privacy']; // top-level links next to the panels (SHAPE §4 keeps Privacy in the header)

/** Footer: the full sitemap (every page except home, which is the logo). */
export const FOOTER = [
  { id: 'prod', title: T('Product', 'Produkt'), ids: ['meeting-actions', 'meeting-notes', 'dictation', 'launcher', 'models', 'integrations', 'download', 'changelog'] },
  { id: 'cmp', title: T('Compare', 'Porównania'), ids: ['vs', 'vs-granola', 'vs-otter', 'vs-fireflies', 'vs-circleback', 'vs-wispr-flow', 'vs-superwhisper', 'vs-macwhisper', 'vs-aqua-voice', 'vs-apple-dictation', 'vs-raycast'] },
  { id: 'alt', title: T('Alternatives and best', 'Alternatywy i rankingi'), ids: ['alt-granola', 'alt-otter', 'alt-fireflies', 'alt-wispr-flow', 'alt-superwhisper', 'best-notes', 'best-dictation', 'best-follow-up'] },
  { id: 'res', title: T('Resources and trust', 'Zasoby i zaufanie'), ids: ['docs', 'faq', 'privacy', 'security', 'legal', 'about', 'source'] },
];

/** Other chrome strings swapped by the language toggle. */
export const UI = {
  download: T('Download', 'Pobierz'),
  allCmp: T('All comparisons', 'Wszystkie porównania'),
  target: T('Link target', 'Adres linku'),
  menu: T('Menu', 'Menu'),
  menuOpen: T('Open menu', 'Otwórz menu'),
  menuClose: T('Close menu', 'Zamknij menu'),
  langBtn: T(', show the menu and footer in Polish', ', pokaż menu i stopkę po angielsku'),
  fbrand: T('Meeting notes, follow-ups, dictation and a launcher, in one native Mac app.', 'Notatki ze spotkań, dalsze kroki, dyktowanie i launcher w jednej natywnej aplikacji na Maca.'),
  toTop: T('Back to top', 'Wróć na górę'),
  fnote: T('No cookies. No trackers. No third-party requests.', 'Bez ciasteczek. Bez śledzenia. Bez zapytań do innych serwisów.'),
  credLlama: T('llama.cpp logo: github.com/ggml-org/llama-brand', 'Logo llama.cpp: github.com/ggml-org/llama-brand'),
  credMarks: T('The ChatGPT logo is a mark of OpenAI. All other names and logos belong to their owners, who do not sponsor or endorse Lintel.', 'Logo ChatGPT to znak OpenAI. Pozostałe nazwy i loga należą do ich właścicieli, którzy nie sponsorują ani nie wspierają Lintela.'),
  motion: T('Motion', 'Ruch'), mOn: T('Motion on', 'Ruch włączony'), mPaused: T('Paused', 'Wstrzymany'),
  theme: T('Theme', 'Motyw'), tSys: T('System', 'Systemowy'), tLight: T('Light', 'Jasny'), tDark: T('Dark', 'Ciemny'),
  footNav: T('Sitemap', 'Mapa strony'),
  home: T('Lintel, home', 'Lintel, strona główna'), mainNav: T('Main', 'Menu główne'),
  // accessible names that depend on state: app.js picks by state and language
  motionPause: T('Pause motion', 'Wstrzymaj ruch'), motionPlay: T('Play motion', 'Wznów ruch'),
  themeSys: T('Theme: system. Change theme', 'Motyw: systemowy. Zmień motyw'), themeLight: T('Theme: light. Change theme', 'Motyw: jasny. Zmień motyw'), themeDark: T('Theme: dark. Change theme', 'Motyw: ciemny. Zmień motyw'),
};

export const href = (p, lang) => {
  const s = p[lang].path;
  if (s.startsWith('/')) return s;
  if (!s) return `/${lang}/`;
  const [a, h] = s.split('#');
  return `/${lang}/${a.replace(/\/$/, '')}/` + (h ? '#' + h : '');
};
