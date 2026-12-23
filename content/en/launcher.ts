import type { FeatureCopy } from '../copy';

export const launcher = {
  meta: {
    title: 'Launcher and File Search | Lintel',
    description: 'Find files by name in Lintel’s own index. Type ~/ to browse a folder.',
  },
  title: 'Launcher',
  answer: 'Find files by name. Lintel keeps its own file index.',
  steps: [
    { text: 'Turn on the Files add-on in Settings.' },
    { text: 'Open the panel with your shortcut and type a filename.' },
    { text: 'Type ~/ to browse a folder.' },
  ],
  details: [
    {
      title: 'Files',
      text: 'Filenames only, from its own index kept fresh by FSEvents.',
    },
    { title: 'Clipboard', text: 'Encrypted. Skips passwords hidden by a password manager.' },
    { text: 'Apps, files and the clipboard are add-ons. Turn them on in Settings.' },
    { text: 'Allow Full Disk Access to search Documents, Downloads and Desktop too.' },
  ],
  leaves: [
    'The file index and clipboard history stay on this Mac.',
    'Saved clipboard history is encrypted on disk.',
  ],
  faq: [
    'launcher-file-contents',
    'launcher-browse-folder',
    'launcher-files-add-on',
    'clipboard-history-encrypted',
  ],
  demo: {
    caption: 'File search example',
    query: 'harbor',
    groupFiles: 'Files',
    row1Name: 'harbor-release-notes.md',
    row1Path: '~/Documents/Harbor',
    row2Name: 'Harbor crash reports.pdf',
    row2Path: '~/Downloads',
    keyOpen: '↩',
    open: 'Open',
    keyNext: '↓',
    next: 'Next',
    skip: 'Skip',
    replay: 'Replay',
    facts: {
      title: 'Benchmarks on one Mac',
      open: 'panel opening on cold launch',
      search: 'search across one million synthetic filenames (p95)',
      memory: 'memory with 510,000 files indexed',
      measured: 'Measured {date}',
    },
  },
} as const satisfies FeatureCopy;
