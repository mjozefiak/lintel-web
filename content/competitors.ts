// What the comparison pages say about other apps (spec, Data Model, "Competitors"; R9). Each fact comes from
// the maker's own page, with the address and the day it was read there. Nothing from memory, blogs or other
// comparison sites; what cannot be confirmed is not here. No imports and erasable types only, so the
// freshness check (`scripts/launch-gate.mjs --freshness`) reads this file with plain Node.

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

/** A row of the comparison table, or `strength`: a point of "Where X is stronger". */
export type CompetitorField =
  | 'processing'
  | 'storage'
  | 'audio'
  | 'bot'
  | 'actions'
  | 'dictation'
  | 'launcher'
  | 'platforms'
  | 'price'
  | 'licence'
  | 'polish'
  | 'account'
  | 'strength';

/** Who a row of the table speaks for, as far as the two sources show: Lintel, neither, or the other app. */
export type Standing = 'lintel' | 'same' | 'other';

export type CompetitorFact = {
  id: string;
  competitor: CompetitorId;
  field: CompetitorField;
  /** Required on a row, absent on a point of "Where X is stronger". It orders the table. */
  standing?: Standing;
  value: { en: string; pl: string };
  /** The maker's own page that states the value. */
  sourceUrl: string;
  /** The day the page was read, ISO. */
  checkedOn: string;
};

export type CompareRow = Exclude<CompetitorField, 'strength' | 'launcher'>;

/** The rows of a comparison table, the most telling first. `standing` orders them before this list does. */
export const compareRows: readonly CompareRow[] = [
  'processing',
  'storage',
  'account',
  'price',
  'licence',
  'polish',
  'dictation',
  'actions',
  'bot',
  'audio',
  'platforms',
];

/** Lintel's rows first, then the ties, then the rows of the other app. */
const standings: readonly Standing[] = ['lintel', 'same', 'other'];

/** A comparison page has at least one and at most this many points on where the other app is stronger. */
export const maxStrengths = 3;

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

const granolaFact = (
  field: CompetitorField,
  key: string,
  sourceUrl: string,
  en: string,
  pl: string,
): CompetitorFact => ({
  id: `granola.${key}`,
  competitor: 'granola',
  field,
  value: { en, pl },
  sourceUrl,
  checkedOn: '2026-12-23',
});

/** A row of the table, with who it speaks for. */
const row = (
  field: CompareRow,
  standing: Standing,
  sourceUrl: string,
  en: string,
  pl: string,
): CompetitorFact => ({ ...granolaFact(field, field, sourceUrl, en, pl), standing });

const help = 'https://docs.granola.ai/help-center';
const security = 'https://www.granola.ai/security';
const pricing = 'https://www.granola.ai/pricing';
const setup = `${help}/getting-started/setting-up-granola-for-the-first-time`;

export const competitorFacts: readonly CompetitorFact[] = [
  row(
    'processing',
    'lintel',
    security,
    'In the cloud, by outside transcription and model providers.',
    'W chmurze, u zewnętrznych dostawców transkrypcji i modeli.',
  ),
  row(
    'storage',
    'lintel',
    `${help}/consent-security-privacy/security-privacy-data-faqs`,
    'Encrypted on US servers, with a cache on your device.',
    'Zaszyfrowane na serwerach w USA, z kopią podręczną na urządzeniu.',
  ),
  row(
    'account',
    'lintel',
    `${help}/signing-in-and-connecting-your-calendar`,
    'You need an account to sign in.',
    'Trzeba mieć konto i się zalogować.',
  ),
  row(
    'price',
    'lintel',
    pricing,
    'Free plan with 30 days of history. Business: $14 per user monthly.',
    'Darmowy plan z historią z 30 dni. Business: 14 USD za osobę miesięcznie.',
  ),
  row(
    'licence',
    'lintel',
    // Granola's own short link; it led to Granola-Platform-Terms-2025-12-19.pdf on 2026-12-23.
    'https://go.granola.ai/platform-tos-pdf',
    'A commercial service. Granola keeps the rights to it.',
    'Usługa komercyjna. Prawa do niej należą do Granoli.',
  ),
  row(
    'polish',
    'lintel',
    `${help}/customising-granola/multi-language`,
    'Meetings: Polish is listed for iPhone and Android only.',
    'Spotkania: polski jest na liście tylko dla iPhone’a i Androida.',
  ),
  row(
    'dictation',
    'lintel',
    `${help}/voice-typing/dictation-history-and-privacy`,
    'Voice typing. Your audio goes to its providers.',
    'Pisanie głosem. Twój dźwięk trafia do dostawców Granoli.',
  ),
  row(
    'bot',
    'same',
    `${help}/taking-notes/transcription`,
    'No bot joins the call.',
    'Do rozmowy nie dołącza bot.',
  ),
  row(
    'audio',
    'same',
    security,
    'Audio is not stored on Mac or Windows.',
    'Dźwięk nie jest zapisywany na Macu ani w Windows.',
  ),
  row(
    'actions',
    'same',
    `${help}/getting-more-from-your-notes/workflows-in-chat`,
    'It drafts emails, chat messages and calendar events. You confirm each.',
    'Przygotowuje e-maile, wiadomości na czat i wydarzenia. Ty je zatwierdzasz.',
  ),
  row(
    'platforms',
    'other',
    setup,
    'macOS 14.2 or later, Windows, iPhone and Android.',
    'macOS 14.2 lub nowszy, Windows, iPhone i Android.',
  ),
  granolaFact(
    'strength',
    'devices',
    setup,
    'Apps for Windows, iPhone and Android.',
    'Aplikacje na Windows, iPhone’a i Androida.',
  ),
  granolaFact(
    'strength',
    'teams',
    pricing,
    'Shared folders for your team.',
    'Wspólne foldery dla zespołu.',
  ),
];

