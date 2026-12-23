import type { VsCopy } from '../../copy';

export const vsMacWhisper: VsCopy = {
  meta: {
    title: 'Lintel vs MacWhisper: porównanie',
    description:
      'Lintel i MacWhisper obok siebie: spotkania, dyktowanie, launcher, cena i urządzenia. Ze źródłami i datami.',
  },
  title: 'Lintel vs MacWhisper',
  answer: 'Lintel to notatki ze spotkań, dyktowanie i launcher w jednej darmowej aplikacji.',
  caption: 'Przy każdym fakcie o MacWhisperze jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel nie transkrybuje plików audio i nie działa na Macach z Intelem.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz MacWhispera, jeśli',
    them: [
      'Transkrybujesz gotowe pliki audio.',
      'Masz Maca z Intelem.',
      'Potrzebujesz też wersji na iPhone’a.',
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz notatek ze spotkań bez dopłaty.',
      'Wolisz mieć spotkania i dyktowanie w jednym miejscu z launcherem.',
      'Przyda Ci się historia schowka.',
      'Cenisz otwarty kod.',
    ],
  },
  faq: ['free', 'models-cloud', 'clipboard-history-encrypted', 'mac'],
};
