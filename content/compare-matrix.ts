// Who has what: Lintel and each other app, row by row, for the comparison pages. Owner decision of
// 2026-12-23: four big differences on top, then one table with the rest of the rows. What another app does
// comes from its own pages, with the day they were read (as in `content/competitors.ts`). Imports by file
// name and erasable types only, so the freshness check (`scripts/launch-gate.mjs --freshness`) reads this
// file with plain Node.
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { claims } from './claims.ts';
import type { CompetitorId } from './competitors';

/** `partly` needs a note that says which part. `soon` is only Lintel's, and comes from the claims. */
export type Mark = 'yes' | 'no' | 'partly' | 'soon';
type Text = { en: string; pl: string };
export type Side = { mark: Mark; note?: Text };
export type Cell = Side & { sourceUrl: string; checkedOn: string };
export type MatrixRow = {
  id: string;
  label: Text;
  /** `claim` is the id in `content/claims.ts` that stands behind Lintel's side. */
  lintel: Side & { claim?: string };
  /** No cell: the row is not on the page of that app. */
  others: Partial<Record<CompetitorId, Cell>>;
};
export type MatrixGroup = { id: string; title: Text; rows: MatrixRow[] };

/** What a screen reader hears for a mark, and what may stand beside it. */
export const markWords: Record<Mark, Text> = {
  yes: { en: 'Yes', pl: 'Tak' },
  no: { en: 'No', pl: 'Nie' },
  partly: { en: 'Partly', pl: 'Częściowo' },
  soon: { en: 'Coming soon', pl: 'Wkrótce' },
};

const help = 'https://docs.granola.ai/help-center';
const checkedOn = '2026-12-23';
const t = (en: string, pl: string): Text => ({ en, pl });
const cell = (mark: Mark, url: string, note?: Text): Cell => ({
  mark,
  sourceUrl: url,
  checkedOn,
  ...(note ? { note } : {}),
});
/** Lintel's side: a claim that no release has turns "yes" into "coming soon". */
const lintel = (claim: string, note?: Text): MatrixRow['lintel'] => ({
  mark: claims.some(({ id, notInRelease }) => id === claim && notInRelease) ? 'soon' : 'yes',
  claim,
  ...(note ? { note } : {}),
});
const missing: MatrixRow['lintel'] = { mark: 'no' };

const security = 'https://www.granola.ai/security';
const pricing = 'https://www.granola.ai/pricing';
const setup = `${help}/getting-started/setting-up-granola-for-the-first-time`;

