import { matrixWords } from './compare-words';
import type { Locale, PageId } from './pages';
import type { PrivacyCopy } from './privacy';
import { about as enAbout } from './en/about';
import * as enAnswers from './en/answers';
import { changelog as enChangelog } from './en/changelog';
import { dictation as enDictation } from './en/dictation';
import { home as enHome, type HomeCopy } from './en/home';
import { download as enDownload } from './en/download';
import { docs as enDocs } from './en/docs';
import { faq as enFaq } from './en/faq';
import { integrations as enIntegrations } from './en/integrations';
import { launcher as enLauncher } from './en/launcher';
import { legal as enLegal } from './en/legal';
import { meetingActions as enMeetingActions } from './en/meeting-actions';
import { meetingNotes as enMeetingNotes } from './en/meeting-notes';
import { models as enModels } from './en/models';
import { privacy as enPrivacy } from './en/privacy';
import { shared as enShared } from './en/shared';
import { about as plAbout } from './pl/about';
import { vsGranola as enVsGranola } from './en/vs/granola';
import { vsOtter as enVsOtter } from './en/vs/otter';
import { vsFireflies as enVsFireflies } from './en/vs/fireflies';
import { vsCircleback as enVsCircleback } from './en/vs/circleback';
import { vsWisprFlow as enVsWisprFlow } from './en/vs/wispr-flow';
import { vsSuperwhisper as enVsSuperwhisper } from './en/vs/superwhisper';
import { vsMacWhisper as enVsMacWhisper } from './en/vs/macwhisper';
import { vsAquaVoice as enVsAquaVoice } from './en/vs/aqua-voice';
import { vsAppleDictation as enVsAppleDictation } from './en/vs/apple-dictation';
import { vsRaycast as enVsRaycast } from './en/vs/raycast';
import { vsHub as enVsHub } from './en/vs/hub';
import { compare as enCompare } from './en/vs/shared';
import * as plAnswers from './pl/answers';
import { changelog as plChangelog } from './pl/changelog';
import { dictation as plDictation } from './pl/dictation';
import { home as plHome } from './pl/home';
import { download as plDownload } from './pl/download';
import { docs as plDocs } from './pl/docs';
import { faq as plFaq } from './pl/faq';
import { integrations as plIntegrations } from './pl/integrations';
import { launcher as plLauncher } from './pl/launcher';
import { legal as plLegal } from './pl/legal';
import { meetingActions as plMeetingActions } from './pl/meeting-actions';
import { meetingNotes as plMeetingNotes } from './pl/meeting-notes';
import { models as plModels } from './pl/models';
import { privacy as plPrivacy } from './pl/privacy';
import { shared as plShared } from './pl/shared';
import { vsGranola as plVsGranola } from './pl/vs/granola';
import { vsOtter as plVsOtter } from './pl/vs/otter';
import { vsFireflies as plVsFireflies } from './pl/vs/fireflies';
import { vsCircleback as plVsCircleback } from './pl/vs/circleback';
import { vsWisprFlow as plVsWisprFlow } from './pl/vs/wispr-flow';
import { vsSuperwhisper as plVsSuperwhisper } from './pl/vs/superwhisper';
import { vsMacWhisper as plVsMacWhisper } from './pl/vs/macwhisper';
import { vsAquaVoice as plVsAquaVoice } from './pl/vs/aqua-voice';
import { vsAppleDictation as plVsAppleDictation } from './pl/vs/apple-dictation';
import { vsRaycast as plVsRaycast } from './pl/vs/raycast';
import { vsHub as plVsHub } from './pl/vs/hub';
import { compare as plCompare } from './pl/vs/shared';

/**
 * The copy of the v7 pages: one module per page and language (`content/<locale>/<page id>.ts`), registered
 * here. The modules of phase 2 are registered from the start, as an empty object until their step fills
 * them, so a page step edits its own files only. `tests/unit/messages.test.ts` checks that both languages
 * have the same keys. In the claims registry a text is `pages.<page id>.<key>`.
 */

