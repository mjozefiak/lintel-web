// What both privacy templates, the launch gate and the two text modules share (LIN-117, step 3.1). No
// imports, so `scripts/launch-gate.mjs` can read it with plain Node.

/**
 * The day the policy is published, `YYYY-MM-DD`: the one place to fill in, on that day. While it is empty
 * the page shows a placeholder, a production build stops (`scripts/postbuild.mjs`) and so does the launch
 * gate. Both also stop at a day that cannot be right (`publicationDateProblem`).
 */
export const privacyUpdatedOn: string = '2026-12-29';

/** A real calendar day in the form `YYYY-MM-DD`. */
export function isPublicationDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

/** The day the owner approved the text as it stands: it cannot have been published before. */
const approvedOn = '2026-12-28';

/**
 * What stops the policy from going out with this date, or nothing. The page itself shows any real day; the
 * launch gate and a production build ask here. One day of slack: the day may have begun in Poland already.
 */
export function publicationDateProblem(value: string, today = Date.now()): string | undefined {
  if (!isPublicationDate(value)) return 'is empty or not a real date';
  if (value < approvedOn) return `is before the day the text was approved (${approvedOn})`;
  if (Date.parse(value) > today + 86_400_000) return 'is in the future';
  return undefined;
}

export type PrivacyBlock =
  { t: 'p'; text: string } | { t: 'h3'; text: string } | { t: 'ul'; items: readonly string[] };

export type PrivacySection = { heading: string; blocks: readonly PrivacyBlock[] };

export type PrivacyCopy = {
  meta: { title: string; description: string };
  /** The short name above the title, and the page's name in its breadcrumbs. */
  eyebrow: string;
  title: string;
  tagline: string;
  /** `{date}` is the day of publication; `datePlaceholder` stands there until it is known. */
  updated: string;
  datePlaceholder: string;
  /** The controller and the contact address. */
  facts: readonly string[];
  /** The short answer at the top. */
  intro: readonly string[];
  stays: PrivacySection;
  /** "What can leave your Mac": the table and what follows it. */
  leave: {
    heading: string;
    head: readonly string[];
    rows: readonly (readonly string[])[];
    blocks: readonly PrivacyBlock[];
  };
  rest: readonly PrivacySection[];
};
