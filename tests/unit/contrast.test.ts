import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast } from '@/lib/contrast';

// axe and Lighthouse cannot judge text that sits over the hero canvas ("element contains an image
// node" is reported as incomplete, not as a violation), so every token pair of both themes is
// checked here against WCAG AA (4.5:1 for text).
const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');

function tokens(theme: 'dark' | 'light'): Record<string, string> {
  const out: Record<string, string> = {};
  for (const block of css.matchAll(/:root(\[data-theme="light"\])?\s*\{([^}]*)\}/g)) {
    const isLight = Boolean(block[1]);
    if (isLight && theme === 'dark') continue;
    for (const decl of (block[2] ?? '').matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\b/g)) {
      if (decl[1] && decl[2]) out[decl[1]] = decl[2];
    }
  }
  return out;
}

// [foreground token, background token]: the pairs the page actually renders text with.
const pairs: Array<[string, string]> = [
  ['ink', 'bg'],
  ['muted', 'bg'],
  ['secondary', 'bg'],
  ['accent-text', 'bg'],
  ['ink', 'fill'],
  ['muted', 'fill'],
  ['secondary', 'fill'],
  ['accent-text', 'fill'],
  ['onacc', 'accent'],
];

for (const theme of ['dark', 'light'] as const) {
  describe(`${theme} theme colour tokens meet WCAG AA (4.5:1)`, () => {
    const t = tokens(theme);
    for (const [fg, bg] of pairs) {
      it(`${fg} on ${bg}`, () => {
        const a = t[fg];
        const b = t[bg];
        if (!a || !b) throw new Error(`Token missing in ${theme} theme: ${fg} or ${bg}`);
        expect(contrast(a, b), `${fg} ${a} on ${bg} ${b}`).toBeGreaterThanOrEqual(4.5);
      });
    }
  });
}

describe('contrast helper', () => {
  it('matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('flags a too-dark muted colour, the failure CI is meant to catch', () => {
    expect(contrast('#3a342d', tokens('dark').bg ?? '#161310')).toBeLessThan(4.5);
  });
});
