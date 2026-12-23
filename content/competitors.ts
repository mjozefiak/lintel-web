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

export type CompetitorFact = {
  id: string;
  competitor: CompetitorId;
  field: CompetitorField;
  value: { en: string; pl: string };
  /** The maker's own page that states the value. */
  sourceUrl: string;
  /** The day the page was read, ISO. */
  checkedOn: string;
};

/** A fact is due for a new reading after this many days (spec, Data Model). */
export const reviewAfterDays = 90;

/** How a competitor's name stands in copy, with its Polish cases, for the guards that ban other names. */
export const competitorForms: Partial<Record<CompetitorId, readonly string[]>> = {
  granola: ['Granola', 'Granoli', 'Granolę', 'Granolą'],
};

const granola = (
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

const help = 'https://docs.granola.ai/help-center';
const security = 'https://www.granola.ai/security';
const pricing = 'https://www.granola.ai/pricing';

export const competitorFacts: readonly CompetitorFact[] = [
  granola(
    'processing',
    'processing',
    security,
    'In the cloud, by outside transcription and model providers.',
    'W chmurze, u zewnętrznych dostawców transkrypcji i modeli.',
  ),
  granola(
    'storage',
    'storage',
    `${help}/consent-security-privacy/security-privacy-data-faqs`,
    'Servers in the US. Notes are also cached on your device.',
    'Serwery w USA. Notatki są też w pamięci podręcznej urządzenia.',
  ),
  granola(
    'audio',
    'audio',
    security,
    'Audio is not stored on Mac or Windows.',
    'Dźwięk nie jest zapisywany na Macu ani w Windows.',
  ),
  granola(
    'bot',
    'bot',
    `${help}/taking-notes/transcription`,
    'No bot joins the call.',
    'Do rozmowy nie dołącza bot.',
  ),
  granola(
    'dictation',
    'dictation',
    `${help}/voice-typing/dictation-history-and-privacy`,
    'Voice typing. Your audio goes to its providers.',
    'Pisanie głosem. Twój dźwięk trafia do dostawców Granoli.',
  ),
  granola(
    'platforms',
    'platforms',
    `${help}/getting-started/setting-up-granola-for-the-first-time`,
    'macOS 14.2 or later, Windows, iPhone and Android.',
    'macOS 14.2 lub nowszy, Windows, iPhone i Android.',
  ),
  granola(
    'price',
    'price',
    pricing,
    'Free plan with 30 days of history. Business: $14 per user monthly.',
    'Darmowy plan z historią z 30 dni. Business: 14 USD za osobę miesięcznie.',
  ),
  granola(
    'licence',
    'licence',
    // Granola's own short link; it led to Granola-Platform-Terms-2025-12-19.pdf on 2026-12-23.
    'https://go.granola.ai/platform-tos-pdf',
    'A commercial service. Granola keeps the rights to it.',
    'Usługa komercyjna. Prawa do niej należą do Granoli.',
  ),
  granola(
    'polish',
    'polish',
    `${help}/customising-granola/multi-language`,
    'Meetings: Polish is listed for iPhone and Android only.',
    'Spotkania: polski jest na liście tylko dla iPhone’a i Androida.',
  ),
  granola(
    'account',
    'account',
    `${help}/signing-in-and-connecting-your-calendar`,
    'You sign in with Google, Microsoft or company SSO.',
    'Logowanie przez Google, Microsoft albo firmowe SSO.',
  ),
  granola(
    'strength',
    'mobile',
    pricing,
    'Apps for iPhone, Android and Apple Watch, next to the desktop apps.',
    'Obok aplikacji na komputer są też wersje na iPhone’a, Androida i Apple Watch.',
  ),
  granola(
    'strength',
    'follow-ups',
    `${help}/getting-more-from-your-notes/workflows-in-chat`,
    'It drafts emails, chat messages and calendar events. You confirm each.',
    'Przygotowuje e-maile, wiadomości na czat i wydarzenia. Ty je zatwierdzasz.',
  ),
  granola(
    'strength',
    'teams',
    pricing,
    'Shared folders for teams. Paid plans connect CRM tools and more.',
    'Wspólne foldery dla zespołu. Płatne plany łączą też z CRM i nie tylko.',
  ),
  granola(
    'strength',
    'audit',
    security,
    'Its security practices have a SOC 2 Type II audit.',
    'Praktyki bezpieczeństwa przeszły audyt SOC 2 Type II.',
  ),
];

const isoDay = /^\d{4}-\d{2}-\d{2}$/;

/** What is wrong with these facts, one line each. An empty list is a registry the pages may show. */
export function factProblems(facts: readonly CompetitorFact[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const rows = new Set<string>();
  for (const { id, competitor, field, value, sourceUrl, checkedOn } of facts) {
    if (ids.has(id)) problems.push(`${id}: the id is used twice`);
    ids.add(id);
    const row = `${competitor} ${field}`;
    if (field !== 'strength' && rows.has(row)) problems.push(`${id}: a second ${field} fact`);
    rows.add(row);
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
 * check date, and when there is no fact for "Where X is stronger", which every such page must have.
 */
export function comparisonFacts(
  competitor: CompetitorId,
  facts: readonly CompetitorFact[] = competitorFacts,
): {
  row: (field: Exclude<CompetitorField, 'strength'>) => CompetitorFact;
  strengths: CompetitorFact[];
  /** The addresses in the order the page numbers them, each with the day it was read. */
  sources: { url: string; checkedOn: string }[];
} {
  const own = facts.filter((fact) => fact.competitor === competitor);
  const problems = factProblems(own);
  const strengths = own.filter((fact) => fact.field === 'strength');
  if (!strengths.length) problems.push(`${competitor}: no fact on where it is stronger`);
  if (problems.length) throw new Error(`content/competitors.ts: ${problems.join('; ')}`);
  const sources: { url: string; checkedOn: string }[] = [];
  for (const { sourceUrl: url, checkedOn } of own) {
    const source = sources.find((candidate) => candidate.url === url);
    if (!source) sources.push({ url, checkedOn });
    // The oldest reading of a page is the one the reader can rely on.
    else if (checkedOn < source.checkedOn) source.checkedOn = checkedOn;
  }
  return {
    row: (field) => {
      const fact = own.find((candidate) => candidate.field === field);
      if (!fact) throw new Error(`content/competitors.ts: ${competitor} has no ${field} fact`);
      return fact;
    },
    strengths,
    sources,
  };
}

/** The facts with the day each is due for a new reading, for the freshness check (R8). */
export const competitorReviews = (facts: readonly CompetitorFact[] = competitorFacts) =>
  facts.map(({ id, checkedOn }) => ({
    id,
    reviewOn: new Date(Date.parse(checkedOn) + reviewAfterDays * 86_400_000)
      .toISOString()
      .slice(0, 10),
  }));
