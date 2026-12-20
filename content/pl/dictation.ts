import type { FeatureCopy } from '../copy';

export const dictation = {
  meta: {
    title: 'Dyktowanie na Macu | Lintel',
    description: 'Zobacz przykładowe dyktowanie maila. Porównaj wypowiedź z gotową wiadomością.',
  },
  title: 'Dyktowanie',
  answer:
    'Przytrzymaj klawisz, mów, puść. Tekst ląduje tam, gdzie kursor. Włącz porządkowanie, a „yyy” zniknie.',
  steps: [
    { text: 'Przytrzymaj skrót i mów.' },
    { text: 'Puść. Lintel może uporządkować tekst.' },
    { text: 'Tekst trafia tam, gdzie kursor, w dowolnej aplikacji.' },
  ],
  details: [
    { text: 'Domyślny skrót to ⌥ Space.' },
    {
      text: 'Lintel może uporządkować tekst w trybie Standard. Porządkowanie jest domyślnie wyłączone.',
    },
    { text: 'Do wklejania tekstu Lintel potrzebuje uprawnienia Dostępności.' },
  ],
  leaves: [
    'Lokalnie, dopóki nie wybierzesz inaczej.',
    'Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.',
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
