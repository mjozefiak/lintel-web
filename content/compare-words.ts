// The words of `compare-matrix.ts` by copy key, `pages.compare.matrix.*`: what the claims registry, the copy
// tests and the freshness check read. A page takes them from the matrix itself. Plain Node reads this file too.
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { markWords, matrix } from './compare-matrix.ts';

export function matrixWords(locale: 'en' | 'pl') {
  const rows = matrix.flatMap((group) => group.rows);
  const others: Record<string, Record<string, string>> = {};
  for (const row of rows)
    for (const [competitor, { note }] of Object.entries(row.others))
      if (note) (others[competitor] ??= {})[row.id] = note[locale];
  return {
    marks: Object.fromEntries(
      Object.entries(markWords).map(([mark, word]) => [mark, word[locale]]),
    ),
    groups: Object.fromEntries(matrix.map(({ id, title }) => [id, title[locale]])),
    rows: Object.fromEntries(
      rows.map(({ id, label, lintel }) => [
        id,
        { label: label[locale], ...(lintel.note ? { lintel: lintel.note[locale] } : {}) },
      ]),
    ),
    others,
  };
}
