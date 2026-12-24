import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import type { Metadata } from 'next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { pagesOf, pathFor } from '@/content/pages';
import { V7_ICONS, iconsFor, v7OgImagePath } from '@/lib/design-assets';
import { locales } from '@/lib/i18n';
import { fromSnapshot } from '@/lib/release';
import { digest, ogHtml, pageTitle } from '@/scripts/lib/og-v7.mjs';
import recorded from '../fixtures/og-v7.json';

const bytesOf = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url));

function pngSize(path: string) {
  const bytes = bytesOf(path);
  expect(bytes.subarray(1, 4).toString('ascii'), path).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const v7Pages = pagesOf('v7').filter(({ published }) => published);
const v7Pictures = v7Pages.flatMap(({ id }) => locales.map((locale) => ({ id, locale })));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('@/templates/home-route');
  vi.doUnmock('@/templates/legal-route');
  vi.resetModules();
});

/** Modules as a build with this look evaluates them. */
function useDesign(design: 'v7' | undefined) {
  vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', design);
  vi.resetModules();
}

describe('committed raster assets', () => {
  it('has a 1200x630 Open Graph image per locale', () => {
    for (const locale of locales)
      expect(pngSize(`public/og/${locale}.png`)).toEqual({ width: 1200, height: 630 });
  });

  it('has the app icons at their sizes', () => {
    expect(pngSize('public/icons/icon-192.png')).toEqual({ width: 192, height: 192 });
    expect(pngSize('public/icons/icon-512.png')).toEqual({ width: 512, height: 512 });
    expect(pngSize('app/apple-icon.png')).toEqual({ width: 180, height: 180 });
  });

  it('leaves the files that production has today as they are, until step 5.5', () => {
    const sha = (path: string) =>
      createHash('sha256').update(bytesOf(path)).digest('hex').slice(0, 16);
    expect(
      Object.fromEntries(
        [
          'public/og/en.png',
          'public/og/pl.png',
          'public/icons/icon-192.png',
          'public/icons/icon-512.png',
          'app/apple-icon.png',
          'app/icon.svg',
        ].map((path) => [path, sha(path)]),
      ),
    ).toMatchInlineSnapshot(`
      {
        "app/apple-icon.png": "d19680f80ceca2bc",
        "app/icon.svg": "26fa89baae48c636",
        "public/icons/icon-192.png": "30cd400b6d4c7145",
        "public/icons/icon-512.png": "a2815de66d84468f",
        "public/og/en.png": "ce166d0b6fd97f59",
        "public/og/pl.png": "9e6a23055c78e8cb",
      }
    `);
  });
});

