import type { Metadata, Viewport } from 'next';
import { design, isV7 } from '@/lib/design';
import { iconsFor } from '@/lib/design-assets';
import NotFoundPage from '@/templates/not-found-page';
import { getMessages } from '@/lib/i18n';
import { siteViewport } from '@/lib/seo';

// The legacy 404 page has no `color-scheme` tag, as in production today.
export const viewport: Viewport = isV7 ? siteViewport : {};

export const metadata: Metadata = {
  title: getMessages('en').discovery.notFoundTitle,
  robots: { index: false, follow: false },
  ...iconsFor(design),
};

/** One look per build: see `templates/not-found-page.ts`. */
export default function GlobalNotFound() {
  return <NotFoundPage />;
}
