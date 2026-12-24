import type { VsCopy } from '../../copy';

export const vsWisprFlow: VsCopy = {
  meta: {
    title: 'Lintel vs Wispr Flow: Side by Side',
    description:
      'Lintel and Wispr Flow side by side: processing, account, price and devices. With sources and dates.',
  },
  title: 'Lintel vs Wispr Flow',
  answer: 'Lintel turns speech into text on your Mac, not in the cloud.',
  caption: 'Each fact about Wispr Flow has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no Windows, Linux, phone or Intel Mac version, and no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Wispr Flow if',
    them: [
      {
        text: 'You work on Windows, Linux, a phone or an Intel Mac.',
        rows: ['windows', 'linux', 'phone', 'intel'],
      },
      { text: 'You need over 100 dictation languages.', rows: ['dictation-languages'] },
      { text: 'Your team wants a shared dictionary.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want dictation audio to stay on your Mac.',
      'You don’t want to create an account.',
      'You want free, open-source software.',
      'You want meeting notes made on your Mac by default.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'models-cloud', 'mac', 'faq-macos'],
};
