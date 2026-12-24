import type { CatalogProduct } from '@/content/catalog';

// Model names restricted before the catalogue. They have no catalogue claim.
const otherModelNames = [
  'Qwen',
  'Parakeet',
  'Whisper',
  'Llama',
  'GPT',
  'Gemma',
  'Phi',
  'Silero',
  'Anthropic',
  'OpenAI',
];
// R6 names reserved for the competitor registry (step 4.1).
const competitors: readonly (readonly [string, ...string[]])[] = [
  ['Granola'],
  ['Otter'],
  ['Fireflies'],
  ['Circleback', 'Circle back'],
  ['Wispr Flow'],
  ['Superwhisper', 'Super Whisper'],
  ['MacWhisper', 'Mac Whisper'],
  ['Aqua Voice'],
  ['Apple Dictation'],
  ['Raycast', 'Ray cast', 'Raycaście'],
];
// The original demo rule also caught names embedded in words, even in lowercase.
// Check these only after registered catalogue forms have claimed their occurrences.
const legacyModelStems = [...otherModelNames, 'Claude', 'Mistral', 'Ollama'];
const word = '[\\p{L}\\p{M}\\p{N}]';
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (text: string) =>
  text
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/\s+/gu, ' ');
const normalize = (text: string) => clean(text).toLowerCase();
const byLength = (a: string, b: string) => b.length - a.length;

function matching(keys: Iterable<string>, suffix = '') {
  const pattern = [...keys].sort(byLength).map(escape).join('|');
  return new RegExp(`(?<!${word})(${pattern})${suffix}(?!${word})`, 'gu');
}

/**
 * Compile once per audit. Only the longest registered form owns an occurrence.
 *
 * `shownCompetitors` are the competitors that the text may name, each with its forms, the name first
 * (`competitorForms` in `content/competitors.ts`). Only comparison pages and the links to them name one.
 */
export function catalogNameMatcher(
  products: readonly CatalogProduct[],
  isAllowed: (id: string) => boolean,
  shownCompetitors: readonly (readonly string[])[] = [],
): (value: string) => string[] {
  type Named = {
    name: string;
    allowed: boolean;
    ignores: NonNullable<CatalogProduct['ignoreWords']>;
  };
  const names = new Map<string, Named>(
    otherModelNames.map((name) => {
      const key = normalize(name);
      // Such a name stands only in a sentence that a product registers for it (`ignoreWords`).
      const ignores = products.flatMap(({ ignoreWords = [] }) =>
        ignoreWords.filter(({ word }) => normalize(word) === key),
      );
      return [key, { name, allowed: false, ignores }];
    }),
  );
  const stems = new Map<string, Named>();
  const wildcardStems: { source: string; entry: Named }[] = [];
  const addStem = (entry: Named, forms: string[]) => {
    for (const form of forms) {
      const stem = normalize(form);
      if (stem.includes('*')) {
        const source = stem
          .split('*')
          .map((part) => escape(part))
          .join('[\\p{L}\\p{M}]*');
        wildcardStems.push({ source, entry });
        continue;
      }
      stems.set(stem, entry);
      stems.set(stem.replace(/[aeiouyąęó]$/u, ''), entry);
    }
  };
  for (const [name, ...aliases] of competitors) {
    const shown = shownCompetitors.find(([first]) => first === name);
    const entry = { name, allowed: shown !== undefined, ignores: [] };
    const variants: string[] = [];
    for (const form of [name, ...aliases]) {
      const normalized = normalize(form);
      for (const separator of [' ', '-', '']) variants.push(normalized.replaceAll(' ', separator));
    }
    for (const variant of new Set(variants)) {
      names.set(variant, entry);
      addStem(entry, [variant]);
    }
    for (const form of shown ?? []) names.set(normalize(form), entry);
  }
  for (const { id, name, forms, polishStems = [], ignoreWords = [] } of products) {
    const entry = { name, allowed: isAllowed(id), ignores: ignoreWords };
    for (const form of forms) names.set(normalize(form), entry);
    addStem(entry, [name, ...forms, ...polishStems]);
  }
  const exact = matching(names.keys());
  const legacyModels = new RegExp(
    legacyModelStems.map((name) => (name === 'Phi' ? 'phi(?=-?\\d)' : normalize(name))).join('|'),
    'gu',
  );
  const modelLabels = new Map(legacyModelStems.map((name) => [normalize(name), name]));
  const prefixes = stems.size ? matching(stems.keys(), '[\\p{L}\\p{M}]+') : undefined;
  const patterns = wildcardStems.sort((a, b) => b.source.length - a.source.length);
  const wildcards = patterns.length
    ? new RegExp(
        `(?<!${word})(?:${patterns.map(({ source }) => `(${source})`).join('|')})(?!${word})`,
        'gu',
      )
    : undefined;
  const ignored = (entry: Named, term: string, text: string, offset: number) =>
    entry.ignores.some(({ word, inText, reason }) => {
      if (!reason?.trim()) return false;
      const phrase = normalize(inText);
      const at = phrase.indexOf(normalize(word));
      return normalize(word) === term && at >= 0 && text.startsWith(phrase, offset - at);
    });

  return (value) => {
    const issues = new Set<string>();
    const original = clean(value);
    const text = original.toLowerCase();
    const claimed: (Named | undefined)[] = new Array(text.length);
    const unmatched = text.replace(exact, (term: string, _stem: string, offset: number) => {
      const entry = names.get(term)!;
      claimed.fill(entry, offset, offset + term.length);
      if (!entry.allowed && !ignored(entry, term, text, offset)) issues.add(entry.name);
      return ' '.repeat(term.length);
    });
    if (prefixes) {
      for (const match of unmatched.matchAll(prefixes)) {
        const [term, stem] = match;
        const entry = stems.get(stem!)!;
        if (!ignored(entry, term, text, match.index))
          issues.add(`${entry.name} (unregistered form: ${term})`);
      }
    }
    if (wildcards) {
      for (const match of text.matchAll(wildcards)) {
        const start = match.index;
        const term = match[0];
        const group = match.findIndex((part, index) => index > 0 && part !== undefined);
        const entry = patterns[group - 1]!.entry;
        let exactOwned = true;
        for (let index = 0; index < term.length; index++) {
          if (claimed[start + index] !== entry) {
            exactOwned = false;
            break;
          }
        }
        if (!exactOwned && !ignored(entry, term, text, start))
          issues.add(`${entry.name} (unregistered form: ${term})`);
      }
    }
    for (const [model] of unmatched.matchAll(legacyModels)) issues.add(modelLabels.get(model)!);
    // Detect catalogue names embedded in CamelCase words such as MacJira.
    const compounds = [...unmatched.matchAll(/[\p{L}\p{M}\p{N}]+/gu)]
      .map(({ 0: term, index }) => original.slice(index, index + term.length))
      .filter((term) => /[\p{Ll}\p{M}][\p{Lu}]/u.test(term))
      .map((term) => term.replace(/([\p{Ll}\p{M}])([\p{Lu}])/gu, '$1 $2'));
    for (const compound of compounds) {
      exact.lastIndex = 0;
      for (const [term] of normalize(compound).matchAll(exact)) {
        const entry = names.get(term)!;
        if (!entry.allowed) issues.add(entry.name);
      }
    }
    return [...issues];
  };
}

export function unshippedCatalogNames(
  value: string,
  products: readonly CatalogProduct[],
  isAllowed: (id: string) => boolean,
): string[] {
  return catalogNameMatcher(products, isAllowed)(value);
}
