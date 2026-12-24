import type { VsCopy } from '../../copy';

export const vsOtter: VsCopy = {
  meta: {
    title: 'Lintel vs Otter: notatki ze spotkań na Macu',
    description:
      'Lintel i Otter obok siebie: gdzie trafiają spotkania, cena i urządzenia. Ze źródłami i datą sprawdzenia.',
  },
  title: 'Lintel vs Otter',
  answer: 'Lintel jest darmowy i nie wymaga konta. Notatki domyślnie powstają na Macu.',
  caption: 'Przy każdym fakcie o Otterze jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel nie ma wersji na Windows, na telefon ani dla zespołów.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Ottera, jeśli',
    them: [
      { text: 'Pracujesz też w Windows albo na telefonie.', rows: ['windows', 'phone'] },
      { text: 'Twój zespół dzieli się notatkami we wspólnych kanałach.', rows: ['teamwork'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Wolisz, żeby dźwięk ze spotkań nie trafiał do chmury.',
      'Szukasz darmowej aplikacji bez subskrypcji.',
      'Nie chcesz zakładać konta.',
      'Chcesz móc zajrzeć w kod aplikacji.',
      'Przyda Ci się też dyktowanie i launcher.',
    ],
  },
  faq: ['free', 'faq-retention', 'models-cloud', 'mac', 'faq-macos'],
};
