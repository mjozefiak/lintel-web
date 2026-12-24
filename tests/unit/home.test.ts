import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answersFor, homeCopy } from '@/content/copy';
import { locales, type Locale } from '@/lib/i18n';

// With every claim verified, the structured data must hold every question that the page shows.
vi.mock('@/content/claims', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/content/claims')>()),
  allowedInDiscovery: () => true,
}));
vi.mock('@/scripts/lib/claim-evidence.mjs', () => ({ getClaimEvidence: async () => ({}) }));
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function config(design: 'v7' | undefined) {
  vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', design);
  vi.resetModules();
  return (await import('../../next.config')).default;
}

describe('the choice between the two home pages (D2)', () => {
  it('leaves a build without the design flag with the old home', async () => {
    expect((await config(undefined)).turbopack?.resolveAlias).toEqual({});
    const [route, old] = await Promise.all([
      import('@/templates/home-route'),
      import('@/templates/home-v5'),
    ]);
    expect(route.homeRoute).toBe(old.homeRoute);
  });

  it('gives a v7 build the new home', async () => {
    expect((await config('v7')).turbopack?.resolveAlias).toMatchObject({
      '@/templates/home-route': './templates/home.tsx',
    });
  });
});

async function html(locale: Locale): Promise<string> {
  const { homeRoute } = await import('@/templates/home');
  const stream = await renderToReadableStream(createElement(homeRoute(locale).Page));
  await stream.allReady;
  return new Response(stream).text();
}

const unescape = (text: string) => text.replaceAll('&#x27;', "'").replaceAll('&quot;', '"');

describe.each(locales)('the v7 home (%s)', (locale) => {
  it('has in its structured data exactly the questions and answers that it shows', async () => {
    const page = await html(locale);
    const shown = [
      ...page.matchAll(/<summary class="row">([^<]+)<svg[\s\S]*?<\/summary><p>([^<]+)<\/p>/g),
    ].map(([, question, answer]) => [unescape(question!), unescape(answer!)]);
    expect(shown).toEqual(
      answersFor(locale, homeCopy[locale].faq).map(({ question, answer }) => [question, answer]),
    );
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page)![1]!;
    const graph = JSON.parse(json)['@graph'] as { '@type': string; mainEntity?: unknown }[];
    type Question = { name: string; acceptedAnswer: { text: string } };
    const faq = graph.find((node) => node['@type'] === 'FAQPage')!.mainEntity as Question[];
    expect(faq.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text])).toEqual(shown);
  });

  it('has one row of each group of models and integrations, with what the pictures use', async () => {
    const page = await html(locale);
    const names = (from: string, to: string) =>
      [
        ...page
          .slice(page.indexOf(`data-demo="${from}"`), page.indexOf(`id="${to}"`))
          .matchAll(/<li[^>]* data-product="([^"]+)"/g),
      ].map((match) => match[1]);
    expect(names('models', 'integrations')).toEqual([
      'writer-llama-cpp',
      'writer-ollama',
      'writer-claude',
      'writer-chatgpt',
      'writer-endpoint',
    ]);
    const integrations = names('integrations', 'launcher');
    expect(integrations).toHaveLength(12);
    const { connectedInPicture } = await import('@/components/demos/integrations');
    expect(integrations).toEqual(expect.arrayContaining([...connectedInPicture]));
    expect(page).not.toContain('int-strip');
    expect(page).not.toContain('data-group="also"');
  });

  it('renders one Hum, in the seat of the hero, and no style attribute', async () => {
    const page = await html(locale);
    expect(page.match(/class="mx-hum"/g)).toHaveLength(1);
    expect(page.indexOf('class="mx-hum"')).toBeGreaterThan(page.indexOf('id="mascot-slot"'));
    expect(page).not.toMatch(/\sstyle="/);
  });
});