const isoDay = /^\d{4}-\d{2}-\d{2}$/;

/** What is wrong with these facts, one line each. An empty list is a registry the pages may show. */
export function factProblems(facts: readonly CompetitorFact[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const rows = new Set<string>();
  for (const { id, competitor, field, standing, value, sourceUrl, checkedOn } of facts) {
    if (ids.has(id)) problems.push(`${id}: the id is used twice`);
    ids.add(id);
    const row = `${competitor} ${field}`;
    if (field !== 'strength' && rows.has(row)) problems.push(`${id}: a second ${field} fact`);
    rows.add(row);
    if (field === 'strength' && standing) problems.push(`${id}: a point has no standing`);
    if (field !== 'strength' && !standings.includes(standing!))
      problems.push(`${id}: a row says who it speaks for`);
    if (!value.en.trim() || !value.pl.trim()) problems.push(`${id}: a language is missing`);
    if (URL.parse(sourceUrl)?.protocol !== 'https:')
      problems.push(`${id}: the source is not an https address`);
    if (!isoDay.test(checkedOn) || Number.isNaN(Date.parse(checkedOn)))
      problems.push(`${id}: the check date is not a day`);
  }
  return problems;
}

/**
 * The facts of one comparison page. It throws, so the build fails, when a fact has no https source or
 * check date, when a row does not say who it speaks for, and when the page has no point, or more than
 * `maxStrengths`, on where the other app is stronger.
 */
export function comparisonFacts(
  competitor: CompetitorId,
  facts: readonly CompetitorFact[] = competitorFacts,
): {
  /** The rows of the table in the order of the page. A row with no confirmed fact is not shown. */
  rows: (CompetitorFact & { field: CompareRow })[];
  strengths: CompetitorFact[];
  /** The addresses in the order the page numbers them, each with the day it was read. */
  sources: { url: string; checkedOn: string }[];
} {
  const own = facts.filter((fact) => fact.competitor === competitor);
  const problems = factProblems(own);
  const strengths = own.filter((fact) => fact.field === 'strength');
  if (!strengths.length) problems.push(`${competitor}: no fact on where it is stronger`);
  if (strengths.length > maxStrengths)
    problems.push(`${competitor}: more than ${maxStrengths} points where it is stronger`);
  if (problems.length) throw new Error(`content/competitors.ts: ${problems.join('; ')}`);
  const rows = compareRows
    .flatMap((field) => own.filter((fact) => fact.field === field))
    // A stable sort: within one standing the rows keep the order of `compareRows`.
    .sort(
      (a, b) => standings.indexOf(a.standing!) - standings.indexOf(b.standing!),
    ) as (CompetitorFact & { field: CompareRow })[];
  const sources: { url: string; checkedOn: string }[] = [];
  // The numbers rise as the reader meets them: down the table, then down the points.
  for (const { sourceUrl: url, checkedOn } of [...rows, ...strengths]) {
    const source = sources.find((candidate) => candidate.url === url);
    if (!source) sources.push({ url, checkedOn });
    // The oldest reading of a page is the one the reader can rely on.
    else if (checkedOn < source.checkedOn) source.checkedOn = checkedOn;
  }
  return { rows, strengths, sources };
}

/** The facts with the day each is due for a new reading, for the freshness check (R8). */
export const competitorReviews = (
  facts: readonly Pick<CompetitorFact, 'id' | 'checkedOn'>[] = competitorFacts,
) =>
  facts.map(({ id, checkedOn }) => ({
    id,
    reviewOn: new Date(Date.parse(checkedOn) + reviewAfterDays * 86_400_000)
      .toISOString()
      .slice(0, 10),
  }));
