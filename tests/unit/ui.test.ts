import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DictationView } from '@/components/demos/dictation/DictationView';
import { SplitText } from '@/components/demos/SplitText';
import { DownloadButton } from '@/components/ui/Button';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { StepRail } from '@/components/ui/StepRail';
import { featureCopy } from '@/content/copy';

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

  it('may end a line only after a dot, never inside a fact', () => {
    const html = renderToStaticMarkup(
      h(ReleaseLine, {
        version: 'Lintel 1.0',
        details: ['18 MB', 'macOS 26 · Free'],
        sha256: null,
      }),
    );
    const facts = [...html.matchAll(/<span class="fact">([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(facts).toEqual(['Lintel 1.0 ·', '18 MB ·', 'macOS 26 ·', 'Free']);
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

describe('the dictation demo', () => {
  const copy = featureCopy('en', 'dictation').demo as Parameters<typeof DictationView>[0]['copy'];
  const render = (more: object = {}) =>
    renderToStaticMarkup(h(DictationView, { copy: { ...copy, ...more } }));

  it('stands in its final state on the server, with nothing hidden and no control', () => {
    const html = render();
    expect(html).toContain('data-phase="done"');
    expect(html).not.toMatch(/class="c h"|<button|style=/);
    expect(html).toContain(`<span class="sr">${copy.result}</span>`);
  });

  it('shows its texts as text, never as HTML', () => {
    const markup = '<img src=x onerror=alert(1)>';
    const html = render({ result: markup, heard: [{ text: markup }, { text: markup, cut: true }] });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('StepRail', () => {
  it('is one ordered list, with a heading only for a step that has a title', () => {
    const html = renderToStaticMarkup(
      h(StepRail, {
        labelledBy: 'how',
        steps: [{ text: 'Talk.' }, { title: 'Approve', text: 'Check the card.', extra: 'Email' }],
      }),
    );
    expect(html.match(/<li /g)).toHaveLength(2);
    expect(html.match(/<h3>/g)).toHaveLength(1);
    expect(html).toContain('<ol class="steps" aria-labelledby="how">');
    expect(html).toContain('<div class="chips">Email</div>');
  });
});
