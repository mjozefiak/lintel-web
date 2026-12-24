import { claims } from '@/content/claims';

/**
 * Which texts need the "Coming soon" sign: those of a claim with `notInRelease`. Server only, so the
 * claims registry stays out of the scripts of the pages.
 */
export const pendingClaims = (ids: readonly string[]): string[] =>
  ids.filter((id) => claims.some((claim) => claim.id === id && claim.notInRelease));

/** The claims without a release behind the copy key, or behind any of the keys. */
export const pendingKey = (...keys: string[]): string[] =>
  claims
    .filter((claim) => claim.notInRelease && keys.some((key) => claim.keys.includes(key)))
    .map(({ id }) => id);

/** The pending claims of any copy under a path, for one sign over a whole picture. */
export const pendingUnder = (path: string): string[] =>
  claims
    .filter((claim) => claim.notInRelease && claim.keys.some((key) => key.startsWith(`${path}.`)))
    .map(({ id }) => id);

/**
 * For a list whose items are signed one by one: when no release has any of them, the claims for one sign
 * by the title of the section instead, else none. `items` holds the pending claims of each item.
 */
export const pendingSection = (items: readonly (readonly string[])[]): string[] =>
  items.every((claims) => claims.length) ? [...new Set(items.flat())] : [];
