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
    leaves: words('leav(?:e|es|ing)|left|upload(?:s|ed|ing)?|stor(?:e|es|ed|ing)'),
    sends: words('sends?|sent|sending|transmit(?:s|ted)?|shar(?:e|es|ed|ing)'),
    content: words('anything|any|data|text|words|notes?|transcripts?|content'),
    audio: words('audio|sound|voice|recordings?'),
    all: words('everything|all'),
    stays: words('stay(?:s|ed)?|remains?|kept'),
    condition: words('until|unless|before|by default'),
  },
  pl: {
    none: stems('nic(?!\\p{L})|niczego|żaden|żadn'),
    never: words('nigdy'),
    leaves: stems('opuszcz|opuśc|wychodz|wyjd|wyszł|wgryw|wgra|przechow'),
    sends: stems('wysył|wysła|wyśl|przesył|przesła|prześl|udostępn|przekaz|przekaż|trafi'),
    content: stems('dan(?:e|ych|ymi)(?!\\p{L})|tekst|słow|słów|notat|transkry|treś'),
    audio: stems('dźwięk|audio|nagra|głos'),
    all: stems('wszystk|całoś'),
    stays: stems('zosta|pozosta'),
    condition: words('dopóki|póki|zanim|przed|chyba że|domyślnie'),
  },
} as const satisfies Record<Locale, Record<string, RegExp>>;

/** The sentences of `value` that promise, without a condition, that nothing leaves the Mac. */
export function nothingLeaves(value: string, locale: Locale): string[] {
  const rule = leaving[locale];
  return value.split(/(?<=[.!?…])\s+/u).filter((sentence) => {
    const has = (name: keyof typeof rule) => rule[name].test(sentence);
    if (has('condition')) return false;
    if (has('none') && (has('leaves') || has('sends'))) return true;
    if (has('all') && has('stays')) return true;
    if (has('never')) {
      // Audio alone really stays on the Mac. A promise about text, data or both does not.
      if (has('leaves') && (!has('audio') || has('content'))) return true;
      if (has('sends') && has('content')) return true;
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
  ...ordinary('Megabyte unit in the approved launcher measurement.', 'MB'),
  ...ordinary('Technical abbreviation in approved models and integrations copy.', 'API', 'URL'),
  ...ordinary('macOS file-system events API named in the approved launcher copy.', 'FSEvents'),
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
  ...ordinary('Polish prepositions and pronouns in labels.', 'W', 'Na', 'Co'),
  ...ordinary('Language switch codes in the shell.', 'EN', 'PL'),
  ...ordinary('Licence noun in the approved Polish source-link text.', 'Licencja'),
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
 * Capitalised words inside a sentence, after a colon or dash, or standing alone in a short label or cell
 * that are no known name. The first word of a sentence never counts; a lone capitalised word or a label
 * of capitalised words is a name candidate.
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
  return [...found].filter((word) => !known.test(word));
}
