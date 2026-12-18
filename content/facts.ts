/**
 * Every number the page shows. A fact without a source or a measurement date fails the unit test
 * and the launch audit: a number that nobody can trace is not allowed on the page.
 */
export type Fact = {
  id: string;
  value: string;
  /** Latin unit shown after the value; a translated unit (such as "days") comes from the message catalog. */
  unit?: string;
  /** Where the number comes from: a document path in this repo or the app repo, with the section. */
  source: string;
  /** ISO date the figure was measured or last confirmed. */
  measuredOn: string;
  /** What the measurement was taken on, so nobody reads a lab number as a promise. */
  note?: string;
};

export const facts = [
  {
    id: 'meeting-length',
    value: '3',
    unit: 'h',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/MeetingsPlugin/Recording/MeetingSessionTypes.swift:118 (MeetingSessionLimits.maximumDuration, the recording ends by itself), Tests/MeetingsPluginTests/Recording/SessionTests.swift:401-415 (the limit, with a shortened value)',
    measuredOn: '2026-12-18',
    note: 'The recording limit in code, not a promise that every step works at that length: speaker separation is skipped above 90 minutes (Diarizer.swift:34) and nothing is measured at 3 h (docs/perf.md).',
  },
  {
    id: 'speaker-split-limit',
    value: '90',
    unit: 'min',
    source:
      'app v0.1.0-beta.2 (15c7768d83024f792179bff2bf979344a12c7701), Sources/MeetingsPlugin/Diarization/Diarizer.swift:29-34 (DiarizationBudget.unmeasuredMaximumDuration, per track) and :70-72 (the check), Sources/MeetingsPlugin/Recording/MeetingSession.swift:582-588 (a track holds the whole recording, silence included; 16 kHz mono: Sources/LintelSpeech/AudioPorts.swift:4-6, Sources/LintelSpeech/MicrophoneCapture.swift:121 and :277, Sources/MeetingsPlugin/Capture/SystemAudioSource.swift:21-26), Tests/MeetingsPluginTests/Diarization/DiarizerTests.swift:79 and Tests/MeetingsPluginTests/Recording/FinalizerTests.swift:283',
    measuredOn: '2026-12-18',
    note: 'An unmeasured, conservative cap in code ("UNMEASURED, tighten after the benchmark"), not a measured limit; it can change in any release. Re-read it before the launch. Used in the sentence about telling speakers apart (features.record.text).',
  },
  {
    id: 'audio-sources',
    value: '2',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, Q2 (microphone and system audio)',
    measuredOn: '2026-11-03',
  },
  {
    id: 'retention-days',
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
    value: '16',
    unit: 'ms',
    source:
      'app repo docs/perf.md, "Panel open after the shortcut" (12.1 to 16.5 ms, 5 cold launches)',
    measuredOn: '2026-11-02',
    note: 'One developer Mac, release build; budget 50 ms.',
  },
  {
    id: 'file-search',
    value: '7',
    unit: 'ms',
    source: 'app repo docs/perf.md, "File query, p95, 1 million entries" (p95 7.1 ms)',
    measuredOn: '2026-11-02',
    note: 'Synthetic names, one developer Mac.',
  },
  {
    id: 'memory',
    value: '36',
    unit: 'MB',
    source: 'app repo docs/perf.md, "Memory at rest with an index of ~500 k files" (36 to 39 MB)',
    measuredOn: '2026-11-02',
    note: '510,000 index entries, MallocLargeCache=0.',
  },
] as const satisfies readonly Fact[];

export type FactId = (typeof facts)[number]['id'];

export function getFact(id: string): Fact {
  const fact = facts.find((f) => f.id === id);
  if (!fact) throw new Error(`Unknown fact: ${id}`);
  return fact;
}
