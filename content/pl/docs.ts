import type { docs as en } from '../en/docs';

/** Strona Dokumentacja (krok 3.6). Nazwy ustawień i przycisków są takie, jak w polskiej aplikacji. */
export const docs: typeof en = {
  meta: {
    title: 'Dokumentacja Lintela: instalacja i start',
    description:
      'Jak zainstalować Lintela i na co zezwolić. Spotkania, dyktowanie, modele, skróty i Twoje dane.',
  },
  title: 'Dokumentacja',
  lead: 'Instalacja Lintela, codzienne użycie i rozwiązywanie problemów. Nazwy ustawień są jak w aplikacji.',
  toc: 'Na tej stronie',
  sections: {
    install: {
      title: 'Instalacja i pierwsze uruchomienie',
      intro: 'Lintel wymaga systemu macOS 26 i Maca z procesorem Apple silicon.',
      steps: [
        { text: 'Pobierz plik Lintel.dmg i otwórz go.' },
        { text: 'Przeciągnij Lintela do folderu Aplikacje.' },
        { text: 'Otwórz Lintela z folderu Aplikacje.' },
        { text: 'Przejdź przez ekran powitalny. Każdy krok można pominąć.' },
      ],
      notes: [
        { text: 'Ikona Lintela pojawi się na pasku menu.' },
        {
          text: 'Ekran powitalny wróci po kliknięciu „Pokaż ponownie” w Ustawieniach → Zaawansowane.',
        },
      ],
    },
    permissions: {
      title: 'Uprawnienia',
      intro: 'Zezwalaj, gdy Lintel o to prosi. Lista jest w Ustawieniach → Uprawnienia.',
      rows: [
        { name: 'Mikrofon', text: 'Do dyktowania i nagrywania spotkań.' },
        { name: 'Nagrywanie dźwięku systemu', text: 'Do nagrania drugiej strony rozmowy.' },
        {
          name: 'Dostępność',
          text: 'Do wklejania w Twojej aplikacji. Bez tego Lintel tylko kopiuje.',
        },
        {
          name: 'Pełny dostęp do dysku',
          text: 'Do szukania w folderach Biurko, Dokumenty i Pobrane rzeczy.',
        },
        { name: 'Dostęp do schowka', text: 'Do historii schowka.' },
      ],
    },
    record: {
      title: 'Nagrywanie spotkania',
      steps: [
        { text: 'Uprzedź rozmówców, że nagrywasz. Lintel Ci o tym przypomni.' },
        {
          text: 'Naciśnij ⌃⌥M albo wybierz „Nagrywaj spotkanie / Zakończ nagrywanie” na pasku menu.',
        },
        { text: 'Aby zakończyć, naciśnij ⌃⌥M jeszcze raz.' },
        { text: 'Wybierz „Biblioteka spotkań” na pasku menu i przeczytaj notatki.' },
      ],
      notes: [
        {
          text: 'Notatki powstają po każdym spotkaniu, gdy model notatek jest pobrany. Przełącznik jest w Ustawieniach → Spotkania.',
        },
        { text: 'Po 3 godzinach nagranie kończy się samo.' },
      ],
    },
    dictate: {
      title: 'Dyktowanie',
      steps: [
        { text: 'Ustaw kursor tam, gdzie ma trafić tekst.' },
        {
          text: 'Przytrzymaj ⌥\u00a0Space, mów i puść. Albo naciśnij raz, by zacząć, i drugi raz, by skończyć.',
        },
        { text: 'Tekst ląduje tam, gdzie kursor.' },
      ],
      notes: [
        {
          text: 'Bez „yyy”: ustaw „Porządkuj mój tekst” na „Lekkie” w Ustawieniach → Dyktowanie.',
        },
        {
          text: 'Tekst bez poprawek wkleisz poleceniem „Wklej surową wersję ostatniego dyktowania” z paska menu.',
        },
        { text: 'Dyktowanie potrzebuje modelu mowy. Pobierzesz go w Ustawieniach → Modele.' },
      ],
    },
    models: {
      title: 'Ustawienie modelu',
      steps: [
        { text: 'Otwórz Ustawienia → Modele.' },
        { text: 'Przy potrzebnym modelu kliknij „Pobierz”.' },
        { text: 'W Ustawieniach → Spotkania wybierz w polu „Notatki pisze”, kto je tworzy.' },
      ],
      notes: [
        { text: 'Przerwane pobieranie zaczyna od miejsca przerwania.' },
        {
          text: 'Po wybraniu „Lokalnie” notatki powstają na tym Macu. Model w chmurze dostaje transkrypt z imionami, nigdy dźwięk.',
        },
      ],
    },
    shortcuts: {
      title: 'Skróty klawiszowe',
      intro: 'Każdy skrót można zmienić w Ustawieniach.',
      rows: [
        {
          name: 'Otwórz launcher',
          keys: '⌘\u00a0Space',
          text: 'Najpierw włącz Aplikacje albo Pliki w Ustawieniach → Funkcje. Gdy skrót zajmuje Spotlight: ⌃⌥\u00a0Space.',
        },
        { name: 'Dyktuj', keys: '⌥\u00a0Space', text: 'Gdy jest zajęty: ⌃⌥D.' },
        { name: 'Nagraj spotkanie', keys: '⌃⌥M', text: 'Ten sam skrót kończy nagranie.' },
        {
          name: 'Historia schowka',
          keys: '⌘⇧V',
          text: 'Najpierw włącz ją w Ustawieniach → Funkcje.',
        },
      ],
    },
    data: {
      title: 'Gdzie są dane',
      intro:
        'Dane Lintela są w ~/Library/Application Support/Lintel. Nagrania, notatki i dyktowania są zaszyfrowane.',
      rows: [
        {
          name: 'Dźwięk spotkań',
          text: 'Domyślnie znika po transkrypcji. Z włączonym „Zachowuj nagrania” zostaje 30 dni.',
        },
        {
          name: 'Przerwane spotkania',
          text: 'Ich dźwięk czeka 7 dni. Nagranie, które po awarii straciło swoje spotkanie, czeka co najmniej 30 dni.',
        },
        {
          name: 'Spotkania',
          text: 'Domyślnie usuwane po 90 dniach. Czas zmienisz w „Przechowuj spotkania przez”.',
        },
        { name: 'Historia dyktowania', text: 'Domyślnie 30 dni, najwyżej 500 wpisów.' },
        { name: 'Historia schowka', text: 'Domyślnie 30 dni, najwyżej 1000 wpisów.' },
      ],
      notes: [
        {
          text: 'Wszystkie spotkania usuniesz poleceniem „Wyczyść bibliotekę…” w Ustawieniach → Spotkania.',
        },
        { text: '„Wyczyść historię…” jest w ustawieniach Dyktowania i Schowka.' },
        { text: '„Usuń dane…” jest w Ustawieniach → Funkcje → Zaawansowane.' },
        {
          text: 'Kopie edytowane w Notatkach zostają, chyba że zaznaczysz „Usuń też zachowane kopie”.',
        },
        {
          text: 'Terminy działają tylko przy włączonej funkcji. Zanim wyłączysz historię dyktowania, wyczyść ją: stare wpisy same nie znikną.',
        },
      ],
    },
    updates: {
      title: 'Aktualizacje',
      steps: [
        { text: 'Lintel raz zapyta, czy sprawdzać aktualizacje.' },
        { text: 'Ustawienia → Ogólne → Aktualizacje: sprawdzanie automatyczne i „Sprawdź teraz”.' },
        { text: 'Możesz też wybrać „Sprawdź aktualizacje…” na pasku menu.' },
      ],
    },
    troubleshooting: {
      title: 'Gdy coś nie działa',
      rows: [
        {
          name: 'Dyktowany tekst się nie wkleja',
          text: 'Zezwól na Dostępność w Ustawieniach → Uprawnienia.',
        },
        {
          name: 'Brakuje drugiej strony rozmowy',
          text: 'Zezwól na nagrywanie dźwięku systemu. Potem „Przetestuj dźwięk systemu” w Ustawieniach → Spotkania → Zaawansowane.',
        },
        {
          name: 'Szukanie pomija pliki',
          text: 'Włącz Pliki w Ustawieniach → Funkcje. Zezwól na pełny dostęp do dysku.',
        },
        {
          name: 'Skrót nic nie robi',
          text: 'Sprawdź, czy jego funkcja jest włączona w Ustawieniach → Funkcje. Potem ustaw inny skrót.',
        },
      ],
      notes: [
        {
          text: 'Nadal nie działa? Załóż zgłoszenie w repozytorium projektu. Podaj wersję macOS, model Maca i wersję Lintela.',
        },
        { text: 'Nie wklejaj tekstu ze schowka, transkryptów ani notatek.' },
      ],
      report: 'Zgłoś problem',
    },
  },
};
