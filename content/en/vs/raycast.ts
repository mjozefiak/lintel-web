import type { VsCopy } from '../../copy';

export const vsRaycast: VsCopy = {
  meta: {
    title: 'Lintel vs Raycast: Side by Side',
    description:
      'Lintel and Raycast side by side: meetings, dictation, launcher and price. With sources and dates.',
  },
  title: 'Lintel vs Raycast',
  answer: 'Lintel records meetings and turns them into notes. It has a launcher too.',
  caption: 'Each fact about Raycast has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no extensions, no team features and no Windows or iPhone version.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Raycast if',
    them: [
      { text: 'You need launcher extensions.', rows: ['extensions'] },
      { text: 'You want snippets.', rows: ['snippets'] },
      { text: 'You also work on Windows or an iPhone.', rows: ['windows', 'phone'] },
      { text: 'Your team wants shared commands.', rows: ['teamwork'] },
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want meeting notes without a second app.',
      'You want to dictate without sending audio to the cloud.',
      'You want free dictation.',
      'You care about open source.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'clipboard-history-encrypted', 'mac', 'faq-macos'],
};
