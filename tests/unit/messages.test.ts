import { describe, expect, it } from 'vitest';
import { claims } from '@/content/claims';
import { answerBlocks, answersFor, featureCopy, pageCopy, type FeatureCopy } from '@/content/copy';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { locales } from '@/lib/i18n';

function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value };
  if (typeof value !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    Object.assign(out, flatten(child, prefix ? `${prefix}.${key}` : key));
  }
  return out;
}

describe('locale parity', () => {
  const english = flatten(en);
  const polish = flatten(pl);

  it('has the same keys in both locales', () => {
    expect(Object.keys(polish).sort()).toEqual(Object.keys(english).sort());
  });

  it('has no empty strings', () => {
    for (const [key, value] of [...Object.entries(english), ...Object.entries(polish)]) {
      expect(value.trim(), key).not.toBe('');
    }
  });

  it('keeps the privacy claim honest (decision D4)', () => {
    const all = [...Object.values(english), ...Object.values(polish)].join(' ').toLowerCase();
    expect(all).not.toContain('nothing is ever uploaded');
    expect(all).not.toContain('nic nigdy nie jest wysyłane');
  });
});

describe('the copy modules of the v7 pages', () => {
  const english = flatten(pageCopy.en);
  const polish = flatten(pageCopy.pl);
  const texts = [...Object.entries(english), ...Object.entries(polish)];

  it('have the same keys in both locales', () => {
    expect(Object.keys(pageCopy.pl)).toEqual(Object.keys(pageCopy.en));
    expect(Object.keys(polish).sort()).toEqual(Object.keys(english).sort());
  });

  it('follow the writing rules: no empty text, no “AI”, no exclamation mark, typographic quotes', () => {
    expect(texts.length).toBeGreaterThan(0);
    const answers = locales.flatMap((locale) => Object.entries(flatten(answerBlocks[locale])));
    for (const [key, value] of [...texts, ...answers]) {
      expect(value.trim(), key).not.toBe('');
      expect(value, key).not.toMatch(/\bAI\b|!|"|'|\.\.\.|\bBeta\b/);
      expect(value, key).not.toMatch(/nothing (?:ever )?leaves|nic nie opuszcza/i);
    }
  });

  it('have the same answers in both locales, each with an id of its own and known claims', () => {
    const shape = (locale: 'en' | 'pl') =>
      Object.entries(answerBlocks[locale]).map(([block, answers]) => [
        block,
        answers.map(({ id, faq, claims }) => ({ id, faq, claims })),
      ]);
    expect(shape('pl')).toEqual(shape('en'));
    const all = Object.values(answerBlocks.en).flat();
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    const known = claims.map(({ id }) => id);
    for (const { id, claims: needed } of all) {
      expect(needed.length, id).toBeGreaterThan(0);
      for (const claim of needed) expect(known, id).toContain(claim);
    }
  });

  it('name four to six known answers on a feature page, the same in both locales', () => {
    const written = Object.entries(pageCopy.en).filter(([, copy]) => 'answer' in copy);
    expect(written.map(([id]) => id)).toContain('dictation');
    for (const [id, copy] of written) {
      const { faq } = copy as FeatureCopy;
      expect((pageCopy.pl[id] as FeatureCopy).faq, id).toEqual(faq);
      expect(faq.length, id).toBeGreaterThanOrEqual(4);
      expect(faq.length, id).toBeLessThanOrEqual(6);
      for (const locale of locales) expect(answersFor(locale, faq)).toHaveLength(faq.length);
    }
    expect(() => answersFor('en', ['no-such-answer'])).toThrow('no-such-answer');
  });

  it('refuse to render a page that has no copy yet', () => {
    const unwritten = Object.entries(pageCopy.en).find(
      ([, copy]) => !('title' in copy) && !('how' in copy),
    );
    if (!unwritten) return;
    expect(() => featureCopy('en', unwritten[0] as 'launcher')).toThrow('has no copy yet');
  });
});

describe('the dictation demo', () => {
  it.each(locales)(
    'turns what was said into the message by taking out the struck parts (%s)',
    (locale) => {
      const { heard, result } = featureCopy(locale, 'dictation').demo as {
        heard: { text: string; cut?: boolean }[];
        result: string;
      };
      expect(heard.some(({ cut }) => cut)).toBe(true);
      expect(
        heard
          .filter(({ cut }) => !cut)
          .map(({ text }) => text)
          .join('')
          // The space on each side of a struck part is one space without it.
          .replace(/ +/g, ' '),
      ).toBe(result);
    },
  );
});
