import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { docsRoute } from '@/templates/docs';
import { locales, type Locale } from '@/lib/i18n';

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

/** The sections of the page as the spec lists them. "Connect an app" has nothing to describe yet. */
const sections = [
  'install',
  'permissions',
  'record',
  'dictate',
  'models',
  'shortcuts',
  'data',
  'updates',
  'troubleshooting',
];

async function page(locale: Locale) {
  const stream = await renderToReadableStream(createElement(docsRoute(locale).Page));
  await stream.allReady;
  return new Response(stream).text();
}

describe.each(locales)('the Docs page in %s', (locale) => {
  it('has each section once under its anchor, in the order of the spec', async () => {
    const html = await page(locale);
    const found = [...html.matchAll(/<section id="([^"]+)"/g)].map(([, id]) => id);
    expect(found).toEqual(sections);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('lists every section in its table of contents and links nowhere else', async () => {
    const html = await page(locale);
    const toc = html.match(/<nav class="docs-toc"[\s\S]*?<\/nav>/)?.[0] ?? '';
    const links = [...toc.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
    expect(links).toEqual(sections.map((id) => `#${id}`));
  });

  it('has breadcrumbs as its only structured data', async () => {
    const html = await page(locale);
    const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .flatMap(([, json]) => JSON.parse(json!)['@graph'])
      .map((node: { '@type': string }) => node['@type']);
    expect(graphs).toEqual(['BreadcrumbList']);
  });
});
