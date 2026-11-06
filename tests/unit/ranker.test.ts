import { describe, expect, it } from 'vitest';
import { items, tree } from '@/content/demos';
import { fold, rank, score } from '@/lib/ranker';

describe('ranker tiers', () => {
  const tierOf = (name: string, q: string) => score(name, fold(q))?.tier ?? 0;

  it.each([
    ['exact', 'Safari', 'safari', 5],
    ['prefix', 'Safari', 'saf', 4],
    ['word start', 'Q4 roadmap.pdf', 'road', 3],
    ['acronym', 'Visual Studio Code', 'vsc', 3],
    ['substring', 'safari-notes.md', 'fari', 2],
    ['fuzzy', 'Screenshot 2026-11-05.png', 'scrn', 1],
  ])('%s match', (_label, name, query, tier) => {
    expect(tierOf(name, query)).toBe(tier);
  });

  it('returns null when the letters are not in order', () => {
    expect(score('Safari', 'zz')).toBeNull();
  });

  it('folds diacritics and the Polish ł', () => {
    expect(fold('Łódź')).toBe('lodz');
    expect(score('Łódź notes', 'lodz')?.tier).toBe(4);
  });

  it('orders a higher tier before a lower one, whatever the frecency would say', () => {
    const ranked = rank(items, 'q4', (i) => i.name).map((r) => r.item.name);
    expect(ranked.slice(0, 4)).toEqual(
      expect.arrayContaining([
        'Q4 roadmap.pdf',
        'Q4 retro notes.md',
        'Q4 revenue.xlsx',
        'Q4 review.key',
      ]),
    );
    const tiers = rank(items, 'sa', (i) => i.name).map((r) => r.score.tier);
    expect([...tiers].sort((a, b) => b - a)).toEqual(tiers);
  });

  it('puts an exact name above a prefix and a prefix above a word start', () => {
    const pool = [{ n: 'My notes' }, { n: 'notes archive' }, { n: 'Notes' }];
    expect(rank(pool, 'notes', (p) => p.n).map((r) => r.item.n)).toEqual([
      'Notes',
      'notes archive',
      'My notes',
    ]);
  });

  it('an empty query ranks nothing', () => {
    expect(rank(items, '   ', (i) => i.name)).toEqual([]);
  });

  it('every folder of the fixture tree has entries', () => {
    for (const entries of Object.values(tree)) expect(entries.length).toBeGreaterThan(0);
  });
});
