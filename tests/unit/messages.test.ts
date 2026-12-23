import { describe, expect, it } from 'vitest';
import { claims } from '@/content/claims';
import { answerBlocks, answersFor, featureCopy, pageCopy, type FeatureCopy } from '@/content/copy';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { bandText } from '@/content/band';
import * as demos from '@/content/demos';
import { descriptions, footer, links, menu, shellText } from '@/content/nav';
import { pagesOf } from '@/content/pages';
import { locales } from '@/lib/i18n';
import { nothingLeaves } from '../support/copy-rules';
import { translatedCopy } from '../support/discovery-copy';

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
      // The sample meeting of step 2.3 is about the beta of a fictional product (copy deck,
      // `hero.demo.line1`). The rule is about a Beta label for Lintel (owner decision 2026-12-19).
      const said =
        key === 'meeting-actions.demo.line1' ? value.replace('Beta Harbora', 'Harbora') : value;
      expect(said, key).not.toMatch(/\bAI\b|!|"|'|\.\.\.|\bBeta\b/);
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

describe('the promise that nothing leaves the Mac (decision D4)', () => {
  it.each([
    ['en', 'Nothing is ever uploaded.'],
    ['en', 'Nothing ever leaves this Mac.'],
    ['en', 'Lintel sends nothing to the cloud.'],
    ['en', 'No data leaves your Mac.'],
    ['en', 'Your words never leave the Mac.'],
    ['en', 'We never share your notes.'],
    ['en', 'Your audio and text never leave this Mac.'],
    ['en', 'No data is stored in the cloud.'],
    ['en', 'Nothing is stored in the cloud.'],
    ['en', 'None of your data is sent to the cloud.'],
    ['en', 'We never store your notes in the cloud.'],
    ['en', 'Your audio and transcript are never uploaded.'],
    ['en', 'Saved on disk. Everything stays on your Mac.'],
    ['pl', 'Nic nigdy nie jest wysyłane.'],
    ['pl', 'Nic nie wychodzi z Maca.'],
    ['pl', 'Niczego nie wysyłamy.'],
    ['pl', 'Żadne dane nie opuszczą Twojego Maca.'],
    ['pl', 'Żaden tekst nie został przesłany.'],
    ['pl', 'Twoje słowa nigdy nie opuszczają Maca.'],
    ['pl', 'Nigdy nie udostępniamy notatek.'],
    ['pl', 'Nigdy nie wysyłamy nagrań ani tekstu.'],
    ['pl', 'Żadne dane nie trafią do chmury.'],
    ['pl', 'Nic nie trafia do chmury.'],
    ['pl', 'Żaden tekst nie jest udostępniany.'],
    ['pl', 'Nigdy nie przesyłamy notatek do chmury.'],
    ['pl', 'Twoje nagrania i tekst nigdy nie opuszczają Maca.'],
    ['pl', 'Wszystko zostaje na Twoim Macu.'],
  ] as const)('is found (%s): %s', (locale, text) => {
    expect(nothingLeaves(text, locale)).toHaveLength(1);
  });

  it.each([
    ['en', 'No data goes to the cloud.'],
    ['en', 'Your data never reaches the cloud.'],
    ['en', 'Your data stays on your Mac.'],
    ['en', 'Your notes stay on your Mac.'],
    ['en', 'Your data is kept on your Mac.'],
    ['en', 'Your dictations stay on your Mac.'],
    ['en', 'On this Mac nothing is sent to the cloud.'],
    ['en', 'Your audio and text stay on your Mac.'],
    ['en', 'Your recordings, transcripts and notes stay on your Mac.'],
    ['en', 'We don’t send your notes anywhere.'],
    ['en', "We don't send your notes anywhere."],
    ['en', 'Lintel does not send your text to a cloud model.'],
    ['en', 'Your notes are not stored in the cloud.'],
    ['en', '100% private.'],
    ['en', '100% local.'],
    ['en', 'Lintel works entirely offline.'],
    ['pl', 'Twoje dane zostają na Macu.'],
    ['pl', 'Twoje notatki zostają na Twoim Macu.'],
    ['pl', 'Twój tekst zostaje na Macu.'],
    ['pl', 'Twoje dyktowania zostają na Macu.'],
    ['pl', 'Twoje nagrania i tekst zostają na Macu.'],
    ['pl', 'Twoje nagrania, transkrypcje i notatki zostają na Macu.'],
    ['pl', 'Działa w 100% lokalnie.'],
    ['pl', 'Nie wysyłamy Twoich notatek do chmury.'],
    ['pl', 'Nie przesyłamy danych do chmury.'],
    ['pl', 'Nie udostępniamy Twoich notatek.'],
  ] as const)('is found in the second-line wording (%s): %s', (locale, text) => {
    expect(nothingLeaves(text, locale)).toHaveLength(1);
  });

  it('finds both halves of a two-sentence claim of locality', () => {
    expect(nothingLeaves('100% private. 100% local.', 'en')).toEqual([
      '100% private.',
      '100% local.',
    ]);
  });

  it.each([
    ['en', 'Nothing leaves your Mac unless you choose a cloud model.'],
    ['en', 'Nothing is sent, booked or created until you click.'],
    [
      'en',
      'Local until you choose otherwise. Prefer a cloud model? It gets the text, never the audio.',
    ],
    ['en', 'Your data stays on your Mac as long as you keep a cloud model off.'],
    ['en', 'Your audio stays on your Mac and the text goes to the model you choose.'],
    ['en', 'The audio never leaves this Mac.'],
    ['en', 'On this Mac nothing is sent.'],
    ['en', 'Your recordings never leave this Mac.'],
    ['en', 'A cloud model, if you choose one, gets the transcript with names, never the audio.'],
    ['en', 'Your audio and text leave this Mac only when you choose a cloud model.'],
    ['en', 'Lintel never sends a card by itself.'],
    ['en', 'By default, nothing is sent to a cloud model.'],
    ['pl', 'Dostanie tekst, nigdy dźwięk.'],
    ['pl', 'Bez tego nic nie zostanie wysłane, umówione ani założone.'],
    ['pl', 'Wolisz model w chmurze? Dostanie tekst, nigdy dźwięk.'],
    ['pl', 'Nic nie zostanie wysłane, dopóki nie klikniesz.'],
    ['pl', 'Twoje nagrania zostają na Macu, a tekst trafia do wybranego modelu.'],
    ['pl', 'Dźwięk nigdy nie opuszcza Maca.'],
    ['pl', 'Twoje nagrania nigdy nie opuszczają Maca.'],
    ['pl', 'Każda karta pokazuje dokładnie, co zostanie wysłane.'],
    ['pl', 'Na tym Macu transkrypt zostaje na miejscu.'],
  ] as const)('is not read into an honest sentence (%s): %s', (locale, text) => {
    expect(nothingLeaves(text, locale)).toEqual([]);
  });

  it.each(['stays', 'stayed', 'remains', 'remained'])(
    'finds the English staying verb %s with a possessive subject',
    (verb) => {
      expect(nothingLeaves(`Your data ${verb} on your Mac.`, 'en')).toHaveLength(1);
    },
  );

  it.each(['dane', 'notatki', 'teksty', 'transkrypty'])(
    'finds the Polish possessive subject %s before zostają na Macu',
    (subject) => {
      expect(nothingLeaves(`Twoje ${subject} zostają na Macu.`, 'pl')).toHaveLength(1);
    },
  );

  it.each(
    ['Nic nie ', 'Żadne dane nie ', 'Żaden tekst nie ', 'Nigdy nie '].flatMap((quantifier) =>
      ['opuszcz', 'wysył', 'trafi', 'udostępni', 'przesył'].flatMap((stem) =>
        ['a', 'ają', 'amy'].map((ending) => `${quantifier}${stem}${ending} danych.`),
      ),
    ),
  )('is found in a Polish verb stem with its endings: %s', (text) => {
    expect(nothingLeaves(text, 'pl')).toHaveLength(1);
  });

  it.each([
    ['leave', 'No data will leave the Mac.'],
    ['leaves', 'No data ever leaves your Mac.'],
    ['left', 'Nothing left the Mac.'],
    ['upload', 'Nothing will upload your notes.'],
    ['uploads', 'Nothing uploads your notes.'],
    ['uploaded', 'Nothing is ever uploaded.'],
    ['store', 'Nothing will store your notes in the cloud.'],
    ['stores', 'Nothing stores your notes in the cloud.'],
    ['stored', 'No data is stored in the cloud.'],
    ['share', 'Nothing will share your notes.'],
    ['shares', 'Nothing shares your notes.'],
    ['shared', 'Nothing is shared with a cloud model.'],
    ['send', 'Nothing will send your notes.'],
    ['sends', 'Nothing sends your notes to the cloud.'],
    ['sent', 'No data is sent to the cloud.'],
  ] as const)('is found in the English delivery form %s: %s', (_, text) => {
    expect(nothingLeaves(text, 'en')).toHaveLength(1);
  });

  it('is nowhere in the copy, the menus, the footer or the sound band', () => {
    const strings = (value: unknown): string[] =>
      typeof value === 'string'
        ? [value]
        : value && typeof value === 'object'
          ? Object.values(value).flatMap(strings)
          : [];
    // Menu and footer column titles, page and link labels, descriptions, shell, footer, sound band.
    const shared = [
      ...menu.flatMap(({ label, columns }) => [label, ...columns.map(({ title }) => title)]),
      ...footer.map(({ title }) => title),
      ...Object.values(links).map(({ label }) => label),
      ...Object.values(descriptions).flatMap((entry) => (entry ? [entry.text] : [])),
      ...Object.values(shellText),
      ...Object.values(bandText),
      ...pagesOf('v7').map(({ label }) => label),
    ];
    const demoTexts = strings(demos);
    for (const locale of locales) {
      const texts = [
        ...translatedCopy(locale).map(({ value }) => value),
        ...shared.map((text) => text[locale]),
        ...demoTexts,
      ];
      expect(texts.flatMap((text) => nothingLeaves(text, locale))).toEqual([]);
    }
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
