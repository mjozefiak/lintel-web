/**
 * Matching tiers of the launcher replica, in the order the app uses them:
 * exact > prefix > word start (or acronym) > substring > fuzzy. Only the tier order is replicated;
 * frecency never crosses a tier and is out of scope for the demo.
 */
export type Score = { tier: 5 | 4 | 3 | 2 | 1; rank: number; matches: number[] };

export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ł/g, 'l');
}

function range(start: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + i);
}

/** Scores `name` against an already folded query, or returns null when it does not match. */
export function score(name: string, query: string): Score | null {
  const n = fold(name);
  if (n === query) return { tier: 5, rank: 0, matches: range(0, n.length) };
  if (n.startsWith(query)) return { tier: 4, rank: n.length, matches: range(0, query.length) };

  const starts: number[] = [];
  for (const m of n.matchAll(/[a-z0-9]+/g)) starts.push(m.index);
  for (const start of starts) {
    if (n.slice(start, start + query.length) === query) {
      return { tier: 3, rank: start + n.length / 50, matches: range(start, query.length) };
    }
  }
  if (query.length > 1 && query.length <= starts.length) {
    const hits: number[] = [];
    for (let i = 0; i < query.length; i++) {
      const at = starts[i];
      if (at === undefined || n[at] !== query[i]) break;
      hits.push(at);
    }
    if (hits.length === query.length) return { tier: 3, rank: 100 + n.length / 50, matches: hits };
  }

  const at = n.indexOf(query);
  if (at > 0) return { tier: 2, rank: at, matches: range(at, query.length) };

  const matches: number[] = [];
  let j = 0;
  let gaps = 0;
  let last = -1;
  for (let i = 0; i < n.length && j < query.length; i++) {
    if (n[i] === query[j]) {
      if (last >= 0 && i - last > 1) gaps += i - last;
      matches.push(i);
      last = i;
      j++;
    }
  }
  if (j === query.length) return { tier: 1, rank: gaps + n.length / 50, matches };
  return null;
}

export type Ranked<T> = { item: T; score: Score };

/** Ranks `items` for `query` (raw, unfolded): higher tier first, then the lower rank number. */
export function rank<T>(
  items: readonly T[],
  query: string,
  name: (item: T) => string,
): Ranked<T>[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: Ranked<T>[] = [];
  for (const item of items) {
    const s = score(name(item), q);
    if (s) out.push({ item, score: s });
  }
  return out.sort((a, b) => b.score.tier - a.score.tier || a.score.rank - b.score.rank);
}
