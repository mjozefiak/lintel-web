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
  strongerLead: 'Lintel does not support Windows, phones or Intel Macs.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Superwhisper if',
    them: [
      'You also work on Windows or a phone.',
      'You want many speech models to choose from.',
      'You need custom dictation modes.',
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want transcription on your Mac by default.',
      'You want meeting notes at no extra cost.',
      'You care about open source.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['free', 'models-cloud', 'faq-retention', 'faq-platforms'],
};
