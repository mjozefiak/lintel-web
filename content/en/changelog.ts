/**
 * The day each version was published on GitHub, the one the Download page shows. The date in the app's
 * `CHANGELOG.md` can be some days older; a version that is not here falls back to it.
 */
export const releasedOn: Readonly<Record<string, string>> = {
  '0.1.0-beta.4': '2026-12-31',
  '0.1.0-beta.3': '2026-12-29',
  '0.1.0-beta.2': '2026-12-13',
  '0.1.0-beta.1': '2026-11-23',
};

/**
 * The Changelog page (step 3.3). The versions come from the app's `CHANGELOG.md`
 * (`lib/changelog.ts`). What each version brought is written here, under the version number (owner decision of
 * 2026-12-23): three to six sentences of up to 12 words about what the user notices, and only what works in
 * that version. A version without an entry shows its date and the link to its notes, and
 * `scripts/launch-gate.mjs --freshness` reports it.
 */
export const changelog = {
  meta: {
    title: 'Lintel changelog',
    description: 'What shipped in each version of Lintel for Mac.',
  },
  /** The name of the page in the breadcrumbs: its label in `content/pages.ts`. */
  name: 'Changelog',
  title: 'Changelog',
  lead: 'What shipped in each version.',
  summaries: {
    '0.1.0-beta.4': [
      'Dictation history limits now apply while history is off, too.',
      'You can clear dictation history even after turning it off.',
      'File search no longer misses files after an interrupted scan.',
      'Files added just before Lintel starts now show up in search.',
      'Meeting notes say how many points Lintel left out after checking.',
      'A deleted note no longer stays on screen.',
    ],
    '0.1.0-beta.3': [
      'Lintel now tells speakers apart in meetings up to 3 hours.',
      'If you quit Lintel while recording, the meeting’s audio is saved.',
      'Pressing Escape as dictation starts leaves the microphone off.',
      'Undoing a change in a note is now saved.',
      'You can switch Settings pages with VoiceOver and Voice Control.',
      'Lintel explains more clearly what Anthropic gets when you choose Claude.',
    ],
    '0.1.0-beta.2': [
      'Each meeting has a tab for your own notes.',
      'Meeting notes are arranged into topics, decisions and next steps.',
      'With notes on, Lintel can name speakers from the conversation.',
      'Lintel recognizes the language of a meeting automatically.',
      'Notes are grouped by day, with a preview beside the list.',
      'Turn on Light cleanup to remove “um” and “uh” from dictation.',
    ],
    '0.1.0-beta.1': [
      'One shortcut opens a panel to find and launch apps.',
      'The same panel finds your files by name.',
      'Paste something you copied earlier from the clipboard history.',
      'Turn on dictation, speak, and the text lands where you type.',
      'Turn on meeting recording to capture you and others, with speaker labels.',
      'A model on your Mac can write the meeting notes.',
    ],
  } as Readonly<Record<string, readonly string[]>>,
  /** The link under a version to its release on GitHub. */
  notes: 'Full notes',
  /** Shown when the build has no release notes. */
  empty: 'Release notes appear here after the next release.',
  releases: 'All releases',
  faq: [] as string[],
};

export type ChangelogCopy = typeof changelog;
