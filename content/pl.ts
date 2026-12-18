import type { Messages } from './messages';

export const pl = {
  meta: {
    title: 'Lintel: notatki ze spotkań, które zostają na Twoim Macu',
    description:
      'Lintel nagrywa spotkania na Twoim Macu, rozróżnia mówców i pisze notatki, które możesz edytować, komentować i poprawiać. Do tego szybki launcher, historia schowka i dyktowanie. Najpierw lokalnie, decyzja jest Twoja.',
  },
  a11y: {
    skip: 'Przejdź do treści',
    primaryNav: 'Główna',
    footerNav: 'Stopka',
    toggleTheme: 'Przełącz motyw',
  },
  nav: {
    brand: 'Lintel',
    features: 'funkcje',
    privacy: 'prywatność',
    install: 'instalacja',
    faq: 'faq',
    star: 'gwiazdka na github',
    download: 'Pobierz na Maca',
    switchTo: 'EN',
    switchLabel: 'English',
  },
  hero: {
    eyebrow: 'notatki ze spotkań, które zostają na Twoim Macu',
    line1: 'Rozmawiaj.',
    line2: 'Lintel zapisze.',
    lead: 'Lintel nagrywa spotkania, rozróżnia mówców i pisze notatki, które możesz edytować, komentować i poprawiać. Domyślnie działa na modelach na Twoim Macu, a Ty wybierasz, na których.',
    cta: 'Pobierz na Maca',
    requirements: 'macOS 26 · Apple silicon',
    demoLabel: 'Okno Notatek Lintela, interaktywne demo',
    demoHint: 'spróbuj: skomentuj blok i wybierz Popraw. Albo otwórz inną notatkę.',
    demoTitle: 'Cotygodniowy sync Orchard',
    demoSummary:
      'Zespół uzgodnił wypuszczenie nowego onboardingu 12 listopada i przesunięcie strony cennika.',
  },
  stats: [
    {
      fact: 'meeting-length',
      label: 'najdłuższe nagranie',
      caption: 'Potem Lintel sam kończy nagranie.',
    },
    {
      fact: 'audio-sources',
      label: 'źródła dźwięku',
      caption: 'Twój mikrofon i dźwięk systemu.',
    },
    {
      fact: 'retention-days',
      label: 'tyle domyślnie',
      caption: 'Sam wybierasz, jak długo. Edytowane notatki nigdy się nie kasują.',
      unit: 'dni',
    },
    {
      fact: 'uploads',
      label: 'wysyłek',
      caption: 'Domyślnie. Modele działają na Twoim Macu, a wybór należy do Ciebie.',
    },
  ],
  manifesto:
    'Na spotkaniach zapadają decyzje, które zaraz się zapomina. Lintel słucha na Twoim Macu, pisze notatki, pozwala je poprawiać i pokazuje, kto napisał każdą linię: rozpoznawanie mowy, model albo Ty.',
  demo: {
    placeholder: 'Interaktywne demo',
    simulation: 'symulacja z fikcyjnymi danymi.',
  },
  features: {
    record: {
      number: '01 / 03',
      title: 'Nagraj',
      text: 'Zacznij nagranie z paska menu. Lintel zbiera dźwięk z mikrofonu i z systemu, a po spotkaniu rozróżnia mówców. W spotkaniu dłuższym niż 90 minut nie rozróżnia poszczególnych osób. Polski i angielski, nawet w jednym zdaniu.',
      bullets: [
        'każdy punkt prowadzi do chwili, w której padł',
        'dźwięk czeka zaszyfrowany i znika, gdy transkrypt jest gotowy, o ile nie zachowujesz nagrań',
      ],
      demoLabel: 'Demo nagrywania spotkania',
      note: 'symulacja z fikcyjnymi danymi.',
    },
    correct: {
      number: '02 / 03',
      title: 'Popraw',
      text: 'Notatki to dokument, a nie wydruk. Edytuj każdą linię, skomentuj blok i poproś agenta, by poprawił tylko to, co skomentowałeś. Nigdy nie nadpisze bloku, który napisałeś, a każda wersja zostaje w Historii.',
      bullets: [
        'każdy blok pokazuje autora: AI, Ty albo rozpoznawanie mowy',
        'porównaj dwie wersje i przywróć każdą',
      ],
      compare: 'porównanie',
      you: 'Ty',
      ai: 'AI',
      heading: '## Decyzje',
      pillBefore: 'AI 14:52',
      pillAfter: 'Ty 15:02',
      removed: 'Strona cennika przechodzi do następnego sprintu.',
      added: 'Strona cennika przechodzi do następnego sprintu (potwierdził Marek).',
      restore: 'Przywróć wersję AI',
      keep: 'Zostaw moją',
      hint: 'Aktualna jest Twoja wersja.',
    },
    dictate: {
      number: '03 / 03',
      title: 'Dyktuj',
      text: 'Przytrzymaj klawisz, mów, puść, a tekst ląduje tam, gdzie masz kursor. Lintel może też usuwać „yyy” i poprawiać zdanie, gdy włączysz porządkowanie tekstu. Domyślnie dyktowania zapisują się jako notatki, więc znajdziesz je obok spotkań. Sam wybierasz, jak długo je trzymać, albo wyłączasz zapisywanie.',
      bullets: ['dźwięk istnieje tylko w pamięci', 'surowy zapis jednym skrótem'],
      doc: 'Wiadomości · Zespół',
      output: 'Tu pojawi się oczyszczony tekst.',
      start: 'Zacznij dyktować',
      note: 'symulacja. W aplikacji przytrzymujesz albo stukasz własny skrót.',
    },
  },
  around: {
    eyebrow: 'i reszta Twojego Maca',
    title: 'Kilka klawiszy szybciej.',
    text: 'Lintel to także launcher otwierany skrótem: aplikacje, pliki i historia schowka w jednym natywnym panelu. Dzięki niemu reszta dnia kosztuje mniej wysiłku.',
    launcherLabel: 'Panel launchera, interaktywne demo',
    performance: [
      {
        fact: 'panel-open',
        label: 'otwarcie panelu',
        caption: '12–16 ms na zimnym starcie. Budżet to 50.',
      },
      {
        fact: 'file-search',
        label: 'szukanie plików',
        caption: 'p95 w 1 000 000 nazw.',
      },
      {
        fact: 'memory',
        label: 'pamięć',
        caption: 'z indeksem 510 000 plików.',
      },
    ],
    files: {
      label: 'szukaj plików',
      tabFiles: 'pliki',
      tabPaths: 'ścieżki',
      note: 'Tylko nazwy plików, z własnego indeksu odświeżanego przez FSEvents. Wpisz ~/, by przeglądać folder.',
      open: 'Otwórz',
      reveal: 'Pokaż w Finderze',
    },
    clipboard: {
      label: 'schowek',
      tag: 'Schowek',
      all: 'Wszystko',
      text: 'Tekst',
      links: 'Linki',
      note: 'Zaszyfrowane w SQLCipher. Lintel pomija wpisy, które menedżery haseł oznaczają jako ukryte.',
    },
  },
  privacy: {
    eyebrow: 'prywatność',
    title: 'Najpierw lokalnie. Decyzja jest Twoja.',
    items: [
      {
        label: 'bez konta',
        title: 'Pobierz, otwórz, naciśnij skrót.',
        text: 'Nie ma czego zakładać i nie ma się gdzie logować.',
      },
      {
        label: 'Twoje modele',
        title: 'Domyślnie modele działają na Twoim Apple silicon.',
        text: 'Domyślnie mowę i notatki obsługują modele na Twoim Macu, a Ty wybierasz, które pobrać. Do notatek i porządkowania dyktowania możesz też wybrać model w chmurze. Wtedy trafia do niego tekst, nigdy dźwięk.',
      },
      {
        label: 'szyfrowane',
        title: 'SQLCipher, klucz w Keychain.',
        text: 'Spotkania, notatki i historia schowka są zaszyfrowane na dysku.',
      },
    ],
    source: 'zobacz kod na github',
    telemetry: 'bez telemetrii',
  },
  install: {
    eyebrow: 'instalacja',
    title: 'Mniej niż minuta.',
    download: 'Pobierz na Maca',
    allReleases: 'wszystkie wydania',
    steps: [
      {
        title: 'Pobierz',
        text: 'Pobierz DMG.',
      },
      {
        title: 'Przeciągnij do Programów',
        text: 'Otwórz DMG i upuść Lintel do folderu Programy.',
      },
      {
        title: 'Naciśnij skrót',
        text: 'Wybierz ⌘Spacja albo ⌃⌥Spacja na ekranie powitalnym.',
      },
    ],
    gatekeeperLead: 'Pierwsze uruchomienie:',
    gatekeeperText:
      'macOS może napisać, że nie można otworzyć Lintela, bo build jest podpisany własnym certyfikatem. Kliknij Lintel prawym przyciskiem, wybierz Otwórz i jeszcze raz Otwórz. Robisz to tylko raz.',
    checksum: 'SHA-256',
  },
  faq: {
    eyebrow: 'faq',
    title: 'Pytania',
    items: [
      {
        question: 'Czy dźwięk ze spotkań gdzieś trafia?',
        answer:
          'Nie. Nagrywanie, transkrypcja i rozdzielanie mówców działają na Twoim Macu, a notatki domyślnie też. Jeśli wybierzesz do notatek model w chmurze, trafi do niego tekst spotkania (transkrypt z imionami mówców), nigdy dźwięk.',
      },
      {
        question: 'Czy mogę edytować notatki, które pisze Lintel?',
        answer:
          'Tak. Notatki to dokument. Każdy blok pokazuje, czy napisało go rozpoznawanie mowy, model czy Ty, a każda wersja zostaje w Historii, więc możesz porównać i przywrócić.',
      },
      {
        question: 'Co zmienia agent, gdy skomentuję?',
        answer:
          'Tylko bloki, które skomentowałeś. Nigdy nie nadpisze bloku, który edytowałeś, a dokument jest tylko do odczytu, gdy agent pisze.',
      },
      {
        question: 'Czy mogę wybrać modele?',
        answer:
          'Tak. Możesz wybrać spośród modeli, które Lintel pobiera na Maca. Do notatek i porządkowania dyktowania możesz też wybrać model w chmurze, przez własne konto. Bez Twojego wyboru Lintel nie wysyła do niego żadnego tekstu.',
      },
      {
        question: 'Jakie języki rozumie?',
        answer: 'Polski i angielski, także w jednym zdaniu. Interfejs też jest w obu językach.',
      },
      {
        question: 'Czy Lintel jest darmowy?',
        answer: 'Tak. Jest open source na licencji MIT, bez konta i subskrypcji.',
      },
      {
        question: 'Dlaczego tylko Apple silicon i macOS 26?',
        answer:
          'Szklany panel, modele mowy i lokalny LLM są pod nie zbudowane. Obsługa starszych systemów oznaczałaby inną aplikację.',
      },
      {
        question: 'Czy zastępuje Spotlight?',
        answer:
          'Jeśli chcesz. Lintel ma własny indeks i może dostać ⌘Spacja. Jeśli Spotlight zajmuje ten skrót, Lintel proponuje ⌃⌥Spacja.',
      },
      {
        question: 'Czy mogę pisać wtyczki?',
        answer: 'Jeszcze nie. Funkcje to dziś wbudowane wtyczki. Katalog wtyczek jest w planach.',
      },
    ],
  },
  footer: {
    license: 'licencja',
    github: 'github',
    releases: 'wydania',
    notices: 'licencje komponentów',
    privacy: 'prywatność',
    legal: 'informacje prawne',
  },
  legal: {
    title: 'Informacje prawne',
    description: 'Wydawca, prywatność tej strony i licencja Lintel.',
    eyebrow: 'prawne',
    intro:
      'Wersja robocza do akceptacji. Dane wydawcy w nawiasach zostaną uzupełnione, a tekst zaakceptowany przed uruchomieniem strony.',
    sections: [
      {
        heading: 'Wydawca',
        text: '[Nazwa wydawcy: do uzupełnienia] · [Adres siedziby: do uzupełnienia] · [E-mail kontaktowy: do uzupełnienia]',
      },
      {
        heading: 'Ta strona',
        text: 'Ta strona nie ustawia ciasteczek, nie uruchamia analityki i niczego nie ładuje z innych domen. Wybrany motyw zapisuje się tylko w Twojej przeglądarce (pamięć lokalna) i nigdzie nie jest wysyłany.',
      },
      {
        heading: 'Logi serwera',
        text: 'Nasz hosting może przechowywać standardowe logi serwera (adres IP, żądany adres, czas) w celu zapewnienia bezpieczeństwa i działania usługi. Dostawca hostingu: [do uzupełnienia].',
      },
      {
        heading: 'Pobieranie aplikacji',
        text: 'Instalator pobierasz z GitHub Releases. Od tego momentu obowiązują regulamin i polityka prywatności GitHuba, na które nie mamy wpływu.',
      },
      {
        heading: 'Aplikacja i Twoje dane',
        text: 'Lintel działa na Twoim Macu. Nagrania, transkrypty i notatki, które tworzy, zostają na Twoim Macu, chyba że wybierzesz model w chmurze do notatek lub do porządkowania dyktowania: wtedy trafia do niego tekst, nigdy dźwięk. Co aplikacja zapisuje i gdzie, opisuje sekcja o prywatności na stronie głównej oraz repozytorium projektu.',
      },
      {
        heading: 'Licencja i gwarancja',
        text: 'Lintel jest otwartym oprogramowaniem na licencji MIT, która udostępnia oprogramowanie w stanie „takim, jakie jest”, bez gwarancji. Komponenty osób trzecich mają własne licencje, wymienione poniżej.',
      },
      {
        heading: 'Kontakt',
        text: 'Pytania o prywatność lub tę informację: [e-mail kontaktowy: do uzupełnienia].',
      },
    ],
    notices: 'Licencje komponentów',
    back: 'Wróć do Lintel',
  },
  notFound: {
    title: 'Nie znaleziono strony',
    text: 'Pod tym adresem nic nie ma.',
    home: 'Przejdź na stronę główną',
  },
} satisfies Messages;
