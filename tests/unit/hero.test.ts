import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HeroStory } from '@/components/demos/hero';
import {
  approve,
  CARDS,
  FINAL,
  phaseOf,
  settle,
  START,
  undo,
  UNDO_SECONDS,
} from '@/components/demos/hero/story';
import { HeroView } from '@/components/demos/hero/HeroView';
import { featureCopy } from '@/content/copy';
import type { Locale } from '@/lib/i18n';

type Props = Parameters<typeof HeroView>[0];

const copyOf = (locale: Locale) =>
  featureCopy(locale, 'meeting-actions').demo as unknown as Props['copy'];
const metas: Props['metas'] = { cal: 'calendar line', jira: 'ticket line' };
const render = (more: Partial<Props['copy']> = {}, props: Partial<Props> = {}) =>
  renderToStaticMarkup(
    h(HeroView, { copy: { ...copyOf('en'), ...more }, metas, id: 'x', ...props }),
  );

/** The buttons and texts of `html` that are shown: neither `data-off` nor inside one that is. */
const shown = (html: string, className: string) =>
  [...html.matchAll(/<(?:button|span)\b([^>]*)>/g)].filter(
    ([, attributes]) =>
      attributes!.includes(`class="${className}"`) && !attributes!.includes('data-off'),
  ).length;

describe('the hero story', () => {
  it('stands in its final state on the server: all lines, the mail approved, two cards waiting, no control', () => {
    const html = render();
    const copy = copyOf('en');
    expect(html).toContain('data-phase="ready"');
    expect(html.match(/<li class="hero-card"/g)).toHaveLength(3);
    expect(html.match(/data-state="done"/g)).toHaveLength(1);
    expect(html.match(/data-state="waiting"/g)).toHaveLength(2);
    expect(html).not.toMatch(/<li class="hero-(?:card|line)"[^>]*data-off/);
    for (const line of [copy.line1, copy.line2, copy.line3, copy.line4, copy.line5])
      expect(html).toContain(line);
    // Every card shows the sentence it came from (U10).
    for (const [quote, line] of [
      [copy.mailQuote, copy.line5],
      [copy.calQuote, copy.line4],
      [copy.jiraQuote, copy.line3],
    ] as const) {
      expect(html).toContain(quote);
      expect(quote.replace(/^[“„]|[”]$/g, '')).toBe(line);
    }
    // The two buttons are pictures without a script: nothing to press or to focus.
    expect(shown(html, 'hero-approve')).toBe(2);
    expect(html).not.toMatch(/<button[^>]*hero-approve/);
    expect(shown(html, 'hero-undo')).toBe(0);
    expect(shown(html, 'hero-done')).toBe(1);
    expect(html).toContain('<div class="hero-buttons"></div>');
    expect(html).not.toMatch(/style=|data-running|data-lit=/);
  });

  it('shows a product only with a badge: coming while no release connects it', () => {
    const html = renderToStaticMarkup(h(HeroStory, { locale: 'en' }));
    expect(html).toContain(
      '<span>Google Calendar<span class="catalog-badge" data-route="coming">Coming</span></span> · Piotr',
    );
    expect(html).toContain(
      '<span>Jira<span class="catalog-badge" data-route="coming">Coming</span></span> · HARBOR',
    );
  });

  it('gives two demos on one page ids of their own, in both languages', () => {
    for (const locale of ['en', 'pl'] as const) {
      const html = renderToStaticMarkup(
        h(Fragment, null, h(HeroStory, { locale }), h(HeroStory, { locale, id: 'second' })),
      );
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
      expect(ids.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, id] of html.matchAll(/aria-(?:labelledby|describedby)="([^"]+)"/g))
        expect(ids).toContain(id);
    }
  });

  it('shows its texts as text, never as HTML', () => {
    const markup = '<img src=x onerror=alert(1)>';
    const html = render({ title: markup, line1: markup, mailQuote: markup });
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('keeps Undo for 10 seconds after a mail and 6 after a ticket or an invite with guests', () => {
    // Claim `actions-undo` and the spec, "Feature pages".
    expect(UNDO_SECONDS).toEqual({ mail: 10, cal: 6, jira: 6 });
  });

  it('approves, takes back and settles one card without touching the others', () => {
    expect(phaseOf(START)).toBe('rec');
    expect(phaseOf(FINAL)).toBe('ready');
    const review = { ...FINAL, approved: [] };
    expect(phaseOf(review)).toBe('ready');
    const all = CARDS.reduce(approve, review);
    expect(phaseOf(all)).toBe('done');
    expect(approve(all, 'mail')).toBe(all);
    const settled = settle(all, 'mail');
    expect(settled.settled).toEqual(['mail']);
    const back = undo(settled, 'mail');
    expect(back).toMatchObject({ approved: ['cal', 'jira'], settled: [] });
    // A window that ends after Undo was pressed changes nothing.
    expect(settle(back, 'mail')).toBe(back);
  });
});
