import type { VsCopy } from '../../copy';

export const vsFireflies: VsCopy = {
  meta: {
    title: 'Lintel vs Fireflies: spotkania i dyktowanie',
    description:
      'Lintel i Fireflies obok siebie: notatki, dyktowanie, gdzie trafiają dane i ile to kosztuje. Ze źródłami i datą.',
  },
  title: 'Lintel vs Fireflies',
  answer: 'Z Lintelem spotkania domyślnie zostają na Macu. Dyktujesz też lokalnie.',
  caption: 'Przy każdym fakcie o Fireflies jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel nie ma wersji na Windows, na telefon ani dla zespołów.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Fireflies, jeśli',
    them: [
      'Pracujesz też w Windows albo na telefonie.',
      'Notatki ze spotkań mają trafiać do CRM.',
      'Twój zespół potrzebuje wspólnych kanałów ze spotkaniami.',
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz notatek tworzonych domyślnie na Twoim Macu.',
      'Wolisz, żeby dyktowany dźwięk zostawał na Macu.',
      'Nie chcesz konta ani subskrypcji.',
      'Szukasz aplikacji z otwartym kodem.',
      'Przyda Ci się też launcher i historia schowka.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'compare-bot', 'mac'],
};
