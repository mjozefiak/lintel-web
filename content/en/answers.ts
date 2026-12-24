import type { Answer } from '../copy';

/**
 * The questions and answers of the site, each written once. Every page has a block of its own, so page
 * steps that run side by side do not touch the same lines: add answers to the block of your page only.
 * An answer appears on a page that lists its id (`faq` in the page's copy), and on the FAQ page when its
 * own `faq` is true. The other language has the same ids in the same order.
 */

/*
 * ------------------------------------------------------------------
 * Answers that more than one page shows.
 * ------------------------------------------------------------------
 */
export const shared: readonly Answer[] = [
  {
    id: 'license',
    question: 'What license does Lintel use?',
    answer: 'Lintel uses the MIT license.',
    faq: true,
    claims: ['license-mit'],
  },
  {
    id: 'mac',
    question: 'What kind of Mac does Lintel run on?',
    answer: 'Lintel requires macOS 26 on a Mac with Apple silicon.',
    faq: true,
    claims: ['requirements-processor', 'requirements-system'],
  },
  {
    id: 'free',
    question: 'Is Lintel free?',
    answer: 'Yes.',
    faq: true,
    claims: ['free-mit'],
  },
];

/*
 * ------------------------------------------------------------------
 * Dictation page (step 2.1).
 * ------------------------------------------------------------------
 */
