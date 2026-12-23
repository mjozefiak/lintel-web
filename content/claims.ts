// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { catalog, catalogClaim, CHECKED_RELEASE, type CatalogRoute } from './catalog.ts';

// @ts-expect-error TS5097: The plain Node launch gate resolves this TypeScript file by extension.
import { verifyEvidence, type EvidenceContext } from './evidence.ts';

export type ClaimStatus =
  'shipped' | 'unreleased' | 'shipped-at-launch' | 'planned' | 'assumption' | 'coming';

export type Claim = {
  id: string;
  keys: readonly string[];
  catalogId?: string;
  route?: CatalogRoute;
  scope?: string;
  /** What the claim is about; omitted means the app. A site claim is verified in the site's own tests. */
  subject?: 'site';
  /** The claim is a fact directly stated by an artifact on the release tag. */
  statedBy?: 'file';
  /**
   * App: `v1.2.3 | test: Tests/Suite/FeatureTests.swift` or `v1.2.3 | manual: result-id`.
   * File fact: `v1.2.3 | file: LICENSE :: "MIT License"`.
   * Site: `site | test: tests/unit/example.test.ts :: "title [claim-id]"`
   * or `site | content: docs/example.md :: "exact excerpt"`. Additional references use the same separator.
   */
  verifiedIn?: string;
  source: string;
  status: ClaimStatus;
  note?: string;
  /**
   * The published app release that was read and did not have this. While it is set, every section that
   * shows one of these texts carries the "Coming soon" sign (`components/ui/Soon.tsx`), and the text stays
   * out of JSON-LD and `llms.txt`. It says nothing about verification: `status`, `verifiedIn` and `source`
   * do not depend on it. Delete it when a release has the feature, and the sign goes everywhere.
   */
  notInRelease?: string;
  /**
   * The text was checked for this published app release, and a decided change of the app will make it
   * wrong. `launch-gate.mjs --freshness` lists the sentences once a newer release is published; a deploy
   * is never stopped by it.
   */
  recheck?: { release: string; change: string };
  /** FAQ indexes the claim covers when it has the `faq.items` key; required to cover a FAQ item. */
  items?: readonly number[];
};

const ownEndpoint = catalog.find(({ id }) => id === 'writer-endpoint');

