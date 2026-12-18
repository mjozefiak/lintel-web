/**
 * Every sentence that promises product behavior is registered here with its source and status.
 * `key` is a dot path into `Messages`. Rules (checked by tests):
 *   - the key must exist in both locales;
 *   - a `planned` or `assumption` claim may only live in the FAQ or the privacy section;
 *   - `unreleased` (built, not in a shipped release yet) may live anywhere on a preview, but it blocks
 *     the launch: the Phase 3.1 audit (`launchBlockers`) must return an empty list.
 */
export type ClaimStatus = 'shipped' | 'unreleased' | 'planned' | 'assumption';

export type Claim = {
  id: string;
  key: string;
  source: string;
  status: ClaimStatus;
  note?: string;
  /** For a list key (`faq.items`): the indexes the claim covers; omitted means the whole value. */
  items?: readonly number[];
};

export const claims: readonly Claim[] = [
  {
    id: 'hero-notes',
    key: 'hero.lead',
    source: 'PR #56 (Notes workspace), .ai/specs/2026-11-04-notes-workspace.md',
    status: 'unreleased',
    note: 'Notes are hidden until the last PR #56 commits ship. The demo windows (content/demos.ts) name no models (owner decision 2026-11-06); a test forbids model names until a claim covers them.',
  },
  {
    id: 'manifesto',
    key: 'manifesto',
    source: 'PR #56, .ai/specs/2026-11-04-notes-workspace.md (authorship: STT, AI, human)',
    status: 'unreleased',
  },
  {
    id: 'record',
    key: 'features.record.text',
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, steps 1.4 and 1.10 (Meetings not registered yet)',
    status: 'unreleased',
    note: 'Speakers are told apart only for tracks up to 90 minutes; a longer meeting gets the channel labels (you and the others). Evidence on v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): Sources/MeetingsPlugin/Diarization/Diarizer.swift:34 and :36, Tests/MeetingsPluginTests/Diarization/DiarizerTests.swift:79, Tests/MeetingsPluginTests/Recording/FinalizerTests.swift:283, docs/decisions/0007-meeting-spike.md:38. The text names no number: the 90 minutes are an unmeasured cap that may change.',
  },
  {
    id: 'record-audio-deleted',
    key: 'features.record.bullets',
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, Q7 (temporary audio deleted after processing)',
    status: 'unreleased',
    note: 'The text says the audio is deleted once the transcript is ready, unless the user keeps recordings. Candidate evidence on v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), not yet a verification: Sources/MeetingsPlugin/Recording/MeetingSession.swift:1367-1390 (deleted after the status is ready), Sources/MeetingsPlugin/MeetingsSettings.swift:246 (keepAudio, off by default), Sources/LintelApp/Settings/PermissionsPane.swift:141 (the app says the same), Tests/MeetingsPluginTests/Recording/SessionTests.swift:58. Not covered: an interrupted meeting keeps its audio for 7 days (MeetingsSettings.swift:48), and the first bullet ("every point links to the moment it was said") has no evidence yet.',
  },
  {
    id: 'correct',
    key: 'features.correct.text',
    source:
      'PR #56, spec decisions N4, N5, N10 (agent revises commented blocks only, never overwrites yours)',
    status: 'unreleased',
  },
  {
    id: 'dictate',
    key: 'features.dictate.text',
    source:
      'v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): paste Sources/DictationPlugin/TextPaster.swift:99 and Tests/DictationPluginTests/ControllerTests.swift:189; tidying is off by default, Sources/DictationPlugin/DictationSettings.swift:139 with Tests/DictationPluginTests/FormattingSettingsTests.swift:24, and CHANGELOG.md:14 and :16; saved as notes by default, DictationSettings.swift:243 (switch, 30 days and 500 entries by default at :31-32) with Tests/DictationPluginTests/PluginAndSettingsTests.swift:324-332 and DictationNoteSourceTests.swift:86 (DictationPlugin.swift:538).',
    status: 'shipped',
    note: 'Evidence read from code, tests and CHANGELOG; pasting into other apps was not tried by hand.',
  },
  {
    id: 'files',
    key: 'around.files.note',
    source: 'app repo AGENTS.md, FilesPlugin (own index, FSEvents)',
    status: 'shipped',
  },
  {
    id: 'clipboard',
    key: 'around.clipboard.note',
    source:
      'v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): SQLCipher Sources/ClipboardPlugin/ClipStore.swift:47 with Tests/ClipboardPluginTests/ClipStoreTests.swift:82 and :175; entries with a marker type are skipped, Sources/ClipboardPlugin/CaptureFilter.swift:44 and Sources/LintelKit/Ports.swift:50, with Tests/ClipboardPluginTests/CaptureTests.swift:62-72; CHANGELOG.md [0.1.0-beta.1].',
    status: 'shipped',
    note: 'The text says what is skipped (entries a password manager marks as concealed), not that a password is never saved: a secret copied without a marker is saved (a reading of the code, not a run). Six password-manager apps are also ignored by default (CaptureFilter.swift:20).',
  },
  {
    id: 'local-first',
    key: 'privacy.items',
    source:
      "docs/specs/2026-11-06-landing-page.md, decision D4; v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): nothing leaves the Mac by default, Sources/MeetingsPlugin/MeetingsSettings.swift:123 with Tests/MeetingsPluginTests/Notes/ProviderNotesTests.swift:27, Sources/DictationPlugin/DictationSettings.swift:177-191 with Tests/DictationPluginTests/ProviderSourceSettingsTests.swift:37, and CHANGELOG.md:16 and :36; the cloud model is the user's choice (see `cloud-models`).",
    status: 'shipped',
    note: 'Other models are connectable since v0.1.0-beta.2, so the card says so (L0 wording of 2026-12-18). Rewrite it again when the set of choices changes.',
  },
  {
    id: 'cloud-models',
    key: 'faq.items',
    items: [0, 3],
    source:
      "v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): a cloud model is chosen only in Settings (Sources/MeetingsPlugin/MeetingsSettings.swift:123-133, Sources/DictationPlugin/DictationSettings.swift:91 and :177-191, CHANGELOG.md:16); it is the user's own Claude Code login (Sources/LintelProviders/ProviderDescriptor.swift:125, Sources/MeetingsPlugin/Notes/ProviderChoiceViews.swift:626); a request holds text only (Sources/LintelProviders/ProviderTypes.swift:95, Sources/LintelSpeech/LlamaRuntime.swift:18) for two features (ProviderTypes.swift:14-19: notes and dictation tidying), and the in-app notice says audio is not sent (ProviderChoiceViews.swift:592 and :604-614); by default nothing is sent (ProviderNotesTests.swift:27, ProviderSourceSettingsTests.swift:37); recording, transcription and speaker separation use models on the Mac (network-housekeeping: Sources/LintelSpeech/ModelCatalog.swift:391, Resources/Info.plist:92-96).",
    status: 'shipped',
    note: 'Evidence read from code, tests and CHANGELOG on the tag; the app was not run, and `verifiedIn` does not exist on main yet (ADR 0005). The in-app notice also lists speaker names, timestamps and approved dictionary terms, which the FAQ covers with "the text of the meeting (the transcript with speaker names)"; the dictionary terms (sent only while Dictation is on) are not named there. The cloud model needs the user\'s Claude Code installed and signed in.',
  },
  {
    id: 'plugin-catalog',
    key: 'faq.items',
    items: [8],
    source: 'docs/specs/2026-11-06-landing-page.md, decision D4 (plugin catalog planned)',
    status: 'planned',
    note: 'Was `other-models` with items [3, 8]. Item 3 (choosing models) is now the shipped claim `cloud-models`.',
  },
  {
    id: 'no-telemetry',
    key: 'privacy.telemetry',
    source: 'Owner confirmation pending (Phase 3.1 launch gate)',
    status: 'assumption',
  },
  {
    id: 'legal-placeholder',
    key: 'legal.sections',
    source:
      'docs/specs/2026-11-06-landing-page.md, step 1.9 (placeholder; real text is a Phase 3.1 gate item)',
    status: 'unreleased',
    note: 'EN/PL draft is in place (2026-11-06). Publisher name, address, contact and hosting provider are bracketed fields; the owner completes and accepts the text, then this claim becomes shipped.',
  },
  {
    id: 'gatekeeper',
    key: 'install.gatekeeperText',
    source: 'app repo docs/signing.md (self-signed, not notarized)',
    status: 'shipped',
    note: 'Remove when NOTARIZED is set.',
  },
];

export function launchBlockers(list: readonly Claim[] = claims): Claim[] {
  return list.filter((c) => c.status !== 'shipped');
}

/**
 * Structured data publishes content to search engines, so it may only carry what is promised today:
 * a list entry covered by a `planned` or `assumption` claim stays on the page (FAQ, privacy) but is
 * left out of JSON-LD. `unreleased` content is fine on a preview and is cleared by `launchBlockers`.
 */
export function allowedInStructuredData(
  key: string,
  index: number,
  list: readonly Claim[] = claims,
): boolean {
  return !list.some(
    (c) =>
      c.key === key &&
      (c.status === 'planned' || c.status === 'assumption') &&
      (c.items === undefined || c.items.includes(index)),
  );
}
