/**
 * A word of one letter (Polish a, i, o, u, w, z; English a, I) stays with the word after it, so no line of
 * a heading ends with it. The space between them becomes one that does not break.
 */
export const keepShortWords = (text: string): string =>
  text.replace(/(?<=^|\s)([aiouwzAIOUWZ]) /g, '$1\u00a0');