export const productClaims: readonly Claim[] = [
  {
    id: 'discovery-brand',
    keys: ['nav.brand'],
    subject: 'site',
    source: 'content/en.ts and content/pl.ts, nav.brand; docs/decisions/0007-design-v7.md',
    status: 'unreleased',
    note: 'Covers the Lintel brand in page titles, metadata, structured data, OG images and the crawler manifest. Missing: recorded verification against the deployed titles and assets.',
  },
  {
    id: 'discovery-legal',
    keys: ['legal.title', 'legal.description', 'discovery.legalTitle'],
    subject: 'site',
    source:
      'content/en.ts and content/pl.ts, legal; docs/specs/2026-11-06-landing-page.md, step 1.9',
    status: 'unreleased',
    note: 'Covers the legal title and its description of publisher details, website privacy and the Lintel license. The legal text still needs the owner’s approval and completed publisher details.',
  },
  {
    id: 'discovery-navigation',
    keys: [
      'discovery.homeLabel',
      'discovery.language',
      'discovery.supportedProducts',
      'movedPage.notice',
      'pages.changelog.meta.title',
      'pages.changelog.meta.description',
      'pages.changelog.name',
      'pages.changelog.title',
      'pages.changelog.lead',
      'pages.docs.title',
      'pages.docs.meta.title',
      'pages.docs.meta.description',
      'pages.faq.title',
      'pages.faq.meta.title',
      'pages.faq.meta.description',
    ],
    subject: 'site',
    source: 'content/pages.ts and lib/crawl.ts',
    status: 'unreleased',
    note: 'Covers the home link, locale headings and supported-products heading in llms.txt. Missing: verification of the generated manifest and its links in a build for step 5.1.',
  },
  {
    id: 'changelog-summaries',
    keys: ['pages.changelog.summaries'],
    source:
      'CHANGELOG.md and the code of the app on the tags v0.1.0-beta.1 and v0.1.0-beta.2; content/en/changelog.ts and content/pl/changelog.ts',
    status: 'unreleased',
    note: 'Covers the summaries of the released versions on the Changelog page, one list per version. Each sentence was read against the code of its own tag, which is not verification. Missing: a manual check of each sentence against the released builds.',
  },
  {
    id: 'discovery-pitch',
    keys: [
      'meta.title',
      'meta.description',
      'hero.eyebrow',
      'hero.line1',
      'hero.line2',
      'discovery.summary',
      'pages.home.meta',
    ],
    source: 'content/en.ts and content/pl.ts; docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'Covers the home title and OG slogan (meeting notes, local-first, talk and Lintel remembers), all three sentences of the meta description (Mac recording, speaker separation, editable/commentable/correctable notes; fast launcher, clipboard history and dictation; local-first and user choice), and the llms.txt macOS notes and English/Polish summary. Missing: release checks that together cover these statements, including speaker separation and the default local path.',
  },
  {
    id: 'spotlight-shortcuts',
    keys: ['faq.items', 'install.steps.2.text', 'pages.docs.sections.shortcuts.rows.0.text'],
    items: [7],
    source:
      'content/en.ts and content/pl.ts, FAQ and install; docs/specs/2026-11-06-landing-page.md',
    status: 'unreleased',
    note: 'Covers the Spotlight question and all three parts of the answer: optional replacement, Lintel’s own index and ⌘Space, and suggesting ⌃⌥Space when Spotlight holds the first shortcut. The code on v0.1.0-beta.2 defines both shortcut choices and the onboarding suggestion (Sources/LintelApp/Hotkeys/HotkeyShortcut.swift:113-120 and Sources/LintelApp/Onboarding/OnboardingController.swift:371-373). This is a code reading, not verification. The manual trial of the released onboarding and Spotlight flows is pending.',
  },
  {
    id: 'hero-notes',
    keys: [
      'pages.home.how.pill.writing',
      'hero.lead',
      'faq.items',
      'hero.demoSummary',
      'features.correct.bullets.1',
      'demo.simulation',
      'demos.notes',
      'demos.revisedDue',
      'demos.revisedHistory',
      'demos.ui.saveMd',
      'demos.ui.regenerate',
      'pages.meeting-notes.meta.title',
      'pages.meeting-notes.title',
      'pages.meeting-actions.demo.statusWriting',
      'pages.meeting-actions.demo.caption',
      'pages.home.meta.description',
      'pages.home.lead',
      'pages.home.how.steps.1',
      'pages.home.notes.text',
      'pages.about.lead',
    ],
    items: [1],
    source: 'PR #56 (Notes workspace), .ai/specs/2026-11-04-notes-workspace.md',
    status: 'unreleased',
    note: 'L0 decision 2026-12-18 (PR #26): stays unreleased until `verifiedIn` names a published app release that was checked against the notes window. FAQ item 1 also covers editing, block authorship and version history. Missing: checks of comparison and restoration on a released version.',
  },
  {
    id: 'manifesto',
    keys: ['manifesto', 'faq.items', 'features.correct.bullets'],
    items: [1],
    source: 'PR #56, .ai/specs/2026-11-04-notes-workspace.md (authorship: STT, AI, human)',
    status: 'unreleased',
    note: 'FAQ item 1 covers editable notes, block authorship, and History, including comparing and restoring versions. Missing: released-version checks of the whole FAQ answer.',
  },
  {
    id: 'record',
    keys: [
      'pages.home.how.chips.audio',
      'pages.home.how.pill.recording',
      'features.record.text',
      'features.record.note',
      'demos.record.lines',
      'demos.record.summary',
      'demos.record.writing',
      'demos.record.model',
      'demos.record.path',
      'demos.ui.modelReady',
      'pages.meeting-notes.details.1.text',
      'pages.home.meta.description',
      'pages.home.lead',
      'pages.home.how.steps.0',
      'pages.integrations.demo.calls',
      'pages.integrations.demo.about.capture-zoom',
      'pages.integrations.demo.about.capture-google-meet',
      'pages.integrations.demo.about.capture-microsoft-teams',
      'pages.download.access.call.text',
      'pages.docs.sections.permissions.rows.1.text',
      'pages.docs.sections.record.steps.1.text',
      'pages.docs.sections.record.steps.2.text',
      'pages.docs.sections.record.steps.3.text',
      'pages.docs.sections.record.notes.0.text',
      'pages.docs.sections.record.notes.1.text',
      'pages.docs.sections.shortcuts.rows.2.text',
    ],
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, steps 1.4 and 1.10 (Meetings not registered yet)',
    status: 'unreleased',
    note: 'L0 decision 2026-12-18 (PR #26): stays unreleased until `verifiedIn` names a published app release. Candidate evidence, not a verification: APP-LAUNCH-SCOPE.md P10 (MeetingsSettings.swift:96, CHANGELOG.md beta.2).',
  },
  {
    id: 'record-audio-deleted',
    keys: [
      'features.record.bullets',
      'demos.ui.deleted',
      'pages.meeting-notes.details.0.text',
      'pages.home.privacy.items.0',
      'pages.docs.sections.data.rows.0.text',
      'pages.docs.sections.data.rows.1.text',
      'pages.compare.table.rows.audio.lintel',
    ],
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, Q7 (temporary audio deleted after processing)',
    status: 'unreleased',
    recheck: { release: 'v0.1.0-beta.2', change: 'LIN-140' },
    note: 'L0 decision 2026-12-18 (PR #26): stays unreleased until `verifiedIn` names a published app release. The text says the audio is encrypted and, by default, deleted after transcription (the user can keep recordings). Candidate evidence on v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), not yet a verification: Sources/MeetingsPlugin/Recording/MeetingSession.swift:1367-1390 (deleted after the status is ready), Sources/MeetingsPlugin/MeetingsSettings.swift:246 (keepAudio, off by default), Sources/LintelApp/Settings/PermissionsPane.swift:141 (the app says the same), Tests/MeetingsPluginTests/Recording/SessionTests.swift:58. Not covered: an interrupted meeting keeps its audio for 7 days (MeetingsSettings.swift:48), and the first bullet ("every point links to the moment it was said") has no evidence yet.',
  },
  {
    id: 'record-points-checked',
    keys: ['demos.record.done'],
    source: 'content/demos.ts, Record demo (Notes ready)',
    status: 'unreleased',
    note: 'Missing: a check that every note point is checked against the recording, that is, that each point matches what was said and links to its moment. The Record demo shows this sentence when the fictional notes are ready. Hint, not proof: on v0.1.0-beta.2 (15c7768d) the second, model verifier has a 120 s limit (Sources/MeetingsPlugin/Notes/NotesPipeline.swift:109) and leaves the remaining points as the guard left them when it runs out (NotesPipeline.swift:292-295); per the comment in NotesComposer.swift:8 each point is checked earlier against its quote, so the sentence may be true.',
  },
  {
    id: 'correct',
    keys: [
      'features.correct.text',
      'features.correct.added',
      'features.correct.removed',
      'faq.items',
      'demos.ui.agentRule',
      'demos.ui.skipped',
      'demos.ui.report.base',
    ],
    items: [2],
    source:
      'PR #56, spec decisions N4, N5, N10 (agent revises commented blocks only, never overwrites yours)',
    status: 'unreleased',
    note: 'FAQ item 2 covers changing only commented blocks, preserving edited blocks and read-only mode while the agent writes. Missing: released-version checks of all three behaviors.',
  },
  {
    id: 'dictate',
    keys: [
      'features.dictate.text',
      'demos.dictate.placeholder',
      'demos.dictate.out',
      'demos.dictate.raw',
      'features.dictate.output',
      'pages.dictation.meta.title',
      'pages.dictation.meta.description',
      'pages.dictation.title',
      'pages.dictation.steps.0.text',
      'pages.dictation.steps.1.text',
      'pages.dictation.details.2.text',
      'pages.dictation.demo.heard',
      'pages.dictation.demo.result',
      'pages.dictation.demo.shortcut',
      'pages.home.dictation.title',
      'pages.home.dictation.text',
      'pages.about.lead',
      'pages.download.access.microphone.text',
      'pages.download.access.typing.text',
      'pages.docs.sections.permissions.rows.0.text',
      'pages.docs.sections.permissions.rows.2.text',
      'pages.docs.sections.dictate.steps.0.text',
      'pages.docs.sections.dictate.steps.2.text',
      'pages.docs.sections.data.rows.3.text',
      'pages.compare.table.rows.dictation.lintel',
    ],
    source:
      'v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): paste Sources/DictationPlugin/TextPaster.swift:99 and Tests/DictationPluginTests/ControllerTests.swift:189; tidying is off by default, Sources/DictationPlugin/DictationSettings.swift:139 with Tests/DictationPluginTests/FormattingSettingsTests.swift:24, and CHANGELOG.md:14 and :16; saved as notes by default, DictationSettings.swift:243 (switch, 30 days and 500 entries by default at :31-32) with Tests/DictationPluginTests/PluginAndSettingsTests.swift:324-332 and DictationNoteSourceTests.swift:86 (DictationPlugin.swift:538).',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (claims verification on v0.1.0-beta.2, partial). The code, the tests and CHANGELOG back the sentence (see `source`), and PR #27 reworded the page: tidying up is opt-in and the text no longer says that every dictation is saved. Missing: pasting into other apps was not tried by hand. See manual check 6 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'dictation-audio-memory',
    keys: ['features.dictate.bullets.0'],
    source: 'content/en.ts and content/pl.ts, Dictate section',
    status: 'unreleased',
    note: 'Missing: a release check that dictation audio never reaches disk, including on cancellation and error.',
  },
  {
    id: 'dictation-raw-shortcut',
    keys: ['features.dictate.bullets.1', 'pages.docs.sections.dictate.notes.1.text'],
    source: 'content/en.ts and content/pl.ts, Dictate section',
    status: 'unreleased',
    note: 'Missing: a release check that the configured shortcut retrieves the raw transcript after tidying.',
  },
  {
    id: 'dictation-trigger',
    keys: [
      'features.dictate.note',
      'pages.docs.sections.dictate.steps.1.text',
      'pages.docs.sections.shortcuts.rows.1.text',
    ],
    source: 'content/en.ts and content/pl.ts, Dictate section',
    status: 'unreleased',
    note: 'Missing: a release check of both holding and tapping a user-configured shortcut.',
  },
  {
    id: 'notes-retention',
    keys: [
      'stats.2.caption',
      'demos.ui.historyNote',
      'pages.docs.sections.data.rows.2.text',
      'pages.docs.sections.data.notes.3.text',
    ],
    source: 'content/en.ts and content/pl.ts, retention caption; content/demos.ts, Notes details',
    status: 'unreleased',
    note: 'Missing: a release check of changing retention, preserving edited notes, and retaining version history for the lifetime of a note.',
  },
  {
    id: 'launcher-panel',
    keys: [
      'around.title',
      'around.text',
      'demos.filesSample',
      'demos.clips',
      'demos.items',
      'demos.tree',
      'demos.panel.placeholder',
      'demos.panel.shortcuts',
      'demos.panel.keyOpen',
      'demos.panel.keyClip',
      'pages.launcher.details.2.text',
      'pages.launcher.steps.1.text',
      'pages.home.launcher.title',
    ],
    source:
      'content/en.ts and content/pl.ts, launcher section; content/demos.ts, launcher examples',
    status: 'unreleased',
    note: 'Missing: a timed release check of opening the panel by shortcut and using apps, file results and clipboard history in the same panel.',
  },
  {
    id: 'install-duration',
    keys: ['install.title', 'install.steps.1.text'],
    source: 'content/en.ts and content/pl.ts, Install section',
    status: 'unreleased',
    note: 'Missing: a timed clean install from the published DMG, including copying the app to Applications and reaching the welcome screen.',
  },
  {
    id: 'files',
    keys: [
      'around.files.note',
      'demos.panel.filenamesOnly',
      'demos.panel.checkSpelling',
      'pages.launcher.meta.title',
      'pages.launcher.meta.description',
      'pages.launcher.title',
      'pages.launcher.answer',
      'pages.launcher.steps.0.text',
      'pages.launcher.steps.1.text',
      'pages.launcher.steps.2.text',
      'pages.launcher.details.0.text',
      'pages.launcher.leaves.0',
      'pages.about.lead',
      'pages.docs.sections.permissions.rows.3.text',
      'pages.vs-granola.choose.us.3',
    ],
    source: 'app repo AGENTS.md, FilesPlugin (own index, FSEvents)',
    status: 'unreleased',
    note: "Recorded earlier: lintel#505, 40 passing tests. The named FilenamesOnlyPrivacyTests.swift is missing from the actual v0.1.0-beta.2 tag, so the tag does not establish the entire sentence. Prior record: v0.1.0-beta.2: kod i testy na tagu. Zdanie „Filenames only, from its own index kept fresh by FSEvents. Type ~/ to browse a folder.”: (1) „Filenames only”: lintel#505 (merge commit 2ecd3345), Tests/FilesPluginTests/FilenamesOnlyPrivacyTests.swift (aWordOnlyInsideFilesIsNotInTheIndexOrTheSnapshot: słowo, które jest tylko w treści trzech plików, nie ma go w indeksie w pamięci (NameStore: pula nazw i pula złożonych), w migawce zapisanej na dysku (surowo i po dekompresji) ani w indeksie wczytanym z niej; wyszukanie słowa niczego nie znajduje, a wyszukanie nazwy pliku go znajduje; prawdziwy folder tymczasowy i prawdziwy przebieg indeksowania IndexController); (2) „kept fresh by FSEvents”: IndexControllerTests.swift:99 createRenameAndDeleteShowUpInTheIndex (prawdziwe FSEvents na katalogu tymczasowym: dodanie, zmiana nazwy i usunięcie widać w indeksie); (3) „~/ to browse”: PathSearchSourceTests.swift:19 i :36 (pastedPathThroughHiddenFoldersListsTheFolderAndItsContents, textAfterTheLastSlashFiltersAndAnExactNameComesFirst) i PathQueryTests.swift:27 (tildeAloneAndRoot). Czysty worktree tagu 15c7768d, plik FilenamesOnlyPrivacyTests.swift z merge commita 2ecd3345 (identyczny z head PR-a c33290d8, bez dopasowań). Polecenie: LIBDISPATCH_COOPERATIVE_POOL_STRICT=1 lintel-build-slot -- swift test --filter 'IndexControllerTests|PathSearchSourceTests|PathQueryTests|FilenamesOnlyPrivacyTests'. Wynik: exit 0, 40 testów w 8 zestawach przeszło (FilenamesOnlyPrivacyTests przeszedł też w większym przebiegu, 79 testów, exit 0). Nie sprawdzono w działającej aplikacji ani na prawdziwym katalogu domowym; to, że dodatek jest wyłączony na nowej instalacji, nie należy do zdania.",
  },
  {
    id: 'files-full-disk-access',
    keys: ['pages.launcher.details.3.text'],
    source:
      'v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): without Full Disk Access the index skips Desktop, Documents, Downloads and iCloud Drive unless the user adds them one at a time, Sources/FilesPlugin/FilesPlugin.swift:20-23, and the panel says so, :282.',
    status: 'unreleased',
    note: 'Read in the code of the tag. Missing: search a file in Documents in the released app, without and with Full Disk Access.',
  },
  {
    id: 'clipboard',
    keys: [
      'around.clipboard.note',
      'pages.launcher.details.1.text',
      'pages.launcher.leaves.1',
      'pages.launcher.leaves.0',
      'pages.docs.sections.permissions.rows.4.text',
      'pages.docs.sections.shortcuts.rows.3.text',
      'pages.docs.sections.data.rows.4.text',
      'pages.vs-granola.choose.us.3',
    ],
    source:
      'v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): SQLCipher Sources/ClipboardPlugin/ClipStore.swift:47 with Tests/ClipboardPluginTests/ClipStoreTests.swift:82 and :175; entries with a marker type are skipped, Sources/ClipboardPlugin/CaptureFilter.swift:44 and Sources/LintelKit/Ports.swift:50, with Tests/ClipboardPluginTests/CaptureTests.swift:62-72; CHANGELOG.md [0.1.0-beta.1].',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (partial). Encryption and the capture filter have evidence on v0.1.0-beta.2 (see `source`), and PR #27 softened the page: it says what is skipped (passwords a password manager hides, that is entries it marks as concealed), not that a password is never saved. A secret copied without a marker is saved (a reading of the code, not a run), and six password-manager apps are also ignored by default (CaptureFilter.swift:20). Missing: try a password copied from a manager and from its browser extension. See manual check 7 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'local-first',
    keys: [
      'pages.home.how.steps.1',
      'stats.3',
      'faq.items',
      'privacy.items.1',
      'privacy.title',
      'demos.ui.onDevice',
      'nav.description.meeting-notes',
      'pages.dictation.leaves.0',
      'pages.meeting-notes.leaves.0',
      'pages.launcher.leaves.0',
      'pages.meeting-actions.leaves.0',
      'pages.models.answer',
      'pages.models.demo.groups.mac.note',
      'pages.models.demo.where.local',
      'pages.home.meta.description',
      'pages.home.lead',
      'pages.home.models.title',
      'pages.home.privacy.title',
      'pages.about.who.server.title',
      'pages.about.who.server.text',
      'pages.docs.sections.models.notes.1.text',
      'pages.docs.sections.data.intro',
      'pages.compare.table.rows.processing.lintel',
      'pages.compare.table.rows.dictation.lintel',
      'pages.vs-granola.answer',
      'pages.vs-granola.choose.us.0',
      'pages.compare.why.items.0.title',
      'pages.compare.why.items.0.text',
    ],
    items: [0],
    source:
      "docs/specs/2026-11-06-landing-page.md, decision D4; v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): nothing leaves the Mac by default, Sources/MeetingsPlugin/MeetingsSettings.swift:123 with Tests/MeetingsPluginTests/Notes/ProviderNotesTests.swift:27, Sources/DictationPlugin/DictationSettings.swift:177-191 with Tests/DictationPluginTests/ProviderSourceSettingsTests.swift:37, and CHANGELOG.md:16 and :36; the cloud model is the user's choice (see `cloud-models`).",
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (partial). Nothing leaves the Mac until the user chooses a provider, and that part has tests (see `source`). The "0 uploads" stat (`stats.3`, fact `uploads`) rests on the same tests and is covered by this claim (L0 decision 2026-12-19; it goes when the page advertises card actions or providers that send text, step 2.7). PR #27 rewrote the card so that it no longer says other models are planned (L0 wording of 2026-12-18; rewrite it again when the set of choices changes). Missing: a network check without Claude chosen. See manual check 9 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'cloud-models',
    keys: [
      'pages.home.how.steps.1',
      'faq.items',
      'privacy.items.1',
      'pages.dictation.leaves.0',
      'pages.meeting-notes.leaves.0',
      'pages.models.answer',
      'pages.models.leavesCloud',
      'pages.home.models.text',
      'pages.docs.sections.models.notes.1.text',
      'pages.compare.table.rows.processing.lintel',
      'pages.compare.why.items.0.title',
      'pages.compare.why.items.0.text',
    ],
    items: [0, 3],
    source:
      "v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701): a cloud model is chosen only in Settings (Sources/MeetingsPlugin/MeetingsSettings.swift:123-133, Sources/DictationPlugin/DictationSettings.swift:91 and :177-191, CHANGELOG.md:16); it is the user's own Claude Code login (Sources/LintelProviders/ProviderDescriptor.swift:125, Sources/MeetingsPlugin/Notes/ProviderChoiceViews.swift:626); a request holds text only (Sources/LintelProviders/ProviderTypes.swift:95, Sources/LintelSpeech/LlamaRuntime.swift:18) for two features (ProviderTypes.swift:14-19: notes and dictation tidying), and the in-app notice says audio is not sent (ProviderChoiceViews.swift:592 and :604-614); by default nothing is sent (ProviderNotesTests.swift:27, ProviderSourceSettingsTests.swift:37); recording, transcription and speaker separation use models on the Mac (network-housekeeping: Sources/LintelSpeech/ModelCatalog.swift:391, Resources/Info.plist:92-96).",
    status: 'unreleased',
    note: 'The code and tests on the tag exist, but nobody has checked this in the running app (ADR 0005: `shipped` needs that check). The sentences stay on the page; only the launch is blocked (`launchBlockers`). To flip it: manual check 14 (a real cloud model for notes and for dictation tidying) in docs/launch/manual-checks-before-launch.md, then set `verifiedIn`. The in-app notice lists "your approved dictionary terms", but nothing sends them yet (ProviderNotesGenerator.swift:16-18, ProviderFormatter.swift:24), so the page does not mention the dictionary. The cloud model needs the user\'s Claude Code installed and signed in.',
  },
  {
    id: 'plugin-catalog',
    keys: ['faq.items'],
    items: [8],
    source: 'docs/specs/2026-11-06-landing-page.md, decision D4 (plugin catalog planned)',
    status: 'planned',
    note: 'Was `other-models` with items [3, 8]. Item 3 (choosing models) now belongs to the claim `cloud-models`, which is `unreleased` and holds the launch until its manual check passes, so this claim depends on a claim that has not shipped.',
  },
  {
    id: 'no-telemetry',
    keys: ['privacy.telemetry'],
    source: 'Owner confirmation pending (Phase 3.1 launch gate)',
    status: 'assumption',
  },
  {
    id: 'legal-placeholder',
    keys: ['legal.sections', 'legal.intro'],
    source:
      'docs/specs/2026-11-06-landing-page.md, step 1.9 (placeholder; real text is a Phase 3.1 gate item)',
    status: 'unreleased',
    note: 'EN/PL text without empty fields since 2026-12-23: publisher, hosting provider and contact are filled in. The claim becomes shipped when the owner accepts the whole text.',
  },
  {
    id: 'gatekeeper',
    keys: ['install.gatekeeperText'],
    source: 'app repo docs/signing.md (self-signed, not notarized)',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (no evidence; the tag contradicts the claim). v0.1.0-beta.2 is signed with a Developer ID and notarized (CHANGELOG.md:66, Release run 48774214108), so the self-signed text is false. The sentence is hidden in production by NOTARIZED=1. Retire the claim and the copy in step 2.7b.',
  },
  {
    id: 'no-bot',
    keys: [
      'pages.home.how.steps.0',
      'pages.meeting-notes.details.1.text',
      'pages.home.privacy.items.3',
      'pages.compare.table.rows.bot.lintel',
      'pages.compare.why.items.2.title',
      'pages.compare.why.items.2.text',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (needs a run). The code supports it (system audio from a local process tap, no meeting-join code), but no test or run shows the participant list stays unchanged. Missing: a test call in Zoom, Google Meet and Teams. See manual check 2 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'languages',
    keys: [
      'pages.home.how.chips.languages',
      'faq.items',
      'features.record.text',
      'pages.meeting-notes.details.3.text',
      'pages.home.notes.text',
      'pages.compare.table.rows.polish.lintel',
      'pages.vs-granola.choose.us.4',
      'pages.compare.why.items.5.title',
      'pages.compare.why.items.5.text',
    ],
    items: [4],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (needs a run). The UI is tested in EN and PL, but no CI test recognises speech with a real model, and "even in one sentence" has no evidence. Missing: recordings in PL, EN and mixed. See manual check 5 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'consent-reminder',
    keys: [
      'pages.meeting-notes.details.4.text',
      'pages.home.privacy.consent',
      'pages.docs.sections.record.steps.0.text',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (L0 decision, ADR 0005 reading: the sentence promises something the user sees, and a test of a stand-in is not that). On v0.1.0-beta.2 the reminder is on by default and has tests (ControllerTests.swift:496, :524, ConsentCopyTests.swift:12; MeetingsSettings.swift:89), but the HUD in them is a stand-in (`rig.hud`): the tests end at the state of the window, not at what it shows, so nobody has seen the reminder in the app. Missing: a real recording that shows "Tell the participants you are recording" and "Copy message" at the start. See manual check 3 in docs/launch/manual-checks-before-launch.md (step 5 of docs/launch/manual-trial.md). The sentence on the page stays; only the launch is blocked.',
  },
  {
    id: 'speakers',
    keys: [
      'pages.home.how.chips.speakers',
      'features.record.text',
      'pages.meeting-notes.details.2.text',
      'pages.home.meta.description',
      'pages.home.lead',
      'pages.home.how.steps.1',
      'pages.home.notes.title',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P6, P10',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (needs a run). The logic has tests, the quality does not. Default labels are Polish in the English UI, and tracks over 90 minutes are not split into people (the page shows a 3-hour recording limit and says nothing about splitting by length). Missing: a test meeting with 3 voices and one longer than 90 minutes. See manual check 4 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'tidy-up',
    keys: [
      'demos.dictate.hud.cleaning',
      'pages.dictation.demo.heard',
      'pages.dictation.demo.result',
      'pages.dictation.demo.tidying',
      'pages.dictation.steps.2.text',
      'pages.dictation.details.1.text',
      'pages.home.dictation.text',
      'pages.docs.sections.dictate.notes.0.text',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P9, P10',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (ADR 0005 reading: a passing test must cover the whole sentence, anything that depends on a real model needs a manual check). The levels and Light have tests on v0.1.0-beta.2 (CleanupLevelTests.swift:122, LightCleanerTests.swift:12), but Light only removes fillers such as "yyy" and "um". "Take out the false starts" is Standard, which needs a model, a server or Claude, and the only tests of a real model removing a withdrawn part are off in CI (AutocorrectCorpusTests.swift:201 and BuiltInFormatterTests.swift:362 need LINTEL_LLAMA_MODEL). Missing: Off, Light and Standard on a sentence with "yyy" and a correction. See manual check 6 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'encrypted-at-rest',
    keys: [
      'pages.home.how.chips.encrypted',
      'privacy.items.2',
      'demos.record.encrypted',
      'demos.ui.encrypted',
      'demos.ui.historyNote',
      'pages.dictation.leaves.1',
      'pages.meeting-notes.meta.description',
      'pages.meeting-notes.details.0.text',
      'pages.home.privacy.items.0',
      'pages.home.privacy.items.1',
      'pages.docs.sections.data.intro',
      'pages.compare.table.rows.storage.lintel',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'The prior record has no concrete test files or manual result for the full storage claim. Prior record: v0.1.0-beta.2: kod i testy, że pliki nie zawierają jawnej treści',
  },
  {
    id: 'no-account',
    keys: [
      'faq.items',
      'privacy.items.0',
      'pages.home.privacy.items.2',
      'pages.home.download.text',
      'pages.about.who.account.title',
      'pages.about.who.account.text',
      'pages.download.answer',
      'pages.compare.table.rows.account.lintel',
      'pages.vs-granola.answer',
      'pages.vs-granola.choose.us.1',
      'pages.compare.why.items.1.title',
      'pages.compare.why.items.1.text',
    ],
    items: [5],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: "Unreleased 2026-12-18 (partial). No account, login or payment code in Sources of v0.1.0-beta.2, but no test and no clean first run. Claude needs the user's own Anthropic account once chosen. Missing: a clean first run from the DMG. See manual check 1 in docs/launch/manual-checks-before-launch.md.",
  },
  {
    id: 'free-mit',
    keys: [
      'faq.items',
      'pages.shared.requirements',
      'pages.compare.table.rows.price.lintel',
      'pages.vs-granola.choose.us.2',
      'pages.compare.why.items.3.title',
      'pages.compare.why.items.3.text',
      'pages.vs-granola.answer',
    ],
    items: [5],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10',
    status: 'unreleased',
    note: 'The separate license-mit claim covers the tagged license file. FAQ item 5 still needs evidence for the free download and account/subscription wording. Prior record: v0.1.0-beta.2: LICENSE:1 na tagu, repozytorium publiczne',
  },
  {
    id: 'requirements',
    keys: [
      'faq.items',
      'pages.download.meta.title',
      'pages.download.meta.description',
      'pages.download.name',
      'pages.download.title',
      'pages.download.requirements.title',
    ],
    items: [6],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10 and app README',
    status: 'unreleased',
    note: 'The earlier DMG inspection establishes the supported OS and architecture. There is no referenced test or manual result, and the FAQ also gives a rationale about the panel, speech models and on-device LLM and older systems. Prior record: v0.1.0-beta.2: odczyt wydanego pliku DMG, bez uruchamiania aplikacji. Lintel.dmg z GitHub Releases (gh release download v0.1.0-beta.2), shasum -a 256 = 1cf65f84b50c3476ae613bbbf63b6bfa152c855ffda417d20d9aabb943ef0ba2, zgodna z Lintel.dmg.sha256 i z digestem z API wydania; hdiutil attach -readonly. plutil -p Lintel.app/Contents/Info.plist: LSMinimumSystemVersion "26.0" (wersja 0.1.0-beta.2, build 338); lipo -archs Lintel.app/Contents/MacOS/Lintel: arm64 (plik tylko arm64, bez x86_64, więc na Macu z Intelem się nie uruchomi; dołączone Sparkle i SQLCipher są uniwersalne i tego nie zmieniają). Zdanie strony "macOS 26 · Apple silicon", "Intel Macs are not supported": zgodne co do znaku. Nie sprawdzano uruchomienia na Macu z macOS 26.',
  },
  {
    id: 'requirements-system',
    keys: [
      'discovery.operatingSystem',
      'hero.requirements',
      'pages.download.requirements.system.text',
      'pages.docs.sections.install.intro',
      'pages.compare.table.rows.platforms.lintel',
      'pages.vs-granola.strongerLead',
    ],
    source: 'App release v0.1.0-beta.2, Package.swift and Resources/Info.plist',
    status: 'shipped',
    statedBy: 'file',
    verifiedIn:
      'v0.1.0-beta.2 | file: Package.swift :: ".macOS(.v26)" | file: Resources/Info.plist :: "LSMinimumSystemVersion</key>\\n\\t<string>26.0</string>"',
  },
  {
    id: 'requirements-processor',
    keys: [
      'discovery.processorRequirements',
      'hero.requirements',
      'pages.shared.requirements',
      'pages.download.requirements.processor.text',
      'pages.docs.sections.install.intro',
      'pages.compare.table.rows.platforms.lintel',
    ],
    source: 'App release v0.1.0-beta.2, scripts/make-app.sh (packaging the release)',
    status: 'shipped',
    statedBy: 'file',
    verifiedIn:
      'v0.1.0-beta.2 | file: scripts/make-app.sh :: "swift build -c \\"$CONFIGURATION\\" --arch arm64 --product \\"$APP_NAME\\""',
  },
  {
    id: 'license-mit',
    keys: [
      'pages.about.meta.title',
      'pages.about.meta.description',
      'pages.about.title',
      'pages.about.lead',
      'pages.about.who.makers.text',
      'pages.about.source.text',
      'pages.about.source.link',
      'pages.compare.table.rows.licence.lintel',
      'pages.vs-granola.choose.us.2',
      'pages.compare.why.items.4.title',
      'pages.compare.why.items.4.text',
      'pages.vs-granola.answer',
    ],
    source: 'App release v0.1.0-beta.2, LICENSE',
    status: 'shipped',
    statedBy: 'file',
    verifiedIn: 'v0.1.0-beta.2 | file: LICENSE :: "MIT License"',
  },
  {
    id: 'download-price',
    keys: [],
    source: 'The released download offer',
    status: 'unreleased',
    note: 'Need release evidence that obtaining the app costs zero. MIT grants permissions free of charge to recipients of a copy.',
  },
  {
    id: 'network-housekeeping',
    keys: [
      'pages.docs.sections.dictate.notes.2.text',
      'pages.docs.sections.models.notes.0.text',
      'pages.docs.sections.updates.steps.0.text',
      'pages.docs.sections.updates.steps.1.text',
      'pages.docs.sections.updates.steps.2.text',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P10 and app CHANGELOG.md',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (ADR 0005 reading: anything that depends on an external service or library needs a manual check). Download hosts have tests on v0.1.0-beta.2 (ModelManagerTests.swift:246, :278, with a stubbed network). "If you allow it, checks for updates" rests on Sparkle asking first: the tests read the Info.plist keys (UpdateTests.swift:451, SUPromptUserOnFirstLaunch true, SUEnableAutomaticChecks absent), not Sparkle\'s behaviour. Missing: a network monitor on a clean start, showing no update check before the user answers. See manual check 9 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'site-no-trackers',
    keys: ['legal.sections.1.text'],
    subject: 'site',
    source: 'docs/specs/2026-12-12-site-redesign.md, spec R5 and site tests',
    status: 'unreleased',
    verifiedIn:
      'site | test: tests/e2e/smoke.spec.ts :: "sets no cookies [site-no-trackers]" | test: tests/e2e/smoke.spec.ts :: "makes no third-party requests and has no inline style attributes [site-no-trackers]"',
    note: 'Unreleased 2026-12-18 (partial, subject: site). "No third-party requests" has tests (smoke.spec.ts, demos.spec.ts, headers.test.ts); "No cookies" had none until the cookie assertion in smoke.spec.ts added for #26. The cited tests cover the local preview. Record the deployed commit and passing CI before shipping. Then the Network tab and cookie list on every published page, see manual check 10 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'site-motion',
    keys: [],
    subject: 'site',
    source: 'docs/specs/2026-12-12-site-redesign.md, spec R15 and motion tests',
    status: 'unreleased',
    note: 'Unreleased 2026-12-18 (partial, subject: site). Reduced motion is implemented and tested, but the Pause button and its memory across pages (R15) do not exist, and tests/e2e/motion.spec.ts is missing. Stays unreleased until step 06c; then cite the exact passing test title and record the deployed commit and passing CI. Manual check 10 in docs/launch/manual-checks-before-launch.md.',
  },
  {
    id: 'local-follow-up-memory',
    notInRelease: CHECKED_RELEASE,
    keys: ['pages.models.followUps', 'pages.meeting-actions.leaves.2'],
    source:
      'docs/redesign/STAGES-PROPOSAL.md, owner decisions of 2026-12-18 (Model na Macu); the number is the fact `local-follow-up-memory`',
    status: 'unreleased',
    note: 'Apart from the actions claims, so that it cannot go live with them unproven. Missing: local follow-ups in a released app on a Mac with 48 GB, and what the app does on a Mac with less.',
  },
  {
    id: 'actions-prepare',
    keys: [
      // Owner decision of 2026-12-23: the heading of the v7 mock-up.
      'pages.home.title',
      'pages.home.how.chips.mail',
      'pages.home.how.chips.invite',
      'pages.home.how.chips.ticket',
      'pages.home.how.pill.finding',
      'pages.home.how.pill.ready',
      'pages.meeting-actions.meta.title',
      'pages.meeting-actions.meta.description',
      'pages.meeting-actions.title',
      'pages.meeting-actions.demo.statusFinding',
      'pages.meeting-actions.demo.statusReady',
      'pages.meeting-actions.demo.mailTitle',
      'pages.meeting-actions.demo.calTitle',
      'pages.meeting-actions.demo.jiraTitle',
      'pages.meeting-actions.demo.caption',
      'pages.models.followUps',
      'pages.home.how.steps.2',
      'pages.integrations.meta.title',
      'pages.integrations.meta.description',
      'pages.integrations.title',
      'pages.integrations.demo.followups',
      // What a product would do; the call apps are under `record`.
      ...catalog
        .filter(({ group }) => ['cards', 'automations'].includes(group))
        .filter(({ description }) => description)
        .map(({ id }) => `pages.integrations.demo.about.${id}`),
      'pages.integrations.steps.0',
      'pages.home.integrations.title',
      'pages.about.lead',
      'pages.compare.table.rows.actions.lintel',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P1 and P2',
    status: 'shipped-at-launch',
    notInRelease: CHECKED_RELEASE,
  },
  {
    id: 'actions-evidence',
    keys: [
      'pages.meeting-actions.demo.mailWho',
      'pages.meeting-actions.demo.mailQuote',
      'pages.meeting-actions.demo.calWho',
      'pages.meeting-actions.demo.calQuote',
      'pages.meeting-actions.demo.jiraWho',
      'pages.meeting-actions.demo.jiraQuote',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P2',
    status: 'shipped-at-launch',
    notInRelease: CHECKED_RELEASE,
  },
  {
    id: 'actions-approve',
    keys: [
      'pages.home.how.chips.approve',
      'pages.home.how.chips.dismiss',
      'pages.integrations.steps.1',
      'pages.integrations.steps.2',
      'pages.meeting-actions.demo.statusDone',
      'pages.meeting-actions.demo.mailApprove',
      'pages.meeting-actions.demo.calApprove',
      'pages.meeting-actions.demo.jiraApprove',
      'pages.meeting-actions.demo.trust',
      'pages.meeting-actions.leaves.1',
      'pages.meeting-actions.demo.caption',
      'pages.home.how.steps.3',
      'pages.home.privacy.items.4',
      'pages.compare.table.rows.actions.lintel',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P3',
    status: 'shipped-at-launch',
    notInRelease: CHECKED_RELEASE,
  },
  {
    id: 'actions-undo',
    keys: ['pages.meeting-actions.demo.undo'],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, P3',
    status: 'shipped-at-launch',
    notInRelease: CHECKED_RELEASE,
  },
  {
    id: 'writer-choice',
    keys: [
      'pages.models.meta.title',
      'pages.models.meta.description',
      'pages.models.title',
      'pages.models.answer',
      'pages.models.leavesCloud',
      'pages.models.demo.groups.mac.note',
      'pages.models.demo.groups.acc.note',
      'pages.models.demo.groups.own.note',
      'pages.models.demo.about',
      'pages.models.demo.where',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, F9',
    status: 'shipped-at-launch',
    note: 'Before the launch: Ollama also runs models in the cloud through the same local server (https://ollama.com/blog/cloud-models), and the page says for Ollama that the model runs here. Either the app leaves those models out, or the sentence changes (owner).',
  },
  // The parts of the model picker that the release does not have, apart from `writer-choice`, whose
  // built-in model and Claude it does have.
  {
    id: 'writer-own-endpoint',
    keys: [
      'pages.models.demo.groups.own.title',
      'pages.models.demo.groups.own.note',
      'pages.models.demo.where.own',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, F8 and F9 (OpenAI-compatible endpoint)',
    status: 'shipped-at-launch',
    // The mark of the catalogue entry: the group of the picker and its card lose the sign together.
    ...(ownEndpoint?.notInRelease ? { notInRelease: ownEndpoint.notInRelease } : {}),
  },
  {
    id: 'writer-api-key',
    keys: [
      'pages.models.demo.groups.acc.title',
      'pages.models.demo.keys',
      'pages.models.demo.where.to.writer-chatgpt',
      'pages.models.demo.where.to.writer-gemini',
      'pages.models.demo.where.to.writer-groq',
      'pages.models.demo.where.to.writer-openrouter',
      'pages.models.demo.where.to.writer-mistral',
      'pages.models.demo.where.to.writer-grok',
    ],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, F8 (provider keys)',
    status: 'shipped-at-launch',
    notInRelease: CHECKED_RELEASE,
  },
  {
    id: 'suggest-recording',
    keys: ['pages.home.how.steps.0'],
    source: 'docs/redesign/APP-LAUNCH-SCOPE.md, Google Meet and STAGES-PROPOSAL.md Q8',
    status: 'shipped-at-launch',
    note: 'On v0.1.0-beta.2 suggestions exist but are off by default (MeetingsSettings.swift:199), and a browser, so Google Meet, has to be added by hand (SuggestionPolicy.swift). The sentence says that the user turns them on, and names no app.',
  },
  {
    id: 'competitor-registry',
    keys: [
      'pages.compare.all',
      'pages.vs.meta.title',
      'pages.vs.meta.description',
      'pages.vs.title',
      'pages.vs.answer',
      'pages.vs.method.points.0',
      'pages.vs.method.points.1',
      'pages.vs.method.points.2',
      'pages.vs.method.points.3',
      'pages.vs-granola.meta.title',
      'pages.vs-granola.meta.description',
      'pages.vs-granola.title',
      'pages.vs-granola.caption',
      'pages.vs-granola.strongerTitle',
      'pages.vs-granola.choose.them.0',
      'pages.vs-granola.choose.them.1',
      'pages.vs-granola.strongerLead',
    ],
    source: 'docs/specs/2026-12-12-site-redesign.md, spec step 4.1',
    status: 'unreleased',
  },
];
export const claims: readonly Claim[] = [
  ...productClaims,
  ...catalog.map((entry) => catalogClaim(entry)),
];

export function launchBlockers(list: readonly Claim[] = claims, products = catalog): Claim[] {
  return list.filter((claim) => {
    if (claim.status === 'shipped') return false;
    const product = products.find(({ id }) => id === claim.catalogId);
    return !(claim.status === 'coming' && product?.route === 'coming' && claim.id === product.id);
  });
}

/** Filter generated discovery content using the same evidence check as the launch gate. */
export function allowedInDiscovery(claim: Claim, verification: EvidenceContext = {}): boolean {
  return (
    claim.status === 'shipped' &&
    !claim.notInRelease &&
    verifyEvidence(claim.verifiedIn, verification, claim) === null
  );
}

export function discoveryClaims(verification: EvidenceContext = {}): Claim[] {
  return [
    ...productClaims,
    ...catalog.map((entry) => catalogClaim(entry, catalog, undefined, verification)),
  ];
}

export function shippedCatalogNames(
  products = catalog,
  verification: EvidenceContext = {},
  list: readonly Claim[] = discoveryClaims(verification),
): string[] {
  const available = new Set(
    list.filter((claim) => allowedInDiscovery(claim, verification)).map((claim) => claim.catalogId),
  );
  return products.filter((entry) => available.has(entry.id)).map((entry) => entry.name);
}

export function claimsForKey(list: readonly Claim[], key: string, index?: number): Claim[] {
  return list.filter(
    (claim) =>
      claim.keys.includes(key) &&
      (key !== 'faq.items' || (index !== undefined && claim.items?.includes(index))),
  );
}

export function allowedInStructuredData(
  key: string,
  index: number | undefined,
  verification: EvidenceContext = {},
  list: readonly Claim[] = productClaims,
): boolean {
  const covering = claimsForKey(list, key, index);
  return covering.length > 0 && covering.every((claim) => allowedInDiscovery(claim, verification));
}
