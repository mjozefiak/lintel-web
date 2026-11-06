/**
 * Copy and fictional data of the interactive demos. Every string is a pair `[English, Polish]`, so a
 * missing translation is a type error and `tests/unit/demos-content.test.ts` checks the rest.
 * The data is fictional on purpose; it never comes from a real meeting.
 */
import type { Locale } from '@/lib/i18n';

export type Pair = readonly [string, string];

export function pick(pair: Pair, locale: Locale): string {
  return pair[locale === 'pl' ? 1 : 0];
}

export type Author = 'ai' | 'you' | 'stt';
export type NoteBlock =
  | { id: string; author: Author; kind: 'h'; text: Pair }
  | { id: string; author: Author; kind: 'p' | 'li'; text: Pair; at?: string }
  | { id: string; author: Author; kind: 'tasks' };
export type TaskRow = {
  id: string;
  title: Pair;
  owner: string;
  due: Pair;
  at: string | null;
};
export type TranscriptLine = { who: string; at: string; text: Pair };
export type NoteComment = {
  id: number;
  block: string;
  quote: Pair | string;
  text: Pair | string;
  by: 'ai' | 'you';
  at: string;
  status: 'open' | 'resolved' | 'skipped' | 'demo';
};
export type HistoryEntry = {
  by: Author;
  at: string;
  text: Pair;
  compare?: readonly [Pair, Pair];
};
export type NoteData = {
  id: string;
  kind: 'meeting' | 'dictation';
  group: 0 | 1;
  dot: 'ok' | 'att' | 'mute';
  title: Pair;
  line: Pair;
  sub: Pair | null;
  subTone?: 'acc' | 'att';
  chips: readonly Pair[];
  secondLayer: Pair;
  blocks: readonly NoteBlock[];
  tasks?: readonly TaskRow[];
  transcript: readonly TranscriptLine[];
  raw?: Pair;
  comments: readonly NoteComment[];
  history: readonly HistoryEntry[];
};

