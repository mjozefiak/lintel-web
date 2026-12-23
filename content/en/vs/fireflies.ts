import type { VsCopy } from '../../copy';

export const vsFireflies: VsCopy = {
  meta: {
    title: 'Lintel vs Fireflies: Meetings and Dictation',
    description:
      'Lintel and Fireflies side by side: notes, dictation, where your data goes and what it costs. With sources and dates.',
  },
  title: 'Lintel vs Fireflies',
  answer: 'With Lintel, meetings stay on your Mac by default. Dictation is local too.',
  caption: 'Each fact about Fireflies has a numbered source. Checked {date}.',
  strongerLead: 'Lintel has no Windows or phone version, and no team features.',
  choose: {
    title: 'Which app to choose',
    themTitle: 'Choose Fireflies if',
    them: [
      'You also work on Windows or a phone.',
      'You want meeting notes sent to your CRM.',
      'Your team needs shared meeting channels.',
    ],
    usTitle: 'Choose Lintel if',
    us: [
      'You want notes made on your Mac by default.',
      'You want dictation audio to stay on your Mac.',
      'You don’t want an account or a subscription.',
      'You want an open-source app.',
      'You want a launcher and clipboard history too.',
    ],
  },
  faq: ['compare-dictation-cloud', 'free', 'compare-bot', 'mac'],
};
