// Who has what: Lintel and each other app, row by row, for the comparison pages. Owner decision of
// 2026-12-23: four big differences on top, then one table with the rest of the rows. What another app does
// comes from its own pages, with the day they were read (as in `content/competitors.ts`). Imports by file
// name and erasable types only, so the freshness check (`scripts/launch-gate.mjs --freshness`) reads this
// file with plain Node.
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { claims } from './claims.ts';
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { competitorReviews, type CompetitorId } from './competitors.ts';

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

// The notes that more than one app has.
const inTheCloud = t('In the cloud', 'W chmurze');
const usServers = t('Servers in the US', 'Serwery w USA');
const fromPro = t('Pro plan and up', 'Od planu Pro');

// The pages that were read, by app.
const granola = {
  help: 'https://docs.granola.ai/help-center',
  security: 'https://www.granola.ai/security',
  pricing: 'https://www.granola.ai/pricing',
  setup:
    'https://docs.granola.ai/help-center/getting-started/setting-up-granola-for-the-first-time',
};
const otter = {
  pricing: 'https://otter.ai/pricing',
  privacy: 'https://otter.ai/privacy-policy',
  subprocessors: 'https://otter.ai/subprocessors',
  terms: 'https://otter.ai/terms-of-service',
  desktop: 'https://otter.ai/integrations/desktop',
  speech: 'https://otter.ai/speech-to-text',
};
const firefliesGuide = 'https://guide.fireflies.ai/articles';
const fireflies = {
  pricing: 'https://fireflies.ai/pricing',
  privacy: 'https://fireflies.ai/privacy-policy',
  terms: 'https://fireflies.ai/terms-of-service',
  talk: 'https://fireflies.ai/terms/talk',
  languages: `${firefliesGuide}/2973706448-learn-about-fireflies-supported-languages`,
  noBot: `${firefliesGuide}/6666374717-how-to-record-meetings-without-a-bot-on-the-fireflies-desktop-app`,
  audio: `${firefliesGuide}/9115463123-does-the-desktop-app-save-an-audio-recording`,
};
const circlebackSupport = 'https://circleback.ai/docs/support';
const circleback = {
  pricing: 'https://circleback.ai/pricing',
  privacy: 'https://circleback.ai/privacy',
  terms: 'https://circleback.ai/terms',
  desktop: 'https://circleback.ai/desktop',
  mobile: 'https://circleback.ai/mobile',
  languages: `${circlebackSupport}/meetings/meeting-languages`,
  recordings: `${circlebackSupport}/recording/configure-whether-meeting-recordings-are-saved`,
  requirements: `${circlebackSupport}/recording/desktop-app/desktop-recording-requirements`,
};
const wisprDocs = 'https://docs.wisprflow.ai/articles';
const wispr = {
  dataControls: 'https://wisprflow.ai/data-controls',
  pricing: 'https://wisprflow.ai/pricing',
  terms: 'https://wisprflow.ai/terms-of-service',
  assistant: 'https://wisprflow.ai/ai-meeting-assistant',
  notetaker: `${wisprDocs}/4497184932-notetaker-privacy-and-security-overview`,
  notetakerStart: `${wisprDocs}/3665250541-getting-started-with-notetaker-beta`,
  retention: `${wisprDocs}/1761520520-transcript-retention-syncing-and-deleting-meetings-in-notetaker-beta`,
  languages: `${wisprDocs}/3512887047-use-notetaker-with-multiple-languages`,
  freeLimit: `${wisprDocs}/4760791189-free-tier-weekly-word-cap-and-bonus-words-remove-desktop-trial-experiment`,
};
const superwhisperDocs = 'https://superwhisper.com/docs';
const superwhisper = {
  safe: 'https://superwhisper.com/is-superwhisper-safe',
  terms: 'https://superwhisper.com/terms',
  plans: `${superwhisperDocs}/billing/plans`,
  offline: `${superwhisperDocs}/meetings/offline`,
  meetings: `${superwhisperDocs}/meetings/overview`,
  record: `${superwhisperDocs}/meetings/record`,
  summaries: `${superwhisperDocs}/meetings/summaries`,
};
const macwhisper = {
  home: 'https://www.macwhisper.com/',
  // The maker's own store page, where macwhisper.com sends every purchase.
  store: 'https://goodsnooze.gumroad.com/l/macwhisper',
  versions: 'https://docs.macwhisper.com/article/40-macwhisper-whisper-transcription-difference',
  dictation: 'https://docs.macwhisper.com/article/14-how-to-use-the-dictation-feature',
};
const aqua = {
  summary: 'https://aquavoice.com/llms.txt',
  privacy: 'https://aquavoice.com/info/privacy',
  terms: 'https://aquavoice.com/info/terms',
  guide: 'https://aquavoice.com/guide',
  notetaker: 'https://aquavoice.com/guide/notetaker',
  pricing: 'https://aquavoice.com/pricing',
};
// Apple's lists of languages are those of macOS 27 (read on 2026-12-23).
const apple = {
  features: 'https://www.apple.com/macos/feature-availability/',
  licence: 'https://www.apple.com/legal/sla/docs/macOSGoldenGate.pdf',
  help: 'https://support.apple.com/guide/mac-help/use-dictation-mh40584/mac',
  iphone: 'https://support.apple.com/guide/iphone/dictate-text-iph2c0651d2/ios',
};
const raycast = {
  pricing: 'https://www.raycast.com/pricing',
  faq: 'https://www.raycast.com/faq',
  ios: 'https://www.raycast.com/ios',
  billing: 'https://manual.raycast.com/billing',
  aiPrivacy: 'https://manual.raycast.com/ai/raycast-ai-privacy-security',
};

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
        others: {
          granola: cell('no', granola.security, inTheCloud),
          otter: cell('no', otter.privacy, inTheCloud),
          fireflies: cell('no', fireflies.privacy, inTheCloud),
          circleback: cell('no', circleback.privacy, inTheCloud),
          'wispr-flow': cell('no', wispr.dataControls, inTheCloud),
          superwhisper: cell(
            'partly',
            superwhisper.safe,
            t('Cloud by default', 'Domyślnie w chmurze'),
          ),
          macwhisper: cell('yes', macwhisper.home, t('Cloud is optional', 'Chmura opcjonalnie')),
          'aqua-voice': cell('no', aqua.summary, inTheCloud),
          'apple-dictation': cell('partly', apple.features, t('Not for Polish', 'Nie po polsku')),
          raycast: cell('no', raycast.aiPrivacy, inTheCloud),
        },
      },
      {
        id: 'notes',
        label: t('Writes notes on your Mac', 'Notatki powstają na Twoim Macu'),
        lintel: lintel('local-first', t('By default', 'Domyślnie')),
        others: {
          granola: cell('no', granola.security, inTheCloud),
          otter: cell('no', otter.subprocessors, inTheCloud),
          fireflies: cell('no', fireflies.privacy, inTheCloud),
          circleback: cell('no', circleback.privacy, inTheCloud),
          'wispr-flow': cell('no', wispr.notetaker, inTheCloud),
          superwhisper: cell(
            'partly',
            superwhisper.offline,
            t('If you choose offline', 'Gdy wybierzesz offline'),
          ),
          macwhisper: cell(
            'partly',
            macwhisper.home,
            t('Pro, with a local model', 'W Pro, model lokalny'),
          ),
          'aqua-voice': cell('no', aqua.privacy, inTheCloud),
        },
      },
      {
        id: 'storage',
        label: t('Keeps notes only on your Mac', 'Notatki tylko na Twoim Macu'),
        lintel: lintel('encrypted-at-rest', t('Encrypted', 'Zaszyfrowane')),
        others: {
          granola: cell(
            'no',
            `${granola.help}/consent-security-privacy/security-privacy-data-faqs`,
            t('Encrypted, in the US', 'Zaszyfrowane, w USA'),
          ),
          otter: cell('no', otter.subprocessors, usServers),
          fireflies: cell(
            'no',
            fireflies.privacy,
            t('Servers, incl. the US', 'Serwery, m.in. w USA'),
          ),
          circleback: cell('no', circleback.privacy, usServers),
          'wispr-flow': cell(
            'no',
            wispr.notetakerStart,
            t('Meetings in its cloud', 'Spotkania w chmurze'),
          ),
          macwhisper: cell('yes', macwhisper.home),
          'aqua-voice': cell(
            'no',
            aqua.privacy,
            t('Meetings on its servers', 'Spotkania na serwerach'),
          ),
        },
      },
      {
        id: 'account',
        label: t('No account', 'Bez konta'),
        lintel: lintel('no-account'),
        others: {
          granola: cell('no', `${granola.help}/signing-in-and-connecting-your-calendar`),
          otter: cell('no', otter.terms),
          fireflies: cell('no', fireflies.terms),
          circleback: cell('no', circleback.terms),
          'wispr-flow': cell('no', wispr.terms),
          superwhisper: cell('yes', superwhisper.safe),
          'aqua-voice': cell('no', aqua.guide),
          raycast: cell('partly', raycast.billing, t('Needed for Pro', 'Potrzebne do Pro')),
        },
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
        others: {
          granola: cell('partly', granola.pricing, t('30 days of history', 'Historia z 30 dni')),
          otter: cell('partly', otter.pricing, t('Last 25 conversations', '25 ostatnich rozmów')),
          fireflies: cell(
            'partly',
            fireflies.pricing,
            t('400 minutes per team', '400 minut na zespół'),
          ),
          circleback: cell(
            'partly',
            circleback.pricing,
            t('30 days of history', 'Historia z 30 dni'),
          ),
          'wispr-flow': cell(
            'partly',
            wispr.freeLimit,
            t('Weekly word limit', 'Tygodniowy limit słów'),
          ),
          superwhisper: cell(
            'partly',
            superwhisper.plans,
            t('Meetings need Pro', 'Spotkania tylko w Pro'),
          ),
          macwhisper: cell(
            'partly',
            macwhisper.home,
            t('Pro costs €64 once', 'Pro: 64 € jednorazowo'),
          ),
          'aqua-voice': cell(
            'partly',
            aqua.pricing,
            t('2,000 words, 3 meetings', '2000 słów, 3 spotkania'),
          ),
          raycast: cell(
            'partly',
            raycast.pricing,
            t('Dictation: 2,000 words', 'Dyktowanie: 2000 słów'),
          ),
        },
      },
      {
        id: 'open',
        label: t('Open source', 'Otwarty kod'),
        lintel: lintel('license-mit', t('MIT license', 'Licencja MIT')),
        others: {
          granola: cell('no', 'https://go.granola.ai/platform-tos-pdf'),
          otter: cell('no', otter.terms),
          fireflies: cell('no', fireflies.terms),
          circleback: cell('no', circleback.terms),
          'wispr-flow': cell('no', wispr.terms),
          superwhisper: cell('no', superwhisper.terms),
          'aqua-voice': cell('no', aqua.terms),
          'apple-dictation': cell('no', apple.licence),
          raycast: cell('no', raycast.faq),
        },
      },
    ],
  },
  {
    id: 'meetings',
    title: t('Meetings', 'Spotkania'),
    rows: [
      {
        id: 'meeting-notes',
        label: t('Records calls and writes notes', 'Nagrywa rozmowy i robi notatki'),
        lintel: lintel('hero-notes'),
        others: { raycast: cell('no', raycast.pricing) },
      },
      {
        id: 'polish',
        label: t('Polish in meetings', 'Polski w spotkaniach'),
        lintel: lintel('languages'),
        others: {
          granola: cell(
            'partly',
            `${granola.help}/customising-granola/multi-language`,
            t('Listed for phones only', 'Na liście tylko w telefonie'),
          ),
          otter: cell('yes', otter.pricing),
          fireflies: cell('yes', fireflies.languages),
          circleback: cell('yes', circleback.languages),
          'wispr-flow': cell('yes', wispr.languages),
          macwhisper: cell('yes', macwhisper.store),
        },
      },
      {
        id: 'bot',
        label: t('No bot in the call', 'Bez bota w rozmowie'),
        lintel: lintel('no-bot'),
        others: {
          granola: cell('yes', `${granola.help}/taking-notes/transcription`),
          otter: cell('yes', otter.desktop),
          fireflies: cell('yes', fireflies.noBot),
          circleback: cell('yes', circleback.desktop),
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.meetings),
          macwhisper: cell('yes', macwhisper.home),
          'aqua-voice': cell('yes', aqua.notetaker),
        },
      },
      {
        id: 'audio',
        label: t('Deletes the audio afterwards', 'Nagranie potem znika'),
        lintel: lintel('record-audio-deleted', t('By default', 'Domyślnie')),
        others: {
          granola: cell('yes', granola.security),
          otter: cell('partly', otter.pricing, t('Enterprise plan only', 'Tylko w Enterprise')),
          fireflies: cell('partly', fireflies.audio, t('Only without the bot', 'Tylko bez bota')),
          circleback: cell(
            'partly',
            circleback.recordings,
            t('If you turn saving off', 'Gdy wyłączysz zapis'),
          ),
          'wispr-flow': cell('yes', wispr.retention, t('After a few days', 'Po kilku dniach')),
          superwhisper: cell(
            'no',
            superwhisper.record,
            t('Kept until you delete', 'Dopóki nie usuniesz'),
          ),
          'aqua-voice': cell(
            'partly',
            aqua.privacy,
            t('Unless you save audio', 'Chyba że włączysz zapis'),
          ),
        },
      },
      {
        id: 'actions',
        label: t('Drafts emails and invites', 'Szkice maili i zaproszeń'),
        lintel: lintel('actions-prepare'),
        others: {
          granola: cell('yes', `${granola.help}/getting-more-from-your-notes/workflows-in-chat`),
        },
      },
      {
        // Apart from `actions`: these apps were confirmed for emails, not for calendar invites.
        id: 'emails',
        label: t('Drafts follow-up emails', 'Szkice maili po spotkaniu'),
        lintel: lintel('actions-prepare'),
        others: {
          fireflies: cell('yes', fireflies.pricing, fromPro),
          circleback: cell('yes', circleback.pricing),
          'wispr-flow': cell('yes', wispr.assistant),
          superwhisper: cell('yes', superwhisper.summaries),
        },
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
            `${granola.help}/voice-typing/dictation-history-and-privacy`,
            inTheCloud,
          ),
          otter: cell(
            'partly',
            otter.speech,
            t('Into its transcripts', 'Do własnych transkryptów'),
          ),
          fireflies: cell('yes', fireflies.talk, inTheCloud),
          'wispr-flow': cell('yes', wispr.dataControls, inTheCloud),
          superwhisper: cell('yes', superwhisper.plans),
          macwhisper: cell('yes', macwhisper.dictation),
          'aqua-voice': cell('yes', aqua.guide, inTheCloud),
          'apple-dictation': cell('yes', apple.help),
          raycast: cell('yes', raycast.aiPrivacy, inTheCloud),
        },
      },
      {
        id: 'polish-dictation',
        label: t('Polish in dictation', 'Polski w dyktowaniu'),
        lintel: lintel('languages'),
        others: {
          'apple-dictation': cell(
            'partly',
            apple.features,
            t('No auto-punctuation', 'Nie stawia interpunkcji'),
          ),
        },
      },
      {
        id: 'launcher',
        label: t('Launcher', 'Launcher'),
        lintel: lintel('launcher-panel'),
        others: {
          superwhisper: cell('no', superwhisper.plans),
          macwhisper: cell('no', macwhisper.home),
          'aqua-voice': cell('no', aqua.pricing),
          raycast: cell('yes', raycast.faq),
        },
      },
      {
        id: 'clipboard',
        label: t('Clipboard history', 'Historia schowka'),
        lintel: lintel('clipboard'),
        others: {
          superwhisper: cell('no', superwhisper.plans),
          macwhisper: cell('no', macwhisper.home),
          'aqua-voice': cell('no', aqua.pricing),
          raycast: cell('yes', raycast.pricing, t('Free: 3 months', 'Za darmo: 3 mies.')),
        },
      },
      {
        id: 'files',
        label: t('Transcribes audio files', 'Transkrypcja plików audio'),
        lintel: missing,
        others: { macwhisper: cell('yes', macwhisper.home) },
      },
      {
        id: 'extensions',
        label: t('Extension store', 'Sklep z rozszerzeniami'),
        lintel: missing,
        others: { raycast: cell('yes', raycast.pricing) },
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
        others: {
          granola: cell('yes', granola.setup),
          otter: cell('yes', otter.desktop),
          fireflies: cell('yes', fireflies.noBot),
          circleback: cell('yes', circleback.requirements),
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.safe),
          'aqua-voice': cell('yes', aqua.pricing),
          raycast: cell('yes', raycast.faq),
        },
      },
      {
        id: 'phone',
        label: t('iPhone and Android', 'iPhone i Android'),
        lintel: missing,
        others: {
          granola: cell('yes', granola.setup),
          otter: cell('yes', otter.pricing),
          fireflies: cell('yes', fireflies.pricing),
          circleback: cell('yes', circleback.mobile),
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.safe),
          macwhisper: cell(
            'partly',
            macwhisper.versions,
            t('iPhone, not Android', 'iPhone, bez Androida'),
          ),
          'aqua-voice': cell('yes', aqua.pricing),
          'apple-dictation': cell(
            'partly',
            apple.iphone,
            t('iPhone, not Android', 'iPhone, bez Androida'),
          ),
          raycast: cell('partly', raycast.ios, t('iPhone, not Android', 'iPhone, bez Androida')),
        },
      },
      {
        id: 'intel',
        label: t('Runs on Intel Macs', 'Działa na Macach z Intelem'),
        lintel: missing,
        others: {
          circleback: cell('yes', circleback.requirements),
          superwhisper: cell('yes', superwhisper.offline),
          macwhisper: cell('yes', macwhisper.store),
        },
      },
      {
        id: 'built-in',
        label: t('Built into macOS', 'Wbudowane w macOS'),
        lintel: missing,
        others: { 'apple-dictation': cell('yes', apple.help) },
      },
      {
        id: 'team',
        label: t('Shared team folders', 'Wspólne foldery zespołu'),
        lintel: missing,
        others: { granola: cell('yes', granola.pricing) },
      },
      {
        id: 'teamwork',
        label: t('Team features', 'Praca zespołowa'),
        lintel: missing,
        others: {
          otter: cell('yes', otter.pricing),
          fireflies: cell('yes', fireflies.pricing),
          circleback: cell('yes', circleback.pricing),
          'wispr-flow': cell('yes', wispr.pricing),
          'aqua-voice': cell('yes', aqua.pricing, t('Business plan', 'Plan Business')),
          raycast: cell('yes', raycast.pricing, t('Teams plans', 'Plany Teams')),
        },
      },
    ],
  },
];

