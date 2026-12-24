import type { Answer } from '../copy';

/**
 * The questions and answers of the site, each written once. Every page has a block of its own, so page
 * steps that run side by side do not touch the same lines: add answers to the block of your page only.
 * An answer appears on a page that lists its id (`faq` in the page's copy), and on the FAQ page when its
 * own `faq` is true. The other language has the same ids in the same order.
 */

/*
 * ------------------------------------------------------------------
 * Answers that more than one page shows.
 * ------------------------------------------------------------------
 */
export const shared: readonly Answer[] = [
  {
    id: 'license',
    question: 'Na jakiej licencji jest Lintel?',
    answer: 'Lintel jest na licencji MIT.',
    faq: true,
    claims: ['license-mit'],
  },
  {
    id: 'mac',
    question: 'Na jakim Macu działa Lintel?',
    answer: 'Lintel wymaga macOS 26 i Maca z Apple silicon.',
    faq: true,
    claims: ['requirements-processor', 'requirements-system'],
  },
  {
    id: 'free',
    question: 'Czy Lintel jest bezpłatny?',
    answer: 'Tak.',
    faq: true,
    claims: ['free-mit'],
  },
];

/*
 * ------------------------------------------------------------------
 * Dictation page (step 2.1).
 * ------------------------------------------------------------------
 */
