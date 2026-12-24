import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { answersFor } from '@/content/copy';
import { download as en } from '@/content/en/download';
import { getFact } from '@/content/facts';
import { download as pl } from '@/content/pl/download';
import { locales, type Locale } from '@/lib/i18n';
import type { ReleaseInfo } from '@/lib/release';
import { downloadRoute } from '@/templates/download';

const state = vi.hoisted(() => {
  // A time zone ahead of UTC, also in CI, so a day in local time would show.
  process.env.TZ = 'Europe/Warsaw';
  return { release: undefined as ReleaseInfo | undefined };
});
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => state.release ?? release.fromSnapshot() };
});

const releases = 'https://github.com/mjozefiak/lintel/releases';
const sha256 = 'a'.repeat(64);
const found: ReleaseInfo = {
  repo: 'mjozefiak/lintel',
  source: 'github',
  version: '1.2.3',
  // Already the next day in Poland: the page shows the day in UTC, like the Changelog.
  publishedAt: '2026-12-19T23:30:00Z',
  notesUrl: `${releases}/tag/v1.2.3`,
  dmgUrl: `${releases}/download/v1.2.3/Lintel.dmg`,
  dmgSizeBytes: 18791971,
  prerelease: false,
  sha256,
};
const copy = { en, pl };
const dates = { en: '19 December 2026', pl: '19 grudnia 2026' };

async function page(locale: Locale, release: ReleaseInfo | undefined) {
  state.release = release;
  const stream = await renderToReadableStream(createElement(downloadRoute(locale).Page));
  await stream.allReady;
  return (await new Response(stream).text()).replaceAll('<!-- -->', '');
}
/** The content of the page, without the header, the footer and the structured data. */
const main = (html: string) => html.match(/<main[^]*<\/main>/)![0];
const graph = (html: string): Record<string, unknown>[] =>
  JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)![1]!)['@graph'];
const application = (html: string) =>
  graph(html).find((node) => node['@type'] === 'SoftwareApplication');
const buttons = (html: string) =>
  [...html.matchAll(/<a class="btn btn-primary[^"]*" href="([^"]+)"/g)].map((match) => match[1]);

describe.each(locales)('the Download page (%s)', (locale) => {
  it('names a release: version, date, size, file, checksum and how to check it', async () => {
    const html = await page(locale, found);
    const content = main(html);
    expect(content).toContain('<span class="fact">Lintel 1.2.3 ·</span>');
    expect(content).toContain(dates[locale]);
    expect(content).toContain('18 MB');
    expect(content).toContain(`<span class="sha">SHA-256 ${sha256}</span>`);
    expect(content).toContain('<code>shasum -a 256 ~/Downloads/Lintel.dmg</code>');
    expect(content).not.toContain(copy[locale].releasesHint);
    // The button of the page and the two of the header lead to the file.
    expect(new Set(buttons(html))).toEqual(new Set([found.dmgUrl]));
    expect(application(html)).toMatchObject({
      softwareVersion: '1.2.3',
      fileSize: '18 MB',
      downloadUrl: found.dmgUrl,
    });
  });

  it('shows a pre-release like any release, without a Beta label', async () => {
    const stable = await page(locale, found);
    const early = await page(locale, { ...found, prerelease: true });
    expect(early).toBe(stable);
    expect(main(early)).not.toMatch(/beta/i);
  });

  it('leaves out the checksum line and the check when the release has no usable one', async () => {
    const content = main(await page(locale, { ...found, sha256: null }));
    expect(content).toContain('<span class="fact">Lintel 1.2.3 ·</span>');
    expect(content).not.toContain('SHA-256');
    expect(content).not.toContain('shasum');
    expect(content).not.toContain('data-section="check"');
  });

  it('with only the snapshot leads to the releases and names no release', async () => {
    const html = await page(locale, undefined);
    const content = main(html);
    expect(new Set(buttons(html))).toEqual(new Set([releases]));
    expect(content).toContain(copy[locale].releasesHint);
    expect(content).not.toMatch(/\d+\.\d+\.\d+|SHA-256|shasum|\bMB\b|\.dmg/);
    expect(application(html)).toBeUndefined();
  });

  it('takes the name of the file from the release', async () => {
    const content = main(
      await page(locale, { ...found, dmgUrl: `${releases}/download/v1.2.3/Lintel-1.2.3.dmg` }),
    );
    expect(content).toContain('<code>shasum -a 256 ~/Downloads/Lintel-1.2.3.dmg</code>');
  });

  it('says the free space that the fact measured, with the decimal sign of its language', async () => {
    const { value, unit } = getFact('model-download-space');
    const number = locale === 'pl' ? value.replace('.', ',') : value;
    const content = main(await page(locale, found));
    expect([...content.matchAll(/[\d.,]+ GB/g)].map(([text]) => text)).toEqual([
      `${number} ${unit}`,
    ]);
  });
});

it('has the same texts and the same questions in both languages', () => {
  const shape = (value: unknown, path = ''): string[] =>
    typeof value === 'object' && value !== null
      ? Object.entries(value).flatMap(([key, child]) => shape(child, `${path}.${key}`))
      : [path];
  expect(shape(pl)).toEqual(shape(en));
  expect(pl.faq).toEqual(en.faq);
  expect(answersFor('pl', pl.faq).map(({ id }) => id)).toEqual(
    answersFor('en', en.faq).map(({ id }) => id),
  );
  for (const { meta } of Object.values(copy)) {
    expect(meta.title.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeLessThanOrEqual(160);
  }
});
