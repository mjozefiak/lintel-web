import type { HomeCopy } from '../en/home';

/** Strona główna (krok 2.7). */
export const home: HomeCopy = {
  meta: {
    title: 'Lintel: Notatki ze spotkań. Najpierw lokalnie.',
    description:
      'Lintel nagrywa spotkania na Twoim Macu, rozróżnia rozmówców i pisze notatki. Najpierw lokalnie, decyzja jest Twoja.',
  },
  title: 'Spotkanie się kończy. Dalsze kroki są gotowe.',
  lead: 'Lintel nagrywa, rozróżnia rozmówców i pisze notatki. Domyślnie wszystko na Twoim Macu.',
  howLink: 'Zobacz, jak to działa',
  how: {
    title: 'Od rozmowy do kliknięcia w czterech krokach',
    steps: [
      {
        title: 'Słucha na Twoim Macu',
        text: 'Zacznij samodzielnie albo włącz podpowiedzi. Żaden bot nie dołącza do rozmowy.',
      },
      {
        title: 'Pisze notatki',
        text: 'Tematy, decyzje i zadania, z podziałem na rozmówców. Notatki powstają domyślnie na tym Macu, ale możesz wybrać inny model.',
      },
      {
        title: 'Przygotowuje dalsze kroki',
        text: 'Mail, zaproszenie i zgłoszenie jako gotowe karty. Lokalnie wymaga to {memory} pamięci.',
      },
      {
        title: 'Ty zatwierdzasz',
        text: 'Sprawdź kartę, zmień, co chcesz, i kliknij. Bez tego nic nie zostanie wysłane, umówione ani założone.',
      },
    ],
    chips: {
      audio: 'Mikrofon i dźwięk rozmowy',
      languages: 'Polski i angielski',
      speakers: 'Podział na rozmówców',
      encrypted: 'Zapisane na tym Macu, zaszyfrowane',
      mail: 'Mail',
      invite: 'Zaproszenie',
      ticket: 'Zgłoszenie',
      approve: 'Zatwierdź',
      dismiss: 'Odrzuć',
    },
    pill: {
      recording: 'Nagrywanie',
      working: 'Przetwarzanie…',
      ready: 'Gotowe · 3 dalsze kroki',
      open: 'Otwórz',
      caption: 'Wskaźnik Lintela u góry ekranu',
    },
  },
  dictation: {
    title: 'Przytrzymaj klawisz, mów, puść.',
    text: 'Tekst ląduje tam, gdzie kursor. Włącz porządkowanie, a „yyy” zniknie.',
    link: 'Zobacz dyktowanie',
  },
  notes: {
    title: 'Widać, kto co powiedział.',
    text: 'Po polsku i angielsku. Transkrypt w sąsiedniej zakładce.',
    link: 'Zobacz notatki ze spotkań',
  },
  models: {
    title: 'Lokalnie, dopóki nie wybierzesz inaczej.',
    text: 'Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.',
    link: 'Zobacz modele',
  },
  integrations: {
    title: 'Dalsze kroki trafiają tam, gdzie pracujesz',
    link: 'Zobacz integracje',
  },
  privacy: {
    title: 'Najpierw lokalnie. Decyzja jest Twoja.',
    items: [
      { title: 'Nagranie', text: 'Zaszyfrowane. Domyślnie znika po transkrypcji.' },
      { title: 'Notatki', text: 'Zaszyfrowane na dysku.' },
      { title: 'Bez konta', text: 'Nie ma czego zakładać i nie ma się gdzie logować.' },
      { title: 'Bez bota', text: 'Żaden bot nie dołącza do rozmowy.' },
      { title: 'Dalsze kroki', text: 'Każdy czeka na Twoje kliknięcie.' },
    ],
    consent: 'Gdy nagrywasz spotkanie, uprzedź rozmówców. Lintel o tym przypomni.',
  },
  launcher: { title: 'Kilka klawiszy i masz plik.', link: 'Zobacz launcher' },
  questions: { eyebrow: 'Pytania', title: 'Pytania i odpowiedzi' },
  compare: {
    title: 'Porównaj Lintela',
    lead: 'Zestawienie z innymi aplikacjami, z datą sprawdzenia każdego faktu.',
    rows: {
      'vs-granola': 'Notatki i dalsze kroki po spotkaniu',
      'vs-wispr-flow': 'Dyktowanie',
      'vs-raycast': 'Launcher',
    },
  },
  download: {
    title: 'Wypróbuj na następnym spotkaniu',
    titleOther: 'Wypróbuj na swoim Macu',
    text: 'Bez konta i bez rejestracji.',
  },
  faq: [
    'free',
    'mac',
    'home-bot',
    'models-cloud',
    'models-choose',
    'home-actions',
    'home-languages',
    'home-motion',
  ],
};
