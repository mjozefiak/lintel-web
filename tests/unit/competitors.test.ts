import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FactSources, FactTable } from '../../components/ui/FactTable';
import {
  compareRows,
  comparisonFacts,
  competitorFacts,
  competitorForms,
  competitorReviews,
  factProblems,
  type CompetitorFact,
  type CompetitorId,
} from '../../content/competitors';
import { catalog } from '../../content/catalog';
import { catalogNameMatcher } from '../../lib/discovery-names';
import { launchIssues, overdueFacts } from '../../scripts/launch-gate.mjs';
import { nothingLeaves, unknownNames } from '../support/copy-rules';

/** The maker's own domain: a fact read anywhere else is not a fact of this registry. */
const makers: Partial<Record<CompetitorId, string>> = { granola: 'granola.ai' };

const fact: CompetitorFact = {
  id: 'granola.bot',
  competitor: 'granola',
  field: 'bot',
  standing: 'same',
  value: { en: 'No bot.', pl: 'Bez bota.' },
  sourceUrl: 'https://docs.granola.ai/a',
  checkedOn: '2026-12-23',
};
const strength: CompetitorFact = {
  ...fact,
  id: 'granola.teams',
  field: 'strength',
  standing: undefined,
  value: { en: 'Teams.', pl: 'Zespoły.' },
  sourceUrl: 'https://www.granola.ai/pricing',
};

describe('the competitor registry (R9)', () => {
  it('has a source on the maker’s own site and a check day for every fact', () => {
    expect(competitorFacts.length).toBeGreaterThan(0);
    expect(factProblems(competitorFacts)).toEqual([]);
    for (const { id, competitor, sourceUrl } of competitorFacts) {
      const domain = makers[competitor]!;
      const host = new URL(sourceUrl).hostname;
      expect(host === domain || host.endsWith(`.${domain}`), `${id}: ${host}`).toBe(true);
    }
  });

  it('writes every fact in both languages, in short and calm words', () => {
    for (const { id, value } of competitorFacts)
      for (const [locale, text] of [
        ['en', value.en],
        ['pl', value.pl],
      ] as const) {
        expect(text, id).not.toMatch(/beta|!|\b(?:better|worse|best|lepsz|gorsz|najlepsz)/i);
        expect(nothingLeaves(text, locale), `${id}: ${text}`).toEqual([]);
        for (const sentence of text.split(/(?<=[.?])\s+/))
          expect(sentence.split(/\s+/).length, `${id}: ${sentence}`).toBeLessThanOrEqual(13);
      }
  });

  // The facts are visible text of a v7 page, outside the copy modules that the name tests read.
  it('names no product, model or vendor but the app it is about', () => {
    const match = catalogNameMatcher(catalog, () => false, Object.values(competitorForms));
    for (const { id, value } of competitorFacts)
      for (const text of [value.en, value.pl]) {
        expect(match(text), `${id}: ${text}`).toEqual([]);
        expect(unknownNames(text), `${id}: ${text}`).toEqual([]);
      }
  });

  it.each([
    ['an http source', { sourceUrl: 'http://docs.granola.ai/a' }, 'not an https address'],
    ['no source', { sourceUrl: '' }, 'not an https address'],
    ['no check day', { checkedOn: '' }, 'check date'],
    ['a month only', { checkedOn: '2026-12' }, 'check date'],
    ['no Polish text', { value: { en: 'No bot.', pl: ' ' } }, 'a language is missing'],
  ])('refuses a fact with %s', (_, change, message) => {
    const changed = { ...fact, ...change };
    expect(factProblems([changed]).join()).toContain(message);
    expect(() => comparisonFacts('granola', [changed, strength])).toThrow(message);
  });

  it('wants a row to say who it speaks for, and a point not to', () => {
    const silent = { ...fact, standing: undefined };
    expect(factProblems([silent])).toEqual(['granola.bot: a row says who it speaks for']);
    expect(() => comparisonFacts('granola', [silent, strength])).toThrow('who it speaks for');
    expect(factProblems([{ ...strength, standing: 'other' }])).toEqual([
      'granola.teams: a point has no standing',
    ]);
  });

  // The order of every comparison page: the next competitor gets it from its facts.
  it('puts Lintel’s rows first, then the ties, then the rows of the other app', () => {
    const at = (field: CompetitorFact['field'], standing: CompetitorFact['standing']) => ({
      ...fact,
      id: `granola.${field}`,
      field,
      standing,
    });
    const rows = [
      at('platforms', 'other'),
      at('bot', 'same'),
      at('dictation', 'lintel'),
      at('processing', 'same'),
      at('price', 'lintel'),
    ];
    expect(comparisonFacts('granola', [...rows, strength]).rows.map(({ field }) => field)).toEqual([
      'price',
      'dictation',
      'processing',
      'bot',
      'platforms',
    ]);
    expect(new Set(compareRows).size).toBe(compareRows.length);
  });

  it('shows the Granola table in the order the owner asked for', () => {
    const { rows } = comparisonFacts('granola');
    expect(rows.map(({ field, standing }) => `${standing} ${field}`)).toEqual([
      'lintel processing',
      'lintel storage',
      'lintel account',
      'lintel price',
      'lintel licence',
      'lintel polish',
      'lintel dictation',
      'same actions',
      'same bot',
      'same audio',
      'other platforms',
    ]);
  });

  it('allows three points on where the other app is stronger, and no more', () => {
    const points = [1, 2, 3, 4].map((n) => ({ ...strength, id: `granola.point-${n}` }));
    expect(comparisonFacts('granola', [fact, ...points.slice(0, 3)]).strengths).toHaveLength(3);
    expect(() => comparisonFacts('granola', [fact, ...points])).toThrow(
      'granola: more than 3 points where it is stronger',
    );
  });

  it('refuses a second fact for a row and a second use of an id', () => {
    expect(factProblems([fact, { ...fact, id: 'granola.bot-2' }])).toEqual([
      'granola.bot-2: a second bot fact',
    ]);
    expect(factProblems([strength, strength])).toEqual(['granola.teams: the id is used twice']);
  });

  it('fails a page that has no fact on where the other app is stronger', () => {
    expect(() => comparisonFacts('granola', [fact])).toThrow(
      'granola: no fact on where it is stronger',
    );
    expect(comparisonFacts('granola', [fact, strength]).strengths).toEqual([strength]);
    expect(comparisonFacts('granola').strengths.length).toBeGreaterThan(0);
  });

  it('numbers each source once, as the page meets it, with its oldest reading', () => {
    const again = { ...strength, id: 'granola.more', sourceUrl: fact.sourceUrl };
    const older = { ...again, checkedOn: '2026-12-01' };
    // The point stands before the row here, and the row is still number one: the table is above.
    expect(comparisonFacts('granola', [strength, fact, older]).sources).toEqual([
      { url: fact.sourceUrl, checkedOn: '2026-12-01' },
      { url: strength.sourceUrl, checkedOn: '2026-12-23' },
    ]);
  });

  it('asks for a new reading after 90 days', () => {
    expect(competitorReviews([fact])).toEqual([{ id: 'granola.bot', reviewOn: '2027-03-23' }]);
  });
});

