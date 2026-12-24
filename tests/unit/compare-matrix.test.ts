import { describe, expect, it } from 'vitest';
import { dictationParts } from '@/components/demos/dictation';
import { meetingActionsParts } from '@/components/demos/hero';
import { launcherParts } from '@/components/demos/launcher';
import { notesParts } from '@/components/demos/notes';
import { claims } from '@/content/claims';
import {
  checkedSince,
  comparisonFor,
  highlights,
  markWords,
  matrix,
  matrixReviews,
  type MatrixGroup,
  type Page,
} from '@/content/compare-matrix';
import { competitorReviews, type CompetitorId } from '@/content/competitors';
import { vsCopy } from '@/content/copy';
import { pagesOf, type PageId } from '@/content/pages';
import { relatedLimit, relatedTo } from '@/lib/related';
import { locales } from '@/lib/i18n';
import { launchIssues, overdueFacts } from '../../scripts/launch-gate.mjs';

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
/** Three cards where no honest fourth difference could be confirmed. */
const threeCards: readonly CompetitorId[] = ['apple-dictation', 'macwhisper'];

/** Lintel’s side of every row: its mark, the claim behind it and its note. */
const lintelSide = [
  ['transcript', 'yes', 'record', ''],
  ['notes', 'yes', 'local-first', 'By default'],
  ['storage', 'yes', 'local-first', 'Encrypted'],
  ['account', 'yes', 'no-account', ''],
  ['free', 'yes', 'free-mit', ''],
  ['open', 'yes', 'license-mit', 'MIT license'],
  ['meeting-notes', 'yes', 'hero-notes', ''],
  ['polish', 'yes', 'languages', ''],
  ['bot', 'yes', 'no-bot', ''],
  ['audio', 'yes', 'record-audio-deleted', 'By default'],
  ['actions', 'soon', 'actions-prepare', ''],
  ['emails', 'soon', 'actions-prepare', ''],
  ['slides', 'no', '', ''],
  ['crm', 'soon', 'actions-connector-hubspot', ''],
  ['automations', 'soon', 'actions-connector-zapier', ''],
  ['dictation', 'yes', 'dictate', 'On your Mac'],
  ['polish-dictation', 'yes', 'languages', ''],
  ['dictation-languages', 'no', '', ''],
  ['speech-models', 'no', '', ''],
  ['modes', 'no', '', ''],
  ['launcher', 'yes', 'launcher-panel', 'Turn on in Settings'],
  ['clipboard', 'yes', 'clipboard', 'Up to 90 days, 1,000 items / Turn on in Settings'],
  ['snippets', 'no', '', ''],
  ['files', 'no', '', ''],
  ['extensions', 'no', '', ''],
  ['windows', 'no', '', ''],
  ['phone', 'no', '', ''],
  ['older-macos', 'no', '', 'macOS 26 or later'],
  ['intel', 'no', '', ''],
  ['linux', 'no', '', ''],
  ['built-in', 'no', '', ''],
  ['team', 'no', '', ''],
  ['teamwork', 'no', '', ''],
];

