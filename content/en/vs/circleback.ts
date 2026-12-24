import type { VsCopy } from '../../copy';

export const vsCircleback: VsCopy = {
  meta: {
    title: 'Lintel vs Circleback: Meeting Notes on Your Mac',
    description:
      'Lintel and Circleback side by side: where notes are made, history, code and devices. With sources and the date checked.',
  },
  title: 'Lintel vs Circleback',
  answer: 'Lintel writes notes on your Mac by default, and its code is open.',
  caption: 'Each fact about Circleback has a numbered source. Checked {date}.',
  strongerLead: 'Lintel does not support Windows, phones or Intel Macs, and has no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Circleback if',
    them: [
      {
        text: 'You work on Windows, a phone or an Intel Mac.',
        rows: ['windows', 'phone', 'intel'],
      },
      { text: 'You want slides shared on screen in your notes.', rows: ['slides'] },
      { text: 'You need automations that send notes to other tools.', rows: ['automations'] },
      { text: 'Your team wants to share meeting notes.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want your call audio to stay on your Mac.',
      'You want a free, open-source app.',
      'You don’t want another account.',
      'You want dictation too.',
      'You want a launcher and clipboard history at hand.',
    ],
  },
  faq: ['faq-retention', 'models-cloud', 'compare-bot', 'faq-platforms', 'faq-macos'],
};
