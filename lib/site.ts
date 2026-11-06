import type { Metadata } from 'next';

type Env = Record<string, string | undefined>;

/** `SITE_LIVE=1` marks the production build after launch; anything else is a preview. */
export function isLive(env: Env): boolean {
  return env.SITE_LIVE === '1';
}

/** Previews (and every build until launch) must never be indexed. */
export function robotsFor(env: Env): NonNullable<Metadata['robots']> {
  return isLive(env) ? { index: true, follow: true } : { index: false, follow: false };
}
