/**
 * The Download page (step 3.2). The version, date, size, link and checksum are not here: they come from
 * `lib/release.ts`. The disk space is the fact `model-download-space`.
 */
export const download = {
  meta: {
    title: 'Download Lintel for Mac',
    description: 'Get Lintel for Mac. Check the requirements and the install steps.',
  },
  /** The name of the page in the breadcrumbs: its label in `content/pages.ts`. */
  name: 'Download',
  title: 'Download Lintel for Mac',
  answer: 'Get the DMG, drag Lintel to Applications and open it. No account, no sign-up.',
  /** Shown when the build has no release data: the button then leads to the list of releases. */
  releasesHint: 'Choose the DMG on the releases page.',
  requirements: {
    title: 'Requirements',
    system: { title: 'System', text: 'macOS 26 or later' },
    processor: { title: 'Processor', text: 'Apple silicon' },
    /** `{size}` comes from `content/facts.ts`. */
    space: { title: 'Free space', text: '{size} for the default models' },
  },
  install: {
    title: 'Install in three steps',
    steps: [
      { title: 'Download', text: 'Click “Download for Mac”.' },
      { title: 'Drag to Applications', text: 'Open the DMG and drop Lintel into Applications.' },
      { title: 'Open Lintel', text: 'Follow the welcome screen.' },
    ],
  },
  /** The names and reasons are those the app shows (`OnboardingAccessRow`). */
  access: {
    title: 'What Lintel asks for',
    microphone: { title: 'Microphone', text: 'To hear you when you dictate or record.' },
    typing: { title: 'Type into other apps', text: 'So your words appear where your cursor is.' },
    call: {
      title: 'Hear other people in a call',
      text: 'So notes include what the others say.',
    },
  },
  /** Under the three cards: what two features that start switched off ask for, once switched on. */
  accessLater:
    'File search will also ask for Full Disk Access, and clipboard history for access to the clipboard. Both are off by default.',
  check: {
    title: 'Check the file',
    text: 'Run this in Terminal. The result should match the SHA-256 above.',
  },
  faq: ['free', 'mac', 'download-account', 'download-models', 'download-updates'],
};

export type DownloadCopy = typeof download;
