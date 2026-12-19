import type { CatalogProduct } from '@/content/catalog';

// Model names already restricted in ordinary copy before the launch catalogue. None has a
// catalogue claim. Use the same matcher so pre-existing restrictions also cover discovery text.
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

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/([\p{Ll}\p{M}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .replace(/(\p{L})(\p{N})|(\p{N})(\p{L})/gu, '$1$3 $2$4')
    .replace(/\s+/gu, ' ')
    .toLowerCase();
}

export function unshippedCatalogNames(
  value: string,
  products: readonly CatalogProduct[],
  isAllowed: (id: string) => boolean,
): string[] {
  const names = new Map(otherModelNames.map((name) => [normalize(name), { name, allowed: false }]));
  for (const { id, name, polishName, aliases = [] } of products) {
    const allowed = isAllowed(id);
    for (const spelling of [name, polishName, ...aliases]) {
      if (!spelling) continue;
      const key = normalize(spelling);
      const previous = names.get(key);
      names.set(key, { name, allowed: allowed && (previous?.allowed ?? true) });
    }
  }
  const alternatives = [...names.keys()]
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const boundary = '[\\p{L}\\p{M}\\p{N}]';
  const matcher = new RegExp(`(?<!${boundary})(?:${alternatives.join('|')})(?!${boundary})`, 'gu');
  return [
    ...new Set(
      (normalize(value).match(matcher) ?? []).flatMap((match) => {
        const entry = names.get(match)!;
        return entry.allowed ? [] : [entry.name];
      }),
    ),
  ];
}
