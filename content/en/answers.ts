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
    answer: 'Lintel requires a Mac with Apple silicon.',
    faq: true,
    claims: ['requirements-processor'],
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
    faq: true,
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
    faq: true,
    claims: ['encrypted-at-rest'],
  },
  {
    id: 'meeting-notes-encrypted',
    question: 'Are saved meeting notes encrypted?',
    answer: 'Yes. Saved notes are encrypted on disk.',
    faq: true,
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
    answer: 'The index stores filenames only.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-browse-folder',
    question: 'How do I browse a folder?',
    answer: 'Type ~/ to browse a folder.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'launcher-files-add-on',
    question: 'Where do I turn on file search?',
    answer: 'Turn on the Files add-on in Settings.',
    faq: true,
    claims: ['files'],
  },
  {
    id: 'clipboard-history-encrypted',
    question: 'Is clipboard history encrypted?',
    answer: 'Yes. Saved clipboard history is encrypted on disk.',
    faq: true,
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
export const home: readonly Answer[] = [];

/*
 * ------------------------------------------------------------------
 * Answers that only the FAQ page shows.
 * ------------------------------------------------------------------
 */
export const faqOnly: readonly Answer[] = [];