describe('the scheduled freshness check (R8)', () => {
  const competitor = (today: string) =>
    overdueFacts(today).flatMap((fact) =>
      'id' in fact && fact.id?.startsWith('granola.') ? [fact.id] : [],
    );

  it('reports every competitor fact 90 days after its reading, and not before', () => {
    expect(competitor('2027-03-23')).toEqual([]);
    expect(competitor('2027-03-24')).toEqual(competitorFacts.map(({ id }) => id));
  });

  it('keeps an old reading out of the launch gate, so a date never stops a deploy', () => {
    expect(launchIssues().filter((issue) => /granola\./.test(issue))).toEqual([]);
  });
});

describe('FactTable', () => {
  const sources = [{ url: 'https://www.granola.ai/pricing', checkedOn: '2026-12-23' }];
  const html = renderToStaticMarkup(
    createElement(FactTable, {
      id: 't',
      caption: 'Compared',
      columns: ['Topic', 'Lintel', 'Granola'],
      rows: [{ label: 'Price', lintel: 'Free.', other: 'Free plan.', source: 1 }],
      sourceLabel: 'Source',
    }),
  );

  it('numbers the source of the other app’s cell, and only that one', () => {
    expect(html).toContain('<th scope="row">Price</th><td>Free.</td>');
    expect(html).toContain(
      '<td>Free plan. <a class="fact-ref" href="#source-1" aria-label="Source 1">1</a></td>',
    );
    expect(html.match(/class="fact-ref"/g)).toHaveLength(1);
  });

  it('shows each address and the day it was read, in the language of the page', () => {
    for (const [locale, day] of [
      ['en', '23 December 2026'],
      ['pl', '23 grudnia 2026'],
    ] as const) {
      const list = renderToStaticMarkup(
        createElement(FactSources, { locale, sources, checked: 'checked', labelledBy: 'h' }),
      );
      expect(list).toContain(
        '<li id="source-1"><a href="https://www.granola.ai/pricing">granola.ai/pricing</a>',
      );
      expect(list).toContain(`checked <time dateTime="2026-12-23">${day}</time>`);
    }
  });
});
