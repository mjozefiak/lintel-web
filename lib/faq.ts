import type { Answer } from '@/content/copy';
import { claims as productClaims, type Claim } from '@/content/claims';

/** The five groups of the FAQ page, in its order (spec, "FAQ"). */
export const faqGroupIds = ['price', 'macs', 'meetings', 'privacy', 'apps'] as const;
export type FaqGroupId = (typeof faqGroupIds)[number];

/**
 * The group of an answer is that of its first claim, and inside a group the answers follow this list. So an
 * answer that a later step adds finds its place without a list of answer ids here. A claim that is not
 * named belongs to "models and apps", at its end.
 */
const claimsOfGroup: Readonly<Record<FaqGroupId, readonly string[]>> = {
  price: ['free-mit', 'download-price', 'no-account', 'license-mit'],
  macs: ['requirements-processor', 'requirements-system', 'requirements'],
  meetings: [
    'no-bot',
    'languages',
    'speakers',
    'record',
    'consent-reminder',
    'suggest-recording',
    'actions-prepare',
    'actions-evidence',
    'actions-approve',
    'actions-undo',
  ],
  privacy: [
    'local-first',
    'record-audio-deleted',
    'notes-retention',
    'encrypted-at-rest',
    'no-telemetry',
  ],
  apps: ['writer-choice', 'cloud-models', 'files', 'clipboard', 'network-housekeeping'],
};

const order = faqGroupIds.flatMap((group) =>
  claimsOfGroup[group].map((claim) => ({ group, claim })),
);

/**
 * What the FAQ page shows of `answers`: those with `faq`, each in one group. A question about this website
 * itself (every claim has `subject: 'site'`) is not one that a visitor asks before downloading. A group
 * without an answer is left out.
 */
export function faqGroups(
  answers: readonly Answer[],
  claims: readonly Claim[] = productClaims,
): { id: FaqGroupId; answers: Answer[] }[] {
  const aboutSite = (id: string) => claims.find((claim) => claim.id === id)?.subject === 'site';
  const placed = answers
    .filter((answer) => answer.faq && !answer.claims.every(aboutSite))
    .map((answer) => {
      const rank = order.findIndex(({ claim }) => claim === answer.claims[0]);
      return { answer, group: order[rank]?.group ?? 'apps', rank: rank < 0 ? order.length : rank };
    })
    .sort((a, b) => a.rank - b.rank);
  return faqGroupIds
    .map((id) => ({
      id,
      answers: placed.filter(({ group }) => group === id).map(({ answer }) => answer),
    }))
    .filter(({ answers: inGroup }) => inGroup.length > 0);
}
