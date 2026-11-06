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

export const DEFAULT_SITE_URL = 'https://lintelapp.com';

/** The canonical origin (no trailing slash). `SITE_URL` must be an http(s) origin, else the default. */
export function siteUrl(env: Env): string {
  const raw = env.SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return DEFAULT_SITE_URL;
    return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}
