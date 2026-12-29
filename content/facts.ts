import type { Routed } from './catalog.ts';

/**
 * Every number the page shows. A fact without a source or a measurement date fails the unit test
 * and the launch audit: a number that nobody can trace is not allowed on the page.
 */
export type Fact = {
  id: string;
  value: string;
  /** Latin unit shown after the value; a translated unit (such as "days") comes from the message catalog. */
  unit?: string;
  /** Message leaves that state or label this measurement. */
  keys?: readonly string[];
  /** Where the number comes from: a document path in this repo or the app repo, with the section. */
  source: string;
  /** ISO date the figure was measured or last confirmed. */
  measuredOn: string;
  reviewOn?: string;
  /** What the measurement was taken on, so nobody reads a lab number as a promise. */
  note?: string;
};

export const facts = [
  {
    id: 'meeting-length',
    keys: [
      'stats.0.label',
      'stats.0.caption',
      'pages.docs.sections.record.notes.1.text',
      'answers.faqOnly.3',
    ],
    value: '3',
    unit: 'h',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/MeetingsPlugin/Recording/MeetingSessionTypes.swift:118 (MeetingSessionLimits.maximumDuration, the recording ends by itself), Tests/MeetingsPluginTests/Recording/SessionTests.swift:401-415 (the limit, with a shortened value)',
    measuredOn: '2026-12-18',
    note: 'The recording limit in code, not a promise that every step works at that length: nothing is measured at 3 h (docs/perf.md).',
  },
  {
    id: 'audio-sources',
    keys: ['stats.1.label', 'stats.1.caption'],
    value: '2',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, Q2 (microphone and system audio)',
    measuredOn: '2026-11-03',
  },
  {
    id: 'retention-days',
    keys: [
      'stats.2.label',
      'stats.2.unit',
      'demos.ui.keptValue',
      'pages.docs.sections.data.rows.2.text',
      'answers.faqOnly.5',
    ],
    value: '90',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, Q12 (default retention 90 days)',
    measuredOn: '2026-11-03',
  },
  {
    id: 'uploads',
    value: '0',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Tests/MeetingsPluginTests/Notes/ProviderNotesTests.swift:27 and Tests/DictationPluginTests/ProviderSourceSettingsTests.swift:37 (no provider is chosen by default, so nothing is sent), CHANGELOG.md:16',
    measuredOn: '2026-12-18',
    note: "Holds by default. A cloud model for notes or dictation tidying is the user's choice in Settings and receives text, never audio.",
  },
  {
    id: 'panel-open',
    keys: ['around.performance.0.label', 'around.performance.0.caption'],
    value: '16',
    unit: 'ms',
    source:
      'app repo docs/perf.md, "Panel open after the shortcut" (12.1 to 16.5 ms, 5 cold launches)',
    measuredOn: '2026-10-31',
    note: 'One developer Mac, release build; budget 50 ms.',
  },
  {
    id: 'file-search',
    keys: ['around.performance.1.label', 'around.performance.1.caption'],
    value: '7',
    unit: 'ms',
    source: 'app repo docs/perf.md, "File query, p95, 1 million entries" (p95 7.1 ms)',
    measuredOn: '2026-10-31',
    note: 'Synthetic names, one developer Mac.',
  },
  {
    id: 'memory',
    keys: ['around.performance.2.label', 'around.performance.2.caption'],
    value: '36',
    unit: 'MB',
    source: 'app repo docs/perf.md, "Memory at rest with an index of ~500 k files" (36 to 39 MB)',
    measuredOn: '2026-10-31',
    note: '510,000 index entries, MallocLargeCache=0.',
  },
  {
    id: 'model-download-space',
    keys: ['pages.download.requirements.space'],
    value: '3.5',
    unit: 'GB',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/LintelSpeech/ModelCatalog.swift (parakeetUltra with sileroVAD 633,226,389 B and diarizationCommunity1 21,599,417 B), Sources/LintelSpeech/LLMModelCatalog.swift (qwen3Small, the default notes model, 2,497,281,120 B), Sources/LintelSpeech/ModelManager.swift (spaceCheck: the missing bytes plus 10%)',
    measuredOn: '2026-12-23',
    note: 'The default models for English and Polish: 3,152,106,926 B, with the 10% margin 3.47 GB (decimal, as macOS counts). Whisper (other languages, 0.65 GB) and the larger notes model (18.6 GB, Macs with 32 GB or more) are optional downloads on top.',
  },
  {
    id: 'kept-audio-days',
    keys: ['pages.docs.sections.data.rows.0.text'],
    value: '30',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/MeetingsPlugin/MeetingsSettings.swift:49 (defaultKeptAudioDays)',
    measuredOn: '2026-12-23',
  },
  {
    id: 'orphan-audio-days',
    keys: ['pages.docs.sections.data.rows.1.text'],
    value: '7',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/MeetingsPlugin/MeetingsSettings.swift:48 (defaultOrphanAudioDays)',
    measuredOn: '2026-12-23',
  },
  {
    id: 'set-aside-audio-days',
    keys: ['pages.docs.sections.data.rows.1.text'],
    value: '30',
    source:
      'app main 684b6276 (2026-12-28, in no release yet), Sources/LintelAudio/SetAsideAudio.swift:19 (SetAsideAudio.retention)',
    measuredOn: '2026-12-28',
    note: 'At least 30 days: audio that no meeting owns after a crash, longer when the app is rarely open. v0.1.0-beta.2 does not have it, so read it again on the tag of beta 3 before the sentence goes out.',
  },
  {
    id: 'dictation-history-days',
    keys: ['pages.docs.sections.data.rows.3.text'],
    value: '30',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/DictationPlugin/DictationSettings.swift:31 (defaultRetentionDays)',
    measuredOn: '2026-12-23',
  },
  {
    id: 'dictation-history-entries',
    keys: ['pages.docs.sections.data.rows.3.text'],
    value: '500',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/DictationPlugin/DictationSettings.swift:32 (defaultMaximumEntries)',
    measuredOn: '2026-12-23',
  },
  {
    id: 'clipboard-history-days',
    keys: ['pages.docs.sections.data.rows.4.text'],
    value: '30',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/ClipboardPlugin/ClipboardSettings.swift:12-13 and Sources/ClipboardPlugin/ClipboardViews.swift:351',
    measuredOn: '2026-12-23',
  },
  {
    id: 'clipboard-history-entries',
    keys: ['pages.docs.sections.data.rows.4.text'],
    value: '1000',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/ClipboardPlugin/ClipboardSettings.swift:14-15 and Sources/ClipboardPlugin/ClipboardViews.swift:351',
    measuredOn: '2026-12-23',
  },
  {
    id: 'local-follow-up-memory',
    keys: ['pages.models.followUps', 'pages.home.how.steps.2'],
    value: '48',
    unit: 'GB',
    source: 'docs/redesign/STAGES-PROPOSAL.md, owner decisions of 2026-12-18 (Model na Macu)',
    measuredOn: '2026-12-18',
    note: 'Owner-confirmed wording for local follow-ups, pending a successful release test on a Mac with 32 GB.',
  },
  {
    id: 'zapier-apps',
    value: '10,000+',
    source: 'docs/redesign/FACTS-app.md, section f (Zapier platform count)',
    measuredOn: '2026-12-12',
    reviewOn: '2027-12-12',
  },
  {
    id: 'make-apps',
    value: '3,500+',
    source: 'docs/redesign/FACTS-app.md, section f (Make platform count)',
    measuredOn: '2026-12-12',
    reviewOn: '2027-12-12',
  },
  {
    id: 'n8n-integrations',
    value: '2,000+',
    source: 'docs/redesign/FACTS-app.md, section f (n8n platform count)',
    measuredOn: '2026-12-12',
    reviewOn: '2027-12-12',
  },
] as const satisfies readonly Fact[];

