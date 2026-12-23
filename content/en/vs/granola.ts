import type { VsCopy } from '../../copy';

export const vsGranola: VsCopy = {
  meta: {
    title: 'Lintel vs Granola: Side by Side',
    description:
      'Lintel and Granola side by side: processing, price, devices and Polish. With sources and dates.',
  },
  title: 'Lintel vs Granola',
  answer:
    'Pick Granola for notes on computers and phones, shared with your team. Pick Lintel for notes made on your Mac, without an account.',
  hint: 'Meeting notes and dictation',
  caption: 'Each fact about Granola has a numbered source. Checked {date}.',
  strongerTitle: 'Where Granola is stronger',
  choose: {
    title: 'Which one to choose',
    themTitle: 'Choose Granola if',
    them: [
      'You also work on Windows or a phone.',
      'Your team keeps notes in shared folders.',
      'You want follow-up drafts to confirm.',
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want notes made on your Mac by default.',
      'You don’t want another account.',
      'You want free, open-source software.',
      'You want a launcher and clipboard history too.',
      'Your meetings are in Polish.',
    ],
  },
  faq: ['free', 'compare-bot', 'models-cloud', 'mac'],
};
