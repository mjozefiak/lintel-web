import { describe, expect, it } from 'vitest';
import { claims } from '@/content/claims';
import {
  comparisonFor,
  highlights,
  markWords,
  matrix,
  matrixReviews,
} from '@/content/compare-matrix';
import { competitorFacts, type CompetitorId } from '@/content/competitors';
import { overdueFacts } from '../../scripts/launch-gate.mjs';

/** The domains of each maker: a cell comes from one of them. */
const makers: Record<CompetitorId, readonly string[]> = {
  granola: ['granola.ai'],
  otter: ['otter.ai'],
  fireflies: ['fireflies.ai'],
  circleback: ['circleback.ai'],
  'wispr-flow': ['wisprflow.ai'],
  superwhisper: ['superwhisper.com'],
  // The second is MacWhisper's own store page, where its site sends every purchase.
  macwhisper: ['macwhisper.com', 'goodsnooze.gumroad.com'],
  'aqua-voice': ['aquavoice.com'],
  'apple-dictation': ['apple.com'],
  raycast: ['raycast.com'],
};
const apps = Object.keys(makers) as CompetitorId[];
const rows = matrix.flatMap((group) => group.rows);
const cells = rows.flatMap((row) =>
  (
    Object.entries(row.others) as [CompetitorId, NonNullable<(typeof row.others)[CompetitorId]>][]
  ).map(([app, cell]) => ({ row, app, cell })),
);
const shownTo = (app: CompetitorId) => {
  const { highlights: cards, groups } = comparisonFor(app);
  return { cards, groups, all: [...cards, ...groups.flatMap((group) => group.rows)] };
};

