import type { VsCopy } from '../../copy';

export const vsAppleDictation: VsCopy = {
  meta: {
    title: 'Lintel vs dyktowanie w macOS: porównanie',
    description:
      'Lintel i dyktowanie w macOS obok siebie: polski, przetwarzanie i otwarty kod. Ze źródłami i datami.',
  },
  title: 'Lintel vs dyktowanie w macOS',
  answer: 'Lintel zamienia polską mowę na tekst na Twoim Macu.',
  caption: 'Przy każdym fakcie o dyktowaniu w macOS jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel trzeba zainstalować i nie ma go na iPhonie.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz dyktowanie w macOS, jeśli',
    them: [
      { text: 'Wolisz to, co jest wbudowane w macOS i darmowe.', rows: ['built-in', 'free'] },
      { text: 'Dyktujesz też na iPhonie.', rows: ['phone'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Dyktujesz po polsku i dźwięk ma zostać na Macu.',
      'Chcesz też notatek ze spotkań.',
      'Cenisz otwarty kod.',
      'Przyda Ci się też launcher i historia schowka.',
    ],
  },
  faq: ['compare-polish-dictation', 'free', 'dictations-encrypted', 'faq-macos'],
};
