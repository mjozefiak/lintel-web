import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { changelog as en } from '@/content/en/changelog';
import { changelog as pl } from '@/content/pl/changelog';
import { parseChangelog, type ChangelogEntry } from '@/lib/changelog';
import { locales, type Locale } from '@/lib/i18n';
import { fromSnapshot, type ReleaseInfo } from '@/lib/release';
import { changelogRoute, SHOWN_VERSIONS } from '@/templates/changelog';

const state = vi.hoisted(() => ({
  entries: [] as ChangelogEntry[],
  release: undefined as ReleaseInfo | undefined,
}));
vi.mock('@/lib/changelog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/changelog')>()),
  getChangelog: async () => state.entries,
}));
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => state.release ?? release.fromSnapshot() };
});

const copy = { en, pl };

async function page(locale: Locale, markdown: string, release?: ReleaseInfo) {
  state.release = release;
  state.entries = parseChangelog(markdown);
  const stream = await renderToReadableStream(createElement(changelogRoute(locale).Page));
  await stream.allReady;
  return (await new Response(stream).text()).replaceAll('<!-- -->', '');
}
const main = (html: string) => html.match(/<main[^]*<\/main>/)![0];
const version = (n: number) =>
  `## [0.9.${n}] - 2026-11-${String(n + 1).padStart(2, '0')}\n\n- One change.\n`;
const articles = (content: string) =>
  [...content.matchAll(/<article aria-labelledby="v([^"]+)">([^]*?)<\/article>/g)].map(
    ([, id, html]) => ({
      id: id!,
      html: html!,
      points: [...html!.matchAll(/<li>([^<]*)<\/li>/g)].map(([, point]) => point!),
    }),
  );

// The app's notes as they are on the releases, with what the page must not show: the old name of the app,
// the notes themselves and anything that could act as HTML.
const notes = [
  '# Changelog',
  '## [Unreleased]',
  '- Not out yet.',
  '## [0.1.0-beta.1] - 2026-11-22',
  '- Pounce is now called Lintel.',
  '## [0.1.0-beta.2] - 2026-12-10',
  '### <img src=x onerror=alert(1)>',
  '- A word of the notes, </div><script src="https://evil.example/x.js"></script>.',
].join('\n');

describe.each(locales)('the Changelog page (%s)', (locale) => {
  it('lists the released versions, newest first, each with its date and its summary', async () => {
    const content = main(await page(locale, notes));
    const shown = articles(content);
    expect(shown.map(({ id }) => id)).toEqual(['0.1.0-beta.2', '0.1.0-beta.1']);
    for (const { id, points } of shown) expect(points).toEqual(copy[locale].summaries[id]);
    expect(content).toContain(
      `<time dateTime="2026-12-13">${locale === 'en' ? '13 December 2026' : '13 grudnia 2026'}</time>`,
    );
    expect(content).not.toContain(copy[locale].empty);
    // The version names a beta; there is no label beside it.
    expect(content).not.toMatch(/>Beta</i);
  });

  it('shows the day GitHub published a new release, not the day in its notes', async () => {
    const release: ReleaseInfo = {
      ...fromSnapshot(),
      source: 'github',
      version: '9.9.9',
      publishedAt: '2027-01-05T23:30:00Z',
    };
    const content = main(await page(locale, '## [9.9.9] - 2027-01-02\n\n- One.\n', release));
    expect(content).toContain(
      `<time dateTime="2027-01-05">${locale === 'en' ? '5 January 2027' : '5 stycznia 2027'}</time>`,
    );
  });

  it('links each version to the full notes of its release, named by the version', async () => {
    for (const { id, html } of articles(main(await page(locale, notes)))) {
      expect(html).toContain(`<h2 id="v${id}">${id}</h2>`);
      expect(html).toContain(
        `<a class="more" href="https://github.com/mjozefiak/lintel/releases/tag/v${id}" aria-describedby="v${id}">${copy[locale].notes}`,
      );
    }
  });

  it('shows nothing of the notes themselves', async () => {
    const html = await page(locale, notes);
    expect(html).not.toMatch(/pounce|Not out yet|A word of the notes|evil\.example|onerror/i);
  });

  it('shows the number, the date and the link for a version without a summary', async () => {
    const [newer] = articles(
      main(await page(locale, `${notes}\n## [0.2.0] - 2027-01-05\n- New things.`)),
    );
    expect(newer!.id).toBe('0.2.0');
    expect(newer!.points).toEqual([]);
    expect(newer!.html).not.toContain('<ul');
    expect(newer!.html).toContain('<time dateTime="2027-01-05">');
    expect(newer!.html).toContain('/releases/tag/v0.2.0"');
  });

  it('shows Hum and one sentence while there are no notes', async () => {
    const html = await page(locale, '');
    const content = main(html);
    expect(content).toContain(copy[locale].empty);
    expect(content).toContain('id="page-seat"');
    expect(content).not.toContain('data-section="versions"');
    // One Hum: the one in the seat, and none for the corner.
    expect(html.match(/class="hum[ "]/g)).toHaveLength(1);
  });

  it('shows the newest versions only and links to the rest', async () => {
    const all = Array.from({ length: SHOWN_VERSIONS + 2 }, (_, i) => version(i)).join('\n');
    const content = main(await page(locale, all));
    expect(content.match(/<article/g)).toHaveLength(SHOWN_VERSIONS);
    expect(content).toContain('id="v0.9.11"');
    expect(content).not.toContain('id="v0.9.1"');
    expect(content).toContain('href="https://github.com/mjozefiak/lintel/releases"');
  });
});

describe('the summaries', () => {
  it('cover the two released versions, the same in both languages', () => {
    expect(Object.keys(en.summaries)).toEqual([
      '0.1.0-beta.4',
      '0.1.0-beta.3',
      '0.1.0-beta.2',
      '0.1.0-beta.1',
    ]);
    expect(Object.keys(pl.summaries)).toEqual(Object.keys(en.summaries));
    for (const [id, points] of Object.entries(en.summaries))
      expect(pl.summaries[id], id).toHaveLength(points.length);
  });

  it('are three to six sentences of up to 12 words, without the old name or a label', () => {
    for (const { summaries } of Object.values(copy))
      for (const [id, points] of Object.entries(summaries)) {
        expect(points.length, id).toBeGreaterThanOrEqual(3);
        expect(points.length, id).toBeLessThanOrEqual(6);
        for (const point of points) {
          expect(point.split(/\s+/).length, point).toBeLessThanOrEqual(12);
          // One sentence.
          expect(point, point).toMatch(/^[^.!?]+\.$/);
          expect(point).not.toMatch(/pounce|\bbeta\b|\bAI\b/i);
        }
      }
  });
});

it('has the same texts in both languages', () => {
  expect(Object.keys(pl)).toEqual(Object.keys(en));
  for (const { meta } of Object.values(copy)) {
    expect(meta.title.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeLessThanOrEqual(160);
  }
});