export const notes: readonly NoteData[] = [
  {
    id: 'orch',
    kind: 'meeting',
    group: 0,
    dot: 'ok',
    title: ['Orchard weekly sync', 'Cotygodniowy sync Orchard'],
    line: ['14:05 · 42 min · Zoom', '14:05 · 42 min · Zoom'],
    sub: ['Edited by you 15:02', 'Edytowane przez Ciebie 15:02'],
    subTone: 'acc',
    chips: [
      ['3 Nov, 14:05', '3 lis, 14:05'],
      ['42 min', '42 min'],
      ['Zoom', 'Zoom'],
      ['Kasia · Marek · You', 'Kasia · Marek · Ty'],
    ],
    secondLayer: ['Transcript', 'Transkrypt'],
    blocks: [
      { id: 'b1', author: 'ai', kind: 'h', text: ['Summary', 'Podsumowanie'] },
      {
        id: 'b2',
        author: 'ai',
        kind: 'p',
        text: [
          'The team agreed to ship the new onboarding on 12 Nov and to postpone the pricing page.',
          'Zespół uzgodnił wypuszczenie nowego onboardingu 12 listopada i przesunięcie strony cennika.',
        ],
        at: '12:41',
      },
      { id: 'b3', author: 'ai', kind: 'h', text: ['Decisions', 'Decyzje'] },
      {
        id: 'b4',
        author: 'ai',
        kind: 'li',
        text: ['Ship onboarding on 12 Nov.', 'Wypuścić onboarding 12 listopada.'],
        at: '12:42',
      },
      {
        id: 'b5',
        author: 'you',
        kind: 'li',
        text: [
          'Pricing page moves to the next sprint (Marek confirmed).',
          'Strona cennika przechodzi do następnego sprintu (potwierdził Marek).',
        ],
      },
      { id: 'b6', author: 'ai', kind: 'h', text: ['Tasks', 'Zadania'] },
      { id: 'b7', author: 'ai', kind: 'tasks' },
      { id: 'b8', author: 'ai', kind: 'h', text: ['Open questions', 'Otwarte pytania'] },
      {
        id: 'b9',
        author: 'ai',
        kind: 'li',
        text: ['Who reviews the Polish translation?', 'Kto sprawdza polskie tłumaczenie?'],
        at: '12:46',
      },
    ],
    tasks: [
      {
        id: 'T1',
        title: ['Update the release checklist', 'Zaktualizować checklistę wydania'],
        owner: 'Kasia',
        due: ['Thu', 'czw.'],
        at: '12:44',
      },
      {
        id: 'T2',
        title: ['Send the demo build to QA', 'Wysłać build demo do QA'],
        owner: 'Marek',
        due: ['today', 'dziś'],
        at: '12:43',
      },
      {
        id: 'T3',
        title: ['Ask legal about the pricing copy', 'Zapytać prawników o tekst cennika'],
        owner: 'Kasia',
        due: ['—', '—'],
        at: null,
      },
    ],
    transcript: [
      {
        who: 'Kasia',
        at: '12:40',
        text: [
          'Are we shipping the new onboarding on the twelfth?',
          'Wypuszczamy nowy onboarding dwunastego?',
        ],
      },
      {
        who: 'Marek',
        at: '12:41',
        text: ['Yes. And the pricing page waits.', 'Tak. A stronę cennika odkładamy.'],
      },
      {
        who: 'You',
        at: '12:42',
        text: ['Fine, ship on the twelfth.', 'Dobrze, wypuszczamy dwunastego.'],
      },
      {
        who: 'Marek',
        at: '12:43',
        text: ['I will send the demo build to QA today.', 'Wyślę dziś build demo do QA.'],
      },
      {
        who: 'Kasia',
        at: '12:44',
        text: [
          'I will update the release checklist by Thursday.',
          'Zaktualizuję checklistę wydania do czwartku.',
        ],
      },
      {
        who: 'Kasia',
        at: '12:46',
        text: ['Who reviews the Polish translation?', 'Kto sprawdza polskie tłumaczenie?'],
      },
    ],
    comments: [
      {
        id: 1,
        block: 'b5',
        quote: ['next sprint', 'następnego sprintu'],
        text: ['Which sprint? Name it.', 'Który sprint? Podaj go.'],
        by: 'you',
        at: '14:58',
        status: 'open',
      },
      {
        id: 2,
        block: 'b7',
        quote: ['Thu', 'czw.'],
        text: ['Give the date.', 'Podaj datę.'],
        by: 'you',
        at: '14:59',
        status: 'open',
      },
      {
        id: 3,
        block: 'b7',
        quote: ['T2', 'T2'],
        text: ['Added the owner to T2.', 'Dodano właściciela do T2.'],
        by: 'ai',
        at: '14:57',
        status: 'resolved',
      },
    ],
    history: [
      {
        by: 'you',
        at: '15:02',
        text: ['Edited 2 blocks, added task T3', 'Zmieniono 2 bloki, dodano zadanie T3'],
        compare: [
          [
            'Pricing page moves to the next sprint.',
            'Strona cennika przechodzi do następnego sprintu.',
          ],
          [
            'Pricing page moves to the next sprint (Marek confirmed).',
            'Strona cennika przechodzi do następnego sprintu (potwierdził Marek).',
          ],
        ],
      },
      {
        by: 'ai',
        at: '14:52',
        text: [
          'Wrote the notes · local model · prompt v3',
          'Napisał notatki · model lokalny · prompt v3',
        ],
      },
      {
        by: 'stt',
        at: '14:51',
        text: [
          'Transcript · on this Mac · speakers separated',
          'Transkrypt · na tym Macu · rozdzieleni mówcy',
        ],
      },
    ],
  },
  {
    id: 'call',
    kind: 'meeting',
    group: 1,
    dot: 'att',
    title: ['Customer call', 'Rozmowa z klientem'],
    line: ['16:40 · 31 min · Teams', '16:40 · 31 min · Teams'],
    sub: ['Interrupted · finish it', 'Przerwane · dokończ'],
    subTone: 'att',
    chips: [
      ['2 Nov, 16:40', '2 lis, 16:40'],
      ['31 min', '31 min'],
      ['Teams', 'Teams'],
      ['Anna · You', 'Anna · Ty'],
    ],
    secondLayer: ['Transcript', 'Transkrypt'],
    blocks: [
      { id: 'c1', author: 'ai', kind: 'h', text: ['Summary', 'Podsumowanie'] },
      {
        id: 'c2',
        author: 'ai',
        kind: 'p',
        text: [
          'The customer wants an export to Markdown and asked about retention. The call was interrupted before the pricing part.',
          'Klient chce eksportu do Markdown i pytał o retencję. Rozmowa urwała się przed częścią o cenniku.',
        ],
        at: '16:52',
      },
      { id: 'c3', author: 'ai', kind: 'h', text: ['Open questions', 'Otwarte pytania'] },
      {
        id: 'c4',
        author: 'ai',
        kind: 'li',
        text: ['Which plan includes 365-day retention?', 'Który plan obejmuje retencję 365 dni?'],
        at: '16:58',
      },
    ],
    transcript: [
      {
        who: 'Anna',
        at: '16:52',
        text: [
          'Can we export every note as Markdown?',
          'Czy możemy eksportować każdą notatkę do Markdown?',
        ],
      },
      {
        who: 'You',
        at: '16:53',
        text: ['Yes, one note or the whole library.', 'Tak, jedną notatkę albo całą bibliotekę.'],
      },
      {
        who: 'Anna',
        at: '16:58',
        text: ['And how long do you keep them?', 'A jak długo je przechowujecie?'],
      },
    ],
    comments: [],
    history: [
      {
        by: 'ai',
        at: '17:12',
        text: [
          'Wrote the notes · local model · prompt v3',
          'Napisał notatki · model lokalny · prompt v3',
        ],
      },
      {
        by: 'stt',
        at: '17:11',
        text: [
          'Transcript · on this Mac · speakers separated',
          'Transkrypt · na tym Macu · rozdzieleni mówcy',
        ],
      },
    ],
  },
  {
    id: 'dict',
    kind: 'dictation',
    group: 1,
    dot: 'mute',
    title: ['Reminder: renew the domain', 'Przypomnienie: odnowić domenę'],
    line: ['10:02 · 0:07 · Notes', '10:02 · 0:07 · Notes'],
    sub: null,
    chips: [
      ['2 Nov, 10:02', '2 lis, 10:02'],
      ['0:07', '0:07'],
      ['Dictation', 'Dyktowanie'],
    ],
    secondLayer: ['Original', 'Oryginał'],
    blocks: [
      {
        id: 'd1',
        author: 'ai',
        kind: 'p',
        text: [
          'Renew the lintelapp.com domain before the end of the month.',
          'Odnowić domenę lintelapp.com przed końcem miesiąca.',
        ],
      },
    ],
    transcript: [],
    raw: [
      'uh renew the lintelapp dot com domain before the end of the uh month',
      'yyy odnowić domenę lintelapp kropka com przed końcem yyy miesiąca',
    ],
    comments: [],
    history: [
      {
        by: 'ai',
        at: '10:02',
        text: ['Cleaned up · local model', 'Oczyszczono · model lokalny'],
      },
      { by: 'stt', at: '10:02', text: ['Original transcript', 'Oryginalny zapis'] },
    ],
  },
];

