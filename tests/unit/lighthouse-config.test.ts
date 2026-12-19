import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { locales, pathFor, publishedPages } from '@/content/pages';

const require = createRequire(import.meta.url);
const { collectionGroups } = require('../../lighthouserc.mobile.cjs');
const origin = 'http://127.0.0.1:4173';

// The URLs Lighthouse audits come from the page registry through `pathFor` (ADR 0004), so a new
// published page or a changed slug is audited without touching the config.
describe('lighthouserc.mobile.cjs collection groups', () => {
  it('audits both homes, five runs each', () => {
    const home = publishedPages.find(({ template }) => template === 'home')!;
    expect(collectionGroups[0]).toEqual({
      url: locales.map((locale) => `${origin}${pathFor(locale, home.id)}`),
      numberOfRuns: 5,
    });
  });

  it('audits the English URL of the first published page of every other template, three runs each', () => {
    const first = new Map<string, string>();
    for (const page of publishedPages) {
      if (page.template !== 'home' && !first.has(page.template)) first.set(page.template, page.id);
    }
    const granola = publishedPages.some(({ id }) => id === 'vs-granola');
    const expected = [
      ...[...first.values()].map((id) => `${origin}${pathFor('en', id as never)}`),
      ...(granola ? [`${origin}${pathFor('pl', 'vs-granola')}`] : []),
    ];
    expect(collectionGroups[1]).toEqual({ url: expected, numberOfRuns: 3 });
    expect(expected).toContain(`${origin}/en/legal/`);
  });

  it('only names pages that are published', () => {
    const published = new Set(
      publishedPages.flatMap(({ id }) =>
        locales.map((locale) => `${origin}${pathFor(locale, id)}`),
      ),
    );
    for (const { url } of collectionGroups) for (const u of url) expect(published).toContain(u);
  });
});
