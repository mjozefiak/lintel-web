import type { VsCopy } from '../../copy';

export const vsAquaVoice: VsCopy = {
  meta: {
    title: 'Lintel vs Aqua Voice: Side by Side',
    description:
      'Lintel and Aqua Voice side by side: where data goes, account, price and devices. With sources and dates.',
  },
  title: 'Lintel vs Aqua Voice',
  answer: 'With Lintel, recordings and notes stay on your Mac by default.',
  caption: 'Each fact about Aqua Voice has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no Windows, phone or Intel Mac version, and no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Aqua Voice if',
    them: [
      { text: 'You also work on Windows or a phone.', rows: ['windows', 'phone'] },
      { text: 'You have an Intel Mac.', rows: ['intel'] },
      { text: 'You transcribe existing audio files.', rows: ['files'] },
      { text: 'Your team wants shared dictionaries.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want transcription on your Mac, not on a server.',
      'You don’t want to create an account.',
      'You want free meeting notes.',
      'You care about open source.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['compare-notes-where', 'download-account', 'compare-bot', 'mac', 'faq-macos'],
};