/** The history entry the Revise step adds when it rewrites the dated task. */
export const revisedHistory: HistoryEntry = {
  by: 'ai',
  at: '15:10',
  text: [
    'Revised 1 block from the comment “Give the date.”',
    'Poprawiono 1 blok wg komentarza „Podaj datę.”',
  ],
  compare: [
    ['T1 · Due: Thu', 'T1 · Termin: czw.'],
    ['T1 · Due: Thu 13 Nov', 'T1 · Termin: czw. 13 lis'],
  ],
};
export const revisedDue: Pair = ['Thu 13 Nov', 'czw. 13 lis'];

/** Strings of the Notes window chrome. */
export const ui = {
  window: ['Lintel Notes window, interactive demo', 'Okno Notatek Lintela, interaktywne demo'],
  notesLabel: ['Notes', 'Notatki'],
  searchNotes: ['Search notes', 'Szukaj w notatkach'],
  noMatch: ['No notes match.', 'Brak pasujących notatek.'],
  settings: ['Settings', 'Ustawienia'],
  today: ['Today', 'Dzisiaj'],
  yesterday: ['Yesterday', 'Wczoraj'],
  revisedBy: ['Revised by AI 15:10', 'Poprawione przez AI 15:10'],
  editedByYou: ['Edited by you', 'Edytowane przez Ciebie'],
  edit: ['Edit', 'Edytuj'],
  compareVersions: ['Compare versions', 'Porównaj wersje'],
  outline: ['Outline', 'Konspekt'],
  copyMarkdown: ['Copy Markdown', 'Kopiuj Markdown'],
  copied: ['Copied as Markdown (demo)', 'Skopiowano jako Markdown (demo)'],
  hideContent: ['Hide content', 'Ukryj treść'],
  comment: ['Comment', 'Komentarz'],
  commentBlock: ['Comment on this block', 'Skomentuj ten blok'],
  newComment: ['New comment', 'Nowy komentarz'],
  writeComment: ['Write a comment', 'Napisz komentarz'],
  thisBlock: ['this block', 'ten blok'],
  cancel: ['Cancel', 'Anuluj'],
  layer: ['Layer', 'Warstwa'],
  notesLayer: ['Notes', 'Notatki'],
  cleaned: ['Cleaned', 'Po formatowaniu'],
  you: ['You', 'Ty'],
  taskCols: [
    ['Task', 'Zadanie'],
    ['Owner', 'Właściciel'],
    ['Due', 'Termin'],
    ['Source', 'Źródło'],
  ],
  addedByYou: ['added by you', 'dodane przez Ciebie'],
  comments: ['Comments', 'Komentarze'],
  history: ['History', 'Historia'],
  details: ['Details', 'Szczegóły'],
  open: ['Open', 'Otwarte'],
  resolved: ['Resolved', 'Rozwiązane'],
  noComments: [
    'No comments here. Hover a block and press the comment button.',
    'Brak komentarzy. Najedź na blok i wybierz przycisk komentarza.',
  ],
  today2: ['today ', 'dziś '],
  skipped: ['Skipped: you edited this block', 'Pominięto: edytowałeś ten blok'],
  notRewritten: ['Not rewritten in this demo', 'Nie przepisano w tym demo'],
  resolve: ['Resolve', 'Rozwiąż'],
  reopen: ['Reopen', 'Otwórz ponownie'],
  ask: ['Ask agent', 'Zapytaj agenta'],
  noRevise: ['No comments to revise', 'Brak komentarzy do poprawy'],
  agentRule: [
    'The agent rewrites only commented blocks. Your edits stay.',
    'Agent poprawia tylko skomentowane bloki. Twoje zmiany zostają.',
  ],
  all: ['All', 'Wszystko'],
  compare: ['Compare', 'Porównaj'],
  hideCompare: ['Hide comparison', 'Ukryj porównanie'],
  historyNote: [
    'History stays on this Mac, encrypted, as long as the note.',
    'Historia zostaje na tym Macu, zaszyfrowana, tak długo jak notatka.',
  ],
  note: ['Note', 'Notatka'],
  source: ['Source', 'Źródło'],
  language: ['Language', 'Język'],
  speech: ['Speech', 'Mowa'],
  notesModel: ['Notes model', 'Model notatek'],
  onDevice: ['On this Mac', 'Na tym Macu'],
  audio: ['Audio', 'Dźwięk'],
  deleted: ['deleted', 'usunięty'],
  keptUntil: ['Kept until', 'Zachowane do'],
  keptValue: ['1 Feb (90 days)', '1 lut (90 dni)'],
  actions: ['Actions', 'Akcje'],
  saveMd: ['Save .md…', 'Zapisz .md…'],
  regenerate: ['Regenerate notes…', 'Napisz notatki od nowa…'],
  modelReady: ['Notes model ready', 'Model notatek gotowy'],
  encrypted: ['Encrypted on this Mac', 'Zaszyfrowane na tym Macu'],
  noteCount: ['3 notes', '3 notatki'],
  agentWriting: ['Agent writing notes ', 'Agent pisze notatki '],
  inspector: ['Comments and history', 'Komentarze i historia'],
  statusRevise: {
    one: ['Revise with 1 comment', 'Popraw według 1 komentarza'],
    many: ['Revise with {n} comments', 'Popraw według {n} komentarzy'],
  },
  report: {
    base: [
      '{rev} block revised · {skip} skipped (you edited it)',
      '{rev} blok poprawiony · {skip} pominięty (edytowałeś go)',
    ],
    demo: [' · {n} not rewritten in this demo', ' · {n} bez zmian w tym demo'],
  },
  liveNew: ['Comment added', 'Dodano komentarz'],
} as const satisfies Record<string, unknown>;

