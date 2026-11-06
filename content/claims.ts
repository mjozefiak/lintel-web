/**
 * Every sentence that promises product behavior is registered here with its source and status.
 * `key` is a dot path into `Messages`. Rules (checked by tests):
 *   - the key must exist in both locales;
 *   - a `planned` or `assumption` claim may only live in the FAQ or the privacy section;
 *   - `unreleased` (built, not in a shipped release yet) may live anywhere on a preview, but it blocks
 *     the launch: the Phase 3.1 audit (`launchBlockers`) must return an empty list.
 */
export type ClaimStatus = 'shipped' | 'unreleased' | 'planned' | 'assumption';

export type Claim = {
  id: string;
  key: string;
  source: string;
  status: ClaimStatus;
  note?: string;
  /** For a list key (`faq.items`): the indexes the claim covers; omitted means the whole value. */
  items?: readonly number[];
};

export const claims: readonly Claim[] = [
  {
    id: 'hero-notes',
    key: 'hero.lead',
    source: 'PR #56 (Notes workspace), .ai/specs/2026-11-04-notes-workspace.md',
    status: 'unreleased',
    note: 'Notes are hidden until the last PR #56 commits ship. The demo windows (content/demos.ts) name no models (owner decision 2026-11-06); a test forbids model names until a claim covers them.',
  },
  {
    id: 'manifesto',
    key: 'manifesto',
    source: 'PR #56, .ai/specs/2026-11-04-notes-workspace.md (authorship: STT, AI, human)',
    status: 'unreleased',
  },
  {
    id: 'record',
    key: 'features.record.text',
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, steps 1.4 and 1.10 (Meetings not registered yet)',
    status: 'unreleased',
  },
  {
    id: 'record-audio-deleted',
    key: 'features.record.bullets',
    source:
      'app repo .ai/specs/2026-11-03-meeting-notes.md, Q7 (temporary audio deleted after processing)',
    status: 'unreleased',
  },
  {
    id: 'correct',
    key: 'features.correct.text',
    source:
      'PR #56, spec decisions N4, N5, N10 (agent revises commented blocks only, never overwrites yours)',
    status: 'unreleased',
  },
  {
    id: 'dictate',
    key: 'features.dictate.text',
    source: 'app repo AGENTS.md, DictationPlugin phases 1 to 4 (shipped)',
    status: 'shipped',
  },
  {
    id: 'files',
    key: 'around.files.note',
    source: 'app repo AGENTS.md, FilesPlugin (own index, FSEvents)',
    status: 'shipped',
  },
  {
    id: 'clipboard',
    key: 'around.clipboard.note',
    source: 'app repo AGENTS.md, ClipboardPlugin (SQLCipher, concealed types skipped)',
    status: 'shipped',
  },
  {
    id: 'local-first',
    key: 'privacy.items',
    source: 'docs/specs/2026-11-06-landing-page.md, decision D4',
    status: 'shipped',
    note: 'Rewrite the same day other models (including cloud) become connectable.',
  },
  {
    id: 'other-models',
    key: 'faq.items',
    items: [3, 8],
    source:
      'docs/specs/2026-11-06-landing-page.md, decision D4 (other models planned, opt-in; plugin catalog planned)',
    status: 'planned',
  },
  {
    id: 'no-telemetry',
    key: 'privacy.telemetry',
    source: 'Owner confirmation pending (Phase 3.1 launch gate)',
    status: 'assumption',
  },
  {
    id: 'legal-placeholder',
    key: 'legal.sections',
    source:
      'docs/specs/2026-11-06-landing-page.md, step 1.9 (placeholder; real text is a Phase 3.1 gate item)',
    status: 'unreleased',
    note: 'EN/PL draft is in place (2026-11-06). Publisher name, address, contact and hosting provider are bracketed fields; the owner completes and accepts the text, then this claim becomes shipped.',
  },
  {
    id: 'gatekeeper',
    key: 'install.gatekeeperText',
    source: 'app repo docs/signing.md (self-signed, not notarized)',
    status: 'shipped',
    note: 'Remove when NOTARIZED is set.',
  },
];

export function launchBlockers(list: readonly Claim[] = claims): Claim[] {
  return list.filter((c) => c.status !== 'shipped');
}

/**
 * Structured data publishes content to search engines, so it may only carry what is promised today:
 * a list entry covered by a `planned` or `assumption` claim stays on the page (FAQ, privacy) but is
 * left out of JSON-LD. `unreleased` content is fine on a preview and is cleared by `launchBlockers`.
 */
export function allowedInStructuredData(
  key: string,
  index: number,
  list: readonly Claim[] = claims,
): boolean {
  return !list.some(
    (c) =>
      c.key === key &&
      (c.status === 'planned' || c.status === 'assumption') &&
      (c.items === undefined || c.items.includes(index)),
  );
}
