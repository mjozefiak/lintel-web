import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FactSources, SourceRef } from '../../components/ui/FactSources';

describe('the sources of a page', () => {
  const sources = [{ url: 'https://www.granola.ai/pricing', checkedOn: '2026-12-23' }];

  it('numbers a source with a link to its entry', () => {
    expect(renderToStaticMarkup(createElement(SourceRef, { number: 1, label: 'Source' }))).toBe(
      '<a class="fact-ref" href="#source-1" aria-label="Source 1">1</a>',
    );
  });

  it('shows each address and the day it was read, in the language of the page', () => {
    for (const [locale, day] of [
      ['en', '23 December 2026'],
      ['pl', '23 grudnia 2026'],
    ] as const) {
      const list = renderToStaticMarkup(
        createElement(FactSources, { locale, sources, checked: 'checked', labelledBy: 'h' }),
      );
      expect(list).toContain(
        '<li id="source-1"><a href="https://www.granola.ai/pricing">granola.ai/pricing</a>',
      );
      expect(list).toContain(`checked <time dateTime="2026-12-23">${day}</time>`);
    }
  });
});
