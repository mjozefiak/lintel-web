import type { Summary, Titled } from '../copy';

/**
 * The home page (step 2.7, `templates/home.tsx`). The demos bring their own texts from the page modules
 * (D6), and the launcher section also takes its first sentence from there. Section labels are the page
 * labels of `content/pages.ts`.
 */
type Section = { title: string; text: string; link: string };
export type HowChip =
  | 'audio'
  | 'languages'
  | 'speakers'
  | 'encrypted'
  | 'mail'
  | 'invite'
  | 'ticket'
  | 'approve'
  | 'dismiss';

/** The comparisons that home links to (copy deck, section 15). */
export type HomeComparison = 'vs-granola' | 'vs-wispr-flow' | 'vs-raycast';

export type HomeCopy = {
  /** Shorter than the description of the old home, which is over 160 characters. */
  meta: Summary;
  /** The H1. */
  title: string;
  lead: string;
  howLink: string;
  how: {
    title: string;
    steps: readonly Titled[];
    /** The short facts under the steps; the last two stand beside pictures of keys. */
    chips: Record<HowChip, string>;
    /** The words of the small Lintel pill beside the steps, a picture and not a control. */
    pill: Record<'recording' | 'working' | 'ready' | 'open' | 'caption', string>;
  };
  dictation: Section;
  notes: Section;
  models: Section;
  /** The title and the link of the section with the demo of the Integrations page. */
  integrations: { title: string; link: string };
  privacy: { title: string; items: readonly Titled[]; consent: string };
  launcher: { title: string; link: string };
  questions: { eyebrow: string; title: string };
  /** The links to three comparisons, each with what it compares, above the link to all of them. */
  compare: { title: string; lead: string; rows: Record<HomeComparison, string> };
  /** `titleOther` closes the pages that are not about meetings, or about what no release does in one yet. */
  download: { title: string; titleOther: string; text: string };
  /** Ids of the eight answers in `answers.ts`, in the order of the page. */
  faq: readonly string[];
};

export const home: HomeCopy = {
  meta: {
    title: 'Lintel: Meeting notes. Local first.',
    description:
      'Lintel records your meetings on your Mac, tells speakers apart and writes notes. Local first, your call.',
  },
  title: 'The meeting ends. The follow-ups are ready.',
  lead: 'Lintel records, tells speakers apart and writes notes. By default, everything stays on your Mac.',
  howLink: 'See How It Works',
  how: {
    title: 'From the call to the click, in four steps',
    steps: [
      {
        title: 'It listens on your Mac',
        text: 'Start it yourself, or turn on suggestions. No bot joins the call.',
      },
      {
        title: 'It writes the notes',
        text: 'Topics, decisions and next steps, with speakers labelled. On this Mac by default, or with the model you choose.',
      },
      {
        title: 'It prepares the follow-ups',
        text: 'The email, the invite and the ticket, as ready cards. Doing this locally needs {memory} of memory.',
      },
      {
        title: 'You approve',
        text: 'Check the card, change anything, click. Nothing is sent, booked or created until you do.',
      },
    ],
    chips: {
      audio: 'Microphone and call audio',
      languages: 'Polish and English',
      speakers: 'Speaker labels',
      encrypted: 'Saved on this Mac, encrypted',
      mail: 'Email',
      invite: 'Invite',
      ticket: 'Ticket',
      approve: 'Approve',
      dismiss: 'Dismiss',
    },
    pill: {
      recording: 'Recording',
      /** The word of the released pill after a meeting. */
      working: 'Processing…',
      ready: 'Ready · 3 follow-ups',
      open: 'Open',
      caption: 'The Lintel pill, at the top of your screen',
    },
  },
  dictation: {
    title: 'Hold a key, speak, let go.',
    text: 'The text lands where your cursor is. Turn on tidying up and the “um”s disappear.',
    link: 'See Dictation',
  },
  notes: {
    title: 'See who said what.',
    text: 'Polish and English. The transcript is one tab away.',
    link: 'See Meeting notes',
  },
  models: {
    title: 'Local until you choose otherwise.',
    text: 'Prefer a cloud model? It gets the text, never the audio.',
    link: 'See Models',
  },
  integrations: {
    title: 'Follow-ups land where you work',
    link: 'See integrations',
  },
  privacy: {
    title: 'Local first. Your call.',
    items: [
      { title: 'Recording', text: 'Encrypted. Deleted after transcription by default.' },
      { title: 'Notes', text: 'Encrypted on disk.' },
      { title: 'No account', text: 'There is nothing to sign up for and nowhere to log in.' },
      { title: 'No bot', text: 'No bot joins the call.' },
      { title: 'Follow-ups', text: 'Each one waits for your click.' },
    ],
    consent: 'When you record a meeting, tell the other people. Lintel reminds you.',
  },
  launcher: { title: 'A few keys and you have the file.', link: 'See Launcher' },
  questions: { eyebrow: 'FAQ', title: 'Questions' },
  compare: {
    title: 'Compare Lintel',
    lead: 'Side by side with other apps, with the date each fact was checked.',
    rows: {
      'vs-granola': 'Meeting notes and follow-ups',
      'vs-wispr-flow': 'Dictation',
      'vs-raycast': 'Launcher',
    },
  },
  download: {
    title: 'Try it in your next meeting',
    titleOther: 'Try it on your Mac',
    text: 'No account, no sign-up.',
  },
  faq: [
    'free',
    'mac',
    'home-bot',
    'models-cloud',
    'models-choose',
    'home-actions',
    'home-languages',
    'home-motion',
  ],
};
