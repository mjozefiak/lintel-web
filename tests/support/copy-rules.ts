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
    leaves: words('leav(?:e|es|ing)|left|upload(?:s|ed|ing)?'),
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
    leaves: stems('opuszcz|opuśc|wychodz|wyjd|wyszł|wgryw|wgra'),
    sends: stems('wysył|wysła|wyśl|przesył|przesła|prześl|udostępn|przekaz|przekaż'),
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
    // The audio really never leaves; and "Lintel never sends a card by itself" is about actions.
    return has('never') && !has('audio') && (has('leaves') || (has('sends') && has('content')));
  });
}

// Names that the v7 copy may use next to those of the catalogue. Copy is in sentence case, so any other
// capital inside a sentence is a name nobody has checked: a model, a vendor or a competitor (R24, B1).
// Add a word here only when it is none of these.
const ordinaryWords = ['Apple', 'I', 'MIT', 'Message', 'Space', 'Tuesday', 'Wednesday'];
// Polish nouns by stem; the endings are those of the cases.
const ordinaryStems = ['Lintel', 'Mac', 'Mak', 'Kasi'];
const ending = '(?:a|u|owi|i?em|ie|i|y|ę|ą|o|ów|om|ami|ach)?';
const productWords = catalog.flatMap(({ forms }) =>
  forms.flatMap((form) => form.match(/[\p{L}\p{N}]+/gu) ?? []),
);
const known = new RegExp(
  `^(?:${[...ordinaryWords, ...productWords].join('|')}|(?:${ordinaryStems.join('|')})${ending})$`,
  'u',
);

/** Capitalised words inside a sentence that are no known name. The first word of a sentence never counts. */
export function unknownNames(value: string): string[] {
  const inside = value.matchAll(/(?<=[\p{L}\p{N},;)’”–—-]\s+[(“„‘]?)\p{Lu}[\p{L}\p{N}]*/gu);
  return [...new Set([...inside].map(([word]) => word))].filter((word) => !known.test(word));
}
