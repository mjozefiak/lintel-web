import { describe, expect, it } from 'vitest';
import { BUDGETS, budgetProblems } from '../../scripts/size.mjs';

describe('byte budgets', () => {
  const ok = { html: 10_000, eagerJs: 100_000, eagerCss: 8_000, largestLazyChunk: 40_000 };

  it('match ADR 0001', () => {
    expect(BUDGETS).toEqual({
      html: 80 * 1024,
      eagerJs: 150 * 1024,
      eagerCss: 20 * 1024,
      largestLazyChunk: 45 * 1024,
    });
  });

  it('pass inside the limits and name each exceeded budget', () => {
    expect(budgetProblems(ok)).toEqual([]);
    expect(budgetProblems({ ...ok, eagerJs: 151 * 1024, html: 81 * 1024 })).toHaveLength(2);
    expect(budgetProblems({ ...ok, largestLazyChunk: 46 * 1024 })[0]).toContain('largestLazyChunk');
  });
});
