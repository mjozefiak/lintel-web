/**
 * Every number the page shows. A fact without a source or a measurement date fails the unit test
 * and the launch audit: a number that nobody can trace is not allowed on the page.
 */
export type Fact = {
  id: string;
  value: string;
  /** Latin unit shown after the value; a translated unit (such as "days") comes from the message catalog. */
  unit?: string;
  /** Where the number comes from: a document path in this repo or the app repo, with the section. */
  source: string;
  /** ISO date the figure was measured or last confirmed. */
  measuredOn: string;
  /** What the measurement was taken on, so nobody reads a lab number as a promise. */
  note?: string;
};

export const facts = [
  {
    id: 'meeting-length',
    value: '3',
    unit: 'h',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, assumptions (a meeting up to 3 hours)',
    measuredOn: '2026-11-03',
    note: 'Design assumption of the spec, not a measured limit.',
  },
  {
    id: 'audio-sources',
    value: '2',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, Q2 (microphone and system audio)',
    measuredOn: '2026-11-03',
  },
  {
    id: 'retention-days',
    value: '90',
    source: 'app repo .ai/specs/2026-11-03-meeting-notes.md, Q12 (default retention 90 days)',
    measuredOn: '2026-11-03',
  },
  {
    id: 'uploads',
    value: '0',
    source: 'docs/specs/2026-11-06-landing-page.md, decision D4 (local models only in v1)',
    measuredOn: '2026-11-06',
    note: 'Holds by default; connecting other models is planned and will be opt-in.',
  },
  {
    id: 'panel-open',
    value: '16',
    unit: 'ms',
    source:
      'app repo docs/perf.md, "Panel open after the shortcut" (12.1 to 16.5 ms, 5 cold launches)',
    measuredOn: '2026-11-02',
    note: 'One developer Mac, release build; budget 50 ms.',
  },
  {
    id: 'file-search',
    value: '7',
    unit: 'ms',
    source: 'app repo docs/perf.md, "File query, p95, 1 million entries" (p95 7.1 ms)',
    measuredOn: '2026-11-02',
    note: 'Synthetic names, one developer Mac.',
  },
  {
    id: 'memory',
    value: '36',
    unit: 'MB',
    source: 'app repo docs/perf.md, "Memory at rest with an index of ~500 k files" (36 to 39 MB)',
    measuredOn: '2026-11-02',
    note: '510,000 index entries, MallocLargeCache=0.',
  },
] as const satisfies readonly Fact[];

export type FactId = (typeof facts)[number]['id'];

export function getFact(id: string): Fact {
  const fact = facts.find((f) => f.id === id);
  if (!fact) throw new Error(`Unknown fact: ${id}`);
  return fact;
}
