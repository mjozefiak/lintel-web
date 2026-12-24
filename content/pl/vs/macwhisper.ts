import type { VsCopy } from '../../copy';

export const vsMacWhisper: VsCopy = {
  meta: {
    title: 'Lintel vs MacWhisper: porównanie',
    description:
      'Lintel i MacWhisper obok siebie: spotkania, dyktowanie, cena i urządzenia. Ze źródłami i datami.',
  },
  title: 'Lintel vs MacWhisper',
  answer: 'Lintel to notatki ze spotkań, dyktowanie i launcher w jednej darmowej aplikacji.',
  caption: 'Przy każdym fakcie o MacWhisperze jest numer źródła. Sprawdzone {date}.',
  strongerLead:
    'Lintel nie transkrybuje plików audio i nie działa na iPhonie ani na Macach z Intelem.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz MacWhispera, jeśli',
    them: [
      { text: 'Transkrybujesz gotowe pliki audio.', rows: ['files'] },
      { text: 'Masz Maca z Intelem.', rows: ['intel'] },
      { text: 'Potrzebujesz też wersji na iPhone’a.', rows: ['phone'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz notatek ze spotkań bez dopłaty.',
      'Wolisz mieć spotkania i dyktowanie w jednym miejscu z launcherem.',
      'Przyda Ci się historia schowka.',
      'Cenisz otwarty kod.',
    ],
  },
  faq: ['free', 'models-cloud', 'clipboard-history-encrypted', 'mac', 'faq-macos'],
};
