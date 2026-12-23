import type { Metadata, Viewport } from 'next';
import { isV7 } from '@/lib/design';
import NotFoundPage from '@/templates/not-found-page';
import { siteViewport } from '@/lib/seo';

// The legacy 404 page has no `color-scheme` tag, as in production today.
export const viewport: Viewport = isV7 ? siteViewport : {};

export const metadata: Metadata = {
  title: 'Lintel',
  robots: { index: false, follow: false },
};

/** One look per build: see `templates/not-found-page.ts`. */
export default function GlobalNotFound() {
  return <NotFoundPage />;
}
