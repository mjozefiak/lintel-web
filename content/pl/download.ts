import type { DownloadCopy } from '../en/download';

/** Strona Pobierz (krok 3.2). Numer wersji, data, rozmiar, odnośnik i suma pochodzą z `lib/release.ts`. */
export const download: DownloadCopy = {
  meta: {
    title: 'Pobierz Lintela na Maca',
    description: 'Pobierz Lintela na Maca. Sprawdź wymagania i kroki instalacji.',
  },
  name: 'Pobierz',
  title: 'Pobierz Lintela na Maca',
  answer:
    'Pobierz DMG, przeciągnij Lintela do folderu Aplikacje i otwórz go. Bez konta i bez rejestracji.',
  releasesHint: 'Wybierz plik DMG na stronie wydań.',
  requirements: {
    title: 'Wymagania',
    system: { title: 'System', text: 'macOS 26 lub nowszy' },
    processor: { title: 'Procesor', text: 'Apple silicon' },
    space: { title: 'Wolne miejsce', text: '{size} na domyślne modele' },
  },
  install: {
    title: 'Instalacja w trzech krokach',
    steps: [
      { title: 'Pobierz', text: 'Kliknij „Pobierz na Maca”.' },
      {
        title: 'Przeciągnij do Aplikacji',
        text: 'Otwórz DMG i upuść Lintela na folder Aplikacje.',
      },
      { title: 'Otwórz Lintela', text: 'Przejdź przez ekran powitalny.' },
    ],
  },
  access: {
    title: 'O co prosi Lintel',
    microphone: { title: 'Mikrofon', text: 'Aby słyszeć Cię podczas dyktowania i nagrywania.' },
    typing: {
      title: 'Pisz w innych aplikacjach',
      text: 'Aby Twoje słowa pojawiały się tam, gdzie kursor.',
    },
    call: {
      title: 'Słysz innych w rozmowie',
      text: 'Aby notatki obejmowały to, co mówią inni.',
    },
  },
  accessLater:
    'Wyszukiwanie plików poprosi jeszcze o pełny dostęp do dysku, a historia schowka o dostęp do schowka. Obie funkcje są domyślnie wyłączone.',
  check: {
    title: 'Sprawdź plik',
    text: 'Uruchom to w Terminalu. Wynik ma się zgadzać z sumą SHA-256 powyżej.',
  },
  faq: ['free', 'mac', 'download-account', 'download-models', 'download-updates'],
};
