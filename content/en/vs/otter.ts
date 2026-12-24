import type { VsCopy } from '../../copy';

export const vsOtter: VsCopy = {
  meta: {
    title: 'Lintel vs Otter: Meeting Notes on Your Mac',
    description:
      'Lintel and Otter side by side: where your meetings go, price and devices. With sources and the date checked.',
  },
  title: 'Lintel vs Otter',
  answer: 'Lintel is free and needs no account. Notes are made on your Mac by default.',
  caption: 'Each fact about Otter has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no Windows or phone version, and no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Otter if',
    them: [
      { text: 'You also work on Windows or a phone.', rows: ['windows', 'phone'] },
      { text: 'Your team shares notes in common channels.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want meeting audio kept out of the cloud.',
      'You want a free app with no subscription.',
      'You don’t want to create an account.',
      'You want to be able to read the code.',
      'You want dictation and a launcher too.',
    ],
  },
  faq: ['free', 'faq-retention', 'models-cloud', 'mac', 'faq-macos'],
};
