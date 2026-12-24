// Who has what: Lintel and each other app, row by row, for the comparison pages. Owner decision of
// 2026-12-23: four big differences on top, then one table with the rest of the rows. What another app does
// comes from its own pages, each with the day it was read (R9); what cannot be confirmed there is not here,
// and a page that says nothing about a thing is not a "no". Where Lintel's side is "yes" and the other app
// has a substantial part of it only on a paid plan, or after a free allowance that does not renew, the mark
// is "partly" and the note names the plan; where Lintel has less, it stays "yes" with the plan. Imports by file name and erasable types only, so the freshness check (`scripts/launch-gate.mjs --freshness`) reads this
// file with plain Node.
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { claims } from './claims.ts';
// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { competitorReviews, type CompetitorId } from './competitors.ts';

/** `partly` needs a note that says which part. `soon` is only Lintel's, and comes from the claims. */
export type Mark = 'yes' | 'no' | 'partly' | 'soon';
type Text = { en: string; pl: string };
/** A note is one short line, or two parted by a line break. */
export type Side = { mark: Mark; note?: Text };
/** A page of a maker and the day it was read. A new reading changes the day of that page alone. */
export type Page = { url: string; checkedOn: string };
export type Cell = Side & { sources: readonly [Page, ...Page[]] };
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

