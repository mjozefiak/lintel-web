import type { FeatureCopy } from '../copy';

export const launcher = {
  meta: {
    title: 'Launcher i wyszukiwanie plików | Lintel',
    description:
      'Szukaj plików po nazwie we własnym indeksie Lintela. Wpisz ~/ i przejrzyj folder.',
  },
  title: 'Launcher',
  answer: 'Szukaj plików po nazwie. Lintel ma własny indeks plików.',
  steps: [
    { text: 'Włącz dodatek Pliki w Ustawieniach.' },
    { text: 'Otwórz panel skrótem i wpisz nazwę pliku.' },
    { text: 'Wpisz ~/, by przeglądać folder.' },
  ],
  details: [
    {
      title: 'Pliki',
      text: 'Tylko nazwy plików, z własnego indeksu odświeżanego przez FSEvents.',
    },
    { title: 'Schowek', text: 'Zaszyfrowany. Pomija hasła ukryte przez menedżer haseł.' },
    { text: 'Aplikacje, pliki i schowek to dodatki. Włączysz je w Ustawieniach.' },
    { text: 'Daj pełny dostęp do dysku, by szukać też w Dokumentach, Pobranych i na Biurku.' },
  ],
  leaves: [
    'Indeks plików i historia schowka zostają na tym Macu.',
    'Zapisana historia schowka jest szyfrowana na dysku.',
  ],
  faq: [
    'launcher-file-contents',
    'launcher-browse-folder',
    'launcher-files-add-on',
    'clipboard-history-encrypted',
  ],
  demo: {
    caption: 'Przykład wyszukiwania',
    query: 'harbor',
    groupFiles: 'Pliki',
    row1Name: 'harbor-lista-zmian.md',
    row1Path: '~/Documents/Harbor',
    row2Name: 'Harbor raporty awarii.pdf',
    row2Path: '~/Downloads',
    keyOpen: '↩',
    open: 'Otwórz',
    keyNext: '↓',
    next: 'Następny',
    skip: 'Pomiń',
    replay: 'Powtórz',
    facts: {
      title: 'Pomiary na jednym Macu',
      open: 'otwarcie panelu po zimnym starcie',
      search: 'wyszukiwanie wśród miliona testowych nazw (p95)',
      memory: 'pamięć przy indeksie 510\u00a0000 plików',
      measured: 'Pomiar z {date}',
    },
  },
} as const satisfies FeatureCopy;
