import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { direct, footer, links, menu } from '@/content/nav';
import { pages, pagesOf, publishedPages, v7OnlyPaths, type PageId } from '@/content/pages';
import { designOf } from '@/lib/design';
import { locales, type Locale } from '@/lib/i18n';
import { navItem, visibleDirect, visibleFooter, visibleMenu } from '@/lib/nav';
import { pathFor } from '@/lib/seo';
import { publicPages, v7Pages } from '../support/public-pages';

const root = new URL('../../', import.meta.url);
/** Whether these tests see the registry of a v7 build (CI) or of a legacy one. */
const v7 = designOf(process.env.NEXT_PUBLIC_SITE_DESIGN) === 'v7';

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

  it('publishes the pages that exist, and without the v7 flag only those of the legacy look (D1)', () => {
    const published = (design?: string) =>
      pagesOf(design)
        .filter((p) => p.published)
        .map((p) => p.id);
    // Exactly `v7`, as in `designOf`.
    for (const design of [undefined, '', 'legacy', 'V7', '1']) {
      expect(designOf(design)).toBe('legacy');
      expect(published(design), String(design)).toEqual(publicPages(false).map((p) => p.page));
    }
    expect(published('v7')).toEqual(publicPages(true).map((p) => p.page));
    expect(publishedPages.map((p) => p.id)).toEqual(published(process.env.NEXT_PUBLIC_SITE_DESIGN));
  });

  it('names the pages that only v7 has, for postbuild to move out of a legacy build', async () => {
    const left = (design?: string) => {
      vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', design);
      vi.resetModules();
      return import('@/content/pages').then((module) => module.v7OnlyPaths);
    };
    expect(await left('v7')).toEqual([]);
    expect(await left(undefined)).toEqual(v7Pages.flatMap(({ en, pl }) => [en, pl]));
    vi.unstubAllEnvs();
    // The lists of one build never overlap.
    for (const { id } of publishedPages) expect(v7OnlyPaths).not.toContain(pathFor('en', id));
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
      // The route files are the same for every look; a legacy build exports them all and postbuild sorts them.
      const paths = pagesOf('v7')
        .filter((p) => p.published)
        .map((p) => p.path[locale]);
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

  it('has no route handlers or middleware: a static export has no API routes', () => {
    const handlers = readdirSync(new URL('app/', root), { recursive: true, encoding: 'utf8' })
      .map((file) => `app/${String(file).replaceAll('\\', '/')}`)
      .filter((file) => /\/route\.(?:ts|tsx|js|jsx|mjs)$/.test(file));
    for (const name of ['middleware.ts', 'middleware.js', 'middleware.mts', 'middleware.mjs'])
      if (existsSync(new URL(name, root))) handlers.push(name);
    expect(handlers).toEqual([]);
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
    const built = publicPages(v7).map((p) => p.page);
    const product = (columns: Parameters<typeof items>[0]) => {
      const ids = items(columns).filter((id) => built.includes(id as PageId));
      return ids.length ? ids : undefined;
    };
    const inMenu = product(menu.find((g) => g.id === 'product')!.columns);
    const inFooter = product(footer.filter((c) => c.id === 'prod'));
    // The comparisons: the group stands while the hub is published, with what is published under it.
    const hub = built.includes('vs');
    const compared = product(menu.find((g) => g.id === 'compare')!.columns) ?? [];
    const comparedInFooter = product(footer.filter((c) => c.id === 'cmp'));
    expect(inMenu).toEqual(v7 ? expect.arrayContaining(['dictation']) : undefined);
    expect(visibleMenu().map((g) => ({ id: g.id, hub: g.hub, items: items(g.columns) }))).toEqual([
      ...(inMenu ? [{ id: 'product', hub: undefined, items: inMenu }] : []),
      ...(hub ? [{ id: 'compare', hub: 'vs', items: compared }] : []),
      {
        id: 'resources',
        hub: undefined,
        items: v7
          ? ['docs', 'faq', 'privacy', 'security', 'legal', 'about', 'source']
          : ['privacy', 'security', 'legal'],
      },
    ]);
    expect(visibleFooter().map((c) => ({ id: c.id, items: c.items }))).toEqual([
      ...(inFooter ? [{ id: 'prod', items: inFooter }] : []),
      ...(comparedInFooter ? [{ id: 'cmp', items: comparedInFooter }] : []),
      {
        id: 'res',
        items: v7
          ? ['docs', 'faq', 'privacy', 'security', 'legal', 'about', 'source']
          : ['privacy', 'security', 'legal'],
      },
    ]);
    expect(direct).toEqual(['privacy']);
    expect(visibleDirect()).toEqual(['privacy']);
  });
});
