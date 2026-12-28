import { createElement as h, type ComponentType } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { en } from '@/content/en';
import { legal as enV7 } from '@/content/en/legal';
import { shellText } from '@/content/nav';
import { pl } from '@/content/pl';
import { legal as plV7 } from '@/content/pl/legal';
import { locales, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

afterEach(() => {
  vi.doUnmock('@/content/en');
  vi.doUnmock('@/content/pl');
  vi.unstubAllEnvs();
  vi.resetModules();
});

const FIELD = /\[[^\]]+\]/g;
const shared = { en: en.legal, pl: pl.legal };
const added = { en: enV7, pl: plV7 };
const anchors = { en: 'trademarks', pl: 'znaki' };

/** The page of the new look (`v7`) or of the old one, as HTML with React's text separators removed. */
async function render(look: 'legal' | 'legal-v5', locale: Locale): Promise<string> {
  const route =
    look === 'legal' ? await import('@/templates/legal') : await import('@/templates/legal-v5');
  const stream = await renderToReadableStream(h(route.legalRoute(locale).Page as ComponentType));
  await stream.allReady;
  return (await new Response(stream).text())
    .replaceAll('<!-- -->', '')
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"');
}
const main = (html: string) => html.match(/<main[^]*<\/main>/)![0];
/** One `<section>` of the content, by the text of its heading. */
const section = (html: string, heading: string) =>
  main(html)
    .split('<section')
    .find((part) => part.includes(`>${heading}</h2>`))!;

describe('legal text', () => {
  it('has the same sections in both languages', () => {
    expect(pl.legal.sections.length).toBe(en.legal.sections.length);
  });

  it('leaves no field to be completed, whatever the status of the claim', () => {
    // The page is public before the owner accepts the text, so an empty field would be public too.
    for (const locale of locales) {
      const { intro, sections } = shared[locale];
      const { marks, privacyLink } = added[locale];
      const text = [
        intro,
        ...sections.map((s) => s.text),
        ...Object.values(marks),
        privacyLink,
      ].join(' ');
      expect(text.match(FIELD)).toBeNull();
      expect(text).not.toMatch(/to be completed|do uzupełnienia|draft|wersja robocza/i);
      expect(text).not.toMatch(/\bAI\b|\bbeta\b/i);
    }
  });

  it('asserts no telemetry statement and names the MIT license', () => {
    for (const m of [en, pl]) {
      const text = m.legal.sections.map((s) => s.text).join(' ');
      expect(text).not.toMatch(/telemetr|telemetri/i);
      expect(text).toContain('MIT');
    }
  });

  it('acknowledges the trademarks and credits llama.cpp in both languages (R24)', () => {
    // The credit as ADR 0009 and the licence of the logo word it, and as the footer begins it.
    const { credLlama, credLlamaFull } = shellText;
    expect(credLlamaFull.en).toBe(
      'llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)',
    );
    expect(credLlamaFull.pl).toContain('(CC BY-NC 4.0, z pozwoleniem z BRAND-USAGE.md)');
    for (const locale of locales)
      expect(credLlamaFull[locale].startsWith(`${credLlama[locale]} (`)).toBe(true);
    expect(enV7.marks.note).toMatch(/belong to their owners.*None of those companies endorses/);
    // The names of other apps in the comparisons are not products that Lintel works with; the logos are.
    expect(enV7.marks.note).toContain('The logos show what Lintel works with or is planned to');
    expect(plV7.marks.note).toContain('Loga pokazują, z czym Lintel działa lub ma działać');
    expect(plV7.marks.note).toMatch(/należą do swoich właścicieli.*Żadna z tych firm nie/);
  });
});

describe.each(locales)('the v7 legal page (%s)', (locale) => {
  const text = shared[locale];
  const copy = added[locale];

  it('shows every section of the shared text in its order, then the trademarks', async () => {
    const content = main(await render('legal', locale));
    const headings = [...content.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map(([, value]) => value);
    expect(headings).toEqual([...text.sections.map((s) => s.heading), copy.marks.title]);
    for (const { heading, text: body } of text.sections)
      expect(section(content, heading), heading).toContain(`<p>${body}</p>`);
  });

  it('starts with what the page is about', async () => {
    expect(main(await render('legal', locale))).toContain(text.intro);
  });

  it('names both things the browser keeps, where it says what the website stores', async () => {
    const browser = text.sections.find((s) => /local storage|pamięć lokalna/.test(s.text))!;
    const html = await render('legal', locale);
    expect(section(html, browser.heading)).toContain(`<p>${copy.motion}</p>`);
    expect(main(html).split(copy.motion)).toHaveLength(2);
    // The old look has no button for motion, so its page does not speak of one.
    expect(await render('legal-v5', locale)).not.toContain(copy.motion);
  });

  it('has the trademark note and the credit under their anchor', async () => {
    const part = section(await render('legal', locale), copy.marks.title);
    expect(part).toContain(`id="${anchors[locale]}"`);
    expect(part).toContain(`<p>${copy.marks.note}</p>`);
    expect(part).toContain(`<p>${shellText.credLlamaFull[locale]}</p>`);
  });

  it('links the privacy policy where the text speaks of it', async () => {
    const html = await render('legal', locale);
    const app = text.sections.find((s) =>
      /privacy policy\.$|polityka prywatności\.$/.test(s.text),
    )!;
    expect(section(html, app.heading)).toContain(`href="${pathFor(locale, 'privacy')}"`);
    expect(main(html)).not.toContain('/#privacy"');
  });

  it('keeps the third-party notices under the sentence that says they are below', async () => {
    const html = await render('legal', locale);
    const license = text.sections.find((s) => /listed in the notices below|poniżej/.test(s.text))!;
    const part = section(html, license.heading);
    expect(part).toContain('/blob/main/Resources/THIRD_PARTY_NOTICES.txt');
    expect(part).toContain(text.notices);
    expect(part.indexOf(license.text)).toBeLessThan(part.indexOf('THIRD_PARTY_NOTICES'));
  });

  it('takes its text from the same source as the old page', async () => {
    const source = `@/content/${locale}` as const;
    vi.doMock(source, async (importOriginal) => {
      const actual = await importOriginal<Record<string, typeof en>>();
      const messages = structuredClone(actual[locale]!);
      messages.legal.sections[0]!.text = 'CORRECTED PUBLISHER';
      return { ...actual, [locale]: messages };
    });
    vi.resetModules();
    expect(main(await render('legal', locale))).toContain('CORRECTED PUBLISHER');
    expect(main(await render('legal-v5', locale))).toContain('CORRECTED PUBLISHER');
  });
});

describe('the choice between the two legal pages', () => {
  async function config(design: 'v7' | undefined) {
    vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', design);
    vi.resetModules();
    return (await import('../../next.config')).default;
  }

  it('leaves a build without the design flag with the old page', async () => {
    expect((await config(undefined)).turbopack?.resolveAlias).toEqual({});
    const [route, old] = await Promise.all([
      import('@/templates/legal-route'),
      import('@/templates/legal-v5'),
    ]);
    expect(route.legalRoute).toBe(old.legalRoute);
  });

  it('gives a v7 build the new page', async () => {
    expect((await config('v7')).turbopack?.resolveAlias).toMatchObject({
      '@/templates/legal-route': './templates/legal.tsx',
    });
  });
});
