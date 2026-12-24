import type { VsCopy } from '../../copy';

export const vsSuperwhisper: VsCopy = {
  meta: {
    title: 'Lintel vs Superwhisper: porównanie',
    description:
      'Lintel i Superwhisper obok siebie: ustawienia domyślne, spotkania, cena i urządzenia. Ze źródłami i datami.',
  },
  title: 'Lintel vs Superwhisper',
  answer: 'Lintel domyślnie pracuje na Twoim Macu. Notatki ze spotkań są za darmo.',
  caption: 'Przy każdym fakcie o Superwhisperze jest numer źródła. Sprawdzone {date}.',
  strongerLead:
    'Lintel nie ma wersji na Windows, Linuksa, telefon ani Maca z Intelem, ani funkcji dla zespołów.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Superwhispera, jeśli',
    them: [
      {
        text: 'Pracujesz też w Windows, Linuksie albo na telefonie.',
        rows: ['windows', 'linux', 'phone'],
      },
      { text: 'Masz Maca z Intelem.', rows: ['intel'] },
      { text: 'Transkrybujesz gotowe pliki audio.', rows: ['files'] },
      { text: 'Chcesz wybierać spośród wielu modeli mowy.', rows: ['speech-models'] },
      { text: 'Potrzebujesz własnych trybów dyktowania.', rows: ['modes'] },
      {
        text: 'Twoja firma chce logowania jednokrotnego i centralnego wdrożenia.',
        rows: ['teamwork'],
      },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Wolisz, żeby transkrypcja domyślnie odbywała się na Macu.',
      'Chcesz notatek ze spotkań bez dopłaty.',
      'Cenisz otwarty kod.',
      'Przyda Ci się też launcher i historia schowka.',
    ],
  },
  faq: ['free', 'models-cloud', 'faq-retention', 'faq-platforms', 'faq-macos'],
};