/** Every page as it was reviewed: the cards, then the table, with the mark and the note of the other app. */
const reviewed: Record<CompetitorId, readonly (readonly string[])[]> = {
  granola: [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Encrypted, in the US'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', '30 days of history'],
    ['meeting-notes', 'yes', ''],
    ['polish', 'partly', 'Listed for phones only'],
    ['bot', 'yes', ''],
    ['audio', 'yes', 'On Mac and Windows'],
    ['actions', 'yes', 'Follow-ups: Business and up'],
    ['crm', 'yes', 'Business plan and up'],
    ['automations', 'yes', 'Business plan and up'],
    ['dictation', 'yes', 'In the cloud'],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 14.2 or later'],
    ['team', 'yes', ''],
  ],
  otter: [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Servers in the US'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', 'Last 25 conversations'],
    ['meeting-notes', 'yes', ''],
    ['polish', 'yes', ''],
    ['bot', 'yes', ''],
    ['audio', 'partly', 'Enterprise plan only'],
    ['emails', 'yes', ''],
    ['slides', 'yes', ''],
    ['crm', 'yes', 'Paid plans'],
    ['automations', 'yes', 'Paid plans'],
    ['dictation', 'partly', 'Into its transcripts'],
    ['files', 'yes', 'Free: 3 in total'],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 13 or later'],
    ['teamwork', 'yes', ''],
  ],
  fireflies: [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Servers, incl. the US'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', '400 min storage per team'],
    ['meeting-notes', 'yes', ''],
    ['polish', 'yes', ''],
    ['bot', 'yes', ''],
    ['audio', 'partly', 'Without bot, or Enterprise'],
    ['emails', 'yes', 'Pro plan and up'],
    ['crm', 'yes', 'Paid plans'],
    ['automations', 'yes', 'Paid plans'],
    ['dictation', 'yes', 'In the cloud'],
    ['files', 'yes', ''],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 12 or later'],
    ['intel', 'yes', ''],
    ['teamwork', 'yes', ''],
  ],
  circleback: [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Servers in the US'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', '30 days of history'],
    ['meeting-notes', 'yes', ''],
    ['polish', 'yes', ''],
    ['bot', 'yes', ''],
    ['audio', 'partly', 'If you turn saving off'],
    ['emails', 'yes', ''],
    ['slides', 'yes', ''],
    ['crm', 'yes', 'Pro plan and up'],
    ['automations', 'yes', 'Limited for free'],
    ['files', 'yes', ''],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 14.2 or later'],
    ['intel', 'yes', ''],
    ['teamwork', 'yes', ''],
  ],
  'wispr-flow': [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Meetings in its cloud'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', 'Weekly word limit'],
    ['meeting-notes', 'yes', ''],
    ['polish', 'yes', ''],
    ['bot', 'yes', ''],
    ['audio', 'yes', 'After 7–14 days'],
    ['emails', 'yes', ''],
    ['dictation', 'yes', 'In the cloud'],
    ['dictation-languages', 'yes', ''],
    ['snippets', 'yes', ''],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 12 or later\nMeetings: 13'],
    ['intel', 'yes', ''],
    ['linux', 'yes', ''],
    ['teamwork', 'yes', ''],
  ],
  superwhisper: [
    ['free', 'partly', 'Meetings need Pro'],
    ['open', 'no', ''],
    ['audio', 'no', 'Kept until you delete'],
    ['transcript', 'partly', 'Cloud by default'],
    ['notes', 'partly', 'If you choose offline'],
    ['account', 'yes', ''],
    ['meeting-notes', 'yes', 'Pro plan'],
    ['bot', 'yes', ''],
    ['emails', 'yes', ''],
    ['dictation', 'yes', ''],
    ['dictation-languages', 'yes', ''],
    ['speech-models', 'yes', ''],
    ['modes', 'yes', ''],
    ['files', 'yes', 'Pro plan'],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 14 or later'],
    ['intel', 'yes', ''],
    ['linux', 'yes', ''],
  ],
  macwhisper: [
    ['free', 'partly', 'Pro is a one-time fee'],
    ['meeting-notes', 'partly', 'Notes need Pro'],
    ['notes', 'partly', 'Pro, with a local model'],
    ['transcript', 'yes', 'Cloud is optional'],
    ['storage', 'yes', ''],
    ['polish', 'yes', ''],
    ['bot', 'yes', ''],
    ['automations', 'yes', 'Pro plan'],
    ['dictation', 'yes', ''],
    ['polish-dictation', 'yes', ''],
    ['dictation-languages', 'yes', ''],
    ['speech-models', 'yes', ''],
    ['modes', 'yes', 'Pro plan'],
    ['files', 'yes', ''],
    ['phone', 'partly', 'iPhone, not Android'],
    ['older-macos', 'yes', ''],
    ['intel', 'yes', ''],
  ],
  'aqua-voice': [
    ['transcript', 'no', 'In the cloud'],
    ['storage', 'no', 'Meetings on its servers'],
    ['account', 'no', ''],
    ['open', 'no', ''],
    ['notes', 'no', 'In the cloud'],
    ['free', 'partly', '2,000 words, 3 meetings'],
    ['meeting-notes', 'yes', ''],
    ['bot', 'yes', ''],
    ['audio', 'yes', 'By default'],
    ['dictation', 'yes', 'In the cloud'],
    ['polish-dictation', 'yes', ''],
    ['modes', 'partly', 'Custom instructions, in Pro'],
    ['files', 'yes', 'With its command-line tool'],
    ['windows', 'yes', ''],
    ['phone', 'yes', ''],
    ['older-macos', 'yes', 'macOS 12.4 or later\nMeetings: 14.2'],
    ['intel', 'yes', ''],
    ['teamwork', 'yes', 'Business plan'],
  ],
  'apple-dictation': [
    ['transcript', 'partly', 'Not for Polish'],
    ['polish-dictation', 'partly', 'No auto-punctuation'],
    ['open', 'no', ''],
    ['free', 'yes', ''],
    ['dictation', 'yes', ''],
    ['phone', 'partly', 'iPhone, not Android'],
    ['older-macos', 'yes', ''],
    ['built-in', 'yes', ''],
  ],
  raycast: [
    ['transcript', 'no', 'In the cloud'],
    ['meeting-notes', 'partly', 'Only with Granola'],
    ['open', 'no', ''],
    ['free', 'partly', 'Dictation: 2,000 words'],
    ['account', 'partly', 'For Pro and dictation'],
    ['dictation', 'yes', 'In the cloud'],
    ['launcher', 'yes', ''],
    ['clipboard', 'yes', 'Free: 3 months'],
    ['snippets', 'yes', ''],
    ['extensions', 'yes', ''],
    ['windows', 'yes', ''],
    ['phone', 'partly', 'iPhone, not Android'],
    ['older-macos', 'partly', 'V1 only'],
    ['teamwork', 'yes', 'Team plans'],
  ],
};

