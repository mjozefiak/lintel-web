import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NotesView } from '@/components/demos/notes/NotesView';
import { featureCopy } from '@/content/copy';

describe('the meeting notes demo', () => {
  const copy = featureCopy('en', 'meeting-notes').demo as Parameters<typeof NotesView>[0]['copy'];
  const render = (more: object = {}) =>
    renderToStaticMarkup(h(NotesView, { copy: { ...copy, ...more } }));

  it('stands in its final state on the server: the Notes tab, two tabs, both panes and no control', () => {
    const html = render();
    expect(html).toContain('data-phase="done"');
    expect(html).toContain('data-tab="notes"');
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(2);
    expect(html.match(/role="tabpanel"/g)).toHaveLength(2);
    expect(html).toContain(
      'id="notes-tab-notes" aria-selected="true" aria-controls="notes-pane-notes" tabindex="0"',
    );
    expect(html).toContain(
      'id="notes-tab-transcript" aria-selected="false" aria-controls="notes-pane-transcript" tabindex="-1"',
    );
    expect(html).toContain(`<span class="notes-said">${copy.tr1}</span>`);
    expect(html).toContain(`<li data-lit-target="decision">${copy.decision1}</li>`);
    // No `hidden` attribute: without JavaScript both panes stay readable. No control and no highlight.
    expect(html).not.toMatch(/\shidden[=\s>]|style=|data-lit=/);
    expect(html).toContain('<div class="notes-controls"></div>');
  });

  it('shows its texts as text, never as HTML', () => {
    const markup = '<img src=x onerror=alert(1)>';
    const html = render({ title: markup, tr1: markup });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});