/** The meeting-recording demo (Record section). */
export const record = {
  label: ['Meeting recording demo', 'Demo nagrywania spotkania'],
  path: ['Today / Orchard weekly sync', 'Dzisiaj / Cotygodniowy sync Orchard'],
  transcript: ['Transcript', 'Transkrypt'],
  notes: ['Notes', 'Notatki'],
  ready: ['Ready', 'Gotowe'],
  recording: ['Recording ', 'Nagrywanie '],
  writing: ['Writing notes with the local model…', 'Piszę notatki lokalnym modelem…'],
  done: [
    'Notes ready · every point checked against the recording',
    'Notatki gotowe · każdy punkt sprawdzony z nagraniem',
  ],
  skip: ['Skip', 'Pomiń'],
  replay: ['Replay', 'Jeszcze raz'],
  model: ['Notes model ready', 'Model notatek gotowy'],
  encrypted: ['Encrypted on this Mac', 'Zaszyfrowane na tym Macu'],
  lines: [
    ['Kasia', '12:40'],
    ['Marek', '12:41'],
    ['You', '12:42'],
    ['Marek', '12:43'],
    ['Kasia', '12:44'],
    ['Kasia', '12:46'],
  ],
  summary: [
    {
      kind: 'h',
      text: ['Summary', 'Podsumowanie'],
    },
    {
      kind: 'p',
      text: [
        'The team agreed to ship the new onboarding on 12 Nov and to postpone the pricing page.',
        'Zespół uzgodnił wypuszczenie nowego onboardingu 12 listopada i przesunięcie strony cennika.',
      ],
      at: '12:41',
    },
    { kind: 'h', text: ['Decisions', 'Decyzje'] },
    {
      kind: 'li',
      text: ['Ship onboarding on 12 Nov.', 'Wypuścić onboarding 12 listopada.'],
      at: '12:42',
    },
    { kind: 'h', text: ['Tasks', 'Zadania'] },
    {
      kind: 'li',
      text: ['Marek: send the demo build to QA today.', 'Marek: wysłać dziś build demo do QA.'],
      at: '12:43',
    },
    {
      kind: 'li',
      text: [
        'Kasia: update the release checklist by Thursday.',
        'Kasia: zaktualizować checklistę wydania do czwartku.',
      ],
      at: '12:44',
    },
    { kind: 'h', text: ['Open questions', 'Otwarte pytania'] },
    {
      kind: 'li',
      text: ['Who reviews the Polish translation?', 'Kto sprawdza polskie tłumaczenie?'],
      at: '12:46',
    },
  ],
} as const;

