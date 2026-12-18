import type { Messages } from './messages';

export const en = {
  meta: {
    title: 'Lintel: meeting notes that stay on your Mac',
    description:
      'Lintel records your meetings on your Mac, tells the speakers apart and writes notes you can edit, comment on and correct. Plus a fast launcher, clipboard history and dictation. Local first, your call.',
  },
  a11y: {
    skip: 'Skip to content',
    primaryNav: 'Primary',
    footerNav: 'Footer',
    toggleTheme: 'Toggle theme',
  },
  nav: {
    brand: 'Lintel',
    features: 'features',
    privacy: 'privacy',
    install: 'install',
    faq: 'faq',
    star: 'star on github',
    download: 'Download for Mac',
    switchTo: 'PL',
    switchLabel: 'Polski',
  },
  hero: {
    eyebrow: 'meeting notes that stay on your Mac',
    line1: 'Talk.',
    line2: 'Lintel remembers.',
    lead: 'Lintel records your meetings, tells the speakers apart and writes notes you can edit, comment on and correct. By default it runs on models on your Mac, and you choose which ones.',
    cta: 'Download for Mac',
    requirements: 'macOS 26 · Apple silicon',
    demoLabel: 'Lintel Notes window, interactive demo',
    demoHint: 'try: comment a block, then press Revise. Or open another note.',
    demoTitle: 'Orchard weekly sync',
    demoSummary:
      'The team agreed to ship the new onboarding on 12 Nov and to postpone the pricing page.',
  },
  stats: [
    {
      fact: 'meeting-length',
      label: 'longest recording',
      caption: 'Then Lintel stops the recording by itself.',
    },
    {
      fact: 'audio-sources',
      label: 'audio sources',
      caption: 'Your microphone and the system audio.',
    },
    {
      fact: 'retention-days',
      label: 'kept, by default',
      caption: 'You choose how long. Edited notes are never deleted.',
      unit: 'days',
    },
    {
      fact: 'uploads',
      label: 'uploads',
      caption: 'By default. Models run on your Mac, and the choice is yours.',
    },
  ],
  manifesto:
    'Meetings are where decisions get made and then forgotten. Lintel listens on your Mac, writes the notes, lets you correct them, and shows who wrote every line: the recognizer, the model or you.',
  demo: {
    placeholder: 'Interactive demo',
    simulation: 'simulation with fictional data.',
  },
  features: {
    record: {
      number: '01 / 03',
      title: 'Record',
      text: 'Start a recording from the menu bar. Lintel captures your microphone and the system audio, then tells the speakers apart once the meeting is over. In a meeting longer than 90 minutes it does not tell individual people apart. Polish and English, even in one sentence.',
      bullets: [
        'every point links to the moment it was said',
        'the audio is encrypted while it waits and deleted once the transcript is ready, unless you keep recordings',
      ],
      demoLabel: 'Meeting recording demo',
      note: 'simulation with fictional data.',
    },
    correct: {
      number: '02 / 03',
      title: 'Correct',
      text: 'Notes are a document, not a printout. Edit any line, comment on a block and ask the agent to revise only what you commented. It never overwrites a block you wrote, and every version stays in History.',
      bullets: [
        'each block shows who wrote it: AI, you or speech recognition',
        'compare two versions and restore either',
      ],
      compare: 'compare',
      you: 'You',
      ai: 'AI',
      heading: '## Decisions',
      pillBefore: 'AI 14:52',
      pillAfter: 'You 15:02',
      removed: 'Pricing page moves to the next sprint.',
      added: 'Pricing page moves to the next sprint (Marek confirmed).',
      restore: 'Restore the AI version',
      keep: 'Keep mine',
      hint: 'Your version is current.',
    },
    dictate: {
      number: '03 / 03',
      title: 'Dictate',
      text: 'Hold a key, speak, let go, and the text lands where your cursor is. Lintel can also remove the “um”s and fix the sentence when you turn on tidying up. By default, dictations are saved as notes, so they are searchable next to your meetings. You choose how long they are kept, or switch saving off.',
      bullets: ['audio exists only in memory', 'the raw transcript is one shortcut away'],
      doc: 'Messages · Team',
      output: 'Your cleaned text appears here.',
      start: 'Start dictating',
      note: 'simulation. In the app you hold or tap your own shortcut.',
    },
  },
  around: {
    eyebrow: 'and the rest of your Mac',
    title: 'A few keystrokes faster.',
    text: 'Lintel is also the launcher you open with a shortcut: apps, files and clipboard history in one native panel. It is there so the rest of your day takes less effort, too.',
    launcherLabel: 'Launcher panel, interactive demo',
    performance: [
      {
        fact: 'panel-open',
        label: 'panel open',
        caption: '12–16 ms on a cold launch. The budget is 50.',
      },
      {
        fact: 'file-search',
        label: 'file search',
        caption: 'p95 across 1,000,000 names.',
      },
      {
        fact: 'memory',
        label: 'memory',
        caption: 'with an index of 510,000 files.',
      },
    ],
    files: {
      label: 'find files',
      tabFiles: 'files',
      tabPaths: 'paths',
      note: 'Filenames only, from its own index kept fresh by FSEvents. Type ~/ to browse a folder.',
      open: 'Open',
      reveal: 'Reveal in Finder',
    },
    clipboard: {
      label: 'clipboard',
      tag: 'Clipboard',
      all: 'All',
      text: 'Text',
      links: 'Links',
      note: 'Encrypted with SQLCipher. Lintel skips entries that password managers mark as concealed.',
    },
  },
  privacy: {
    eyebrow: 'privacy',
    title: 'Local first. Your call.',
    items: [
      {
        label: 'no account',
        title: 'Download, open, press the shortcut.',
        text: 'There is nothing to sign up for and nobody to log in to.',
      },
      {
        label: 'your models',
        title: 'By default, models run on your Apple silicon.',
        text: 'By default, speech and notes run on models on your Mac, and you choose which ones to download. For notes and for tidying up dictation you can also choose a cloud model. Then text goes to it, never audio.',
      },
      {
        label: 'encrypted',
        title: 'SQLCipher, key in your Keychain.',
        text: 'Clipboard history and meetings are encrypted on disk.',
      },
    ],
    source: 'read the source on github',
    telemetry: 'no telemetry',
  },
  install: {
    eyebrow: 'install',
    title: 'Under a minute.',
    download: 'Download for Mac',
    allReleases: 'all releases',
    steps: [
      {
        title: 'Download',
        text: 'Get the DMG.',
      },
      {
        title: 'Drag to Applications',
        text: 'Open the DMG and drop Lintel into Applications.',
      },
      {
        title: 'Press your shortcut',
        text: 'Pick ⌘Space or ⌃⌥Space on the welcome screen.',
      },
    ],
    gatekeeperLead: 'First launch:',
    gatekeeperText:
      'macOS may say Lintel cannot be opened because the build is signed with a self-signed certificate. Right-click Lintel, choose Open, then Open again. You only do this once.',
    checksum: 'SHA-256',
  },
  faq: {
    eyebrow: 'faq',
    title: 'Questions',
    items: [
      {
        question: 'Is my meeting audio uploaded anywhere?',
        answer:
          'No. Recording, transcription and speaker separation run on your Mac, and so do the notes by default. If you choose a cloud model for the notes, the text of the meeting goes to it (the transcript with speaker names), never the audio.',
      },
      {
        question: 'Can I edit the notes Lintel writes?',
        answer:
          'Yes. Notes are a document. Every block shows whether speech recognition, the model or you wrote it, and every version stays in History, so you can compare and restore.',
      },
      {
        question: 'What does the agent change when I comment?',
        answer:
          'Only the blocks you commented on. It never overwrites a block you edited, and the document is read-only while it writes.',
      },
      {
        question: 'Can I choose the models?',
        answer:
          'Yes. You can choose among the models Lintel downloads to your Mac. For notes and for tidying up dictation you can also choose a cloud model, through your own account. Without your choice Lintel sends no text to it.',
      },
      {
        question: 'Which languages does it understand?',
        answer:
          'English and Polish, including both in one sentence. The interface is available in both too.',
      },
      {
        question: 'Is Lintel free?',
        answer: 'Yes. It is open source under the MIT license, with no account or subscription.',
      },
      {
        question: 'Why Apple silicon and macOS 26 only?',
        answer:
          'The glass panel, the speech models and the on-device LLM are built for them. Supporting older systems would mean building a different app.',
      },
      {
        question: 'Does it replace Spotlight?',
        answer:
          'If you want it to. Lintel has its own index and you can give it ⌘Space. If Spotlight holds that shortcut, Lintel suggests ⌃⌥Space.',
      },
      {
        question: 'Can I write plugins?',
        answer: 'Not yet. Features are built-in plugins today. A plugin catalog is planned.',
      },
    ],
  },
  footer: {
    license: 'license',
    github: 'github',
    releases: 'releases',
    notices: 'third-party notices',
    privacy: 'privacy',
    legal: 'legal',
  },
  legal: {
    title: 'Legal',
    description: 'Publisher, privacy of this website and the license of Lintel.',
    eyebrow: 'legal',
    intro:
      'Draft for review. The publisher details marked in brackets are completed and the text is accepted before this website goes live.',
    sections: [
      {
        heading: 'Publisher',
        text: '[Publisher name: to be completed] · [Registered address: to be completed] · [Contact e-mail: to be completed]',
      },
      {
        heading: 'This website',
        text: 'This website sets no cookies, runs no analytics and loads nothing from other domains. Your theme choice is kept only in your browser (local storage) and is never sent anywhere.',
      },
      {
        heading: 'Server logs',
        text: 'Our host may keep standard server logs (IP address, requested address, time) for security and operation of the service. Hosting provider: [to be completed].',
      },
      {
        heading: 'Downloading the app',
        text: 'The installer is downloaded from GitHub Releases. GitHub then acts under its own terms and privacy policy, which we do not control.',
      },
      {
        heading: 'The app and your data',
        text: 'Lintel runs on your Mac. The recordings, transcripts and notes it creates stay on your Mac, unless you choose a cloud model for notes or for tidying up dictation: then the text goes to it, never the audio. What the app stores, and where, is described in the privacy section of the home page and in the project repository.',
      },
      {
        heading: 'License and warranty',
        text: 'Lintel is open source under the MIT license, which provides the software as is, without warranty. Third-party components keep their own licenses, listed in the notices below.',
      },
      {
        heading: 'Contact',
        text: 'Questions about privacy or this notice: [contact e-mail: to be completed].',
      },
    ],
    notices: 'Third-party notices',
    back: 'Back to Lintel',
  },
  notFound: {
    title: 'Page not found',
    text: 'There is nothing at this address.',
    home: 'Go to the home page',
  },
} satisfies Messages;
