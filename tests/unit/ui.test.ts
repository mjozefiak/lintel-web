import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SplitText } from '@/components/demos/SplitText';
import { DownloadButton } from '@/components/ui/Button';
import { ReleaseLine } from '@/components/ui/ReleaseLine';

const text = (html: string) => html.replace(/<[^>]+>/g, '');

describe('the download button and the release line', () => {
  const button = renderToStaticMarkup(
    h(DownloadButton, { href: '/x.dmg', label: 'Download for Mac' }),
  );
  const line = (sha256: string | null, version = 'Version 0.3.0') =>
    renderToStaticMarkup(h(ReleaseLine, { version, details: ['macOS 26', 'MIT'], sha256 }));

  it('carry no Beta label (owner decision 2026-12-19)', () => {
    expect(text(button)).toBe('Download for Mac');
    expect(text(line(null))).toBe('Version 0.3.0 · macOS 26 · MIT');
    expect(button).not.toContain('Beta');
    expect(line(null)).not.toContain('Beta');
  });

  it('keep the version in the release line, as the release gives it', () => {
    expect(text(line(null, 'Version 0.1.0-beta.2'))).toBe('Version 0.1.0-beta.2 · macOS 26 · MIT');
    expect(line(null, 'Version 0.1.0-beta.2')).not.toContain('Beta');
  });

  it('hides the checksum line when there is no checksum', () => {
    expect(line(null)).not.toContain('SHA-256');
    expect(text(line('ab12'))).toContain('SHA-256 ab12');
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
