import type { VsCopy } from '../../copy';

export const vsAquaVoice: VsCopy = {
  meta: {
    title: 'Lintel vs Aqua Voice: porównanie',
    description:
      'Lintel i Aqua Voice obok siebie: gdzie trafiają dane, konto, cena i urządzenia. Ze źródłami i datami.',
  },
  title: 'Lintel vs Aqua Voice',
  answer: 'Z Lintelem nagrania i notatki domyślnie nie opuszczają Twojego Maca.',
  caption: 'Przy każdym fakcie o Aqua Voice jest numer źródła. Sprawdzone {date}.',
  strongerLead:
    'Lintel nie ma wersji na Windows, telefon ani Maca z Intelem, ani funkcji dla zespołów.',
  choose: {
    title: 'Którą aplikację wybrać',
    themTitle: 'Wybierz Aqua Voice, jeśli',
    them: [
      { text: 'Pracujesz też w Windows albo na telefonie.', rows: ['windows', 'phone'] },
      { text: 'Masz Maca z Intelem.', rows: ['intel'] },
      { text: 'Transkrybujesz gotowe pliki audio.', rows: ['files'] },
      { text: 'Twój zespół chce wspólnych słowników.', rows: ['teamwork'] },
    ],
    usTitle: 'Wybierz Lintela, jeśli',
    us: [
      'Chcesz transkrypcji na Macu, nie na serwerze.',
      'Nie chcesz zakładać konta.',
      'Chcesz notatek ze spotkań za darmo.',
      'Cenisz otwarty kod.',
      'Przyda Ci się też launcher i historia schowka.',
    ],
  },
  faq: ['compare-notes-where', 'download-account', 'compare-bot', 'mac', 'faq-macos'],
};