/** The dictation demo (Dictate section). */
export const dictate = {
  hud: {
    ready: ['Ready', 'Gotowy'],
    listening: ['Listening', 'Słucham'],
    cleaning: ['Cleaning up', 'Porządkuję'],
    done: ['Done', 'Gotowe'],
  },
  raw: [
    'um so the the launch is moved to uh thursday not wednesday',
    'no więc yyy premiera jest przesunięta na czwartek a nie na środę',
  ],
  out: [
    'The launch is moved to Thursday, not Wednesday.',
    'Premiera jest przesunięta na czwartek, nie na środę.',
  ],
  placeholder: ['Your cleaned text appears here.', 'Tu pojawi się oczyszczony tekst.'],
  doc: ['Messages · Team', 'Wiadomości · Zespół'],
  start: ['Start dictating', 'Zacznij dyktować'],
  listening: ['Listening…', 'Słucham…'],
  skip: ['Skip', 'Pomiń'],
  replay: ['Replay', 'Jeszcze raz'],
} as const;

export type Clip = { type: 'text' | 'link'; value: string; app: string; ago: Pair };
export const clips: readonly Clip[] = [
  {
    type: 'text',
    value: 'Meet at 14:30 in the east room. Bring the Q4 numbers.',
    app: 'Messages',
    ago: ['2 min', '2 min'],
  },
  {
    type: 'link',
    value: 'https://github.com/lintel-app/lintel/releases',
    app: 'Safari',
    ago: ['9 min', '9 min'],
  },
  {
    type: 'text',
    value: 'ssh deploy@10.0.4.17 -p 2222',
    app: 'Terminal',
    ago: ['34 min', '34 min'],
  },
  {
    type: 'text',
    value: 'Dzień dobry, w załączniku przesyłam fakturę za październik.',
    app: 'Mail',
    ago: ['1 h', '1 h'],
  },
  { type: 'link', value: 'https://lintelapp.com/pl/', app: 'Chrome', ago: ['3 h', '3 h'] },
  {
    type: 'text',
    value: "SELECT id, title FROM meeting WHERE started_at > date('now','-7 day');",
    app: 'TablePlus',
    ago: ['Yesterday', 'Wczoraj'],
  },
];

