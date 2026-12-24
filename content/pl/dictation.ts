import type { FeatureCopy } from '../copy';

export const dictation = {
  meta: {
    title: 'Dyktowanie na Macu | Lintel',
    description: 'Zobacz przykładowe dyktowanie maila. Porównaj wypowiedź z gotową wiadomością.',
  },
  title: 'Dyktowanie',
  answer: 'Jak wygląda podyktowany mail? Porównaj wypowiedziane słowa z gotową wiadomością.',
  steps: [
    { text: 'Przytrzymaj ⌥\u00a0Space, mów, puść.' },
    { text: 'Tekst ląduje tam, gdzie kursor.' },
    { text: 'Włącz porządkowanie, a „yyy” zniknie.' },
  ],
  details: [
    {
      title: 'Co zmienia się w wiadomości',
      text: 'Na poziomie „Standardowe” Lintel uwzględnia Twoją poprawkę: w mailu zostaje tylko środa.',
    },
    { text: '„Porządkuj mój tekst” ustawisz na Wyłączone, Lekkie albo Standardowe.' },
    {
      text: 'Zezwól na Dostępność, aby Lintel mógł wklejać za Ciebie; bez tego tekst tylko się kopiuje.',
    },
  ],
  leaves: [
    'Lokalnie, dopóki nie wybierzesz inaczej. Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.',
    'Zapisane dyktowania są szyfrowane na dysku.',
  ],
  faq: ['license', 'dictations-encrypted', 'mac', 'free'],
  demo: {
    caption: 'Symulacja dyktowania',
    window: 'Nowa wiadomość',
    to: 'Do:',
    recipient: 'Kasia',
    subjectLabel: 'Temat:',
    subject: 'Przegląd projektu',
    heardLabel: 'Twoje słowa',
    /** The parts with `cut` are struck out; the others make up `result`. */
    heard: [
      { text: 'Cześć Kasiu, przegląd projektu jest ' },
      { text: 'we wtorek. Właściwie', cut: true },
      { text: ' w środę. Wezmę' },
      { text: ', yyy,', cut: true },
      { text: ' checklistę wydania.' },
    ],
    result: 'Cześć Kasiu, przegląd projektu jest w środę. Wezmę checklistę wydania.',
    shortcut: '⌥ Space',
    hold: 'Przytrzymaj i mów',
    listening: 'Słucham',
    tidying: 'Porządkuję…',
    done: 'Podgląd wiadomości',
    skip: 'Pomiń',
    replay: 'Powtórz',
  },
} as const satisfies FeatureCopy;