export type FactId = (typeof facts)[number]['id'];

export function getFact(id: string): Fact {
  const fact = facts.find((f) => f.id === id);
  if (!fact) throw new Error(`Unknown fact: ${id}`);
  return fact;
}

// A dated vendor reference records the route's capability. Run evidence belongs to the release audit.
export type RouteFact = Pick<Fact, 'source' | 'measuredOn' | 'reviewOn'> & {
  catalogId: string;
  route: Routed;
  verifiedIn?: string;
};

function routeFact(catalogId: string, route: Routed, source: string): RouteFact {
  return { catalogId, route, source, measuredOn: '2026-12-18', reviewOn: '2027-12-18' };
}

export const routeFacts: readonly RouteFact[] = [
  routeFact('actions-connector-gmail', 'zapier', 'https://zapier.com/apps/gmail/integrations'),
  routeFact(
    'actions-connector-google-calendar',
    'zapier',
    'https://zapier.com/apps/google-calendar/integrations',
  ),
  routeFact(
    'actions-connector-microsoft',
    'zapier',
    'https://zapier.com/apps/microsoft-outlook/integrations',
  ),
  routeFact('actions-connector-asana', 'zapier', 'https://zapier.com/apps/asana/integrations'),
  routeFact('actions-connector-hubspot', 'zapier', 'https://zapier.com/apps/hubspot/integrations'),
  routeFact(
    'actions-connector-salesforce',
    'zapier',
    'https://zapier.com/apps/salesforce/integrations',
  ),
  routeFact('actions-connector-slack', 'zapier', 'https://zapier.com/apps/slack/integrations'),
  routeFact('actions-connector-notion', 'zapier', 'https://zapier.com/apps/notion/integrations'),
  routeFact('actions-connector-clickup', 'zapier', 'https://zapier.com/apps/clickup/integrations'),
  routeFact(
    'actions-connector-google-drive',
    'zapier',
    'https://zapier.com/apps/google-drive/integrations; https://zapier.com/apps/google-docs/integrations',
  ),
  routeFact('actions-connector-trello', 'zapier', 'https://zapier.com/apps/trello/integrations'),
  routeFact('actions-connector-monday', 'zapier', 'https://zapier.com/apps/monday/integrations'),
  routeFact('actions-connector-todoist', 'zapier', 'https://zapier.com/apps/todoist/integrations'),
  routeFact('actions-connector-discord', 'zapier', 'https://zapier.com/apps/discord/integrations'),
  routeFact(
    'actions-connector-teams-chat',
    'zapier',
    'https://zapier.com/apps/microsoft-teams/integrations',
  ),
  routeFact(
    'actions-connector-pipedrive',
    'zapier',
    'https://zapier.com/apps/pipedrive/integrations',
  ),
  routeFact('actions-connector-github', 'zapier', 'https://zapier.com/apps/github/integrations'),

  routeFact('actions-connector-make', 'webhook', 'https://help.make.com/webhooks'),
  routeFact(
    'actions-connector-n8n',
    'webhook',
    'https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/',
  ),
];

export function findRouteFact(evidence: readonly RouteFact[], catalogId: string, route: Routed) {
  return evidence.find(
    (fact) =>
      fact.catalogId === catalogId &&
      fact.route === route &&
      fact.source.trim() &&
      /^\d{4}-\d{2}-\d{2}$/.test(fact.measuredOn),
  );
}
