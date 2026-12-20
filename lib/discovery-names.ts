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

/** Compile once per audit. Only the longest registered form owns an occurrence. */
export function catalogNameMatcher(
  products: readonly CatalogProduct[],
  isAllowed: (id: string) => boolean,
): (value: string) => string[] {
  type Named = {
    name: string;
    allowed: boolean;
    ignores: NonNullable<CatalogProduct['ignoreWords']>;
  };
  const names = new Map<string, Named>(
    otherModelNames.map((name) => [normalize(name), { name, allowed: false, ignores: [] }]),
  );
  const stems = new Map<string, Named>();
  const addStem = (entry: Named, forms: string[]) => {
    for (const form of forms) {
      const stem = normalize(form);
      stems.set(stem, entry);
      stems.set(stem.replace(/[aeiouyąęó]$/u, ''), entry);
    }
  };
  for (const [name, ...aliases] of competitors) {
    const entry = { name, allowed: false, ignores: [] };
    const variants: string[] = [];
    for (const form of [name, ...aliases]) {
      const normalized = normalize(form);
      for (const separator of [' ', '-', '']) variants.push(normalized.replaceAll(' ', separator));
    }
    for (const variant of new Set(variants)) {
      names.set(variant, entry);
      addStem(entry, [variant]);
    }
  }
  for (const { id, name, forms, ignoreWords = [] } of products) {
    const entry = { name, allowed: isAllowed(id), ignores: ignoreWords };
    for (const form of forms) names.set(normalize(form), entry);
    addStem(entry, [name, ...forms]);
  }
  const exact = matching(names.keys());
  const legacyModels = new RegExp(
    legacyModelStems.map((name) => (name === 'Phi' ? 'phi(?=-?\\d)' : normalize(name))).join('|'),
    'gu',
  );
  const modelLabels = new Map(legacyModelStems.map((name) => [normalize(name), name]));
  const prefixes = stems.size ? matching(stems.keys(), '[\\p{L}\\p{M}]+') : undefined;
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
    const unmatched = text.replace(exact, (term: string, offset: number) => {
      const entry = names.get(term)!;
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
