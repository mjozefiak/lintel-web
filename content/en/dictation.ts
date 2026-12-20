import type { FeatureCopy } from '../copy';

export const dictation = {
  meta: {
    title: 'Dictation for Mac | Lintel',
    description:
      'See an example of email dictation. Compare the spoken words with the finished message.',
  },
  title: 'Dictation',
  answer:
    'Hold a key, speak, let go. The text lands where your cursor is. Turn on tidying up and the “um”s disappear.',
  steps: [
    { text: 'Hold your shortcut and talk.' },
    { text: 'Let go. Lintel can tidy the text.' },
    { text: 'It lands at your cursor, in any app.' },
  ],
  details: [
    { text: 'The default shortcut is ⌥ Space.' },
    { text: 'Lintel can tidy text at the Standard level. Tidying is off by default.' },
    { text: 'Lintel needs Accessibility permission to paste the text.' },
  ],
  leaves: [
    'Local until you choose otherwise.',
    'Prefer a cloud model? It gets the text, never the audio.',
    'Saved dictations are encrypted on disk.',
  ],
  faq: ['license', 'dictations-encrypted', 'mac', 'free'],
  demo: {
    caption: 'Dictation simulation',
    window: 'New Message',
    to: 'To:',
    recipient: 'Kasia',
    subjectLabel: 'Subject:',
    subject: 'Design review',
    heardLabel: 'You said',
    /** The parts with `cut` are struck out; the others make up `result`. */
    heard: [
      { text: 'Hi Kasia, the design review is on ' },
      { text: 'Tuesday. Sorry,', cut: true },
      { text: ' Wednesday. I’ll bring the' },
      { text: ', um,', cut: true },
      { text: ' release checklist.' },
    ],
    result: 'Hi Kasia, the design review is on Wednesday. I’ll bring the release checklist.',
    shortcut: '⌥ Space',
    hold: 'Hold to talk',
    listening: 'Listening',
    tidying: 'Tidying up…',
    done: 'Message preview',
    skip: 'Skip',
    replay: 'Replay',
  },
} as const satisfies FeatureCopy;
