import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '@/lib/contrast';

// axe and Lighthouse cannot judge text that sits over the hero canvas ("element contains an image
// node" is reported as incomplete, not as a violation), so the token pairs are checked here.
const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');

function token(name: string): string {
  const match = new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!match?.[1]) throw new Error(`Token --${name} not found in globals.css`);
  return match[1];
}

describe('colour tokens meet WCAG AA (4.5:1 for body text)', () => {
  const bg = token('bg');
  const pairs: Array<[string, string, string]> = [
    ['ink', 'bg', token('ink')],
    ['muted', 'bg', token('muted')],
    ['accent-text', 'bg', token('accent-text')],
  ];
  for (const [name, on, value] of pairs) {
    it(`${name} on ${on}`, () => {
      expect(contrast(value, bg), `${name} ${value} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('button text on the accent fill', () => {
    expect(contrast(token('onacc'), token('accent'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('contrast helper', () => {
  it('matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('flags a too-dark muted colour, the failure CI is meant to catch', () => {
    expect(contrast('#3a342d', token('bg'))).toBeLessThan(4.5);
  });
});