describe('the v7 sharing images (step 5.2)', () => {
  it('has one for every v7 page in both languages, and no other', () => {
    const names = v7Pictures.map(({ id, locale }) => v7OgImagePath(locale, id).split('/').at(-1)!);
    expect(readdirSync(new URL('../../public/og/v7', import.meta.url)).sort()).toEqual(
      names.sort(),
    );
  });

  it('are 1200x630 and at most 150 KB', () => {
    for (const { id, locale } of v7Pictures) {
      const path = `public${v7OgImagePath(locale, id)}`;
      expect(pngSize(path), path).toEqual({ width: 1200, height: 630 });
      expect(bytesOf(path).length, path).toBeLessThanOrEqual(150 * 1024);
    }
  });

  it('show the title of the page as it is now (run pnpm assets)', async () => {
    const current: Record<string, { html: string; png: string }> = {};
    for (const { id, locale } of v7Pictures)
      current[`${id}-${locale}`] = {
        html: digest(ogHtml(await pageTitle(locale, id))),
        png: digest(bytesOf(`public${v7OgImagePath(locale, id)}`)),
      };
    expect(current).toEqual(recorded);
  });

  it('use token colours only, and no title says AI or Beta', async () => {
    const { color } = JSON.parse(bytesOf('docs/redesign/tokens.dtcg.json').toString()) as {
      color: { palette: Record<string, { $value?: { hex: string } }> };
    };
    const palette = Object.values(color.palette).flatMap(({ $value }) => $value?.hex ?? []);
    for (const { id, locale } of v7Pictures) {
      const title = await pageTitle(locale, id);
      expect(title, `${id}-${locale}`).not.toMatch(/\b(AI|beta)\b/i);
      for (const hex of ogHtml(title).match(/#[0-9a-f]{3,8}\b/gi) ?? [])
        expect(palette, `${id}-${locale} ${hex}`).toContain(hex.toLowerCase());
    }
  });

  it('are what each page names, with size and an alt that is its title in its language', async () => {
    useDesign('v7');
    vi.doMock('@/templates/home-route', () => import('@/templates/home'));
    vi.doMock('@/templates/legal-route', () => import('@/templates/legal'));
    type Route = {
      generateMetadata: (props: { params: Promise<{ leaf: string }> }) => Promise<Metadata>;
    };
    const routes = import.meta.glob<Route>('/app/{en,pl}/**/page.tsx');
    for (const { id, locale } of v7Pictures) {
      const url = pathFor(locale, id);
      const file = `/app${url}page.tsx`;
      const load = routes[file] ?? routes[file.replace(/[^/]+\/page\.tsx$/, '[leaf]/page.tsx')];
      const route = await load!();
      const metadata = await route.generateMetadata({
        params: Promise.resolve({ leaf: url.split('/').at(-2)! }),
      });
      const image = {
        url: `/og/v7/${id}-${locale}.png`,
        width: 1200,
        height: 630,
        alt: await pageTitle(locale, id),
      };
      expect(metadata.openGraph?.images, url).toEqual([image]);
      expect(metadata.twitter?.images, url).toEqual([image]);
    }
  });
});

describe('the v7 icons and the logo', () => {
  it('has each icon at its size', () => {
    for (const [path, size] of [
      [V7_ICONS.png192, 192],
      [V7_ICONS.png512, 512],
      [V7_ICONS.apple, 180],
      [V7_ICONS.logo, 512],
    ] as const)
      expect(pngSize(`public${path}`), path).toEqual({ width: size, height: size });
  });

  it('takes Hum on a dark tile from the brand files, and the Lintel mark as the logo', () => {
    const brand = (file: string) => bytesOf(`docs/brand/hum/assets/icons/${file}`);
    expect(bytesOf(`public${V7_ICONS.tab}`)).toEqual(brand('icon-b-small.svg'));
    expect(bytesOf(`public${V7_ICONS.full}`)).toEqual(brand('icon-b.svg'));
    expect(bytesOf(`public${V7_ICONS.logo}`)).toEqual(bytesOf('public/icons/icon-512.png'));
  });

  it('links them in v7 only; the legacy look keeps the files of `app/`', () => {
    expect(iconsFor('legacy')).toEqual({});
    expect(iconsFor('v7').icons).toEqual({
      icon: [{ url: V7_ICONS.tab, type: 'image/svg+xml', sizes: 'any' }],
      apple: [{ url: V7_ICONS.apple, type: 'image/png', sizes: '180x180' }],
    });
  });

  // `HUM.md`: the simplified tab drawing must not be offered at large sizes, and the logo is not Hum.
  it.each([
    {
      design: undefined,
      icons: ['/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png'],
      logo: '/icons/icon-512.png',
    },
    {
      design: 'v7' as const,
      icons: [V7_ICONS.full, V7_ICONS.png192, V7_ICONS.png512],
      logo: V7_ICONS.logo,
    },
  ])('names them in the manifest and in JSON-LD ($design)', async ({ design, icons, logo }) => {
    useDesign(design);
    const { default: manifest } = await import('@/app/manifest');
    const { aboutGraph } = await import('@/lib/jsonld');
    expect(manifest().icons?.map(({ src }) => src)).toEqual(icons);
    const graph = aboutGraph({
      site: 'https://lintelapp.com',
      locale: 'en',
      brand: 'Lintel',
      release: fromSnapshot(),
    });
    const logos = graph['@graph'].flatMap((node) =>
      typeof node === 'object' && 'logo' in node ? [node.logo] : [],
    );
    expect(logos).toEqual([`https://lintelapp.com${logo}`]);
  });
});