/** The strongest differences first. */
export const matrix: readonly MatrixGroup[] = [
  {
    id: 'data',
    title: t('Your data', 'Twoje dane'),
    rows: [
      {
        id: 'transcript',
        label: t('Transcribes on your Mac', 'Transkrypcja na Twoim Macu'),
        lintel: lintel('record'),
        others: { granola: cell('no', security, t('In the cloud', 'W chmurze')) },
      },
      {
        id: 'notes',
        label: t('Writes notes on your Mac', 'Notatki powstają na Twoim Macu'),
        lintel: lintel('local-first', t('By default', 'Domyślnie')),
        others: { granola: cell('no', security, t('In the cloud', 'W chmurze')) },
      },
      {
        id: 'storage',
        label: t('Keeps notes only on your Mac', 'Notatki tylko na Twoim Macu'),
        lintel: lintel('encrypted-at-rest', t('Encrypted', 'Zaszyfrowane')),
        others: {
          granola: cell(
            'no',
            `${help}/consent-security-privacy/security-privacy-data-faqs`,
            t('Encrypted, in the US', 'Zaszyfrowane, w USA'),
          ),
        },
      },
      {
        id: 'account',
        label: t('No account', 'Bez konta'),
        lintel: lintel('no-account'),
        others: { granola: cell('no', `${help}/signing-in-and-connecting-your-calendar`) },
      },
    ],
  },
  {
    id: 'price',
    title: t('Price and code', 'Cena i kod'),
    rows: [
      {
        id: 'free',
        label: t('Free', 'Za darmo'),
        lintel: lintel('free-mit'),
        others: { granola: cell('partly', pricing, t('30 days of history', 'Historia z 30 dni')) },
      },
      {
        id: 'open',
        label: t('Open source', 'Otwarty kod'),
        lintel: lintel('license-mit', t('MIT license', 'Licencja MIT')),
        others: { granola: cell('no', 'https://go.granola.ai/platform-tos-pdf') },
      },
    ],
  },
  {
    id: 'meetings',
    title: t('Meetings', 'Spotkania'),
    rows: [
      {
        id: 'polish',
        label: t('Polish in meetings', 'Polski w spotkaniach'),
        lintel: lintel('languages'),
        others: {
          granola: cell(
            'partly',
            `${help}/customising-granola/multi-language`,
            t('Listed for phones only', 'Na liście tylko w telefonie'),
          ),
        },
      },
      {
        id: 'bot',
        label: t('No bot in the call', 'Bez bota w rozmowie'),
        lintel: lintel('no-bot'),
        others: { granola: cell('yes', `${help}/taking-notes/transcription`) },
      },
      {
        id: 'audio',
        label: t('Deletes the audio afterwards', 'Nagranie potem znika'),
        lintel: lintel('record-audio-deleted', t('By default', 'Domyślnie')),
        others: { granola: cell('yes', security) },
      },
      {
        id: 'actions',
        label: t('Drafts emails and invites', 'Szkice maili i zaproszeń'),
        lintel: lintel('actions-prepare'),
        others: { granola: cell('yes', `${help}/getting-more-from-your-notes/workflows-in-chat`) },
      },
    ],
  },
  {
    id: 'more',
    title: t('Outside meetings', 'Poza spotkaniami'),
    rows: [
      {
        id: 'dictation',
        label: t('Dictation', 'Dyktowanie'),
        lintel: lintel('dictate', t('On your Mac', 'Na Twoim Macu')),
        others: {
          granola: cell(
            'yes',
            `${help}/voice-typing/dictation-history-and-privacy`,
            t('In the cloud', 'W chmurze'),
          ),
        },
      },
    ],
  },
  {
    id: 'devices',
    title: t('Devices and teamwork', 'Urządzenia i zespół'),
    rows: [
      {
        id: 'windows',
        label: t('Windows', 'Windows'),
        lintel: missing,
        others: { granola: cell('yes', setup) },
      },
      {
        id: 'phone',
        label: t('iPhone and Android', 'iPhone i Android'),
        lintel: missing,
        others: { granola: cell('yes', setup) },
      },
      {
        id: 'team',
        label: t('Shared team folders', 'Wspólne foldery zespołu'),
        lintel: missing,
        others: { granola: cell('yes', pricing) },
      },
    ],
  },
];

/** The rows that open a page as big cards: Lintel has them, the other app does not or only partly. */
export const highlights: Partial<Record<CompetitorId, readonly string[]>> = {
  granola: ['transcript', 'storage', 'account', 'open'],
};

export type CompareRow = Pick<MatrixRow, 'id' | 'label' | 'lintel'> & { other: Cell };
export type Comparison = {
  highlights: readonly CompareRow[];
  /** The rest of the rows. A row of the cards is not repeated here, and no group is empty. */
  groups: readonly { id: string; title: Text; rows: readonly CompareRow[] }[];
};

/** What the page of one app shows. Throws, so the build fails, on a card whose row that app does not have. */
export function comparisonFor(competitor: CompetitorId): Comparison {
  const rowsOf = (group: MatrixGroup) =>
    group.rows.flatMap(({ others, ...row }): CompareRow[] => {
      const other = others[competitor];
      return other ? [{ ...row, other }] : [];
    });
  const cards = highlights[competitor] ?? [];
  const all = matrix.flatMap(rowsOf);
  return {
    highlights: cards.map((id) => {
      const row = all.find((candidate) => candidate.id === id);
      if (!row) throw new Error(`content/compare-matrix.ts has no row ${id} for ${competitor}`);
      return row;
    }),
    groups: matrix
      .map((group) => ({
        id: group.id,
        title: group.title,
        rows: rowsOf(group).filter(({ id }) => !cards.includes(id)),
      }))
      .filter(({ rows }) => rows.length),
  };
}
