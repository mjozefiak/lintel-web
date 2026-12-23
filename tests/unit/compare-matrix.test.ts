import { describe, expect, it } from 'vitest';
import { comparisonFor, highlights, matrix } from '@/content/compare-matrix';
import type { CompetitorId } from '@/content/competitors';

describe('who has what', () => {
  it.each(Object.keys(highlights) as CompetitorId[])(
    '%s: four cards, then every other row once',
    (id) => {
      const { highlights: cards, groups } = comparisonFor(id);
      expect(cards).toHaveLength(4);
      for (const { lintel, other } of cards) {
        expect(lintel.mark).toBe('yes');
        expect(['no', 'partly']).toContain(other.mark);
      }
      const shown = [...cards, ...groups.flatMap(({ rows }) => rows)].map((row) => row.id);
      const all = matrix.flatMap(({ rows }) => rows.filter(({ others }) => others[id]));
      expect([...shown].sort()).toEqual(all.map((row) => row.id).sort());
      expect(groups.every(({ rows }) => rows.length > 0)).toBe(true);
      // The page never hides where the other app is stronger.
      expect(
        groups
          .flatMap(({ rows }) => rows)
          .some(({ lintel, other }) => lintel.mark === 'no' && other.mark === 'yes'),
      ).toBe(true);
    },
  );

  it('says which part of a "partly" is meant, in both languages', () => {
    for (const { others, lintel } of matrix.flatMap(({ rows }) => rows))
      for (const side of [lintel, ...Object.values(others)])
        if (side.mark === 'partly') expect(side.note?.en && side.note.pl).toBeTruthy();
  });
});
