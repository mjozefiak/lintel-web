import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Footer } from '@/components/shell/Footer';
import { claims } from '@/content/claims';
import { footer as columns, links, shellText, type NavId } from '@/content/nav';
import { pages, publishedPages, type PageId } from '@/content/pages';
import { locales, otherLocale, type Locale } from '@/lib/i18n';
import { isVisible, navItem } from '@/lib/nav';
import { pathFor } from '@/lib/seo';

const footer = (locale: Locale, page: PageId, more: object = {}) =>
  renderToStaticMarkup(h(Footer, { locale, page, ...more }));
const whole = { columns };
const text = (html: string) => html.replace(/<[^>]+>/g, '');
const anchors = (html: string) => html.match(/<a\b[^>]*>/g) ?? [];
const href = (tag: string) => tag.match(/href="([^"]*)"/)?.[1] ?? '';
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe.each(locales)('the footer in %s', (locale) => {
  it('links every published page, and nothing that does not exist (R16)', () => {
    for (const { id } of publishedPages) {
      const found = anchors(footer(locale, id)).map(href);
      const published = publishedPages.map((page) => pathFor(locale, page.id));
      for (const address of published) expect(found).toContain(address);
      // An anchor exists when its page does.
      const anchored = isVisible('source') ? [navItem(locale, 'source').href] : [];
      const allowed = [
        ...published,
        ...anchored,
        pathFor(otherLocale(locale), id),
        links.security.href,
        '#top',
      ];
      expect(found.filter((address) => !allowed.includes(address))).toEqual([]);
    }
  });

  it('hides a column with no published page', () => {
    const shown = text(footer(locale, 'home'));
    for (const { title, items } of columns)
      if (items.some(isVisible)) expect(shown).toContain(title[locale]);
      else expect(shown).not.toContain(title[locale]);
  });

  it('gives every page and link one entry once all are published', () => {
    const html = footer(locale, 'home', whole);
    const found = anchors(html).map(href);
    const ids: NavId[] = [...pages.map(({ id }) => id), ...(Object.keys(links) as NavId[])];
    for (const id of ids) {
      const { href: address, label } = navItem(locale, id);
      expect(found.filter((other) => other === address).length, address).toBe(1);
      if (id !== 'home') expect(text(html)).toContain(label);
    }
    expect(found.filter((address) => address === '' || address === '#')).toEqual([]);
  });

  it('marks the link to the page itself', () => {
    const current = anchors(footer(locale, 'legal')).filter((tag) =>
      tag.includes('aria-current="page"'),
    );
    expect(current.map(href)).toEqual([pathFor(locale, 'legal')]);
  });

  it('carries the llama.cpp credit and the trademark line (R24)', () => {
    const shown = text(footer(locale, 'home'));
    expect(shown).toContain(shellText.credLlama[locale]);
    expect(shown).toContain('github.com/ggml-org/llama-brand');
    expect(shown).toContain(shellText.credMarks[locale]);
    expect(shown).toContain('OpenAI');
  });

  it('has the theme and motion controls, the language link and the year of the build', () => {
    const html = footer(locale, 'home');
    for (const name of [shellText.motion, shellText.theme])
      expect(html).toContain(`role="group" aria-label="${name[locale]}"`);
    expect(html).toContain(`hrefLang="${otherLocale(locale)}"`);
    expect(text(html)).toContain(`© ${new Date().getFullYear()} Lintel`);
  });

  it('has the one motion control, as a group: no icon button, with nothing left of it', () => {
    const html = footer(locale, 'home');
    expect(html.match(/pick-motion/g)).toHaveLength(1);
    expect(html).toContain(`<p class="pick-note"`);
    expect(html).not.toContain('motion-btn');
    for (const file of ['styles/base.css', 'styles/shell.css', 'app/globals.css'])
      expect(read(file), file).not.toContain('motion-btn');
    for (const key of ['motionPause', 'motionPlay']) expect(shellText).not.toHaveProperty(key);
  });

  it('leaves llms.txt out until the file exists (step 5.1)', () => {
    expect(footer(locale, 'home', whole)).not.toContain('llms.txt');
  });

  it('has a named way back to the top, with a seat for Hum that says nothing', () => {
    const html = footer(locale, 'home');
    expect(anchors(html).filter((tag) => href(tag) === '#top')).toHaveLength(2);
    expect(html).toContain(`aria-label="${shellText.toTop[locale]}"`);
    expect(html).toMatch(/<div id="corner-seat"[^>]* aria-hidden="true"><\/div>/);
  });

  it('waits with the back-to-top button for Hum only on a page with a journey (L0 2026-12-19)', () => {
    // Rendered by the server, so that the button is not there before the script: it comes with Hum's landing.
    expect(footer(locale, 'home')).not.toContain('data-gated');
    expect(footer(locale, 'home', { journey: true })).toMatch(/<div class="corner" data-gated=""/);
  });

  it('uses each id once, every reference leads to one, and no markup has a style', () => {
    const html = footer(locale, 'home', whole);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/ aria-labelledby="([^"]+)"/g))
      expect(ids).toContain(target);
    expect(html).not.toMatch(/ style=/);
  });

  it('says what the copy deck says', () => {
    const deck = Object.fromEntries(
      [
        ...read(`docs/redesign/copy/home.${locale}.md`).matchAll(
          /^\| `footer\.([\w.-]+)`\s*\| (.+?)\s*\|/gm,
        ),
      ].map(([, key, copy]) => [key, copy]),
    );
    const [product, compare, alternatives, resources] = columns.map(({ title }) => title[locale]);
    expect(deck).toMatchObject({
      brand: shellText.fbrand[locale],
      'nav.aria': shellText.footNav[locale],
      'col.product': product,
      'col.compare': compare,
      'col.alternatives': alternatives,
      'col.resources': resources,
      copyright: shellText.copyright[locale],
      note: shellText.fnote[locale],
      top: shellText.toTop[locale],
      'motion.aria': shellText.motion[locale],
      'motion.on': shellText.mOn[locale],
      'motion.paused': shellText.mPaused[locale],
      'theme.aria': shellText.theme[locale],
      'theme.system': shellText.tSys[locale],
      'theme.light': shellText.tLight[locale],
      'theme.dark': shellText.tDark[locale],
      'credit.llama': shellText.credLlama[locale],
      'credit.marks': shellText.credMarks[locale],
    });
  });
});

it('promises only what a claim covers as soon as a published page has the footer', () => {
  // Every page and shared component, not just `templates/`; the test pages below `fixtures/` do not count.
  const sources = (dir: string): string[] =>
    readdirSync(new URL(`../../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap(
      (entry) =>
        entry.isDirectory()
          ? entry.name === 'fixtures'
            ? []
            : sources(`${dir}/${entry.name}`)
          : /\.tsx?$/.test(entry.name) && !entry.name.startsWith('fixtures')
            ? [`${dir}/${entry.name}`]
            : [],
    );
  const users = ['app', 'components', 'templates']
    .flatMap(sources)
    .filter((file) => read(file).includes('shell/Footer'));
  // Only v7 pages have this footer, and production has none of them (D1). Their previews may show what
  // ships at launch, which holds `SITE_LIVE` until then (AGENTS.md, page copy).
  const known = claims
    .filter(({ status }) => ['shipped', 'unreleased', 'shipped-at-launch'].includes(status))
    .map(({ id }) => id);
  // The claims of `footer.brand` and `footer.note` in the copy deck.
  const needed = ['hero-notes', 'actions-prepare', 'dictate', 'site-no-trackers'];
  if (users.length > 0) expect(known, users.join()).toEqual(expect.arrayContaining(needed));
});