/** Title and text, in a search result or a shared link. */
export type Summary = { title: string; description: string };

/** What every feature page says. `demo` holds the texts of the page's demo, which home shows too (D6). */
export type FeatureCopy = {
  meta: Summary;
  /** For shared links, when they should say something else than `meta`. */
  og?: Summary;
  title: string;
  /** The first paragraph: what the feature does, in two or three sentences. */
  answer: string;
  steps: readonly Titled[];
  details: readonly Titled[];
  /** What leaves the Mac, one sentence each. */
  leaves: readonly string[];
  /** Ids of four to six answers in `answers.ts`, in the order of the page. */
  faq: readonly string[];
  demo: Readonly<Record<string, unknown>>;
};
export type Titled = { title?: string; text: string };

/** The words that all feature pages share. */
export type SharedCopy = {
  how: string;
  details: string;
  leaves: string;
  faq: string;
  download: string;
  /** `{date}` and `{size}` come from the release. */
  released: string;
  requirements: string;
};

/**
 * One question with its answer. `claims` are the claims that the answer rests on; the structured data
 * carries the answer only when all of them are shipped and verified. `faq` says whether the FAQ page
 * shows it.
 */
export type Answer = {
  id: string;
  question: string;
  answer: string;
  faq: boolean;
  claims: readonly string[];
};

/** The words that the one-to-one comparisons share (`compare`); the rows are in `compare-matrix.ts`. */
export type CompareCopy = {
  /** The heading of the cards, for a screen reader. */
  cards: string;
  table: {
    title: string;
    topic: string;
    /** Before the number of a source, for a screen reader. */
    source: string;
  };
  sources: { title: string; checked: string };
  related: string;
  /** The name of the hub, on the link back to it. */
  all: string;
};

/** One comparison page (`vs-<competitor>`); who has what is in `compare-matrix.ts`. */
export type VsCopy = {
  meta: Summary;
  title: string;
  /** The line under the title. It speaks of Lintel alone; who should pick which is in `choose`. */
  answer: string;
  /** `{date}` is the oldest check of the facts about the other app. */
  caption: string;
  /** What Lintel lacks, said under the cards, before the link to the rows where the other app is stronger. */
  strongerLead: string;
  choose: {
    title: string;
    themTitle: string;
    /** Each point stands on rows of the page's own table or cards (`rows`, ids of `compare-matrix.ts`). */
    them: readonly { text: string; rows: readonly string[] }[];
    usTitle: string;
    us: readonly string[];
  };
  faq: readonly string[];
};

/** The comparison hub (`vs`): how the facts are checked, and the lists of the published comparisons. */
export type HubCopy = {
  meta: Summary;
  title: string;
  answer: string;
  method: { title: string; points: readonly string[] };
  lists: { vs: string; alternatives: string; best: string };
  faq: readonly string[];
};

/** A page whose step has not written its copy yet. */
export type Unwritten = Readonly<Record<string, never>>;

const features = {
  en: {
    'meeting-actions': enMeetingActions,
    'meeting-notes': enMeetingNotes,
    dictation: enDictation,
    launcher: enLauncher,
  },
  pl: {
    'meeting-actions': plMeetingActions,
    'meeting-notes': plMeetingNotes,
    dictation: plDictation,
    launcher: plLauncher,
  },
} satisfies Record<Locale, Partial<Record<PageId, FeatureCopy | Unwritten>>>;

export type FeatureId = keyof (typeof features)['en'];

export const sharedCopy: Record<Locale, SharedCopy> = { en: enShared, pl: plShared };

/** The privacy policy (LIN-117, step 3.1), which both looks show. */
export const privacyCopy: Record<Locale, PrivacyCopy> = { en: enPrivacy, pl: plPrivacy };
export const homeCopy: Record<Locale, HomeCopy> = { en: enHome, pl: plHome };

