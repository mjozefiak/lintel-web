import { createElement as h, type ComponentType } from 'react';
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Closing } from '@/components/ui/Closing';
import { SectionHead } from '@/components/ui/SectionHead';
import { homeCopy } from '@/content/copy';
import { locales, type Locale } from '@/lib/i18n';
import { keepShortWords } from '@/lib/typography';

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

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

// No release writes follow-ups or connects an app, so those pages do not ask to try it in a meeting.
it('names a meeting on home, Meeting notes and Models alone', async () => {
  const routes: Record<string, () => Promise<{ default: unknown }>> = {
    home: async () => ({ default: (await import('@/templates/home')).homeRoute('en').Page }),
    'meeting-actions': () => import('@/app/en/meeting-actions/page'),
    'meeting-notes': () => import('@/app/en/meeting-notes/page'),
    dictation: () => import('@/app/en/dictation/page'),
    launcher: () => import('@/app/en/launcher/page'),
    models: () => import('@/app/en/models/page'),
    integrations: () => import('@/app/en/integrations/page'),
  };
  const { title, titleOther } = homeCopy.en.download;
  const naming: string[] = [];
  for (const [page, load] of Object.entries(routes)) {
    const stream = await renderToReadableStream(h((await load()).default as ComponentType));
    await stream.allReady;
    const [, heading] = (await new Response(stream).text()).match(/id="h-download"[^>]*>([^<]+)</)!;
    expect([title, titleOther].map(keepShortWords), page).toContain(heading);
    if (heading === keepShortWords(title)) naming.push(page);
  }
  expect(naming).toEqual(['home', 'meeting-notes', 'models']);
});