describe('who has what', () => {
  it('has a page for each of the ten apps', () => {
    expect(Object.keys(highlights).sort()).toEqual([...apps].sort());
  });

  it.each(apps)('%s: the cards, then every other row once', (app) => {
    const { cards, groups, all } = shownTo(app);
    // Apple Dictation has three: no fourth difference could be confirmed.
    expect(cards).toHaveLength(app === 'apple-dictation' ? 3 : 4);
    for (const { lintel, other } of cards) {
      expect(lintel.mark).toBe('yes');
      expect(['no', 'partly']).toContain(other.mark);
    }
    expect(all.map((row) => row.id).sort()).toEqual(
      rows
        .filter((row) => row.others[app])
        .map((row) => row.id)
        .sort(),
    );
    expect(groups.every((group) => group.rows.length > 0)).toBe(true);
    // Apple Dictation does one thing, so most questions make no sense for it.
    if (app !== 'apple-dictation') {
      expect(all.length).toBeGreaterThanOrEqual(10);
      expect(all.length).toBeLessThanOrEqual(14);
    }
    // The page never hides where the other app is stronger.
    expect(all.some(({ lintel, other }) => lintel.mark === 'no' && other.mark === 'yes')).toBe(
      true,
    );
  });

  it('reads every cell at its maker, on a day', () => {
    for (const { row, app, cell } of cells) {
      const name = `${app} ${row.id}`;
      const address = new URL(cell.sourceUrl);
      expect(address.protocol, name).toBe('https:');
      expect(
        makers[app].some(
          (domain) => address.hostname === domain || address.hostname.endsWith(`.${domain}`),
        ),
        `${name}: ${address.hostname}`,
      ).toBe(true);
      expect(cell.checkedOn, name).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(cell.checkedOn)), name).toBe(false);
      expect(cell.mark, name).not.toBe('soon');
    }
  });

  it('has every text in both languages', () => {
    const texts = [
      ...Object.values(markWords),
      ...matrix.map((group) => group.title),
      ...rows.map((row) => row.label),
      ...rows.flatMap((row) => (row.lintel.note ? [row.lintel.note] : [])),
      ...cells.flatMap(({ cell }) => (cell.note ? [cell.note] : [])),
    ];
    for (const { en, pl } of texts) {
      expect(en.trim()).not.toBe('');
      expect(pl.trim()).not.toBe('');
    }
  });

  it('says which part of a "partly" is meant, in a few plain words', () => {
    for (const side of [...rows.map((row) => row.lintel), ...cells.map(({ cell }) => cell)]) {
      if (side.mark === 'partly') expect(side.note).toBeDefined();
      for (const note of Object.values(side.note ?? {})) {
        // The longest is Granola's Polish note on phones.
        expect(note.length, note).toBeLessThanOrEqual(27);
        expect(note).not.toMatch(/\b(AI|beta|agent)\b|comment|komentarz/i);
      }
    }
  });

  it('puts a claim behind what Lintel has, and says "soon" for what no release has', () => {
    for (const { id, lintel } of rows) {
      if (lintel.mark === 'no') {
        expect(lintel.claim, id).toBeUndefined();
        continue;
      }
      const claim = claims.find((candidate) => candidate.id === lintel.claim);
      expect(claim, id).toBeDefined();
      expect(['planned', 'assumption'], id).not.toContain(claim?.status);
      expect(lintel.mark, id).toBe(claim?.notInRelease ? 'soon' : 'yes');
    }
  });

  it('keeps the Granola page as it was reviewed', () => {
    expect(
      shownTo('granola').all.map(({ id, lintel, other }) => [
        id,
        lintel.mark,
        other.mark,
        other.note?.en ?? '',
      ]),
    ).toEqual([
      ['transcript', 'yes', 'no', 'In the cloud'],
      ['storage', 'yes', 'no', 'Encrypted, in the US'],
      ['account', 'yes', 'no', ''],
      ['open', 'yes', 'no', ''],
      ['notes', 'yes', 'no', 'In the cloud'],
      ['free', 'yes', 'partly', '30 days of history'],
      ['polish', 'yes', 'partly', 'Listed for phones only'],
      ['bot', 'yes', 'yes', ''],
      ['audio', 'yes', 'yes', ''],
      ['actions', 'soon', 'yes', ''],
      ['dictation', 'yes', 'yes', 'In the cloud'],
      ['windows', 'no', 'yes', ''],
      ['phone', 'no', 'yes', ''],
      ['team', 'no', 'yes', ''],
    ]);
  });

  // Granola is in two places until the look is chosen: here and in `content/competitors.ts`.
  it('reads the same page, the same day, as the registry of Granola facts, and agrees with it', () => {
    const factOfRow: Record<string, string> = {
      transcript: 'processing',
      notes: 'processing',
      storage: 'storage',
      account: 'account',
      free: 'price',
      open: 'licence',
      polish: 'polish',
      bot: 'bot',
      audio: 'audio',
      actions: 'actions',
      dictation: 'dictation',
      windows: 'platforms',
      phone: 'platforms',
      team: 'teams',
    };
    for (const { id, lintel, other } of shownTo('granola').all) {
      const fact = competitorFacts.find((candidate) => candidate.id === `granola.${factOfRow[id]}`);
      expect(fact, id).toBeDefined();
      expect([other.sourceUrl, other.checkedOn], id).toEqual([fact?.sourceUrl, fact?.checkedOn]);
      if (fact?.standing === 'same')
        expect([lintel.mark !== 'no', other.mark], id).toEqual([true, 'yes']);
      if (fact?.standing === 'other') expect([lintel.mark, other.mark], id).toEqual(['no', 'yes']);
      // A row for Lintel: the other app lacks it, or has it with a catch that the note names.
      if (fact?.standing === 'lintel')
        expect(other.mark !== 'yes' || Boolean(other.note), id).toBe(true);
    }
  });

  it('asks for a new reading of every cell after 90 days (R8)', () => {
    const due = (today: string) =>
      overdueFacts(today).flatMap((fact) =>
        'id' in fact && fact.id?.startsWith('matrix.') ? [fact.id] : [],
      );
    expect(matrixReviews()).toHaveLength(cells.length);
    expect(new Set(matrixReviews().map((review) => review.id)).size).toBe(cells.length);
    expect(due('2027-03-23')).toEqual([]);
    expect(due('2027-03-24')).toHaveLength(cells.length);
  });
});
