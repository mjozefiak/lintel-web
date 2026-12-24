import type { VsCopy } from '../../copy';

export const vsSuperwhisper: VsCopy = {
  meta: {
    title: 'Lintel vs Superwhisper: Side by Side',
    description:
      'Lintel and Superwhisper side by side: defaults, meetings, price and devices. With sources and dates.',
  },
  title: 'Lintel vs Superwhisper',
  answer: 'Lintel works on your Mac by default. Meeting notes are free.',
  caption: 'Each fact about Superwhisper has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no Windows, Linux, phone or Intel Mac version, and no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Superwhisper if',
    them: [
      { text: 'You also work on Windows, Linux or a phone.', rows: ['windows', 'linux', 'phone'] },
      { text: 'You have an Intel Mac.', rows: ['intel'] },
      { text: 'You transcribe existing audio files.', rows: ['files'] },
      { text: 'You want many speech models to choose from.', rows: ['speech-models'] },
      { text: 'You need custom dictation modes.', rows: ['modes'] },
      { text: 'Your company wants single sign-on and central setup.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want transcription on your Mac by default.',
      'You want meeting notes at no extra cost.',
      'You care about open source.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['free', 'models-cloud', 'faq-retention', 'faq-platforms', 'faq-macos'],
};
