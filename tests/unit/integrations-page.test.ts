import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { locales, type Locale } from '@/lib/i18n';

vi.mock('@/scripts/lib/claim-evidence.mjs', () => ({ getClaimEvidence: async () => ({}) }));
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

async function html(locale: Locale, released?: string): Promise<string> {
  const { integrationProducts } = await import('@/components/demos/integrations');
  const { integrationsRoute } = await import('@/templates/integrations');
  const products = integrationProducts.map((product) =>
    product.id === released ? { ...product, notInRelease: undefined } : product,
  );
  const stream = await renderToReadableStream(
    createElement(integrationsRoute(locale, products).Page),
  );
  await stream.allReady;
  return new Response(stream).text();
}

describe.each(locales)('the Integrations page (%s)', (locale) => {
  it('has no questions while no release connects anything, and keeps the trademarks link', async () => {
    const page = await html(locale);
    expect(page).not.toContain('data-section="faq"');
    expect(page).not.toContain('<summary class="row">');
    expect(page).not.toContain('FAQPage');
    expect(page).toMatch(/href="[^"]+#(trademarks|znaki)"/);
  });

  it('has its questions once a release connects something', async () => {
    expect(await html(locale, 'actions-connector-gmail')).toContain('data-section="faq"');
  });
});
