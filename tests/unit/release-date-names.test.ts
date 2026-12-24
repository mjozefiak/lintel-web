import { describe, expect, it } from 'vitest';
import { shared as en } from '@/content/en/shared';
import { shared as pl } from '@/content/pl/shared';
import { unknownNames } from '../support/copy-rules';

// Every v7 page writes the date of the release, so the name check must know the month whenever it was.
describe('the date of a release in the name check', () => {
  const months = Array.from({ length: 12 }, (_, month) => new Date(Date.UTC(2027, month, 10)));

  it.each(months)('has no unknown name (%s)', (day) => {
    for (const locale of ['en-GB', 'pl-PL']) {
      const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
        day,
      );
      expect(unknownNames(`Lintel 0.1.0 · Released ${date} · 18 MB`), date).toEqual([]);
      expect(unknownNames(date), date).toEqual([]);
    }
  });

  // The release line shows each fact in an element of its own, so each one starts a text.
  it.each([...en.requirements.split(' · '), ...pl.requirements.split(' · ')])(
    'has no unknown name in the fact %j',
    (fact) => {
      expect(unknownNames(fact)).toEqual([]);
    },
  );

  it('has no unknown name in the checksum line', () => {
    expect(unknownNames(`SHA-256 ${'1cf65f84'.repeat(8)}`)).toEqual([]);
  });
});