/**
 * Where an app has no cell in a row that Lintel lacks: its pages neither confirm the thing nor rule it out,
 * or the thing makes no sense for it. A new row or app needs a cell or a line here.
 */
const notConfirmed: Record<string, readonly CompetitorId[]> = {
  slides: apps.filter((app) => !['otter', 'circleback'].includes(app)),
  'dictation-languages': apps.filter(
    (app) => !['wispr-flow', 'superwhisper', 'macwhisper'].includes(app),
  ),
  'speech-models': apps.filter((app) => !['superwhisper', 'macwhisper'].includes(app)),
  modes: apps.filter((app) => !['superwhisper', 'macwhisper', 'aqua-voice'].includes(app)),
  snippets: apps.filter((app) => !['raycast', 'wispr-flow'].includes(app)),
  extensions: apps.filter((app) => app !== 'raycast'),
  linux: apps.filter((app) => !['wispr-flow', 'superwhisper'].includes(app)),
  'built-in': apps.filter((app) => app !== 'apple-dictation'),
  // Granola's help says nothing about files, and Wispr Flow's does not either; Apple and Raycast do not.
  files: ['granola', 'wispr-flow', 'apple-dictation', 'raycast'],
  // MacWhisper has no Windows or Android version; Apple's dictation is a part of macOS.
  windows: ['macwhisper', 'apple-dictation'],
  phone: [],
  'older-macos': [],
  intel: ['granola', 'otter', 'apple-dictation', 'raycast'],
  team: apps.filter((app) => app !== 'granola'),
  // Granola has its shared folders in the row above.
  teamwork: ['granola', 'superwhisper', 'macwhisper', 'apple-dictation'],
};

