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
      platforms: { label: 'Devices', lintel: 'Mac with Apple silicon, macOS 26 or later.' },
      price: { label: 'Price', lintel: 'Free.' },
      licence: { label: 'License', lintel: 'MIT, open source.' },
      polish: { label: 'Polish language', lintel: 'Recognizes Polish in meetings.' },
      account: { label: 'Account', lintel: 'No account needed.' },
    },
  },
  sources: { title: 'Sources', checked: 'checked' },
  related: 'Other comparisons',
  all: 'All comparisons',
};
