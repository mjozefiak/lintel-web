import type { VsCopy } from '../../copy';

export const vsGranola: VsCopy = {
  meta: {
    title: 'Lintel vs Granola: porównanie',
    description:
      'Lintel i Granola obok siebie: przetwarzanie, cena, urządzenia i polski. Ze źródłami i datami.',
  },
  title: 'Lintel vs Granola',
  answer:
    'Lintel domyślnie robi notatki ze spotkań na Twoim Macu. Za darmo, bez konta, z otwartym kodem.',
  caption: 'Przy każdym fakcie o Granoli jest numer źródła. Sprawdzone {date}.',
  strongerTitle: 'Gdzie Granola ma przewagę',
  strongerLead: 'Lintel nie ma wersji na Windows ani na telefon.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Granolę, jeśli',
    them: [
      'Pracujesz też w Windows albo na telefonie.',
      'Twój zespół trzyma notatki we wspólnych folderach.',
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz notatek tworzonych domyślnie na Twoim Macu.',
      'Nie chcesz kolejnego konta.',
      'Szukasz darmowej aplikacji z otwartym kodem.',
      'Przyda Ci się też launcher i historia schowka.',
      'Twoje spotkania są po polsku.',
    ],
  },
  faq: ['free', 'compare-bot', 'models-cloud', 'mac'],
};
