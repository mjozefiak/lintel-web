import type { VsCopy } from '../../copy';

export const vsGranola: VsCopy = {
  meta: {
    title: 'Lintel vs Granola: Side by Side',
    description:
      'Lintel and Granola side by side: processing, price, devices and Polish. With sources and dates.',
  },
  title: 'Lintel vs Granola',
  answer:
    'Lintel creates meeting notes on your Mac by default. Free, open source, without an account.',
  caption: 'Each fact about Granola has a numbered source. Checked {date}.',
  strongerTitle: 'Where Granola is stronger',
  strongerLead: 'Lintel has no Windows or phone version.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Granola if',
    them: ['You also work on Windows or a phone.', 'Your team keeps notes in shared folders.'],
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