export type Item = { name: string; kind: 'app' | 'file'; icon: string; sub: string };
const app = (name: string, icon: string): Item => ({
  name,
  kind: 'app',
  icon,
  sub: 'Application',
});
const file = (name: string, icon: string, sub: string): Item => ({
  name,
  kind: 'file',
  icon,
  sub,
});
export const items: readonly Item[] = [
  app('Safari', 'Sa'),
  app('Slack', 'Sl'),
  app('Terminal', 'Tx'),
  app('Notes', 'Nt'),
  app('Lintel', 'Li'),
  app('Figma', 'Fi'),
  app('Xcode', 'Xc'),
  app('Calendar', 'Ca'),
  app('Messages', 'Ms'),
  app('System Settings', 'Se'),
  app('Spotify', 'Sp'),
  app('Visual Studio Code', 'Vs'),
  app('Google Chrome', 'Ch'),
  file('Q4 roadmap.pdf', 'Pd', '~/Documents'),
  file('invoice-2026-10.pdf', 'Pd', '~/Documents/Finance'),
  file('safari-notes.md', 'Md', '~/Notes'),
  file('lint-rules.md', 'Md', '~/Notes/Dev'),
  file('Screenshot 2026-11-05.png', 'Pn', '~/Desktop'),
  file('Lintel brand guide.key', 'Ky', '~/Design'),
  file('meeting-2026-11-04.md', 'Md', '~/Notes/Meetings'),
  file('quarterly-report.xlsx', 'Pd', '~/Documents'),
  file('Q4 retro notes.md', 'Md', '~/Notes/Meetings'),
  file('Q4 revenue.xlsx', 'Pd', '~/Documents/Finance'),
  file('Q4 review.key', 'Ky', '~/Design'),
];

export const tree: Readonly<Record<string, readonly string[]>> = {
  '~/': ['Desktop/', 'Documents/', 'Downloads/', 'Notes/', 'Design/'],
  '~/Documents/': [
    'Finance/',
    'Q4 roadmap.pdf',
    'Q4 revenue.xlsx',
    'quarterly-report.xlsx',
    'contract-draft.pdf',
  ],
  '~/Notes/': ['Dev/', 'Meetings/', 'safari-notes.md'],
  '~/Desktop/': ['Screenshot 2026-11-05.png', 'todo.txt'],
  '~/Downloads/': ['Lintel-1.0.dmg', 'photo-001.jpg'],
  '~/Design/': ['Lintel brand guide.key', 'icons/'],
};

/** Square badge colours of the launcher rows (the app draws real icons; the replica draws badges). */
export const badgeColors: Readonly<Record<string, string>> = {
  Sa: 'c-sa',
  Sl: 'c-sl',
  Tx: 'c-tx',
  Nt: 'c-nt',
  Li: 'c-li',
  Fi: 'c-fi',
  Xc: 'c-xc',
  Ca: 'c-ca',
  Ms: 'c-ms',
  Se: 'c-se',
  Sp: 'c-sp',
  Vs: 'c-vs',
  Ch: 'c-ch',
  Md: 'c-md',
  Pd: 'c-pd',
  Pn: 'c-pn',
  Ky: 'c-ky',
  Fo: 'c-fo',
};

