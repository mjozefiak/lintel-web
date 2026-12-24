import type { VsCopy } from '../../copy';

export const vsAppleDictation: VsCopy = {
  meta: {
    title: 'Lintel vs Apple Dictation: Side by Side',
    description:
      'Lintel and Apple Dictation side by side: Polish, processing and open source. With sources and dates.',
  },
  title: 'Lintel vs Apple Dictation',
  answer: 'Lintel turns Polish speech into text on your Mac.',
  caption: 'Each fact about Apple Dictation has a numbered source. Checked {date}.',
  strongerLead: 'Lintel needs installing and has no iPhone version.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Apple Dictation if',
    them: [
      { text: 'You prefer what is built into macOS, at no cost.', rows: ['built-in', 'free'] },
      { text: 'You also dictate on an iPhone.', rows: ['phone'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You dictate in Polish and want audio kept on your Mac.',
      'You want meeting notes too.',
      'You care about open source.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['compare-polish-dictation', 'free', 'dictations-encrypted', 'faq-macos'],
};
