import type { Metadata } from 'next';
import { integrationProducts } from '@/components/demos/integrations';
import { getMessages, type Locale } from '@/lib/i18n';
import { integrationsRoute } from './integrations';

// Postbuild moves this route to .next/fixtures/. The static server exposes it with E2E_FIXTURES=1.
/**
 * The Integrations page as it will be once a release has every name of the catalogue: the controls, the
 * story and the badges of that state come from the data alone, so the tests can drive them today. The
 * "Coming soon" signs come from the claims and stay.
 */
export function releasedIntegrationsRoute(locale: Locale) {
  const { Page } = integrationsRoute(
    locale,
    integrationProducts.map((product) => ({ ...product, notInRelease: undefined })),
  );
  // As on the other test pages: the tab title is the brand, which has a copy key.
  const metadata: Metadata = {
    title: getMessages(locale).nav.brand,
    robots: { index: false, follow: false },
  };
  return { metadata, Page };
}
