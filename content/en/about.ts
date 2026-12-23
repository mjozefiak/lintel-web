/**
 * The About page (step 3.5). Nothing here says more about who makes Lintel than the license file of the app
 * repository does. The section of the source code has the anchor `#source` (`content/nav.ts`).
 */
export const about = {
  meta: {
    title: 'About the Mac App | Lintel',
    description: 'Who is behind Lintel, its MIT license, the source code and how to get in touch.',
  },
  title: 'About',
  /** The first paragraph. Not `answer`: the feature pages use that name, and they end in questions. */
  lead: 'Meeting notes, follow-ups, dictation and a launcher, in one native Mac app. Lintel is open source under the MIT license.',
  who: {
    title: 'Who is behind Lintel',
    makers: { title: 'Contributors', text: '© 2026 Lintel contributors.' },
    account: {
      title: 'No account',
      text: 'There is nothing to sign up for and nobody to log in to.',
    },
    server: { title: 'No Lintel server', text: 'Lintel has no server for your notes.' },
  },
  source: {
    text: 'Anyone can read the code of the app.',
    link: 'Read the Source on GitHub',
  },
  contact: {
    title: 'Contact',
    issues: { title: 'Open an Issue', hint: 'For questions and problems with the app.' },
    security: { title: 'Report a Vulnerability', hint: 'Privately, not in a public issue.' },
  },
};
