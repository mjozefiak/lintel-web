import type { VsCopy } from '../../copy';

export const vsMacWhisper: VsCopy = {
  meta: {
    title: 'Lintel vs MacWhisper: Side by Side',
    description:
      'Lintel and MacWhisper side by side: meetings, dictation, price and devices. With sources and dates.',
  },
  title: 'Lintel vs MacWhisper',
  answer: 'Lintel is meeting notes, dictation and a launcher in one free app.',
  caption: 'Each fact about MacWhisper has a numbered source. Checked {date}.',
  strongerLead: 'Lintel does not transcribe audio files, run on an iPhone or run on Intel Macs.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose MacWhisper if',
    them: [
      { text: 'You transcribe existing audio files.', rows: ['files'] },
      { text: 'You have an Intel Mac.', rows: ['intel'] },
      { text: 'You need an iPhone version too.', rows: ['phone'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want meeting notes at no extra cost.',
      'You want meetings, dictation and a launcher in one place.',
      'You want clipboard history.',
      'You care about open source.',
    ],
  },
  faq: ['free', 'models-cloud', 'clipboard-history-encrypted', 'mac', 'faq-macos'],
};
