import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Header } from '@/components/shell/Header';
import { LanguageLink } from '@/components/shell/LanguageLink';
import { claims } from '@/content/claims';
import { descriptions, direct, links, menu, shellText, type NavId } from '@/content/nav';
import { pages, publishedPages, type PageId } from '@/content/pages';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { isVisible, navItem } from '@/lib/nav';
import { pathFor } from '@/lib/seo';

const download = { href: '/Lintel.dmg' };
const header = (locale: Locale, page: PageId, more: object = {}) =>
  renderToStaticMarkup(h(Header, { locale, page, download, ...more }));
const whole = { groups: menu, direct };
const text = (html: string) => html.replace(/<[^>]+>/g, '');
const anchors = (html: string) => html.match(/<a\b[^>]*>/g) ?? [];
const href = (tag: string) => tag.match(/href="([^"]*)"/)?.[1] ?? '';
const entries = Object.keys(descriptions) as NavId[];

describe.each(locales)('the header in %s', (locale) => {
  it('links to published pages only', () => {
    const allowed = [
      '#main',
      download.href,
      links.security.href,
      // An anchor exists when its page does.
      ...(isVisible('source') ? [navItem(locale, 'source').href] : []),
      ...locales.flatMap((l) => publishedPages.map((page) => pathFor(l, page.id))),
    ];
    const found = anchors(header(locale, 'home')).map(href);
    expect(found.filter((address) => !allowed.includes(address))).toEqual([]);
    expect(found).toContain(pathFor(locale, 'legal'));
  });

  it('hides a group with no published page, its columns too, on both menus', () => {
    const shown = text(header(locale, 'home'));
    for (const group of menu) {
      const visible = [...(group.hub ? [group.hub] : []), ...group.columns.flatMap((c) => c.items)];
      // Once in the panels and once in the phone menu, or nowhere.
      expect(shown.split(group.label[locale]).length - 1, group.id).toBe(
        visible.some(isVisible) ? 2 : 0,
      );
      for (const column of group.columns)
        if (!column.items.some(isVisible)) expect(shown).not.toContain(column.title[locale]);
    }
  });

  it('has no menu at all when nothing is published, and still has the controls', () => {
    const html = header(locale, 'home', { groups: [], direct: [] });
    expect(html).not.toContain('aria-expanded');
    expect(html).not.toContain('<ul');
    expect(html).toContain('theme-btn');
    expect(html).toContain(`href="${pathFor(otherLocale(locale), 'home')}"`);
  });

  it('gives every entry a real link in the panels and in the phone menu', () => {
    const html = header(locale, 'home', whole);
    // The download buttons lead to a page on a phone; the entries of the menus are counted without them.
    const found = anchors(html)
      .filter((tag) => !tag.includes('data-download='))
      .map(href);
    const ids: NavId[] = [...pages.map((page) => page.id), ...(Object.keys(links) as NavId[])];
    for (const id of ids) {
      const { href: address, label } = navItem(locale, id);
      const times = found.filter((other) => other === address).length;
      if (id !== 'home') expect(times, address).toBe(id === 'privacy' ? 4 : 2);
      // v7 printed the target under each link; the site does not.
      expect(text(html)).not.toContain(address);
      if (id !== 'home') expect(text(html)).toContain(label);
    }
    expect(found.filter((address) => address === '' || address === '#')).toEqual([]);
  });

  it('has a button for a phone beside each that fetches the file, where the page exists', () => {
    const phone = (page: PageId) =>
      anchors(header(locale, page))
        .filter((tag) => tag.includes('data-download="page"'))
        .map(href);
    // In the bar and in the phone menu.
    const page = pathFor(locale, 'download');
    expect(phone('home')).toEqual(isVisible('download') ? [page, page] : []);
    expect(phone('download')).toEqual([]);
  });

  it('has the theme control in the bar and in the phone menu, and leaves motion to the footer', () => {
    const html = header(locale, 'home', whole);
    expect(html.split(`aria-label="${shellText.themeSys[locale]}"`).length - 1).toBe(2);
    const names = [...html.matchAll(/aria-label="([^"]+)"/g)].map((match) => match[1]);
    for (const name of names) expect(name).not.toMatch(/motion|ruch|animac/i);
  });

  it('marks the links to the page itself', () => {
    const current = anchors(header(locale, 'legal', whole)).filter((tag) =>
      tag.includes('aria-current="page"'),
    );
    expect(current.map(href)).toEqual([pathFor(locale, 'legal'), pathFor(locale, 'legal')]);
  });

  it('has no Beta label on the download buttons of the bar and of the phone menu', () => {
    // Owner decision 2026-12-19: "Beta" appears nowhere in the v7 look.
    const html = header(locale, 'home');
    const buttons = anchors(html).filter((tag) => href(tag) === download.href);
    expect(buttons).toHaveLength(2);
    expect(html).not.toContain('Beta');
    expect(html).not.toContain('chip-beta');
  });

  it('uses each id once, and every reference leads to one', () => {
    const html = header(locale, 'home', whole);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/ aria-(?:controls|labelledby)="([^"]+)"/g))
      expect(ids).toContain(target);
    expect(html).not.toMatch(/ style=/);
  });
});

describe('the language link', () => {
  it.each(pages.map((page) => page.id))('leads from %s to the same page', (page) => {
    for (const locale of locales) {
      const other = otherLocale(locale);
      const html = renderToStaticMarkup(h(LanguageLink, { locale, page }));
      expect(anchors(html).map(href)).toEqual([pathFor(other, page)]);
      expect(anchors(html)[0]).toContain(`hrefLang="${other}"`);
      expect(anchors(html)[0]).toContain(` lang="${other}"`);
    }
  });
});

it.each(locales)(
  'the labels that the owner settled are the ones of the copy deck (%s)',
  (locale) => {
    const deck = readFileSync(
      new URL(`../../docs/redesign/copy/home.${locale}.md`, import.meta.url),
      'utf8',
    );
    const copy = (key: string) =>
      deck
        .split('\n')
        .find((row) => row.startsWith(`| \`${key}\``))
        ?.split('|')[2]
        ?.trim();
    const compare = menu.find(({ id }) => id === 'compare');
    expect(links.security.label[locale]).toBe(copy('nav.page.security.label'));
    expect(compare?.columns[0]?.title[locale]).toBe(copy('nav.group.compare.notes'));
  },
);

describe('menu descriptions', () => {
  it.each(locales)('are the ones of the copy deck (%s)', (locale) => {
    const deck = readFileSync(
      new URL(`../../docs/redesign/copy/home.${locale}.md`, import.meta.url),
      'utf8',
    );
    const rows = [...deck.matchAll(/^\| `nav\.page\.([\w-]+)\.desc`\s*\| (.+?)\s*\|/gm)];
    expect(Object.fromEntries(rows.map(([, id, copy]) => [id, copy]))).toEqual(
      Object.fromEntries(entries.map((id) => [id, descriptions[id]?.text[locale]])),
    );
  });

  it('promise only what a claim covers as soon as they are shown', () => {
    // A preview may show what ships at the launch; such a claim stops `SITE_LIVE` (launch gate).
    const known = claims
      .filter(({ status }) => ['shipped', 'unreleased', 'shipped-at-launch'].includes(status))
      .map(({ id }) => id);
    for (const id of entries.filter(isVisible))
      for (const claim of descriptions[id]?.claims ?? []) expect(known, id).toContain(claim);
  });
});
