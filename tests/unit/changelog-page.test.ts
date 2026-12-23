import { createElement } from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { changelog as en } from '@/content/en/changelog';
import { changelog as pl } from '@/content/pl/changelog';
import { parseChangelog, type ChangelogEntry } from '@/lib/changelog';
import { locales, type Locale } from '@/lib/i18n';
import { changelogRoute, SHOWN_VERSIONS } from '@/templates/changelog';

const state = vi.hoisted(() => ({ entries: [] as ChangelogEntry[] }));
vi.mock('@/lib/changelog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/changelog')>()),
  getChangelog: async () => state.entries,
}));
vi.mock('@/lib/release', async (importOriginal) => {
  const release = await importOriginal<typeof import('@/lib/release')>();
  return { ...release, getRelease: async () => release.fromSnapshot() };
});

const copy = { en, pl };

async function page(locale: Locale, markdown: string) {
  state.entries = parseChangelog(markdown);
  const stream = await renderToReadableStream(createElement(changelogRoute(locale).Page));
  await stream.allReady;
  return (await new Response(stream).text()).replaceAll('<!-- -->', '');
}
const main = (html: string) => html.match(/<main[^]*<\/main>/)![0];
const version = (n: number, body = '- One change.') =>
  `## [0.1.${n}] - 2026-11-${String(n + 1).padStart(2, '0')}\n\n${body}\n`;

const notes = [
  '# Changelog',
  '## [Unreleased]',
  '- Not out yet.',
  '## [0.1.0-beta.1] - 2026-11-22',
  '- The first one.',
  '## [0.1.0-beta.2] - 2026-12-10',
  '### Added',
  '- A **bold** word, `code` and a [link](https://example.com/a).',
  '1. First.',
  '```',
  'shasum -a 256 Lintel.dmg',
  '```',
].join('\n');

describe.each(locales)('the Changelog page (%s)', (locale) => {
  it('lists the released versions, newest first, each with its date', async () => {
    const content = main(await page(locale, notes));
    expect([...content.matchAll(/<h2 id="v[^"]+">([^<]+)<\/h2>/g)].map(([, v]) => v)).toEqual([
      '0.1.0-beta.2',
      '0.1.0-beta.1',
    ]);
    expect(content).toContain(
      `<time dateTime="2026-12-10">${locale === 'en' ? '10 December 2026' : '10 grudnia 2026'}</time>`,
    );
    expect(content).not.toContain('Not out yet.');
    expect(content).not.toContain(copy[locale].empty);
    // The version names a beta; there is no label beside it.
    expect(content).not.toMatch(/>Beta</i);
  });

  it('keeps the headings, lists, code and HTTPS links of the notes', async () => {
    const content = main(await page(locale, notes));
    expect(content).toContain('<h3>Added</h3>');
    expect(content).toContain(
      '<li>A <strong>bold</strong> word, <code>code</code> and a <a href="https://example.com/a" rel="noopener">link</a>.</li>',
    );
    expect(content).toContain('<ol><li>First.</li></ol>');
    expect(content).toContain('<pre><code>shasum -a 256 Lintel.dmg</code></pre>');
  });

  it('marks the English notes on the Polish page, and nothing on the English one', async () => {
    const content = main(await page(locale, notes));
    const bodies = [...content.matchAll(/<div class="release-body"( lang="en")?>/g)];
    expect(bodies.map(([, lang]) => Boolean(lang))).toEqual([locale === 'pl', locale === 'pl']);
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
    expect(content).toContain('id="v0.1.11"');
    expect(content).not.toContain('id="v0.1.1"');
    expect(content).toContain('href="https://github.com/mjozefiak/lintel/releases"');
  });
});

describe('hostile release notes', () => {
  const hostile = version(
    1,
    [
      '### <img src=x onerror=alert(1)>',
      '<script>alert(2)</script>',
      '</div></article></main><script src="https://evil.example/x.js"></script>',
      '- [run](javascript:alert(3)) [data](data:text/html,<b>x</b>) [http](http://example.com)',
      '- ![pixel](https://evil.example/p.png) <iframe src="https://evil.example"></iframe>',
      '- <a href="https://evil.example" style="color:red">styled</a> **<b onmouseover=alert(4)>**',
      '```<script>',
      '</pre></code><script>alert(5)</script>',
      '```',
      '[quote](https://example.com/"onmouseover="alert(6))',
    ].join('\n'),
  );

  it.each(locales)(
    'stay text: no element, script or style comes out of them (%s)',
    async (locale) => {
      const html = await page(locale, hostile);
      const content = main(html);
      expect(content).not.toMatch(/<(script|img|iframe|style|b|object|embed)\b/i);
      expect(content).not.toMatch(/<[^>]*\s(on\w+|style|src)=/i);
      expect(content).not.toMatch(/href="(?!https:\/\/|\/)[^"]*"/i);
      expect(content).not.toContain('evil.example/x.js"></script>');
      expect(content).toContain('&lt;script&gt;alert(2)&lt;/script&gt;');
      expect(content).toContain('&lt;/div&gt;&lt;/article&gt;&lt;/main&gt;');
      expect([...content.matchAll(/<\/main>/g)]).toHaveLength(1);
      expect([...content.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href)).toEqual([
        'https://github.com/mjozefiak/lintel/releases',
      ]);
    },
  );
});

it('has the same texts in both languages', () => {
  expect(Object.keys(pl)).toEqual(Object.keys(en));
  for (const { meta } of Object.values(copy)) {
    expect(meta.title.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeLessThanOrEqual(160);
  }
});
