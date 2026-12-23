import type { HubCopy } from '../../copy';

export const vsHub: HubCopy = {
  meta: {
    title: 'Compare Lintel',
    description:
      'Lintel side by side with other apps, with the source and check date of each fact.',
  },
  title: 'Compare Lintel',
  answer: 'Side by side with the apps people ask about, with the date each fact was checked.',
  method: {
    title: 'How we check the facts',
    points: [
      'Facts about other apps come from their official pages.',
      'Each fact shows its source and the day we read it.',
      'After 90 days, an automatic check asks us to reread it.',
      'What we cannot confirm is not in the table.',
    ],
  },
  lists: { vs: 'One to one', alternatives: 'Alternatives', best: 'Best for Mac' },
  faq: ['free', 'compare-bot', 'models-cloud', 'mac'],
};
