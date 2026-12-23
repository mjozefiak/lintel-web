import type { VsCopy } from '../../copy';

export const vsGranola: VsCopy = {
  meta: {
    title: 'Lintel vs Granola: porównanie',
    description:
      'Lintel i Granola obok siebie: przetwarzanie, cena, urządzenia i polski. Ze źródłami i datami.',
  },
  title: 'Lintel vs Granola',
  answer:
    'Granolę wybierz do notatek na komputerze i telefonie, wspólnych z zespołem. Lintela wybierz do notatek tworzonych na Macu, bez konta.',
  hint: 'Notatki ze spotkań i dyktowanie',
  caption: 'Przy każdym fakcie o Granoli jest numer źródła. Sprawdzone {date}.',
  strongerTitle: 'Gdzie Granola ma przewagę',
  choose: {
    title: 'Którą wybrać',
    themTitle: 'Wybierz Granolę, jeśli',
    them: [
      'Pracujesz też w Windows albo na telefonie.',
      'Twój zespół trzyma notatki we wspólnych folderach.',
      'Chcesz szkiców po spotkaniu do zatwierdzenia.',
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
