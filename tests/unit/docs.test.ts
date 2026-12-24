import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { docs as en } from '@/content/en/docs';
import { facts } from '@/content/facts';
import { docs as pl } from '@/content/pl/docs';
import { docsRoute } from '@/templates/docs';
import { locales, type Locale } from '@/lib/i18n';

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

const copy = { en, pl };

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

  it('says each number of the data section as its fact has it', () => {
    const { rows } = copy[locale].sections.data;
    rows.forEach(({ text }, i) => {
      const key = `pages.docs.sections.data.rows.${i}.text`;
      const values = facts
        .filter((fact) => 'keys' in fact && (fact.keys as readonly string[]).includes(key))
        .map(({ value }) => value);
      expect(values.length, key).toBeGreaterThan(0);
      const sorted = (numbers: readonly (string | number)[]) => numbers.map(String).sort();
      expect(sorted(text.match(/\d+/g) ?? []), key).toEqual(sorted(values));
    });
  });

  it('names the shortcuts of a new install, the same in the steps and in the list', () => {
    const { shortcuts, record, dictate } = copy[locale].sections;
    const keys = shortcuts.rows.map((row) => row.keys);
    // `LintelApp/Hotkeys/HotkeyService.swift` of the app.
    expect(keys).toEqual(['⌘\u00a0Space', '⌥\u00a0Space', '⌃⌥M', '⌘⇧V']);
    const named = /[⌃⌥⌘⇧]+(?:\u00a0Space|[A-Z])/g;
    // What a new install takes when the first is held: `HotkeyService.swift` and `DictationPlugin.swift`.
    expect(shortcuts.rows.map((row) => row.text.match(named) ?? [])).toEqual([
      ['⌃⌥\u00a0Space'],
      ['⌃⌥D'],
      [],
      [],
    ]);
    const inSteps = (section: unknown) => [...new Set(JSON.stringify(section).match(named))];
    expect(inSteps(record)).toEqual(['⌃⌥M']);
    expect(inSteps(dictate)).toEqual(['⌥\u00a0Space']);
  });

  it('has breadcrumbs as its only structured data', async () => {
    const html = await page(locale);
    const graphs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .flatMap(([, json]) => JSON.parse(json!)['@graph'])
      .map((node: { '@type': string }) => node['@type']);
    expect(graphs).toEqual(['BreadcrumbList']);
  });
});