/** Launcher panel strings (hero launcher stage, files tile, clipboard tile). */
export const panel = {
  placeholder: ['Search apps, files and clipboard', 'Szukaj aplikacji, plików i schowka'],
  searchClipboard: ['Search clipboard', 'Szukaj w schowku'],
  clipboardTag: ['Clipboard', 'Schowek'],
  suggested: ['Suggested', 'Proponowane'],
  recent: ['Recently Used', 'Ostatnio używane'],
  applications: ['Applications', 'Aplikacje'],
  files: ['Files', 'Pliki'],
  folder: ['Folder', 'Folder'],
  filter: ['Filter', 'Filtr'],
  all: ['All', 'Wszystko'],
  text: ['Text', 'Tekst'],
  links: ['Links', 'Linki'],
  results: ['Results', 'Wyniki'],
  preview: ['Preview', 'Podgląd'],
  clipboardHistory: ['Clipboard history', 'Historia schowka'],
  open: ['Open', 'Otwórz'],
  reveal: ['Reveal in Finder', 'Pokaż w Finderze'],
  actions: ['Actions', 'Akcje'],
  paste: ['Paste', 'Wklej'],
  copyOnly: ['Copy only', 'Tylko kopiuj'],
  delete: ['Delete', 'Usuń'],
  close: ['Close', 'Zamknij'],
  noClip: ['Nothing in the clipboard', 'Nic w schowku'],
  noClipHint: ['Copy something, or change the filter.', 'Skopiuj coś albo zmień filtr.'],
  noFolder: ['No such folder', 'Nie ma takiego folderu'],
  noFolderHint: ['Try ~/Documents/.', 'Spróbuj ~/Documents/.'],
  emptyFolder: ['Nothing matches', 'Pusty folder'],
  nothingHere: ['Nothing here', 'Nic tu nie ma'],
  filenamesOnly: [
    'Lintel searches filenames, not file contents.',
    'Lintel szuka po nazwach plików, nie po treści.',
  ],
  noResults: ['No results for “{q}”', 'Brak wyników dla „{q}”'],
  checkSpelling: [
    'Check the spelling. Lintel searches filenames, not file contents.',
    'Sprawdź pisownię. Lintel szuka po nazwach plików, nie po ich treści.',
  ],
  opened: ['Opened ', 'Otwarto '],
  revealed: ['Revealed in Finder: ', 'Pokazano w Finderze: '],
  pasted: ['Pasted into Notes', 'Wklejono do Notatek'],
  deleted: ['Deleted', 'Usunięto'],
  confirmDelete: ['Press ⌃X again to delete', 'Naciśnij ⌃X ponownie, aby usunąć'],
  characters: ['characters', 'znaków'],
  resultsOne: ['{n} result', '{n} wynik'],
  resultsMany: ['{n} results', '{n} wyników'],
  resultsNone: ['No results', 'Brak wyników'],
  hintTry: ['try:', 'spróbuj:'],
  tabFiles: ['files', 'pliki'],
  tabPaths: ['paths', 'ścieżki'],
  searchType: ['Search type', 'Rodzaj wyszukiwania'],
  shortcuts: ['Try the real shortcuts', 'Wypróbuj prawdziwe skróty'],
  keyOpen: ['open the launcher', 'otwórz launcher'],
  keyClip: ['clipboard history', 'historia schowka'],
  keyEsc: ['close', 'zamknij'],
  live: ['Launcher panel, interactive demo', 'Panel launchera, interaktywne demo'],
  filesTile: ['Find files, interactive demo', 'Szukanie plików, interaktywne demo'],
  clipTile: ['Clipboard history, interactive demo', 'Historia schowka, interaktywne demo'],
} as const;

export const filesSample = { files: 'q4 road', paths: '~/Documents/q4' } as const;
export const clipboardSample = { selected: 2 } as const;