describe('who has what', () => {
  it('has a page for each of the ten apps', () => {
    expect(Object.keys(highlights).sort()).toEqual([...apps].sort());
  });

  it.each(apps)('%s: the cards, then every other row once', (app) => {
    const { cards, groups, all } = shownTo(app);
    expect(cards).toHaveLength(threeCards.includes(app) ? 3 : 4);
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
      expect(all.length).toBeLessThanOrEqual(20);
    }
    // The page never hides where the other app is stronger.
    expect(all.some(({ lintel, other }) => lintel.mark === 'no' && other.mark === 'yes')).toBe(
      true,
    );
  });

  // A wrong mark in the data shows on the page, and the browser tests read the same data: only these
  // lists can tell. Change a line with its source read again.
  it.each(apps)('%s: keeps its marks as they were reviewed', (app) => {
    expect(shownTo(app).all.map(({ id, other }) => [id, other.mark, other.note?.en ?? ''])).toEqual(
      reviewed[app],
    );
  });

  it('keeps Lintel’s side of every row as it was reviewed', () => {
    expect(
      rows.map(({ id, lintel }) => [
        id,
        lintel.mark,
        lintel.claim ?? '',
        (lintel.note?.en ?? '').replaceAll('\n', ' / '),
      ]),
    ).toEqual(lintelSide);
  });

  it('says where Lintel has nothing to offer', () => {
    expect(rows.filter(({ lintel }) => lintel.mark === 'no').map(({ id }) => id)).toEqual([
      'slides',
      'dictation-languages',
      'speech-models',
      'modes',
      'snippets',
      'files',
      'extensions',
      'windows',
      'phone',
      'older-macos',
      'intel',
      'linux',
      'built-in',
      'team',
      'teamwork',
    ]);
  });

  it('reads every cell at its maker, on a day, and one page on one day', () => {
    const days = new Map<string, string>();
    for (const { row, app, cell } of cells) {
      const name = `${app} ${row.id}`;
      expect(cell.mark, name).not.toBe('soon');
      for (const { url, checkedOn } of cell.sources) {
        const address = new URL(url);
        expect(address.protocol, name).toBe('https:');
        expect(
          makers[app].some(
            (domain) => address.hostname === domain || address.hostname.endsWith(`.${domain}`),
          ),
          `${name}: ${address.hostname}`,
        ).toBe(true);
        expect(checkedOn, name).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Number.isNaN(Date.parse(checkedOn)), name).toBe(false);
        expect(days.get(url) ?? checkedOn, url).toBe(checkedOn);
        days.set(url, checkedOn);
      }
    }
  });

  // The build reads every page through `comparisonFor`, so a bad source stops it.
  it.each([
    ['an http source', { url: 'http://www.granola.ai/a', checkedOn: '2026-12-24' }, 'https'],
    ['no address', { url: '', checkedOn: '2026-12-24' }, 'https'],
    ['no check day', { url: 'https://www.granola.ai/a', checkedOn: '' }, 'check date'],
    ['a month only', { url: 'https://www.granola.ai/a', checkedOn: '2026-12' }, 'check date'],
  ] as const)('refuses a page with %s', (_, page: Page, message) => {
    const changed = matrix.map((group) => ({
      ...group,
      rows: group.rows.map((row) =>
        row.id === 'team' ? { ...row, others: { granola: { mark: 'yes', sources: [page] } } } : row,
      ),
    })) as readonly MatrixGroup[];
    expect(() => comparisonFor('granola', changed)).toThrow(message);
    expect(() => comparisonFor('granola')).not.toThrow();
  });

  it('names the day of the oldest reading on a page', () => {
    const days = ['2026-12-24', '2026-11-30', '2027-01-02'];
    expect(checkedSince(days.map((checkedOn) => ({ checkedOn })))).toBe('2026-11-30');
    // One cell read earlier than the rest dates the whole page, and one read later does not.
    for (const [day, expected] of [
      ['2026-11-30', '2026-11-30'],
      ['2027-01-02', '2026-12-24'],
    ] as const) {
      const changed = matrix.map((group) => ({
        ...group,
        rows: group.rows.map((row) =>
          row.id === 'team'
            ? {
                ...row,
                others: {
                  granola: {
                    mark: 'yes',
                    sources: [{ url: 'https://www.granola.ai/a', checkedOn: day }],
                  },
                },
              }
            : row,
        ),
      })) as readonly MatrixGroup[];
      expect(comparisonFor('granola', changed).checkedSince).toBe(expected);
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
      for (const note of Object.values(side.note ?? {}))
        for (const line of note.split('\n')) {
          // The longest is the Polish note on Granola's follow-up emails.
          expect(line.length, line).toBeLessThanOrEqual(31);
          expect(line).not.toMatch(/\b(AI|beta|agent)\b|comment|komentarz/i);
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
      // A claim of the catalogue is about a product, not about copy: `lintelSide` pins which row takes it.
      if (!claim?.catalogId) expect(claim?.keys, id).toContain(`pages.compare.matrix.rows.${id}`);
    }
  });

  // Owner rule: a function that is a row of one app is a row of every app that has it.
  it('gives every app that records calls the row about its notes', () => {
    const has = (row: string) =>
      apps.filter((app) => rows.find(({ id }) => id === row)?.others[app]);
    expect(has('meeting-notes')).toEqual([...has('bot'), 'raycast']);
  });

  it('has a cell, or says why not, wherever another app is ahead', () => {
    for (const { id, lintel, others } of rows) {
      if (lintel.mark !== 'no') continue;
      expect(
        apps.filter((app) => !others[app]),
        id,
      ).toEqual(apps.filter((app) => notConfirmed[id]?.includes(app)));
    }
  });

  it('asks for a new reading of every cell after 90 days (R8)', () => {
    const due = (today: string) =>
      overdueFacts(today).flatMap((fact) =>
        'id' in fact && fact.id?.startsWith('matrix.') ? [fact.id] : [],
      );
    expect(matrixReviews()).toHaveLength(cells.length);
    expect(new Set(matrixReviews().map((review) => review.id)).size).toBe(cells.length);
    expect(due('2027-03-24')).toEqual([]);
    expect(due('2027-03-25')).toHaveLength(cells.length);
    expect(competitorReviews([{ id: 'a', checkedOn: '2026-12-23' }])).toEqual([
      { id: 'a', reviewOn: '2027-03-23' },
    ]);
    // An old reading is a reminder, never a stop for a deploy.
    expect(launchIssues().filter((issue) => /matrix\./.test(issue))).toEqual([]);
  });
});

