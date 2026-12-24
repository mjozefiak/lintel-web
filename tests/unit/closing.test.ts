import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Closing } from '@/components/ui/Closing';
import { SectionHead } from '@/components/ui/SectionHead';
import { homeCopy } from '@/content/copy';
import { locales, type Locale } from '@/lib/i18n';
import { keepShortWords } from '@/lib/typography';

const render = (locale: Locale, meeting?: boolean) =>
  renderToStaticMarkup(h(Closing, { locale, meeting, download: 'DOWNLOAD', release: null }));

describe.each(locales)('the end of a page (%s)', (locale) => {
  const { title, titleOther, text } = homeCopy[locale].download;

  it('names a meeting only where a page asks for it', () => {
    expect(render(locale, true)).toContain(`>${keepShortWords(title)}</h2>`);
    expect(render(locale)).toContain(`>${keepShortWords(titleOther)}</h2>`);
    expect(render(locale)).not.toContain(keepShortWords(title));
    expect(render(locale)).toContain(text);
  });

  it('is a section named by its own heading', () => {
    const html = render(locale);
    expect(html).toContain('aria-labelledby="h-download"');
    expect([...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)).toEqual(['h-download']);
  });
});

it('a section heading keeps a word of one letter with the word after it', () => {
  const html = renderToStaticMarkup(h(SectionHead, { id: 'h-x', title: 'Od rozmowy w czterech' }));
  expect(html).toContain('Od rozmowy w\u00a0czterech');
});