/** The differences of a meeting app that keeps your meetings on its servers. */
const cloudCards = ['transcript', 'storage', 'account', 'open'] as const;

/**
 * The rows that open a page as big cards: Lintel has them, the other app does not or only partly. Apple
 * Dictation has three: nothing else about it could be confirmed as a fourth difference.
 */
export const highlights: Partial<Record<CompetitorId, readonly string[]>> = {
  granola: cloudCards,
  otter: cloudCards,
  fireflies: cloudCards,
  circleback: cloudCards,
  'wispr-flow': cloudCards,
  superwhisper: ['free', 'open', 'audio', 'transcript'],
  macwhisper: ['free', 'notes', 'launcher', 'clipboard'],
  'aqua-voice': cloudCards,
  'apple-dictation': ['transcript', 'polish-dictation', 'open'],
  raycast: ['transcript', 'meeting-notes', 'open', 'free'],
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

/** Every cell with the day it is due for a new reading, for the freshness check (R8). */
export const matrixReviews = (groups: readonly MatrixGroup[] = matrix) =>
  competitorReviews(
    groups.flatMap(({ rows }) =>
      rows.flatMap(({ id, others }) =>
        Object.entries(others).map(([competitor, { checkedOn }]) => ({
          id: `matrix.${competitor}.${id}`,
          checkedOn,
        })),
      ),
    ),
  );
