// The apps the comparison pages are about: their ids and names, and when a fact about them is due for a new
// reading. What the pages say about them is in `content/compare-matrix.ts`. No imports and erasable types
// only, so the freshness check (`scripts/launch-gate.mjs --freshness`) reads this file with plain Node.

export type CompetitorId =
  | 'granola'
  | 'otter'
  | 'fireflies'
  | 'circleback'
  | 'wispr-flow'
  | 'superwhisper'
  | 'macwhisper'
  | 'aqua-voice'
  | 'apple-dictation'
  | 'raycast';

/** A fact is due for a new reading after this many days (spec, Data Model). */
export const reviewAfterDays = 90;

/**
 * How a competitor's name stands in copy, for the guards that ban other names. The first is the name as
 * the maker writes it; the others are its Polish cases.
 */
export const competitorForms: Partial<Record<CompetitorId, readonly string[]>> = {
  granola: ['Granola', 'Granoli', 'Granolę', 'Granolą'],
  otter: ['Otter', 'Ottera', 'Otterowi', 'Otterem', 'Otterze'],
  fireflies: ['Fireflies'],
  circleback: ['Circleback', 'Circlebacka', 'Circlebackowi', 'Circlebackiem', 'Circlebacku'],
  'wispr-flow': ['Wispr Flow'],
  superwhisper: [
    'Superwhisper',
    'Superwhispera',
    'Superwhisperowi',
    'Superwhisperem',
    'Superwhisperze',
  ],
  macwhisper: ['MacWhisper', 'MacWhispera', 'MacWhisperowi', 'MacWhisperem', 'MacWhisperze'],
  'aqua-voice': ['Aqua Voice'],
  'apple-dictation': ['Apple Dictation'],
  raycast: ['Raycast', 'Raycasta', 'Raycastowi', 'Raycastem', 'Raycaście'],
};

/** The name in the texts of a language: the first form, except for the dictation built into macOS. */
export function competitorName(id: CompetitorId, locale: 'en' | 'pl'): string | undefined {
  return id === 'apple-dictation' && locale === 'pl'
    ? 'Dyktowanie w macOS'
    : competitorForms[id]?.[0];
}

/** The facts with the day each is due for a new reading, for the freshness check (R8). */
export const competitorReviews = (facts: readonly { id: string; checkedOn: string }[]) =>
  facts.map(({ id, checkedOn }) => ({
    id,
    reviewOn: new Date(Date.parse(checkedOn) + reviewAfterDays * 86_400_000)
      .toISOString()
      .slice(0, 10),
  }));