export const dictation: readonly Answer[] = [
  {
    id: 'dictations-encrypted',
    question: 'Are saved dictations encrypted?',
    answer: 'Yes. Saved dictations are encrypted on disk.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Meeting notes page (step 2.2).
 * ------------------------------------------------------------------
 */
export const meetingNotes: readonly Answer[] = [
  {
    id: 'meeting-recording-encrypted',
    question: 'Is a saved meeting recording encrypted?',
    answer: 'Yes. Saved meeting recordings are encrypted on disk.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
  {
    id: 'meeting-notes-encrypted',
    question: 'Are saved meeting notes encrypted?',
    answer: 'Yes. Saved notes are encrypted on disk.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Meeting actions page (step 2.3).
 * ------------------------------------------------------------------
 */
export const meetingActions: readonly Answer[] = [];

/*
 * ------------------------------------------------------------------
 * Launcher page (step 2.4).
 * ------------------------------------------------------------------
 */
export const launcher: readonly Answer[] = [
  {
    id: 'launcher-file-contents',
    question: 'Does Lintel index file contents?',
    answer: 'No. The index holds file names and paths, not file contents.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-browse-folder',
    question: 'How do I browse a folder?',
    answer: 'Open the panel and type ~/.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-files-add-on',
    question: 'Where do I turn on file search?',
    answer: 'Turn on Files in Settings → Features.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'clipboard-history-encrypted',
    question: 'Is clipboard history encrypted?',
    answer: 'Yes. Saved clipboard history is encrypted on disk.',
    faq: false,
    claims: ['encrypted-at-rest'],
  },
];

/*
 * ------------------------------------------------------------------
 * Models page (step 2.5).
 * ------------------------------------------------------------------
 */
export const models: readonly Answer[] = [
  {
    id: 'models-choose',
    question: 'Can I choose the models?',
    answer: 'Yes. Download one to your Mac, or connect a cloud model through your own account.',
    faq: true,
    claims: ['writer-choice', 'cloud-models'],
  },
  {
    id: 'models-cloud',
    question: 'Is my meeting audio uploaded anywhere?',
    answer:
      'Not by default. A cloud model, if you choose one, gets the transcript with names, never the audio.',
    faq: true,
    claims: ['local-first', 'cloud-models'],
  },
];

/*
 * ------------------------------------------------------------------
 * Integrations page (step 2.6).
 * ------------------------------------------------------------------
 */
export const integrations: readonly Answer[] = [];

/*
 * ------------------------------------------------------------------
 * Home page (step 2.7).
 * ------------------------------------------------------------------
 */
export const home: readonly Answer[] = [
  {
    id: 'home-bot',
    question: 'Does a bot join my calls?',
    answer: 'No. No bot joins the call.',
    faq: false,
    claims: ['no-bot'],
  },
  {
    id: 'home-actions',
    question: 'What follow-ups does Lintel prepare?',
    answer: 'An email, a calendar invite and a ticket.',
    faq: true,
    claims: ['actions-prepare'],
  },
  {
    id: 'home-languages',
    question: 'Which languages does Lintel understand?',
    answer: 'Polish and English.',
    faq: true,
    claims: ['languages'],
  },
  {
    id: 'home-motion',
    question: 'Can I stop the motion on this page?',
    answer: 'Yes. Use the motion switch in the footer.',
    faq: true,
    claims: ['site-motion'],
  },
];

/*
 * ------------------------------------------------------------------
 * Download page (step 3.2).
 * ------------------------------------------------------------------
 */
export const download: readonly Answer[] = [
  {
    id: 'download-account',
    question: 'Do I need an account?',
    answer: 'No. Lintel has no account and no subscription.',
    faq: true,
    claims: ['no-account', 'free-mit'],
  },
  {
    id: 'download-models',
    question: 'Are the models in the download?',
    answer: 'No. Lintel downloads its models separately.',
    faq: true,
    claims: ['network-housekeeping'],
  },
  {
    id: 'download-updates',
    question: 'Does Lintel check for updates?',
    answer: 'Only if you allow it.',
    faq: true,
    claims: ['network-housekeeping'],
  },
];

/*
 * ------------------------------------------------------------------
 * Comparison pages (step 4.1).
 * ------------------------------------------------------------------
 */
export const comparisons: readonly Answer[] = [
  {
    id: 'compare-bot',
    question: 'Does a bot join my calls?',
    answer:
      'No. Lintel listens on your Mac, to your microphone and the call’s audio. When you record a meeting, tell the other people; Lintel reminds you.',
    faq: true,
    claims: ['no-bot', 'record', 'consent-reminder'],
  },
  {
    id: 'compare-dictation-cloud',
    question: 'Does my dictation go to the cloud?',
    answer: 'Not by default. A cloud model you choose gets text, never audio.',
    faq: true,
    claims: ['local-first', 'cloud-models', 'dictate'],
  },
  {
    id: 'compare-notes-where',
    question: 'Where does Lintel keep meeting notes?',
    answer: 'On your Mac, encrypted on disk.',
    faq: true,
    claims: ['encrypted-at-rest', 'local-first'],
  },
  {
    id: 'compare-polish-dictation',
    question: 'Can I dictate in Polish without sending audio?',
    answer: 'Yes. Lintel turns Polish speech into text on your Mac.',
    faq: true,
    claims: ['dictate', 'languages', 'local-first'],
  },
];

/*
 * ------------------------------------------------------------------
 * Answers written for the FAQ page. A comparison may show one of them too.
 * ------------------------------------------------------------------
 */
export const faqOnly: readonly Answer[] = [
  {
    id: 'faq-macos',
    question: 'Which macOS version do I need?',
    answer: 'macOS 26 or later.',
    faq: true,
    claims: ['requirements-system'],
  },
  {
    id: 'faq-platforms',
    question: 'Does Lintel run on Intel Macs, Windows or iPhone?',
    answer: 'No. Intel Macs, Windows and iPhone are not supported.',
    faq: true,
    claims: ['requirements', 'requirements-processor'],
  },
  {
    id: 'faq-consent',
    question: 'Should I tell people that I’m recording?',
    answer: 'Yes. Tell them. Lintel reminds you.',
    faq: true,
    claims: ['consent-reminder'],
  },
  {
    id: 'faq-length',
    question: 'How long can a recording be?',
    answer: 'Up to 3 hours. Then it stops by itself.',
    faq: true,
    claims: ['record'],
  },
  {
    id: 'faq-audio',
    question: 'Is the meeting audio kept?',
    answer: 'Not by default. It is deleted after transcription.',
    faq: true,
    claims: ['record-audio-deleted'],
  },
  {
    id: 'faq-retention',
    question: 'How long are meetings kept?',
    answer: '90 days by default. You can change it in Settings.',
    faq: true,
    claims: ['notes-retention'],
  },
  /** The FAQ page asks about encryption once; the four answers above it stay on their feature pages. */
  {
    id: 'faq-encrypted',
    question: 'Are saved dictations, meetings and clipboard history encrypted?',
    answer:
      'Yes. Saved dictations, meeting recordings, notes and clipboard history are encrypted on disk.',
    faq: true,
    claims: ['encrypted-at-rest'],
  },
];