/** Every module by page id, as the tests and the claims registry see it. */
export const pageCopy: Record<Locale, Readonly<Record<string, object>>> = {
  en: {
    shared: enShared,
    ...features.en,
    models: enModels,
    integrations: enIntegrations,
    privacy: enPrivacy,
    home: enHome,
    about: enAbout,
    download: enDownload,
    changelog: enChangelog,
    docs: enDocs,
    faq: enFaq,
    legal: enLegal,
    compare: { ...enCompare, matrix: matrixWords('en') },
    vs: enVsHub,
    'vs-granola': enVsGranola,
    'vs-otter': enVsOtter,
    'vs-fireflies': enVsFireflies,
    'vs-circleback': enVsCircleback,
    'vs-wispr-flow': enVsWisprFlow,
    'vs-superwhisper': enVsSuperwhisper,
    'vs-macwhisper': enVsMacWhisper,
    'vs-aqua-voice': enVsAquaVoice,
    'vs-apple-dictation': enVsAppleDictation,
    'vs-raycast': enVsRaycast,
  },
  pl: {
    shared: plShared,
    ...features.pl,
    models: plModels,
    integrations: plIntegrations,
    privacy: plPrivacy,
    home: plHome,
    about: plAbout,
    download: plDownload,
    changelog: plChangelog,
    docs: plDocs,
    faq: plFaq,
    legal: plLegal,
    compare: { ...plCompare, matrix: matrixWords('pl') },
    vs: plVsHub,
    'vs-granola': plVsGranola,
    'vs-otter': plVsOtter,
    'vs-fireflies': plVsFireflies,
    'vs-circleback': plVsCircleback,
    'vs-wispr-flow': plVsWisprFlow,
    'vs-superwhisper': plVsSuperwhisper,
    'vs-macwhisper': plVsMacWhisper,
    'vs-aqua-voice': plVsAquaVoice,
    'vs-apple-dictation': plVsAppleDictation,
    'vs-raycast': plVsRaycast,
  },
};

export const compareCopy: Record<Locale, CompareCopy> = { en: enCompare, pl: plCompare };
export const hubCopy: Record<Locale, HubCopy> = { en: enVsHub, pl: plVsHub };
/** By page id. A comparison page without copy here fails the build. */
export const vsCopy: Record<Locale, Partial<Record<PageId, VsCopy>>> = {
  en: {
    'vs-granola': enVsGranola,
    'vs-otter': enVsOtter,
    'vs-fireflies': enVsFireflies,
    'vs-circleback': enVsCircleback,
    'vs-wispr-flow': enVsWisprFlow,
    'vs-superwhisper': enVsSuperwhisper,
    'vs-macwhisper': enVsMacWhisper,
    'vs-aqua-voice': enVsAquaVoice,
    'vs-apple-dictation': enVsAppleDictation,
    'vs-raycast': enVsRaycast,
  },
  pl: {
    'vs-granola': plVsGranola,
    'vs-otter': plVsOtter,
    'vs-fireflies': plVsFireflies,
    'vs-circleback': plVsCircleback,
    'vs-wispr-flow': plVsWisprFlow,
    'vs-superwhisper': plVsSuperwhisper,
    'vs-macwhisper': plVsMacWhisper,
    'vs-aqua-voice': plVsAquaVoice,
    'vs-apple-dictation': plVsAppleDictation,
    'vs-raycast': plVsRaycast,
  },
};

export function featureCopy(locale: Locale, page: FeatureId): FeatureCopy {
  // Every feature page has its copy since step 2.3; an empty module would not compile here.
  return features[locale][page];
}

/** The answers by the block they are written in. */
export const answerBlocks: Record<Locale, Readonly<Record<string, readonly Answer[]>>> = {
  en: enAnswers,
  pl: plAnswers,
};

/** The answers with these ids, in this order. A page may show an answer of any block. */
export function answersFor(locale: Locale, ids: readonly string[]): Answer[] {
  const all = Object.values(answerBlocks[locale]).flat();
  return ids.map((id) => {
    const answer = all.find((candidate) => candidate.id === id);
    if (!answer) throw new Error(`content/${locale}/answers.ts has no answer with the id ${id}`);
    return answer;
  });
}
