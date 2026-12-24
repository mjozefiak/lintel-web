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
    { text: 'Włącz Pliki w Ustawieniach → Funkcje.' },
    { text: 'Otwórz panel (⌘\u00a0Space albo ⌃⌥\u00a0Space) i wpisz nazwę pliku.' },
    { text: 'Wpisz ~/, by przeglądać folder.' },
  ],
  details: [
    {
      title: 'Pliki',
      text: 'Nazwy i ścieżki, bez treści plików, z własnego indeksu odświeżanego przez FSEvents.',
    },
    {
      title: 'Schowek',
      text: 'Zaszyfrowany. Pomija wpisy, które menedżer haseł oznaczył jako ukryte.',
    },
    { text: 'Aplikacje, pliki i schowek włączysz w Ustawieniach → Funkcje.' },
    {
      text: 'Przyznaj pełny dostęp do dysku, aby szukać też w folderach Biurko, Dokumenty i Pobrane rzeczy.',
    },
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
      open: 'pierwsze otwarcie panelu po uruchomieniu',
      search: 'wyszukiwanie wśród miliona testowych nazw (95% prób)',
      memory: 'pamięć przy indeksie 510\u00a0000 plików',
      measured: 'Pomiar z {date}',
    },
  },
} as const satisfies FeatureCopy;
