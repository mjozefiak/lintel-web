import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LauncherView } from '@/components/demos/launcher/LauncherView';
import { featureCopy } from '@/content/copy';
import { locales } from '@/lib/i18n';

type Demo = Parameters<typeof LauncherView>[0]['copy'] & {
  facts: Parameters<
    typeof import('@/components/demos/launcher/LauncherFacts').LauncherFacts
  >[0]['copy'];
};
const demo = (locale: 'en' | 'pl') => featureCopy(locale, 'launcher').demo as unknown as Demo;

/** The facts component with the facts of the test instead of those of `content/facts.ts`. */
async function renderFacts(locale: 'en' | 'pl', dates: Record<string, string> = {}) {
  vi.resetModules();
  vi.doMock('@/content/facts', () => ({
    getFact: (id: string) => ({
      id,
      value: `value-of-${id}`,
      unit: `unit-of-${id}`,
      source: 'test',
      measuredOn: dates[id] ?? '2026-01-05',
    }),
  }));
  const { LauncherFacts } = await import('@/components/demos/launcher/LauncherFacts');
  return renderToStaticMarkup(h(LauncherFacts, { locale, copy: demo(locale).facts }));
}

afterEach(() => vi.doUnmock('@/content/facts'));

describe('the launcher demo', () => {
  const copy = demo('en');
  const render = (more: object = {}) =>
    renderToStaticMarkup(h(LauncherView, { copy: { ...copy, ...more } }));

  it('stands in its final state on the server: the query, two files, the first one selected', () => {
    const html = render();
    expect(html).toContain('data-phase="done"');
    expect(html).toContain(`<span class="sr">${copy.query}</span>`);
    expect(html.match(/class="launch-row"/g)).toHaveLength(2);
    expect(html.match(/data-selected="true"/g)).toHaveLength(1);
    expect(html).toMatch(/<ul class="launch-rows"><li class="launch-row" data-selected="true">/);
    expect(html).toContain(`<span class="launch-name">${copy.row1Name}</span>`);
    expect(html).not.toMatch(/\shidden[=\s>]|style=|data-pressed|class="c h"/);
    expect(html).toContain('<div class="launch-controls"></div>');
  });

  it('shows the shortcuts that the app has, and no others', () => {
    for (const locale of locales) {
      const html = renderToStaticMarkup(h(LauncherView, { copy: demo(locale) }));
      expect([...html.matchAll(/<kbd>([^<]*)<\/kbd>/g)].map((match) => match[1])).toEqual([
        '↩',
        '↓',
      ]);
      expect(html).not.toMatch(/⌘|⌥|⌃/);
    }
  });

  it('shows its texts as text, never as HTML', () => {
    const markup = '<b>x</b><img src=x onerror=alert(1)>';
    const html = render({ query: markup, row1Name: markup });
    expect(html).not.toMatch(/<b>|<img/);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    // Typed letter by letter, the query is split, and each character is still text.
    expect(html).toContain('<span class="c">&lt;</span><span class="c">b</span>');
  });
});

describe('the measured facts of the launcher', () => {
  it('takes every number, unit and date from content/facts.ts', async () => {
    for (const locale of locales) {
      const html = await renderFacts(locale);
      for (const id of ['panel-open', 'file-search', 'memory']) {
        expect(html).toContain(`value-of-${id} <small>unit-of-${id}</small>`);
      }
      expect(html).toContain(
        locale === 'en' ? 'Measured 5 January 2026' : 'Pomiar z 5 stycznia 2026',
      );
      expect(html).not.toContain('October');
    }
  });

  it('refuses facts measured on different days, which one date cannot stand under', async () => {
    await expect(renderFacts('en', { memory: '2026-02-01' })).rejects.toThrow(/different/);
  });

  it('prints the approved numbers with the date of their source', async () => {
    vi.resetModules();
    const { LauncherFacts } = await import('@/components/demos/launcher/LauncherFacts');
    const html = renderToStaticMarkup(h(LauncherFacts, { locale: 'en', copy: demo('en').facts }));
    expect(html).toContain('16 <small>ms</small>');
    expect(html).toContain('7 <small>ms</small>');
    expect(html).toContain('36 <small>MB</small>');
    expect(html).toContain('Measured 31 October 2026');
  });
});

describe('the add-on note', () => {
  it('says in both languages that file search is turned on in Settings', () => {
    expect(featureCopy('en', 'launcher').steps[0]!.text).toMatch(/add-on in Settings/);
    expect(featureCopy('pl', 'launcher').steps[0]!.text).toMatch(/dodatek .* w Ustawieniach/);
  });
});
