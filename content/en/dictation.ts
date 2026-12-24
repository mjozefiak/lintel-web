import type { FeatureCopy } from '../copy';

export const dictation = {
  meta: {
    title: 'Dictation for Mac | Lintel',
    description:
      'See an example of email dictation. Compare the spoken words with the finished message.',
  },
  title: 'Dictation',
  answer: 'What does a dictated email look like? See the words spoken and the finished message.',
  steps: [
    { text: 'Hold ⌥\u00a0Space, speak, let go.' },
    { text: 'The text lands where your cursor is.' },
    { text: 'Turn on tidying up and the “um”s disappear.' },
  ],
  details: [
    {
      title: 'What changes in the message',
      text: 'At Standard, Lintel applies your correction: the email only says Wednesday.',
    },
    { text: 'Set “Tidy up my text” to Off, Light or Standard.' },
    {
      text: 'Allow Accessibility so Lintel can paste for you; without it, the text is only copied.',
    },
  ],
  leaves: [
    'Local until you choose otherwise. Prefer a cloud model? It gets the text, never the audio.',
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
