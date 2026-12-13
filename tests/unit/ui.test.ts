import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SplitText } from '@/components/demos/SplitText';
import { DownloadButton } from '@/components/ui/Button';
import { ReleaseLine } from '@/components/ui/ReleaseLine';

const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('the Beta label (R10)', () => {
  const button = (beta: string | null) =>
    renderToStaticMarkup(h(DownloadButton, { href: '/x.dmg', label: 'Download for Mac', beta }));
  const line = (beta: string | null, sha256: string | null) =>
    renderToStaticMarkup(
      h(ReleaseLine, { version: 'Version 0.3.0', beta, details: ['macOS 26', 'MIT'], sha256 }),
    );

  it('is on the download button and the release line of a pre-release', () => {
    expect(text(button('Beta'))).toBe('Download for Mac Beta');
    expect(text(line('Beta', null))).toBe('Version 0.3.0 Beta · macOS 26 · MIT');
  });

  it('is on neither for a stable release', () => {
    expect(text(button(null))).toBe('Download for Mac');
    expect(text(line(null, null))).toBe('Version 0.3.0 · macOS 26 · MIT');
  });

  it('hides the checksum line when there is no checksum', () => {
    expect(line(null, null)).not.toContain('SHA-256');
    expect(text(line(null, 'ab12'))).toContain('SHA-256 ab12');
  });
});

describe('SplitText', () => {
  const html = renderToStaticMarkup(h(SplitText, { text: 'Zażółć 👋 <b>' }));

  it('renders every character on the server, as text and never as markup', () => {
    expect(html.match(/class="c"/g)).toHaveLength([...'Zażółć 👋 <b>'].length);
    expect(html).toContain('<span class="c">👋</span>');
    expect(html).not.toContain('<b>');
  });

  it('gives assistive technology the whole text once', () => {
    expect(html).toContain('<span class="sr">Zażółć 👋 &lt;b&gt;</span>');
    expect(html).toContain('<span aria-hidden="true"><span class="c">Z</span>');
  });
});
