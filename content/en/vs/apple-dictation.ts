import type { VsCopy } from '../../copy';

export const vsAppleDictation: VsCopy = {
  meta: {
    title: 'Lintel vs Apple Dictation: Side by Side',
    description:
      'Lintel and Apple Dictation side by side: Polish, processing and meeting notes. With sources and dates.',
  },
  title: 'Lintel vs Apple Dictation',
  answer: 'Lintel gives you dictation and meeting notes in one Mac app.',
  caption: 'Each fact about Apple Dictation has a numbered source. Checked {date}.',
  strongerLead: 'Lintel needs installing and has no iPhone version.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Apple Dictation if',
    them: ['You prefer what is built into macOS.', 'You also dictate on an iPhone.'],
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
