import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { direct, footer, links, menu } from '@/content/nav';
import { pages, publishedPages, type PageId } from '@/content/pages';
import { locales, type Locale } from '@/lib/i18n';
import { navItem, visibleDirect, visibleFooter, visibleMenu } from '@/lib/nav';
import { pathFor } from '@/lib/seo';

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
  }))
  // The table is the prototype as accepted; the owner renamed this link on 2026-12-13.
  .map((row) =>
    row.id === 'security' ? { ...row, label: { ...row.label, pl: 'Bezpieczeństwo' } } : row,
  );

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
      // the test pages (also the ones below it), which `scripts/postbuild.mjs` never leaves in `out/`
      .filter((route) => !/^fixtures(\/|$)/.test(route));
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

describe.each(['mobile', 'desktop'])('Lighthouse %s', (profile) => {
  const { collectionGroups, ci } = createRequire(import.meta.url)(
    `../../lighthouserc.${profile}.cjs`,
  );

  it('audits both homes, one English URL per other published template, and published Polish Granola', () => {
    const home = publishedPages.find(({ template }) => template === 'home');
    const granola = publishedPages.find(({ id }) => id === 'vs-granola');
    const scope = publishedPages.filter(({ template }) => template !== 'home');
    const templates = new Set(scope.map(({ template }) => template));
    const expected = [
      ...(home ? locales.map((locale) => [pathFor(locale, home.id), 5]) : []),
      ...Array.from(templates, (template) => [
        pathFor('en', scope.find((page) => page.template === template)!.id),
        3,
      ]),
      ...(granola ? [[pathFor('pl', granola.id), 3]] : []),
    ];
    const actual = collectionGroups.flatMap(
      ({ url, numberOfRuns }: { url: string[]; numberOfRuns: number }) =>
        url.map((address) => [new URL(address).pathname, numberOfRuns]),
    );
    expect(actual).toEqual(expected);
  });

  it('uses the step 0.11 Lighthouse thresholds on the median run', () => {
    expect(ci.assert).toEqual({
      assertMatrix: [
        {
          aggregationMethod: 'median-run',
          assertions: {
            'categories:performance': ['error', { minScore: 0.95 }],
            'categories:accessibility': ['error', { minScore: 1 }],
            'categories:best-practices': ['error', { minScore: 1 }],
            'categories:seo': ['error', { minScore: 1 }],
            'cumulative-layout-shift': ['error', { maxNumericValue: 0 }],
            'total-blocking-time': ['error', { maxNumericValue: 150 }],
            'largest-contentful-paint': ['error', { maxNumericValue: 1800 }],
          },
        },
        {
          aggregationMethod: 'median-run',
          assertions: {
            'categories:performance': ['warn', { minScore: 0.99 }],
            'largest-contentful-paint': ['warn', { maxNumericValue: 1500 }],
          },
        },
      ],
    });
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
