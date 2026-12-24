import type { VsCopy } from '../../copy';

export const vsCircleback: VsCopy = {
  meta: {
    title: 'Lintel vs Circleback: notatki ze spotkań na Macu',
    description:
      'Lintel i Circleback obok siebie: gdzie powstają notatki, historia, kod i urządzenia. Ze źródłami i datą sprawdzenia.',
  },
  title: 'Lintel vs Circleback',
  answer: 'Notatki Lintela domyślnie powstają na Macu, a jego kod jest otwarty.',
  caption: 'Przy każdym fakcie o Circlebacku jest numer źródła. Sprawdzone {date}.',
  strongerLead:
    'Lintel nie obsługuje Windows, telefonów ani Maców z Intelem i nie ma funkcji dla zespołów.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Circlebacka, jeśli',
    them: [
      {
        text: 'Pracujesz w Windows, na telefonie albo na Macu z Intelem.',
        rows: ['windows', 'phone', 'intel'],
      },
      { text: 'Chcesz mieć w notatkach slajdy pokazane na ekranie.', rows: ['slides'] },
      {
        text: 'Potrzebujesz automatyzacji, które przekażą notatki do innych narzędzi.',
        rows: ['automations'],
      },
      { text: 'Twój zespół chce dzielić się notatkami ze spotkań.', rows: ['teamwork'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Wolisz, żeby dźwięk rozmów zostawał na Twoim Macu.',
      'Szukasz darmowej aplikacji z otwartym kodem.',
      'Nie chcesz kolejnego konta.',
      'Przyda Ci się też dyktowanie.',
      'Chcesz mieć pod ręką launcher i historię schowka.',
    ],
  },
  faq: ['faq-retention', 'models-cloud', 'compare-bot', 'faq-platforms', 'faq-macos'],
};
