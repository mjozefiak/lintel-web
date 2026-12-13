import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { direct, footer, links, menu } from '@/content/nav';
import { pages, publishedPages, type PageId } from '@/content/pages';
import { locales, type Locale } from '@/lib/i18n';
import { navItem, visibleDirect, visibleFooter, visibleMenu } from '@/lib/nav';
import { pathFor } from '@/lib/seo';
import { SIZE_PAGES } from '../../scripts/size.mjs';

const root = new URL('../../', import.meta.url);

/** The rows of the accepted sitemap: id, group, EN label, EN path, PL label, PL path, source. */
const table = readFileSync(
  new URL('docs/redesign/prototypes/v7/tools/sitemap-table.md', root),
  'utf8',
)
  .trim()
  .split('\n')
  .slice(2)
  .map((row) => row.split('|').map((cell) => cell.trim().replace(/^`|`$/g, '')))
  .map(([, id, , enLabel, en, plLabel, pl]) => ({
    id,
    label: { en: enLabel, pl: plLabel },
    en,
    pl,
  }));

describe('page registry', () => {
  it('matches the accepted sitemap table: ids, labels and both paths, in order', () => {
    const rows = table.filter((row) => !(row.id! in links));
    expect(rows).toHaveLength(33);
    expect(
      pages.map(({ id, label }) => ({ id, label, en: pathFor('en', id), pl: pathFor('pl', id) })),
    ).toEqual(rows);
  });

  it('uses each id and each path once, in plain ASCII', () => {
    expect(new Set(pages.map((p) => p.id)).size).toBe(pages.length);
    for (const locale of locales) {
      const paths = pages.map((p) => p.path[locale]);
      expect(new Set(paths).size, locale).toBe(paths.length);
      for (const path of paths) expect(path).toMatch(/^$|^[a-z0-9-]+(\/[a-z0-9-]+)?$/);
    }
  });

  it('publishes only the two pages that exist', () => {
    expect(publishedPages.map((p) => p.id)).toEqual(['home', 'legal']);
  });

  it('loads the page and navigation registries in plain Node', () => {
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "await import('./content/pages.ts'); await import('./content/nav.ts');",
      ],
      { cwd: root, encoding: 'utf8' },
    );
    expect(result.status, result.stderr).toBe(0);
  });
});

describe('route folders', () => {
  /** Folders with a `page.tsx` below `app/<locale>`, such as `''` or `vs/[leaf]`. */
  const routes = (locale: Locale) =>
    readdirSync(new URL(`app/${locale}/`, root), { recursive: true, encoding: 'utf8' })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => /(^|\/)page\.tsx$/.test(file))
      .map((file) => file.replace(/\/?page\.tsx$/, ''))
      // the test page, which `scripts/postbuild.mjs` never leaves in `out/`
      .filter((route) => route !== 'fixtures');
  const serves = (route: string, path: string) =>
    new RegExp(`^${route.replace(/\[\w+\]/g, '[^/]+')}$`).test(path);

  it('has exactly one route for each published page and no other route', () => {
    for (const locale of locales) {
      const paths = publishedPages.map((p) => p.path[locale]);
      for (const path of paths)
        expect(
          routes(locale).filter((route) => serves(route, path)),
          `/${locale}/${path}`,
        ).toHaveLength(1);
      for (const route of routes(locale))
        expect(
          paths.some((path) => serves(route, path)),
          `app/${locale}/${route}`,
        ).toBe(true);
    }
  });

  it('has no page outside the language folders except the / redirect', () => {
    const outside = readdirSync(new URL('app/', root), { recursive: true, encoding: 'utf8' })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => /(^|\/)page\.tsx$/.test(file) && !/^(en|pl)\//.test(file));
    expect(outside).toEqual(['(root)/page.tsx']);
  });
});

describe('lists of published URLs outside the registry', () => {
  const urls = publishedPages.flatMap((p) => locales.map((l) => pathFor(l, p.id))).sort();

  it('checks the byte budgets of every published page', () => {
    expect(SIZE_PAGES.map((page: string) => `/${page}/`).sort()).toEqual(urls);
  });

  it('runs Lighthouse on every published page', () => {
    const config = createRequire(import.meta.url)('../../lighthouserc.mobile.cjs');
    const tested = config.ci.collect.url.map((url: string) => new URL(url).pathname);
    expect(tested.sort()).toEqual(urls);
  });
});

describe('navigation', () => {
  const items = (columns: readonly { items: readonly string[] }[]) =>
    columns.flatMap((column) => column.items);
  const everything = [...pages.map((p) => p.id), ...Object.keys(links)].filter(
    (id) => id !== 'home',
  );

  it('lists every page except home, and both links, once in the menu and once in the footer', () => {
    const inMenu = menu.flatMap((group) => [
      ...(group.hub ? [group.hub] : []),
      ...items(group.columns),
    ]);
    expect(inMenu.sort()).toEqual([...everything].sort());
    expect(items(footer).sort()).toEqual([...everything].sort());
  });

  it('leads to the addresses of the sitemap table in both languages', () => {
    for (const row of table)
      for (const locale of locales)
        expect(navItem(locale, row.id as PageId), `${locale} ${row.id}`).toEqual({
          label: row.label[locale],
          href: row[locale],
        });
  });

  it('shows published pages only and drops empty columns and groups', () => {
    expect(visibleMenu().map((g) => ({ id: g.id, hub: g.hub, items: items(g.columns) }))).toEqual([
      { id: 'resources', hub: undefined, items: ['security', 'legal'] },
    ]);
    expect(visibleFooter().map((c) => ({ id: c.id, items: c.items }))).toEqual([
      { id: 'res', items: ['security', 'legal'] },
    ]);
    expect(direct).toEqual(['privacy']);
    expect(visibleDirect()).toEqual([]);
  });
});
