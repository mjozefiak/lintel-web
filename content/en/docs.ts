/**
 * The Docs page (step 3.6). It describes the released app only (tag `v0.1.0-beta.2`): settings, buttons
 * and menu items are written as the app's `Localizable.xcstrings` has them. The keys of `sections` are the
 * anchors of the page, the same in both languages.
 */
export const docs = {
  meta: {
    title: 'Lintel Docs: Install and First Steps',
    description:
      'Install Lintel and allow what it needs. Meetings, dictation, models, shortcuts and your data.',
  },
  title: 'Docs',
  lead: 'How to install Lintel, use it and fix problems. Setting names match the app.',
  toc: 'On this page',
  sections: {
    install: {
      title: 'Install and first start',
      intro: 'Lintel needs macOS 26 and a Mac with Apple silicon.',
      steps: [
        { text: 'Download Lintel.dmg and open it.' },
        { text: 'Drag Lintel onto the Applications folder.' },
        { text: 'Open Lintel from Applications.' },
        { text: 'Follow the welcome screen. Every step can be skipped.' },
      ],
      notes: [
        { text: 'Lintel’s icon appears in the menu bar.' },
        {
          text: 'To see the welcome screen again, open Settings → Advanced and click “Show Again”.',
        },
      ],
    },
    permissions: {
      title: 'Permissions',
      intro: 'Allow a permission when Lintel asks for it. Settings → Permissions lists them.',
      rows: [
        { name: 'Microphone', text: 'For dictation and meeting recording.' },
        { name: 'System audio recording', text: 'For the other side of a call.' },
        {
          name: 'Accessibility',
          text: 'For pasting into your app. Without it, Lintel only copies.',
        },
        { name: 'Full Disk Access', text: 'For searching Desktop, Documents and Downloads.' },
        { name: 'Clipboard Access', text: 'For clipboard history.' },
      ],
    },
    record: {
      title: 'Record a meeting',
      steps: [
        { text: 'Tell the others that you are recording. Lintel reminds you.' },
        { text: 'Press ⌃⌥M, or choose “Record Meeting / Stop Recording” in the menu bar.' },
        { text: 'Press ⌃⌥M again to stop.' },
        { text: 'Choose “Meeting Library” in the menu bar to read the notes.' },
      ],
      notes: [
        {
          text: 'Notes are written after each meeting, once the notes model is downloaded. The switch is in Settings → Meetings.',
        },
        { text: 'A recording stops by itself after 3 hours.' },
      ],
    },
    dictate: {
      title: 'Dictate',
      steps: [
        { text: 'Put the cursor where the text should go.' },
        { text: 'Hold ⌥\u00a0Space, speak and release. Or press once to start and again to stop.' },
        { text: 'The text is pasted where the cursor is.' },
      ],
      notes: [
        { text: 'To remove “um”, set “Tidy up my text” to Light in Settings → Dictation.' },
        {
          text: 'For the text as heard, choose “Paste raw version of the last dictation” in the menu bar.',
        },
        { text: 'Dictation needs a speech model. Download it in Settings → Models.' },
      ],
    },
    models: {
      title: 'Set up a model',
      steps: [
        { text: 'Open Settings → Models.' },
        { text: 'Click “Download” next to the model you need.' },
        { text: 'In Settings → Meetings, pick who writes under “Notes are written by”.' },
      ],
      notes: [
        { text: 'A broken download continues where it stopped.' },
        {
          text: 'With “Local”, notes are written on this Mac. A cloud model gets the transcript with names, never the audio.',
        },
      ],
    },
    shortcuts: {
      title: 'Shortcuts',
      intro: 'Change each shortcut in Settings.',
      rows: [
        {
          name: 'Open the launcher',
          keys: '⌘\u00a0Space',
          text: 'First turn on Apps or Files in Settings → Features. If Spotlight uses it: ⌃⌥\u00a0Space.',
        },
        { name: 'Dictate', keys: '⌥\u00a0Space', text: 'If it is taken: ⌃⌥D.' },
        { name: 'Record a meeting', keys: '⌃⌥M', text: 'The same keys stop it.' },
        {
          name: 'Clipboard history',
          keys: '⌘⇧V',
          text: 'First turn it on in Settings → Features.',
        },
      ],
    },
    data: {
      title: 'Where your data is',
      intro:
        'Lintel keeps its data in ~/Library/Application Support/Lintel. Recordings, notes and dictations are encrypted.',
      rows: [
        {
          name: 'Meeting audio',
          text: 'Deleted after transcription by default. With “Keep recordings” on, kept for 30 days.',
        },
        {
          name: 'Interrupted meetings',
          text: 'Their audio stays for 7 days. If a crash leaves a recording without its meeting, it stays for at least 30 days.',
        },
        {
          name: 'Meetings',
          text: 'Deleted after 90 days by default. Change it in “Keep meetings for”.',
        },
        { name: 'Dictation history', text: 'By default 30 days, at most 500 entries.' },
        { name: 'Clipboard history', text: 'By default 30 days, at most 1000 entries.' },
      ],
      notes: [
        {
          text: 'To delete all meetings, use “Clear Library…” in Settings → Meetings.',
        },
        { text: '“Clear History…” is in the settings of Dictation and Clipboard.' },
        { text: '“Erase Data…” is in Settings → Features → Advanced.' },
        { text: 'Copies you edited in Notes stay, unless you tick “Also delete kept copies”.' },
        {
          text: 'Time limits apply only while the feature is on. Clear dictation history before you turn it off: old entries won’t go away by themselves.',
        },
      ],
    },
    updates: {
      title: 'Updates',
      steps: [
        { text: 'Lintel asks once whether to check for updates.' },
        { text: 'Settings → General → Updates has automatic checks and “Check Now”.' },
        { text: 'Or choose “Check for Updates…” in the menu bar.' },
      ],
    },
    troubleshooting: {
      title: 'If something does not work',
      rows: [
        {
          name: 'Dictated text is copied, not pasted',
          text: 'Allow Accessibility in Settings → Permissions.',
        },
        {
          name: 'The other side of a call is missing',
          text: 'Allow system audio recording. Then use “Test System Audio” in Settings → Meetings → Advanced.',
        },
        {
          name: 'File search misses files',
          text: 'Turn on Files in Settings → Features. Allow Full Disk Access.',
        },
        {
          name: 'A shortcut does nothing',
          text: 'Check that its feature is on in Settings → Features. Then set another shortcut.',
        },
      ],
      notes: [
        {
          text: 'Still stuck? Open an issue in the project’s repository. Add your macOS version, Mac model and Lintel version.',
        },
        { text: 'Do not paste clipboard text, transcripts or notes.' },
      ],
      report: 'Report a Problem',
    },
  },
};
