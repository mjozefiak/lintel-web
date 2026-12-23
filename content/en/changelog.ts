/**
 * The Changelog page (step 3.3). The release notes are not copy: they are the app's `CHANGELOG.md`, read by
 * `lib/changelog.ts`, and are shown as they are.
 */
export const changelog = {
  meta: {
    title: 'Lintel changelog',
    description: 'What shipped in each version of Lintel for Mac.',
  },
  /** The name of the page in the breadcrumbs: its label in `content/pages.ts`. */
  name: 'Changelog',
  title: 'Changelog',
  lead: 'What shipped in each version.',
  /** Shown when the build has no release notes. */
  empty: 'Release notes appear here after the next release.',
  releases: 'All releases',
  faq: [] as string[],
};

export type ChangelogCopy = typeof changelog;
