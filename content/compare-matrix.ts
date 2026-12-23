// Who has what: Lintel and Granola, row by row, for the three visual versions of the comparison page (owner
// decision of 2026-12-23). A draft for the test pages under `app/{en,pl}/fixtures/compare-*`; the version
// that the owner picks takes it over with claims for its words. What Granola does comes from its own pages,
// with the day they were read (as in `content/competitors.ts`).
import { pendingClaims } from '@/lib/soon';

/** `partly` needs a note that says which part. `soon` is only Lintel's, and comes from the claims. */
export type Mark = 'yes' | 'no' | 'partly' | 'soon';
type Text = { en: string; pl: string };
export type Side = { mark: Mark; note?: Text };
export type MatrixRow = {
  id: string;
  label: Text;
  /** `claim` is the id in `content/claims.ts` that stands behind Lintel's side. */
  lintel: Side & { claim?: string };
  granola: Side & { sourceUrl: string; checkedOn: string };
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
const granola = (mark: Mark, url: string, note?: Text) => ({
  mark,
  sourceUrl: url,
  checkedOn,
  ...(note ? { note } : {}),
});
/** Lintel's side: a claim that no release has turns "yes" into "coming soon". */
const lintel = (claim: string, note?: Text): MatrixRow['lintel'] => ({
  mark: pendingClaims([claim]).length ? 'soon' : 'yes',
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
        granola: granola('no', security, t('In the cloud', 'W chmurze')),
      },
      {
        id: 'notes',
        label: t('Writes notes on your Mac', 'Notatki powstają na Twoim Macu'),
        lintel: lintel('local-first', t('By default', 'Domyślnie')),
        granola: granola('no', security, t('In the cloud', 'W chmurze')),
      },
      {
        id: 'storage',
        label: t('Keeps notes only on your Mac', 'Notatki tylko na Twoim Macu'),
        lintel: lintel('encrypted-at-rest', t('Encrypted', 'Zaszyfrowane')),
        granola: granola(
          'no',
          `${help}/consent-security-privacy/security-privacy-data-faqs`,
          t('Servers in the US', 'Serwery w USA'),
        ),
      },
      {
        id: 'account',
        label: t('No account', 'Bez konta'),
        lintel: lintel('no-account'),
        granola: granola('no', `${help}/signing-in-and-connecting-your-calendar`),
      },
    ],
  },
  {
    id: 'price',
    title: t('Price and code', 'Cena i kod'),
    rows: [
      {
        id: 'free',
        label: t('Free, with your whole history', 'Za darmo, z całą historią'),
        lintel: lintel('free-mit'),
        granola: granola('partly', pricing, t('30 days for free', 'Za darmo 30 dni')),
      },
      {
        id: 'open',
        label: t('Open source', 'Otwarty kod'),
        lintel: lintel('license-mit', t('MIT license', 'Licencja MIT')),
        granola: granola('no', 'https://go.granola.ai/platform-tos-pdf'),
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
        granola: granola(
          'partly',
          `${help}/customising-granola/multi-language`,
          t('Listed for phones only', 'Na liście tylko w telefonie'),
        ),
      },
      {
        id: 'bot',
        label: t('No bot in the call', 'Bez bota w rozmowie'),
        lintel: lintel('no-bot'),
        granola: granola('yes', `${help}/taking-notes/transcription`),
      },
      {
        id: 'audio',
        label: t('Deletes the audio afterwards', 'Nagranie potem znika'),
        lintel: lintel('record-audio-deleted', t('By default', 'Domyślnie')),
        granola: granola('yes', security),
      },
      {
        id: 'actions',
        label: t('Drafts emails and invites', 'Szkice maili i zaproszeń'),
        lintel: lintel('actions-prepare'),
        granola: granola('yes', `${help}/getting-more-from-your-notes/workflows-in-chat`),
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
        granola: granola(
          'yes',
          `${help}/voice-typing/dictation-history-and-privacy`,
          t('In the cloud', 'W chmurze'),
        ),
      },
    ],
  },
  {
    id: 'devices',
    title: t('Devices and teams', 'Urządzenia i zespół'),
    rows: [
      {
        id: 'windows',
        label: t('Windows', 'Windows'),
        lintel: missing,
        granola: granola('yes', setup),
      },
      {
        id: 'phone',
        label: t('iPhone and Android', 'iPhone i Android'),
        lintel: missing,
        granola: granola('yes', setup),
      },
      {
        id: 'team',
        label: t('Shared team folders', 'Wspólne foldery zespołu'),
        lintel: missing,
        granola: granola('yes', pricing),
      },
    ],
  },
];