const t = (en: string, pl: string): Text => ({ en, pl });
const page = (url: string, checkedOn: string): Page => ({ url, checkedOn });
const cell = (mark: Mark, from: Page | readonly [Page, ...Page[]], note?: Text): Cell => ({
  mark,
  sources: 'url' in from ? [from] : from,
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
const proPlan = t('Pro plan', 'W Pro');
const paidPlans = t('Paid plans', 'W płatnych planach');
const fromBusiness = t('Business plan and up', 'Od planu Business');
const iPhoneOnly = t('iPhone, not Android', 'iPhone, bez Androida');
const paidAfterWords = t(
  'In the cloud\nPaid plan after 2,000 words',
  'W chmurze\nPo 2000 słów płatny plan',
);
/** The oldest macOS that an app runs on, as its maker states it. */
const fromMacOS = (version: string) => t(`macOS ${version} or later`, `Od macOS ${version}`);

// The pages that were read, by app.
const granolaDocs = 'https://docs.granola.ai/help-center';
const granola = {
  screens: page(`${granolaDocs}/taking-notes/capture-shared-screens`, '2026-12-24'),
  security: page('https://www.granola.ai/security', '2026-12-24'),
  pricing: page('https://www.granola.ai/pricing', '2026-12-24'),
  terms: page('https://go.granola.ai/platform-tos-pdf', '2026-12-24'),
  setup: page(`${granolaDocs}/getting-started/setting-up-granola-for-the-first-time`, '2026-12-24'),
  storage: page(`${granolaDocs}/consent-security-privacy/security-privacy-data-faqs`, '2026-12-24'),
  account: page(`${granolaDocs}/signing-in-and-connecting-your-calendar`, '2026-12-24'),
  transcription: page(`${granolaDocs}/taking-notes/transcription`, '2026-12-24'),
  languages: page(`${granolaDocs}/customising-granola/multi-language`, '2026-12-24'),
  workflows: page(`${granolaDocs}/getting-more-from-your-notes/workflows-in-chat`, '2026-12-24'),
  dictation: page(`${granolaDocs}/voice-typing/dictation-history-and-privacy`, '2026-12-24'),
};
const otter = {
  pricing: page('https://otter.ai/pricing', '2026-12-24'),
  privacy: page('https://otter.ai/privacy-policy', '2026-12-24'),
  subprocessors: page('https://otter.ai/subprocessors', '2026-12-24'),
  terms: page('https://otter.ai/terms-of-service', '2026-12-24'),
  desktop: page('https://otter.ai/integrations/desktop', '2026-12-24'),
  speech: page('https://otter.ai/speech-to-text', '2026-12-24'),
  // The help centre refuses scripts (403); both addresses open in a browser and lead to the articles.
  offline: page('https://help.otter.ai/hc/en-us/articles/44008744581271', '2026-12-24'),
  conversation: page('https://help.otter.ai/hc/en-us/articles/5093228433687', '2026-12-24'),
};
const firefliesGuide = 'https://guide.fireflies.ai/articles';
const fireflies = {
  pricing: page('https://fireflies.ai/pricing', '2026-12-24'),
  privacy: page('https://fireflies.ai/privacy-policy', '2026-12-24'),
  terms: page('https://fireflies.ai/terms-of-service', '2026-12-24'),
  talk: page('https://fireflies.ai/terms/talk', '2026-12-24'),
  download: page('https://fireflies.ai/desktop/enterprise', '2026-12-24'),
  languages: page(
    `${firefliesGuide}/2973706448-learn-about-fireflies-supported-languages`,
    '2026-12-24',
  ),
  talkLanguages: page(
    `${firefliesGuide}/8342456615-fireflies-talk-dictation-settings-desktop-and-mobile-guide`,
    '2026-12-24',
  ),
  noBot: page(
    `${firefliesGuide}/6666374717-how-to-record-meetings-without-a-bot-on-the-fireflies-desktop-app`,
    '2026-12-24',
  ),
  audio: page(
    `${firefliesGuide}/9115463123-does-the-desktop-app-save-an-audio-recording`,
    '2026-12-24',
  ),
  autoDelete: page(
    `${firefliesGuide}/7870593373-learn-about-the-auto-delete-meeting-feature`,
    '2026-12-24',
  ),
  upload: page(
    `${firefliesGuide}/3893959957-how-to-upload-and-transcribe-audio-or-video-files-in-fireflies`,
    '2026-12-24',
  ),
};
const circlebackSupport = 'https://circleback.ai/docs/support';
const circleback = {
  pricing: page('https://circleback.ai/pricing', '2026-12-24'),
  privacy: page('https://circleback.ai/privacy', '2026-12-24'),
  terms: page('https://circleback.ai/terms', '2026-12-24'),
  desktop: page('https://circleback.ai/desktop', '2026-12-24'),
  mobile: page('https://circleback.ai/mobile', '2026-12-24'),
  languages: page(`${circlebackSupport}/meetings/meeting-languages`, '2026-12-24'),
  import: page(`${circlebackSupport}/meetings/import-a-meeting`, '2026-12-24'),
  recordings: page(
    `${circlebackSupport}/recording/configure-whether-meeting-recordings-are-saved`,
    '2026-12-24',
  ),
  requirements: page(
    `${circlebackSupport}/recording/desktop-app/desktop-recording-requirements`,
    '2026-12-24',
  ),
};
const wisprDocs = 'https://docs.wisprflow.ai/articles';
const wispr = {
  transforms: page(`${wisprDocs}/8068950331-how-to-use-transforms-beta`, '2026-12-24'),
  dataControls: page('https://wisprflow.ai/data-controls', '2026-12-24'),
  pricing: page('https://wisprflow.ai/pricing', '2026-12-24'),
  terms: page('https://wisprflow.ai/terms-of-service', '2026-12-24'),
  assistant: page('https://wisprflow.ai/ai-meeting-assistant', '2026-12-24'),
  devices: page(`${wisprDocs}/1036674442-supported-devices-and-system-requirements`, '2026-12-24'),
  notetaker: page(`${wisprDocs}/4497184932-notetaker-privacy-and-security-overview`, '2026-12-24'),
  notetakerStart: page(`${wisprDocs}/3665250541-getting-started-with-notetaker-beta`, '2026-12-24'),
  retention: page(
    `${wisprDocs}/1761520520-transcript-retention-syncing-and-deleting-meetings-in-notetaker-beta`,
    '2026-12-24',
  ),
  languages: page(`${wisprDocs}/3512887047-use-notetaker-with-multiple-languages`, '2026-12-24'),
  accuracy: page(
    `${wisprDocs}/4048537120-what-to-expect-from-flow-accuracy-and-known-limitations`,
    '2026-12-24',
  ),
  freeLimit: page(
    `${wisprDocs}/4760791189-free-tier-weekly-word-cap-and-bonus-words-remove-desktop-trial-experiment`,
    '2026-12-24',
  ),
};
const superwhisperDocs = 'https://superwhisper.com/docs';
const superwhisper = {
  vocabulary: page(`${superwhisperDocs}/get-started/interface-vocabulary`, '2026-12-24'),
  home: page('https://superwhisper.com/', '2026-12-24'),
  safe: page('https://superwhisper.com/is-superwhisper-safe', '2026-12-24'),
  terms: page('https://superwhisper.com/terms', '2026-12-24'),
  plans: page(`${superwhisperDocs}/billing/plans`, '2026-12-24'),
  voice: page(`${superwhisperDocs}/models/voice`, '2026-12-24'),
  offline: page(`${superwhisperDocs}/meetings/offline`, '2026-12-24'),
  meetings: page(`${superwhisperDocs}/meetings/overview`, '2026-12-24'),
  record: page(`${superwhisperDocs}/meetings/record`, '2026-12-24'),
  summaries: page(`${superwhisperDocs}/meetings/summaries`, '2026-12-24'),
};
const macwhisper = {
  home: page('https://www.macwhisper.com/', '2026-12-24'),
  // The maker's own store page, where macwhisper.com sends every purchase.
  store: page('https://goodsnooze.gumroad.com/l/macwhisper', '2026-12-24'),
  versions: page(
    'https://docs.macwhisper.com/article/40-macwhisper-whisper-transcription-difference',
    '2026-12-24',
  ),
  meetings: page('https://docs.macwhisper.com/article/30-record-meetings', '2026-12-24'),
};
const aqua = {
  replacements: page('https://aquavoice.com/guide/replacements', '2026-12-24'),
  summary: page('https://aquavoice.com/llms.txt', '2026-12-24'),
  privacy: page('https://aquavoice.com/info/privacy', '2026-12-24'),
  terms: page('https://aquavoice.com/info/terms', '2026-12-24'),
  guide: page('https://aquavoice.com/guide', '2026-12-24'),
  notetaker: page('https://aquavoice.com/guide/notetaker', '2026-12-24'),
  pricing: page('https://aquavoice.com/pricing', '2026-12-24'),
  download: page('https://aquavoice.com/download', '2026-12-24'),
};
// Apple's lists of languages are those of macOS 27.
const apple = {
  features: page('https://www.apple.com/macos/feature-availability/', '2026-12-24'),
  licence: page('https://www.apple.com/legal/sla/docs/macOSGoldenGate.pdf', '2026-12-24'),
  help: page('https://support.apple.com/guide/mac-help/use-dictation-mh40584/mac', '2026-12-24'),
  // The same guide for macOS 12: dictation is in macOS long before 26.
  helpOn12: page(
    'https://support.apple.com/guide/mac-help/use-dictation-mh40584/12.0/mac/12.0',
    '2026-12-24',
  ),
  iphone: page('https://support.apple.com/guide/iphone/dictate-text-iph2c0651d2/ios', '2026-12-24'),
};
const raycast = {
  dictation: page('https://manual.raycast.com/ai/dictation', '2026-12-24'),
  home: page('https://www.raycast.com/', '2026-12-24'),
  pricing: page('https://www.raycast.com/pricing', '2026-12-24'),
  faq: page('https://www.raycast.com/faq', '2026-12-24'),
  ios: page('https://www.raycast.com/ios', '2026-12-24'),
  changelog: page('https://www.raycast.com/changelog', '2026-12-24'),
  billing: page('https://manual.raycast.com/billing', '2026-12-24'),
  calendar: page('https://manual.raycast.com/calendar', '2026-12-24'),
  clipboard: page('https://manual.raycast.com/clipboard-history', '2026-12-24'),
  aiPrivacy: page('https://manual.raycast.com/ai/raycast-ai-privacy-security', '2026-12-24'),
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
          otter: cell('no', otter.offline, inTheCloud),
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
          'apple-dictation': cell(
            'partly',
            apple.features,
            t('Not for Polish', 'Ale nie po polsku'),
          ),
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
            [superwhisper.offline, superwhisper.plans],
            t('Pro, in offline mode', 'W Pro, w trybie offline'),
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
        lintel: lintel('local-first', t('Encrypted', 'Zaszyfrowane')),
        others: {
          granola: cell(
            'no',
            granola.storage,
            t('On US servers, encrypted', 'Serwery w USA, zaszyfrowane'),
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
          // Its summary may be written in the cloud, which the row above says; the meetings stay on the Mac.
          superwhisper: cell('yes', [superwhisper.offline, superwhisper.record]),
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
          granola: cell('no', granola.account),
          otter: cell('no', otter.terms),
          fireflies: cell('no', fireflies.terms),
          circleback: cell('no', circleback.terms),
          'wispr-flow': cell('no', wispr.terms),
          superwhisper: cell('yes', superwhisper.safe),
          'aqua-voice': cell('no', aqua.guide),
          raycast: cell(
            'partly',
            [raycast.billing, raycast.changelog],
            t('For Pro and dictation', 'Do Pro i dyktowania'),
          ),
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
            t('400 min storage per team', 'Miejsce na 400 min na zespół'),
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
            t('Meetings: 3,000 free words', 'Spotkania: 3000 darmowych słów'),
          ),
          macwhisper: cell(
            'partly',
            macwhisper.home,
            t('Pro is a one-time fee', 'Pro: opłata jednorazowa'),
          ),
          'aqua-voice': cell(
            'partly',
            aqua.pricing,
            t('2,000 words, 3 meetings', '2000 słów, 3 spotkania'),
          ),
          'apple-dictation': cell('yes', apple.help),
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
          granola: cell('no', granola.terms),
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
        others: {
          granola: cell('yes', granola.transcription),
          otter: cell('yes', otter.desktop),
          fireflies: cell('yes', fireflies.noBot),
          circleback: cell('yes', circleback.desktop),
          'wispr-flow': cell('yes', wispr.assistant),
          superwhisper: cell(
            'partly',
            [superwhisper.meetings, superwhisper.plans],
            t('Paid plan after 3,000 words', 'Po 3000 słów płatny plan'),
          ),
          macwhisper: cell(
            'partly',
            [macwhisper.meetings, macwhisper.home],
            t('Notes need Pro', 'Notatki tylko w Pro'),
          ),
          'aqua-voice': cell(
            'partly',
            [aqua.notetaker, aqua.pricing],
            t('Paid plan after 3 meetings', 'Po 3 spotkaniach płatny plan'),
          ),
          raycast: cell('partly', raycast.calendar, t('Only with Granola', 'Tylko z Granolą')),
        },
      },
      {
        id: 'polish',
        label: t('Polish in meetings', 'Polski w spotkaniach'),
        lintel: lintel('languages'),
        others: {
          granola: cell(
            'partly',
            granola.languages,
            t('Listed for phones only', 'Na liście tylko dla telefonów'),
          ),
          otter: cell('yes', otter.pricing),
          fireflies: cell('yes', fireflies.languages),
          circleback: cell('yes', circleback.languages),
          'wispr-flow': cell('yes', wispr.languages),
          // Its offline meetings use Cohere Transcribe, which lists Polish.
          superwhisper: cell('yes', [superwhisper.voice, superwhisper.offline]),
          macwhisper: cell('yes', macwhisper.store),
        },
      },
      {
        id: 'bot',
        label: t('No bot in the call', 'Bez bota w rozmowie'),
        lintel: lintel('no-bot'),
        others: {
          granola: cell('yes', granola.transcription),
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
        label: t('Deletes the audio afterwards', 'Usuwa nagranie'),
        lintel: lintel('record-audio-deleted', t('By default', 'Domyślnie')),
        others: {
          granola: cell('yes', granola.security, t('On Mac and Windows', 'Na Macu i w Windows')),
          otter: cell('partly', otter.pricing, t('Enterprise plan only', 'Tylko w Enterprise')),
          fireflies: cell(
            'partly',
            [fireflies.audio, fireflies.autoDelete],
            t('Without bot, or Enterprise', 'Bez bota lub w Enterprise'),
          ),
          circleback: cell(
            'partly',
            circleback.recordings,
            t('If you turn saving off', 'Gdy wyłączysz zapis'),
          ),
          'wispr-flow': cell('yes', wispr.retention, t('After 7–14 days', 'Po 7–14 dniach')),
          superwhisper: cell(
            'no',
            superwhisper.record,
            t('Kept until you delete', 'Dopóki nie usuniesz'),
          ),
          'aqua-voice': cell('yes', aqua.privacy, t('By default', 'Domyślnie')),
        },
      },
      {
        id: 'actions',
        label: t('Drafts emails and invites', 'Szkice maili i zaproszeń'),
        lintel: lintel('actions-prepare'),
        others: {
          granola: cell(
            'yes',
            [granola.workflows, granola.pricing],
            t('Follow-ups: Business and up', 'Maile po spotkaniu: od Business'),
          ),
        },
      },
      {
        // Apart from `actions`: these apps were confirmed for emails, not for calendar invites.
        id: 'emails',
        label: t('Drafts follow-up emails', 'Szkice maili po spotkaniu'),
        lintel: lintel('actions-prepare'),
        others: {
          otter: cell('yes', otter.conversation),
          fireflies: cell('yes', fireflies.pricing, fromPro),
          circleback: cell('yes', circleback.pricing),
          'wispr-flow': cell('yes', wispr.assistant),
          superwhisper: cell('yes', [superwhisper.summaries, superwhisper.plans], proPlan),
        },
      },
      {
        id: 'slides',
        label: t('Screen slides in notes', 'Slajdy z ekranu w notatkach'),
        lintel: missing,
        others: {
          granola: cell('yes', granola.screens, t('If you turn it on', 'Gdy włączysz')),
          otter: cell('yes', otter.pricing),
          circleback: cell('yes', circleback.desktop),
          'aqua-voice': cell(
            'partly',
            aqua.notetaker,
            t('Screenshots you take', 'Zrzuty, które zrobisz'),
          ),
        },
      },
      {
        id: 'crm',
        label: t('Notes go to your CRM', 'Notatki trafiają do CRM'),
        lintel: lintel('actions-connector-hubspot'),
        others: {
          fireflies: cell('yes', fireflies.pricing, paidPlans),
          granola: cell('yes', granola.pricing, fromBusiness),
          otter: cell('yes', otter.pricing, paidPlans),
          circleback: cell('yes', circleback.pricing, fromPro),
        },
      },
      {
        id: 'automations',
        label: t('Automations to other tools', 'Automatyzacje do innych narzędzi'),
        lintel: lintel('actions-connector-zapier'),
        others: {
          circleback: cell('yes', circleback.pricing, t('Limited for free', 'Za darmo z limitem')),
          granola: cell('yes', granola.pricing, fromBusiness),
          otter: cell('yes', otter.pricing, paidPlans),
          fireflies: cell('yes', fireflies.pricing, paidPlans),
          macwhisper: cell('yes', macwhisper.store, proPlan),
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
          granola: cell('yes', granola.dictation, inTheCloud),
          otter: cell(
            'partly',
            otter.speech,
            t('Into its transcripts', 'Tylko w jego transkryptach'),
          ),
          fireflies: cell('yes', fireflies.talk, inTheCloud),
          'wispr-flow': cell('yes', wispr.dataControls, inTheCloud),
          superwhisper: cell('yes', superwhisper.plans),
          macwhisper: cell('yes', macwhisper.home),
          'aqua-voice': cell('partly', [aqua.guide, aqua.pricing], paidAfterWords),
          'apple-dictation': cell('yes', apple.help),
          raycast: cell('partly', [raycast.aiPrivacy, raycast.billing], paidAfterWords),
        },
      },
      {
        id: 'polish-dictation',
        label: t('Polish in dictation', 'Polski w dyktowaniu'),
        lintel: lintel('languages'),
        others: {
          fireflies: cell('yes', fireflies.talkLanguages),
          'wispr-flow': cell('yes', wispr.accuracy),
          superwhisper: cell('yes', superwhisper.voice),
          macwhisper: cell('yes', macwhisper.store),
          'aqua-voice': cell('yes', aqua.summary),
          'apple-dictation': cell(
            'partly',
            apple.features,
            t('No auto-punctuation', 'Nie stawia interpunkcji'),
          ),
        },
      },
      {
        id: 'dictation-languages',
        label: t('Over 100 dictation languages', 'Ponad 100 języków dyktowania'),
        lintel: missing,
        others: {
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.home),
          macwhisper: cell('yes', macwhisper.home),
        },
      },
      {
        id: 'speech-models',
        label: t('Many speech models', 'Wiele modeli mowy'),
        lintel: missing,
        others: {
          superwhisper: cell('yes', superwhisper.plans, t('Some need Pro', 'Część w Pro')),
          macwhisper: cell('yes', macwhisper.store, t('Some need Pro', 'Część w Pro')),
        },
      },
      {
        id: 'modes',
        label: t('Your own dictation modes', 'Własne tryby dyktowania'),
        lintel: missing,
        others: {
          'wispr-flow': cell(
            'partly',
            wispr.transforms,
            t('Custom prompts, on a computer', 'Własne prompty, na komputerze'),
          ),
          superwhisper: cell('yes', superwhisper.plans, t('Free: up to 2', 'Za darmo: do 2')),
          macwhisper: cell('yes', macwhisper.home, proPlan),
          'aqua-voice': cell(
            'partly',
            aqua.summary,
            t('Custom instructions, in Pro', 'Własne instrukcje, w Pro'),
          ),
          raycast: cell(
            'yes',
            raycast.dictation,
            t('Paid plan after 2,000 words', 'Po 2000 słów płatny plan'),
          ),
        },
      },
      {
        id: 'launcher',
        label: t('Launcher', 'Launcher'),
        lintel: lintel('launcher-panel', t('Turn on in Settings', 'Włączasz w Ustawieniach')),
        others: { raycast: cell('yes', raycast.faq) },
      },
      {
        id: 'clipboard',
        label: t('Clipboard history', 'Historia schowka'),
        lintel: lintel(
          'clipboard',
          t(
            'Up to 90 days, 1,000 items\nTurn on in Settings',
            'Do 90 dni i 1000 wpisów\nWłączasz w Ustawieniach',
          ),
        ),
        others: {
          raycast: cell('yes', raycast.clipboard, t('Free: 3 months', 'Za darmo: 3 mies.')),
        },
      },
      {
        id: 'snippets',
        label: t('Snippets', 'Gotowe fragmenty tekstu'),
        lintel: missing,
        others: {
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.vocabulary),
          'aqua-voice': cell('yes', aqua.replacements),
          raycast: cell('yes', raycast.faq),
        },
      },
      {
        id: 'files',
        label: t('Transcribes audio files', 'Transkrypcja plików audio'),
        lintel: missing,
        others: {
          otter: cell('yes', otter.pricing, t('Free: 3 in total', 'Za darmo: 3 łącznie')),
          fireflies: cell('yes', fireflies.upload),
          circleback: cell('yes', circleback.import),
          superwhisper: cell('yes', superwhisper.plans, proPlan),
          macwhisper: cell('yes', macwhisper.home),
          'aqua-voice': cell(
            'yes',
            aqua.summary,
            t(
              'With its command-line tool\nPaid per hour of audio',
              'Przez narzędzie w terminalu\nPłatne za godzinę nagrania',
            ),
          ),
        },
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
          macwhisper: cell('partly', macwhisper.versions, iPhoneOnly),
          'aqua-voice': cell('yes', aqua.pricing),
          'apple-dictation': cell('partly', apple.iphone, iPhoneOnly),
          raycast: cell('partly', raycast.ios, iPhoneOnly),
        },
      },
      {
        id: 'older-macos',
        label: t('Runs on older macOS', 'Działa na starszym macOS'),
        lintel: { mark: 'no', note: t('macOS 26 or later', 'Od macOS 26') },
        others: {
          granola: cell('yes', granola.setup, fromMacOS('14.2')),
          otter: cell('yes', otter.desktop, fromMacOS('13')),
          fireflies: cell('yes', fireflies.download, fromMacOS('12')),
          circleback: cell('yes', circleback.requirements, fromMacOS('14.2')),
          'wispr-flow': cell(
            'yes',
            wispr.devices,
            t('macOS 12 or later\nMeetings: 13', 'Od macOS 12\nSpotkania: od 13'),
          ),
          superwhisper: cell('yes', superwhisper.safe, fromMacOS('14')),
          macwhisper: cell('yes', macwhisper.store),
          'aqua-voice': cell(
            'yes',
            aqua.download,
            t('macOS 12.4 or later\nMeetings: 14.2', 'Od macOS 12.4\nSpotkania: od 14.2'),
          ),
          'apple-dictation': cell('yes', apple.helpOn12),
          raycast: cell('partly', raycast.home, t('V1 only', 'Tylko wersja V1')),
        },
      },
      {
        id: 'intel',
        label: t('Runs on Intel Macs', 'Działa na Macach z Intelem'),
        lintel: missing,
        others: {
          fireflies: cell('yes', fireflies.download),
          circleback: cell('yes', circleback.requirements),
          'wispr-flow': cell('yes', wispr.devices),
          superwhisper: cell('yes', superwhisper.offline),
          macwhisper: cell('yes', macwhisper.store),
          'aqua-voice': cell('yes', aqua.summary),
        },
      },
      {
        id: 'linux',
        label: t('Linux', 'Linux'),
        lintel: missing,
        others: {
          'wispr-flow': cell('yes', wispr.pricing),
          superwhisper: cell('yes', superwhisper.home),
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
          'wispr-flow': cell('yes', wispr.pricing, paidPlans),
          superwhisper: cell('yes', superwhisper.plans, t('Enterprise plan', 'Plan Enterprise')),
          'aqua-voice': cell('yes', aqua.pricing, t('Business plan', 'Plan Business')),
          raycast: cell('yes', raycast.pricing, t('Team plans', 'Plany dla zespołów')),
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
  // Three: no fourth difference could be confirmed.
  macwhisper: ['free', 'meeting-notes', 'notes'],
  'aqua-voice': cloudCards,
  'apple-dictation': ['transcript', 'polish-dictation', 'open'],
  raycast: ['transcript', 'meeting-notes', 'open', 'free'],
};

export type CompareRow = Pick<MatrixRow, 'id' | 'label' | 'lintel'> & { other: Cell };
export type Comparison = {
  highlights: readonly CompareRow[];
  /** The rest of the rows. A row of the cards is not repeated here, and no group is empty. */
  groups: readonly { id: string; title: Text; rows: readonly CompareRow[] }[];
  /** The day of the oldest reading among the sources of the page. */
  checkedSince: string;
};

const isoDay = /^\d{4}-\d{2}-\d{2}$/;
/** `2026-02-31` parses as a day in March, so it has to come back as it was written. */
const isDay = (text: string) =>
  isoDay.test(text) &&
  !Number.isNaN(Date.parse(text)) &&
  new Date(text).toISOString().startsWith(text);
/** A day ahead of UTC is still today east of it. */
const isAhead = (text: string, today: number) => Date.parse(text) > today + 86_400_000;

/** What stops a cell from being shown: a source that is not https or has no day, or a missing language. */
function cellProblems(name: string, { sources, note }: Cell, today: number): string[] {
  const problems: string[] = [];
  for (const { url, checkedOn } of sources) {
    if (URL.parse(url)?.protocol !== 'https:')
      problems.push(`${name}: the source is not an https address`);
    if (!isDay(checkedOn)) problems.push(`${name}: the check date is not a day`);
    else if (isAhead(checkedOn, today)) problems.push(`${name}: the check date is in the future`);
  }
  if (note && (!note.en.trim() || !note.pl.trim())) problems.push(`${name}: a language is missing`);
  return problems;
}

/** The day a page can name for all its facts: that of the oldest reading among its sources. */
export const checkedSince = (sources: readonly Pick<Page, 'checkedOn'>[]) =>
  sources.map(({ checkedOn }) => checkedOn).sort()[0]!;

/**
 * What the page of one app shows. It throws, so the build fails, on a cell without an https source and the
 * day it was read, on a day that has not come, and on a card whose row that app does not have.
 */
export function comparisonFor(
  competitor: CompetitorId,
  groups: readonly MatrixGroup[] = matrix,
  today = Date.now(),
): Comparison {
  const problems: string[] = [];
  const rowsOf = (group: MatrixGroup) =>
    group.rows.flatMap(({ others, ...row }): CompareRow[] => {
      const other = others[competitor];
      if (!other) return [];
      problems.push(...cellProblems(`${competitor} ${row.id}`, other, today));
      return [{ ...row, other }];
    });
  const cards = highlights[competitor] ?? [];
  const all = groups.flatMap(rowsOf);
  if (problems.length) throw new Error(`content/compare-matrix.ts: ${problems.join('; ')}`);
  return {
    checkedSince: checkedSince(all.flatMap(({ other }) => other.sources)),
    highlights: cards.map((id) => {
      const row = all.find((candidate) => candidate.id === id);
      if (!row) throw new Error(`content/compare-matrix.ts has no row ${id} for ${competitor}`);
      return row;
    }),
    groups: groups
      .map((group) => ({
        id: group.id,
        title: group.title,
        rows: all.filter(
          ({ id }) => !cards.includes(id) && group.rows.some((row) => row.id === id),
        ),
      }))
      .filter(({ rows }) => rows.length),
  };
}

/** Every cell with the day it is due for a new reading, for the freshness check (R8). */
export const matrixReviews = (groups: readonly MatrixGroup[] = matrix) =>
  competitorReviews(
    groups.flatMap(({ rows }) =>
      rows.flatMap(({ id, others }) =>
        Object.entries(others).map(([competitor, { sources }]) => ({
          id: `matrix.${competitor}.${id}`,
          checkedOn: checkedSince(sources),
        })),
      ),
    ),
  );
