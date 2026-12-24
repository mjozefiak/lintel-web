import type { FeatureCopy } from '../copy';

/**
 * The page texts are the rows of the approved copy table; `demo` holds the hero story of the v7 copy
 * deck (`hero.demo.*`), which home shows too. The quotes of the invite and the ticket card are the
 * lines of the transcript, so every card shows the sentence it came from (U10).
 */
export const meetingActions = {
  meta: {
    title: 'Meeting Follow-ups | Lintel',
    description:
      'Coming soon: an email, a calendar invite, and a ticket after a meeting. See sample cards.',
  },
  title: 'Follow-ups',
  answer: 'The email, the invite and the ticket, as ready cards.',
  steps: [
    { text: 'Press ⌃⌥M, or choose “Record Meeting / Stop Recording” in the menu bar.' },
    { text: 'Press ⌃⌥M again to stop.' },
    { text: 'Check the card, change anything, click.' },
  ],
  details: [
    {
      title: 'What’s on a sample card?',
      text: 'The email card shows the subject and the quote. The invite card shows what the meeting is about. The ticket card names the bugs to fix.',
    },
  ],
  leaves: [
    'Local until you choose otherwise. A cloud model gets the transcript with names, never the audio.',
    'After approval, the card fields go to the connected app. If you send a card to your own address, the meeting’s title and date, the quote and the name of the speaker go there too.',
    /** `{memory}` is the fact `local-follow-up-memory`. */
    'Local follow-ups need {memory} of memory. With less, choose a cloud model or your own server.',
  ],
  faq: ['meeting-notes-encrypted', 'meeting-recording-encrypted', 'mac', 'free'],
  demo: {
    caption:
      'A meeting in Lintel: the transcript fills in, the notes are written, and three follow-ups appear as cards (an email, a calendar invite and a Jira ticket), each waiting for a click.',
    title: 'Harbor sprint planning',
    statusRecording: 'Recording · 30 min',
    statusWriting: 'Writing notes…',
    statusFinding: 'Finding follow-ups…',
    statusReady: 'Ready · 3 follow-ups',
    statusDone: 'Done · 3 approved',
    transcriptLabel: 'Transcript',
    people: 'You, Ola, Piotr, Kasia',
    speakerYou: 'You',
    speakerOla: 'Ola',
    speakerPiotr: 'Piotr',
    line1Time: '10:04',
    line1: 'The Harbor beta still has two open crash reports.',
    line2Time: '10:06',
    line2: 'Then we freeze the release on Friday.',
    line3Time: '10:07',
    line3: 'I’ll fix the two crash reports by Thursday.',
    line4Time: '10:13',
    line4: 'I’ll book the design review for the export.',
    line5Time: '10:15',
    line5: 'I’ll send the freeze notice to support today.',
    actionsLabel: 'Follow-ups',
    countListening: 'Listening',
    countWriting: 'Writing notes',
    countFinding: 'Finding follow-ups',
    countReview: '{n} to review',
    countAll: 'All approved',
    mailTitle: 'Send the freeze notice to support',
    mailWho: 'You:',
    mailQuote: '“I’ll send the freeze notice to support today.”',
    mailApprove: 'Send',
    mailDone: 'Sent',
    calTitle: 'Book the design review for the export',
    calMeta: 'Google Calendar · Piotr, Kasia · Wed 14:00',
    calWho: 'Piotr:',
    calQuote: '“I’ll book the design review for the export.”',
    calApprove: 'Add',
    calDone: 'Added',
    jiraTitle: 'Fix the two crash reports',
    jiraMeta: 'Jira · HARBOR · Ola · due Thursday',
    jiraWho: 'Ola:',
    jiraQuote: '“I’ll fix the two crash reports by Thursday.”',
    jiraApprove: 'Create',
    jiraDone: 'Created',
    chipMail: 'Email',
    chipCal: 'Invite',
    chipJira: 'Ticket',
    trust: 'Nothing is sent, booked or created until you click.',
    hint: 'Try it: approve a card.',
    hintSkipped: 'Final state. Press Replay to watch again.',
    hintLeft: 'Approved. {n} left.',
    hintDone: 'All three approved. Replay to watch it again.',
    undo: 'Undo in the demo',
    skip: 'Skip',
    replay: 'Replay',
  },
} as const satisfies FeatureCopy;