describe('which app to choose', () => {
  it.each(apps)('%s: every point for the other app stands on a row of the page', (app) => {
    const page = `vs-${app}` as PageId;
    const { all } = shownTo(app);
    const points = locales.map((locale) => vsCopy[locale][page]!.choose.them);
    expect(points[0]!.map(({ rows }) => rows)).toEqual(points[1]!.map(({ rows }) => rows));
    for (const { text, rows: ids } of points[0]!) {
      expect(ids.length, text).toBeGreaterThan(0);
      for (const id of ids) {
        const row = all.find((candidate) => candidate.id === id);
        expect(row, `${text}: no row ${id}`).toBeDefined();
        expect(['yes', 'partly'], `${text}: ${id}`).toContain(row?.other.mark);
      }
    }
  });
});

describe('other comparisons', () => {
  const pages = pagesOf('v7')
    .filter(({ template, published }) => template === 'vs' && published)
    .map(({ id }) => id);

  it('links three to five other pages from each, and every page from another', () => {
    expect(pages).toHaveLength(10);
    expect(relatedLimit).toBe(5);
    for (const page of pages) {
      const related = relatedTo(pages, page);
      expect(related, page).toHaveLength(relatedLimit);
      expect(new Set(related).size, page).toBe(related.length);
      expect(related, page).not.toContain(page);
      expect(
        pages.some((other) => relatedTo(pages, other).includes(page)),
        page,
      ).toBe(true);
    }
    expect(relatedTo(['a', 'b', 'c'], 'c')).toEqual(['a', 'b']);
  });
});

// Spec, feature pages: "Links to the published comparisons for this feature".
describe('the comparisons of a feature page', () => {
  it.each([
    ['meeting actions', meetingActionsParts, ['actions', 'emails']],
    ['meeting notes', notesParts, ['meeting-notes']],
    ['dictation', dictationParts, ['dictation']],
    ['the launcher', launcherParts, ['launcher']],
  ] as const)('%s: each compares the feature itself', (_, { compare }, features) => {
    expect(compare?.length).toBeGreaterThan(0);
    for (const page of compare!) {
      const { all } = shownTo(page.slice('vs-'.length) as CompetitorId);
      expect(
        all.some(({ id }) => (features as readonly string[]).includes(id)),
        page,
      ).toBe(true);
    }
  });
});
