import type { VsCopy } from '../../copy';

export const vsRaycast: VsCopy = {
  meta: {
    title: 'Lintel vs Raycast: porównanie',
    description:
      'Lintel i Raycast obok siebie: spotkania, dyktowanie, launcher i cena. Ze źródłami i datami.',
  },
  title: 'Lintel vs Raycast',
  answer: 'Lintel nagrywa spotkania i robi z nich notatki. Ma też launcher.',
  caption: 'Przy każdym fakcie o Raycaście jest numer źródła. Sprawdzone {date}.',
  strongerLead: 'Lintel nie ma rozszerzeń, pracy zespołowej ani wersji na Windows i iPhone’a.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Raycasta, jeśli',
    them: [
      { text: 'Potrzebujesz rozszerzeń do launchera.', rows: ['extensions'] },
      { text: 'Chcesz wstawiać gotowe fragmenty tekstu.', rows: ['snippets'] },
      { text: 'Pracujesz też w Windows albo na iPhonie.', rows: ['windows', 'phone'] },
      { text: 'Twój zespół chce wspólnych poleceń.', rows: ['teamwork'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz notatek ze spotkań bez osobnej aplikacji.',
      'Wolisz dyktować bez wysyłania dźwięku do chmury.',
      'Szukasz darmowego dyktowania.',
      'Cenisz otwarty kod.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'clipboard-history-encrypted', 'mac', 'faq-macos'],
};
