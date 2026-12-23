import { catalog } from '@/content/catalog';
import type { Locale } from '@/lib/i18n';

// Decision D4: "local first, your call". A cloud model that the user chooses gets the text, so no sentence
// may promise that nothing leaves the Mac, whatever its wording. The rules look for a quantifier ("nothing",
// „żadne dane”) next to a word for leaving. Polish words are stems, so every case and tense counts.
const words = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, 'iu');
const stems = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})\\p{L}*`, 'iu');
const leaving = {
  en: {
    none: words(
      'nothing|none|not? (?:a |one |any |single |personal |of )*(?:data|text|words?|notes?|transcripts?|files?|content|information)',
    ),
    never: words('never'),
    refuse: words(
      "not|don[’']t|do not|doesn[’']t|does not|won[’']t|will not|wouldn[’']t|would not|can[’']t|cannot|isn[’']t|is not|aren[’']t|are not",
    ),
    leaves: words(
      'leav(?:e|es|ing)|left|upload(?:s|ed|ing)?|stor(?:e|es|ed|ing)|reach(?:es|ed|ing)?|go(?:es|ing)?|went|gone',
    ),
    sends: words('sends?|sent|sending|transmit(?:s|ted)?|shar(?:e|es|ed|ing)'),
    content: words('anything|any|data|text|words|notes?|transcripts?|content'),
    audio: words('audio|sound|voice|recordings?'),
    all: words('everything|all'),
    stays: words('stay(?:s|ed)?|remains?|kept'),
    // "Your data stays on your Mac": the possessive makes it a promise about all of the reader's data.
    // Approved copy says that recordings, transcripts and notes that Lintel creates stay on the Mac.
    // The noun may close a list: "Your audio and text", "Your recordings, transcripts and notes".
    possessive:
      /\byour\s+(?:\p{L}+\s+)?(?:(?:audio|sound|voice|recordings?)(?:,\s+|,?\s+(?:and|or)\s+)(?:your\s+)?)?(?:data|text|words?|notes?|transcripts?|dictations?|content)\b/iu,
    staysOnMac:
      /\b(?:stay(?:s|ing)?|stayed|remain(?:s|ed|ing)?|kept|keep(?:s|ing)?)\b[^.!?]{0,40}?\b(?:on|at)\s+(?:your\s+|this\s+|the\s+)?Mac\b/iu,
    worksOffline: /\b(?:works?|runs?|operates?)\b[^.!?]{0,30}?\boffline\b/iu,
    percentLocal: /\b100\s*%\s*(?:private|local\p{L}*|offline|on[- ]device)\b/iu,
    condition: words('until|unless|before|by default|as long as'),
  },
  pl: {
    none: stems('nic(?!\\p{L})|niczego|żaden|żadn'),
    never: words('nigdy'),
    refuse: words('nie'),
    leaves: stems('opuszcz|opuśc|wychodz|wyjd|wyszł|wgryw|wgra|przechow'),
    sends: stems('wysył|wysła|wyśl|przesył|przesła|prześl|udostępn|przekaz|przekaż|trafi'),
    content: stems('dan(?:e|ych|ymi)(?!\\p{L})|tekst|słow|słów|notat|transkry|treś'),
    audio: stems('dźwięk|audio|nagra|głos'),
    all: stems('wszystk|całoś'),
    stays: stems('zosta|pozosta'),
    possessive:
      /\b(?:twój|twoj|twoi)\p{L}*\s+(?:\p{L}+\s+)?(?:(?:dźwięk|audio|nagra|głos)\p{L}*(?:,\s+|,?\s+(?:i|oraz|lub|ani)\s+)(?:twój\s+|twoj\p{L}*\s+)?)?(?:dan(?:e|ych|ymi)|notat|tekst|słow|słów|transkry|dyktowa(?:nia|ń))/iu,
    staysOnMac:
      /\b(?:zostaj|pozostaj|zosta|pozosta)\p{L}*[^.!?]{0,40}?\bna\s+(?:Twoim\s+|twoim\s+|tym\s+|swoim\s+|swojej\s+)?Macu\b/iu,
    worksOffline:
      /\b(?:działa|działają|działać|funkcjonuje|funkcjonują)\p{L}*\b[^.!?]{0,30}?\boffline\b/iu,
    percentLocal: /\b100\s*%\s*(?:prywatn\p{L}*|lokaln\p{L}*|offline)\b/iu,
    condition: words('dopóki|póki|zanim|przed|chyba że|domyślnie|tak długo'),
  },
} as const satisfies Record<Locale, Record<string, RegExp>>;

/** Honest sentences that the rules above would flag, word for word, each with its reason. */
const honestSentences: ReadonlyMap<string, string> = new Map([
  [
    'Bez tego nic nie zostanie wysłane, umówione ani założone.',
    'Approved copy (`how.step4.text`): it follows “click the card”, so the condition is in the sentence before.',
  ],
  [
    'On this Mac nothing is sent.',
    'Spec, Models page: it describes only the group of models that run on the Mac.',
  ],
]);

/** The sentences of `value` that promise, without a condition, that nothing leaves the Mac. */
export function nothingLeaves(value: string, locale: Locale): string[] {
  const rule = leaving[locale];
  return value.split(/(?<=[.!?…])\s+/u).filter((sentence) => {
    const has = (name: keyof typeof rule) => rule[name].test(sentence);
    if (has('condition') || honestSentences.has(sentence)) return false;
    if (has('none') && (has('leaves') || has('sends'))) return true;
    if (has('all') && has('stays')) return true;
    if (has('possessive') && rule.staysOnMac.test(sentence)) return true;
    if (rule.worksOffline.test(sentence)) return true;
    if (rule.percentLocal.test(sentence)) return true;
    if (has('never')) {
      // Audio alone really stays on the Mac. A promise about text, data or both does not.
      if (has('leaves') && (!has('audio') || has('content'))) return true;
      if (has('sends') && has('content')) return true;
    }
    if (has('refuse')) {
      // "We don’t send your notes anywhere": the same promise with a negated verb.
      if (has('sends') && has('content')) return true;
      if (has('leaves') && (!has('audio') || has('content'))) return true;
    }
    return false;
  });
}

// Names that the v7 copy may use next to those of the catalogue. Copy is in sentence case, so any other
// capital inside a sentence is a name nobody has checked: a model, a vendor or a competitor (R24, B1).
// L0 rule: a false alarm is resolved by an entry here with its reason; the pattern stays generous.
const ordinary = (reason: string, ...list: string[]) => list.map((word) => ({ word, reason }));

const ordinaryWords: readonly { word: string; reason: string }[] = [
  ...ordinary('macOS processor architecture in requirements copy.', 'Apple'),
  ...ordinary('First-person pronoun in demo and product copy.', 'I'),
  ...ordinary('License name in the approved copy (MIT).', 'MIT'),
  ...ordinary('Message window label and preview in the dictation demo.', 'Message'),
  ...ordinary('Weekday in the dictation demo and approved copy.', 'Tuesday', 'Wednesday'),
  ...ordinary('Weekday in the approved meeting-notes copy.', 'Thursday'),
  ...ordinary('Month in the approved launcher benchmark date.', 'October', 'November'),
  // The date of a release is written by `Intl.DateTimeFormat` on every v7 page (Polish months are lower case).
  ...ordinary(
    'Month in a release date.',
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'December',
  ),
  ...ordinary('Megabyte unit in the approved launcher measurement.', 'MB'),
  ...ordinary('Gigabyte unit in the memory line of the Models page.', 'GB'),
  ...ordinary('Checksum name in the release line, shown when the release has one.', 'SHA'),
  ...ordinary('Technical abbreviation in approved models and integrations copy.', 'API', 'URL'),
  ...ordinary('macOS file-system events API named in the approved launcher copy.', 'FSEvents'),
  ...ordinary('Sentence-initial verb about turning add-ons on, on the Launcher page.', 'Włączysz'),
  ...ordinary(
    'Sentence-initial noun about the fields of a card, on Meeting actions.',
    'Card',
    'Pola',
  ),
  ...ordinary(
    'Folders and the permission of macOS, and the verb before them, on the Launcher page.',
    'Allow',
    'Daj',
    'Full',
    'Disk',
    'Access',
    'Documents',
    'Downloads',
    'Desktop',
    'Dokumentach',
    'Pobranych',
    'Biurku',
  ),
  ...ordinary(
    'Abstract page and section nouns in approved copy and menus.',
    'Actions',
    'Automations',
    'Decisions',
    'Details',
    'FAQ',
    'Notes',
    'Topics',
    'Routes',
    'Features',
    'Product',
    'Resources',
    'Trust',
    'Legal',
  ),
  ...ordinary(
    'Product UI words in approved copy and shell labels.',
    'Download',
    'Free',
    'Meeting',
    'Models',
    'Modele',
    'Integrations',
    'Integracje',
    'Files',
    'File',
    'Search',
    'Settings',
    'Launcher',
    'Clipboard',
    'Transcript',
    'Native',
    'Coming',
  ),
  ...ordinary(
    'Words in approved demo and measurement copy.',
    'Their',
    'Ticket',
    'Invite',
    'Email',
    'Dictation',
    'Tematy',
    'Pomiary',
    'Benchmarks',
    'Measured',
    'On',
    'Przez',
    'Via',
    'Bring',
    'Harbor',
  ),
  ...ordinary(
    'Small control labels and words in the dictation demo and shell.',
    'Skip',
    'Replay',
    'Pause',
    'Play',
    'Listening',
    'Design',
    'New',
    'What',
  ),
  ...ordinary(
    'Sentence-initial word in the approved clipboard line (#27) and the key hint of the launcher picture.',
    'Skips',
    'Pomija',
    'Następny',
  ),
  ...ordinary(
    'First word of the approved menu line of the Launcher page, shown in the shell once it is published.',
    'Aplikacje',
  ),
  ...ordinary(
    'Shell controls and plain headings in the v7 look.',
    'Paused',
    'System',
    'Light',
    'Dark',
    'Polish',
    'English',
  ),
  ...ordinary(
    'Polish UI labels and page words in approved copy.',
    'Akcje',
    'Automatyzacje',
    'Bezpieczeństwo',
    'Ciemny',
    'Dyktowanie',
    'Funkcje',
    'Jasny',
    'Modele',
    'Natywnie',
    'Notatki',
    'Pobierz',
    'Pomiń',
    'Porządkuję',
    'Powtórz',
    'Produkt',
    'Słucham',
    'Systemowy',
    'Szczegóły',
    'Transkrypt',
    'Ustawieniach',
    'Wstrzymaj',
    'Wstrzymane',
    'Wznów',
    'Zaproszenie',
    'Zasoby',
    'Zaufanie',
    'Zgłoszenie',
    'Pliki',
    'Schowek',
  ),
  ...ordinary('Sentence start in the approved cloud model sentences (EN).', 'Prefer', 'It'),
  ...ordinary(
    'Sentence start in the approved dictation and cloud model sentences (PL).',
    'Tekst',
    'Lokalnie',
    'Wolisz',
    'Dostanie',
  ),
  ...ordinary(
    'Sentence-initial English words in the approved v7 copy, its tests and the planned phase 2 copy.',
    'All',
    'Alternatives',
    'An',
    'Approve',
    'Approved',
    'Apps',
    'Are',
    'Back',
    'Best',
    'Browse',
    'Change',
    'Check',
    'Choose',
    'Close',
    'Company',
    'Compare',
    'Connect',
    'Create',
    'Directly',
    'Does',
    'Encrypted',
    'Explore',
    'Filenames',
    'Find',
    'Fix',
    'Follow',
    'Get',
    'Go',
    'Help',
    'Hi',
    'Hold',
    'How',
    'In',
    'Is',
    'Let',
    'Local',
    'Logo',
    'Look',
    'Main',
    'Match',
    'Menu',
    'Model',
    'Motion',
    'Next',
    'No',
    'Open',
    'Other',
    'Privacy',
    'Read',
    'Release',
    'Released',
    'Report',
    'Resume',
    'Sample',
    'Saved',
    'Security',
    'See',
    'Send',
    'Setup',
    'Sitemap',
    'Sorry',
    'Source',
    'Speak',
    'Subject',
    'Summarize',
    'Terms',
    'The',
    'Theme',
    'Through',
    'Tidying',
    'To',
    'Trademarks',
    'Turn',
    'Type',
    'Undo',
    'Use',
    'Where',
    'Who',
    'Works',
    'Yes',
    'You',
    'Your',
  ),
  ...ordinary(
    'Sentence-initial Polish words in the approved v7 copy, its tests and the planned phase 2 copy.',
    'Akcja',
    'Animacje',
    'Bez',
    'Bezpośrednio',
    'Cofnij',
    'Cześć',
    'Czy',
    'Do',
    'Gdzie',
    'Indeks',
    'Informacje',
    'Inne',
    'Jak',
    'Karta',
    'Kod',
    'Lista',
    'Logo',
    'Mapa',
    'Menu',
    'Motyw',
    'Mówisz',
    'Nagrania',
    'Nagranie',
    'Najpierw',
    'Naprawić',
    'Następne',
    'Nowa',
    'Odczytaj',
    'Odtwórz',
    'Otwórz',
    'Plakietki',
    'Podgląd',
    'Podjęte',
    'Podsumuj',
    'Pomiar',
    'Porównaj',
    'Pozostałe',
    'Przejdź',
    'Przejrzyj',
    'Przeczytaj',
    'Przegląd',
    'Prywatność',
    'Przykład',
    'Przykładowe',
    'Przytrzymaj',
    'Pytania',
    'Sprawdź',
    'Symulacja',
    'Szukaj',
    'Tak',
    'Temat',
    'Tu',
    'Twoje',
    'Tylko',
    'Wezmę',
    'Wpisz',
    'Wróć',
    'Wszystkie',
    'Wybierz',
    'Wydanie',
    'Wyślij',
    'Wyślę',
    'Właściwie',
    'Warunki',
    'Włącz',
    'Zamknij',
    'Zapisana',
    'Zapisane',
    'Zapisz',
    'Zaproponuję',
    'Zaszyfrowane',
    'Zaszyfrowany',
    'Zatwierdzono',
    'Zatwierdź',
    'Zgłoś',
    'Zgłoszę',
    'Zmień',
    'Znajdź',
    'Znaki',
    'Zobacz',
    'Zróbmy',
  ),
  ...ordinary(
    'Words in the approved meeting-notes copy and demo (owner copy #27, copy deck notes.*, phase 2 table).',
    'Record',
    'Not',
    'Deleted',
    'Meetings',
    'Speakers',
    'Today',
    'Yesterday',
    'Friday',
    'Planning',
    'Customer',
    'Orchard',
    'Onboarding',
    'Agreed',
    'And',
    'Update',
    'Switch',
    'AM',
    'QA',
    'Marek',
    'Spotkania',
    'Spotkanie',
    'Dzisiaj',
    'Wczoraj',
    'Piątek',
    'Planowanie',
    'Cotygodniowy',
    'Rozmowa',
    'Mówcy',
    'Ty',
    'Nagraj',
    'Domyślnie',
    'Przełącz',
    'Zespół',
    'Wysłać',
    'Zaktualizować',
    'Otwarte',
    'Kto',
    'Stronę',
    'Zgoda',
    'Twoim',
  ),
  ...ordinary(
    'Words in the meeting actions demo (copy deck hero.demo.*): its fictional people and its own controls.',
    'Add',
    'Added',
    'Book',
    'Created',
    'Done',
    'Final',
    'Finding',
    'Nothing',
    'Ola',
    'Piotr',
    'Press',
    'Ready',
    'Recording',
    'Sent',
    'Then',
    'Try',
    'Writing',
    'Beta',
    'Dodaj',
    'Dodane',
    'Gotowe',
    'Harbora',
    'Każda',
    'Kliknij',
    'Nagrywanie',
    'Naprawię',
    'Nic',
    'Piszę',
    'Spróbuj',
    'Stan',
    'Szukam',
    'Umówię',
    'Wysłane',
    'Załóż',
    'Założone',
    'Zatwierdzone',
    'Zostało',
    'Zrobione',
  ),
  ...ordinary(
    'The approved menu description of Meeting actions (nav.page.meeting-actions.desc), in the v7 shell.',
    'Dalsze',
  ),
  ...ordinary('Polish prepositions and pronouns in labels.', 'W', 'Na', 'Co'),
  ...ordinary('Language switch codes in the shell.', 'EN', 'PL'),
  ...ordinary('Licence noun in the approved Polish source-link text.', 'Licencja'),
  ...ordinary(
    'Sentence-initial and UI words in the approved copy of the Models page (step 2.5).',
    'Prefer',
    'It',
    'Only',
    'Any',
    'Built',
    'Downloads',
    'Add',
    'Tidy',
    'Standard',
    'If',
    'Can',
    'Lokalnie',
    'Wolisz',
    'Dostanie',
    'Dowolny',
    'Adres',
    'Wbudowany',
    'Pobiera',
    'Lokalne',
    'Twój',
    'Podaj',
    'Ustawienia',
    'Standardowym',
    'Jeśli',
  ),
  // Owner decision 8A: `lib/discovery-names.ts` checks that the name stands only in its approved sentences.
  ...ordinary('Company named in the approved description of the Claude card.', 'Anthropic'),
  ...ordinary('Command-line abbreviation in the approved description of the Claude card.', 'CLI'),
  ...ordinary('Sentence starts in the approved descriptions of the model cards.', 'With', 'Twoją'),
  // Step 2.5, decision 10A: the app's own names, as on the tag v0.1.0-beta.2.
  ...ordinary(
    'Values of “Tidy up my text” in the app settings, named on the Dictation page.',
    'Off',
    'Lekkie',
    'Standardowe',
    'Wyłączone',
    'Porządkuj',
  ),
  ...ordinary('Name of the macOS permission.', 'Accessibility', 'Dostępność'),
  ...ordinary(
    'Words of the two sentences about tidying up and the permission.',
    'Set',
    'Allow',
    'Zezwól',
    'Ciebie',
  ),
];
// Polish nouns by stem; the endings are those of the cases.
const ordinaryStems: readonly { stem: string; reason: string }[] = [
  { stem: 'Lintel', reason: 'Brand name in approved copy.' },
  { stem: 'Mac', reason: 'Mac computer in approved copy.' },
  { stem: 'Mak', reason: 'Polish name of the Mac computer.' },
  { stem: 'Kasi', reason: 'Fictional recipient and speaker in the demos.' },
];
const ending = '(?:a|u|owi|i?em|ie|e|i|y|ę|ą|o|ów|om|ami|ach)?';
const productWords = catalog.flatMap(({ forms }) =>
  forms.flatMap((form) => form.match(/[\p{L}\p{N}]+/gu) ?? []),
);
const known = new RegExp(
  `^(?:${[...ordinaryWords.map(({ word }) => word), ...productWords].join('|')}|(?:${ordinaryStems.map(({ stem }) => stem).join('|')})${ending})$`,
  'u',
);

/**
 * Capitalised words inside a sentence, after a colon or dash, at the start of a sentence or after a full
 * stop, or standing alone in a short label or cell that are no known name. The first word of a sentence
 * counts too ("Deepgram transcribes your meetings."), so ordinary sentence openers live in `ordinaryWords`;
 * a lone capitalised word or a label of capitalised words is a name candidate.
 */
export function unknownNames(value: string): string[] {
  const found = new Set<string>();
  const trimmed = value.trim();
  const label = trimmed.split(/\s+/u).filter(Boolean);
  if (label.length > 0 && label.length <= 4 && !/[.!?]/u.test(trimmed)) {
    const capitalised = label.flatMap((word) => {
      if (word.endsWith(':')) return [];
      const token = word.match(/^\p{Lu}[\p{L}\p{N}]*/u)?.[0];
      return token ? [token] : [];
    });
    if (label.length === 1 && capitalised[0] && capitalised[0].length >= 2) {
      found.add(capitalised[0]);
    } else if (capitalised.length >= 2) {
      for (const word of capitalised) found.add(word);
    }
  }
  const inside =
    /(?<=[\p{L}\p{N},;)’”–—\-:;|/]\s+[(“„‘]?)\p{Lu}[\p{L}\p{N}]*|(?<=[:;|—–-]\s*[(“„‘]?)\p{Lu}[\p{L}\p{N}]*/gu;
  for (const match of value.matchAll(inside)) found.add(match[0]);
  // A sentence opens with a capital whatever the word is, so only the known list tells a name from a verb
  // or a pronoun there. Checked after a full stop too: "Bring your own key. Deepgram works too."
  const sentenceStart = /(?:^|[.!?…]\s+)[«„“"'‘(\[]*\s*(\p{Lu}[\p{L}\p{N}]+)/gmu;
  for (const match of value.matchAll(sentenceStart)) found.add(match[1]!);
  return [...found].filter((word) => !known.test(word));
}
