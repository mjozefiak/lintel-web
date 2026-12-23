import type { CompareCopy } from '../../copy';

/** What every one-to-one comparison says. Lintel is the same on each of them, so its cells are here. */
export const compare: CompareCopy = {
  table: {
    title: 'Side by side',
    topic: 'Topic',
    source: 'Source',
    rows: {
      processing: {
        label: 'Processing',
        lintel: 'On your Mac by default. You can choose a cloud model.',
      },
      storage: { label: 'Where notes are kept', lintel: 'On your Mac, encrypted.' },
      audio: {
        label: 'Meeting audio',
        lintel: 'Encrypted. Deleted after transcription by default.',
      },
      bot: { label: 'Bot in the call', lintel: 'No bot joins the call.' },
      dictation: { label: 'Dictation', lintel: 'Speech is recognized on your Mac.' },
      platforms: {
        label: 'Devices',
        lintel: 'Mac with Apple silicon, macOS 26 or later. No Windows or phone app.',
      },
      actions: {
        label: 'Follow-ups',
        lintel: 'Prepares an email, an invite and a ticket. You approve.',
      },
      price: { label: 'Price', lintel: 'Free.' },
      licence: { label: 'License', lintel: 'MIT, open source.' },
      polish: { label: 'Polish language', lintel: 'Recognizes Polish in meetings.' },
      account: { label: 'Account', lintel: 'No account needed.' },
    },
  },
  why: {
    title: 'Why Lintel',
    items: [
      { title: 'On your Mac', text: 'By default, transcripts and notes are made on your Mac.' },
      { title: 'No account', text: 'You use Lintel without signing up or logging in.' },
      { title: 'No bot', text: 'Lintel records on your Mac, with no bot in the call.' },
      { title: 'Free', text: 'Lintel costs nothing, and there is no subscription.' },
      { title: 'Open source', text: 'Anyone can read and change the MIT-licensed code.' },
      { title: 'Polish too', text: 'It recognizes Polish in meetings, on your Mac.' },
    ],
  },
  sources: { title: 'Sources', checked: 'checked' },
  related: 'Other comparisons',
  all: 'All comparisons',
};
