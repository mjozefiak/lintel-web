import type { VsCopy } from '../../copy';

export const vsWisprFlow: VsCopy = {
  meta: {
    title: 'Lintel vs Wispr Flow: porównanie',
    description:
      'Lintel i Wispr Flow obok siebie: przetwarzanie, konto, cena i urządzenia. Ze źródłami i datami.',
  },
  title: 'Lintel vs Wispr Flow',
  answer: 'Lintel zamienia mowę na tekst na Twoim Macu, nie w chmurze.',
  caption: 'Przy każdym fakcie o Wispr Flow jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel nie ma wersji na Windows, Linuksa, telefon ani Maca z Intelem.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Wispr Flow, jeśli',
    them: [
      {
        text: 'Pracujesz też w Windows, Linuksie albo na telefonie.',
        rows: ['windows', 'linux', 'phone'],
      },
      { text: 'Potrzebujesz ponad 100 języków dyktowania.', rows: ['dictation-languages'] },
      { text: 'Twój zespół chce wspólnego słownika.', rows: ['teamwork'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz, by dźwięk dyktowania nie opuszczał Maca.',
      'Nie chcesz zakładać konta.',
      'Chcesz darmowej aplikacji z otwartym kodem.',
      'Notatki ze spotkań mają domyślnie powstawać na Macu.',
      'Przyda Ci się też launcher i historia schowka.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'models-cloud', 'mac', 'faq-macos'],
};