export const dictation: readonly Answer[] = [
  {
    id: 'dictations-encrypted',
    question: 'Czy zapisane dyktowania są szyfrowane?',
    answer: 'Tak. Zapisane dyktowania są szyfrowane na dysku.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Meeting notes page (step 2.2).
 * ------------------------------------------------------------------
 */
export const meetingNotes: readonly Answer[] = [
  {
    id: 'meeting-recording-encrypted',
    question: 'Czy zapisane nagranie spotkania jest szyfrowane?',
    answer: 'Tak. Zapisane nagrania spotkań są szyfrowane na dysku.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
  {
    id: 'meeting-notes-encrypted',
    question: 'Czy zapisane notatki ze spotkań są szyfrowane?',
    answer: 'Tak. Zapisane notatki są szyfrowane na dysku.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Meeting actions page (step 2.3).
 * ------------------------------------------------------------------
 */
export const meetingActions: readonly Answer[] = [];

/*
 * ------------------------------------------------------------------
 * Launcher page (step 2.4).
 * ------------------------------------------------------------------
 */
export const launcher: readonly Answer[] = [
  {
    id: 'launcher-file-contents',
    question: 'Czy Lintel indeksuje zawartość plików?',
    answer: 'Nie. W indeksie są nazwy i ścieżki, bez treści plików.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-browse-folder',
    question: 'Jak przejrzeć folder?',
    answer: 'Otwórz panel i wpisz ~/.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-files-add-on',
    question: 'Gdzie włączę wyszukiwanie plików?',
    answer: 'Włącz Pliki w Ustawieniach → Funkcje.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'clipboard-history-encrypted',
    question: 'Czy historia schowka jest szyfrowana?',
    answer: 'Tak. Zapisana historia schowka jest szyfrowana na dysku.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Models page (step 2.5).
 * ------------------------------------------------------------------
 */
export const models: readonly Answer[] = [
  {
    id: 'models-choose',
    question: 'Czy mogę wybrać model?',
    answer: 'Tak. Pobierz go na Maca albo podłącz model w chmurze przez własne konto.',
    faq: true,
    claims: ['writer-choice', 'cloud-models'],
  },
  {
    id: 'models-cloud',
    question: 'Czy dźwięk ze spotkań gdzieś trafia?',
    answer:
      'Domyślnie nie. Model w chmurze, jeśli go wybierzesz, dostanie transkrypt z imionami, nigdy dźwięk.',
    faq: true,
    claims: ['local-first', 'cloud-models'],
  },
];

/*
 * ------------------------------------------------------------------
 * Integrations page (step 2.6).
 * ------------------------------------------------------------------
 */
export const integrations: readonly Answer[] = [];

/*
 * ------------------------------------------------------------------
 * Home page (step 2.7).
 * ------------------------------------------------------------------
 */
export const home: readonly Answer[] = [
  {
    id: 'home-bot',
    question: 'Czy do moich rozmów dołącza bot?',
    answer: 'Nie. Żaden bot nie dołącza do rozmowy.',
    faq: false,
    claims: ['no-bot'],
  },
  {
    id: 'home-actions',
    question: 'Jakie dalsze kroki przygotuje Lintel?',
    answer: 'Mail, zaproszenie i zgłoszenie.',
    faq: true,
    claims: ['actions-prepare'],
  },
  {
    id: 'home-languages',
    question: 'Jakie języki rozumie Lintel?',
    answer: 'Polski i angielski.',
    faq: true,
    claims: ['languages'],
  },
  {
    id: 'home-motion',
    question: 'Czy mogę zatrzymać animacje na tej stronie?',
    answer: 'Tak. Użyj przełącznika animacji w stopce.',
    faq: true,
    claims: ['site-motion'],
  },
];

/*
 * ------------------------------------------------------------------
 * Strona Pobierz (krok 3.2).
 * ------------------------------------------------------------------
 */
export const download: readonly Answer[] = [
  {
    id: 'download-account',
    question: 'Czy potrzebuję konta?',
    answer: 'Nie. Bez konta i bez subskrypcji.',
    faq: true,
    claims: ['no-account', 'free-mit'],
  },
  {
    id: 'download-models',
    question: 'Czy modele są w pobieranym pliku?',
    answer: 'Nie. Lintel pobiera swoje modele osobno.',
    faq: true,
    claims: ['network-housekeeping'],
  },
  {
    id: 'download-updates',
    question: 'Czy Lintel sprawdza aktualizacje?',
    answer: 'Tylko jeśli się zgodzisz.',
    faq: true,
    claims: ['network-housekeeping'],
  },
];

/*
 * ------------------------------------------------------------------
 * Comparison pages (step 4.1).
 * ------------------------------------------------------------------
 */
export const comparisons: readonly Answer[] = [
  {
    id: 'compare-bot',
    question: 'Czy do moich rozmów dołącza bot?',
    answer:
      'Nie. Lintel słucha na Twoim Macu dźwięku z mikrofonu i z rozmowy. Gdy nagrywasz spotkanie, uprzedź rozmówców. Lintel Ci o tym przypomni.',
    faq: true,
    claims: ['no-bot', 'record', 'consent-reminder'],
  },
  {
    id: 'compare-dictation-cloud',
    question: 'Czy moje dyktowanie trafia do chmury?',
    answer: 'Domyślnie nie. Wybrany model w chmurze dostanie tekst, nigdy dźwięk.',
    faq: true,
    claims: ['local-first', 'cloud-models', 'dictate'],
  },
  {
    id: 'compare-notes-where',
    question: 'Gdzie Lintel trzyma notatki ze spotkań?',
    answer: 'Na Twoim Macu, zaszyfrowane na dysku.',
    faq: true,
    claims: ['encrypted-at-rest', 'local-first'],
  },
  {
    id: 'compare-polish-dictation',
    question: 'Czy mogę dyktować po polsku bez wysyłania dźwięku?',
    answer: 'Tak. Lintel zamienia polską mowę na tekst na Twoim Macu.',
    faq: true,
    claims: ['dictate', 'languages', 'local-first'],
  },
];

/*
 * ------------------------------------------------------------------
 * Answers written for the FAQ page. A comparison may show one of them too.
 * ------------------------------------------------------------------
 */
export const faqOnly: readonly Answer[] = [
  {
    id: 'faq-macos',
    question: 'Jakiej wersji macOS potrzebuję?',
    answer: 'macOS 26 lub nowszej.',
    faq: true,
    claims: ['requirements-system'],
  },
  {
    id: 'faq-platforms',
    question: 'Czy Lintel działa na Macu z Intelem, w Windows albo na iPhonie?',
    answer: 'Nie. Komputery Mac z Intelem, Windows i iPhone nie są obsługiwane.',
    faq: true,
    claims: ['requirements', 'requirements-processor'],
  },
  {
    id: 'faq-consent',
    question: 'Czy mam uprzedzać rozmówców, że nagrywam?',
    answer: 'Tak. Uprzedź rozmówców. Lintel Ci o tym przypomni.',
    faq: true,
    claims: ['consent-reminder'],
  },
  {
    id: 'faq-length',
    question: 'Jak długie może być nagranie?',
    answer: 'Do 3 godzin. Potem kończy się samo.',
    faq: true,
    claims: ['record'],
  },
  {
    id: 'faq-audio',
    question: 'Czy dźwięk ze spotkań jest przechowywany?',
    answer: 'Domyślnie nie. Po transkrypcji znika.',
    faq: true,
    claims: ['record-audio-deleted'],
  },
  {
    id: 'faq-retention',
    question: 'Jak długo są przechowywane spotkania?',
    answer: 'Domyślnie 90 dni. Zmienisz to w Ustawieniach.',
    faq: true,
    claims: ['notes-retention'],
  },
  /** The FAQ page asks about encryption once; the four answers above it stay on their feature pages. */
  {
    id: 'faq-encrypted',
    question: 'Czy zapisane dyktowania, spotkania i historia schowka są szyfrowane?',
    answer:
      'Tak. Zapisane dyktowania, nagrania spotkań, notatki i historia schowka są szyfrowane na dysku.',
    faq: true,
    claims: ['encrypted-at-rest'],
  },
];
