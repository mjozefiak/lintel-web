// The sharing images and icons that only the v7 look has (step 5.2). Production keeps `/og/{en,pl}.png`
// and today's icons until step 5.5, so these live under their own folders, which `scripts/postbuild.mjs`
// takes out of a build with the legacy look. Plain Node reads this file too (postbuild and
// `scripts/assets.mjs`), so it has no runtime imports and erasable types only.
import type { Metadata } from 'next';
import type { Locale, PageId } from '../content/pages';
import type { Design } from './design';

export const V7_ASSET_FOLDERS = ['/og/v7/', '/icons/v7/'] as const;

/** One picture per page and language: it shows the title of that page. */
export const v7OgImagePath = (locale: Locale, page: PageId) => `/og/v7/${page}-${locale}.png`;

/** Option B of `docs/brand/hum/HUM.md`, Hum on a dark tile. `logo` is the Lintel mark, never Hum. */
export const V7_ICONS = {
  /** The simplified 32 px drawing, sharp at tab sizes. */
  tab: '/icons/v7/icon-small.svg',
  /** The full drawing, for the sizes above that. */
  full: '/icons/v7/icon.svg',
  png192: '/icons/v7/icon-192.png',
  png512: '/icons/v7/icon-512.png',
  apple: '/icons/v7/apple-icon.png',
  logo: '/icons/v7/lintel-logo-512.png',
} as const;

/**
 * The `icons` of a document. The legacy look says nothing, so Next links `app/icon.svg` and
 * `app/apple-icon.png` as today. Any `icons` here replaces both of those links.
 */
export function iconsFor(design: Design): Pick<Metadata, 'icons'> {
  if (design !== 'v7') return {};
  return {
    icons: {
      icon: [{ url: V7_ICONS.tab, type: 'image/svg+xml', sizes: 'any' }],
      apple: [{ url: V7_ICONS.apple, type: 'image/png', sizes: '180x180' }],
    },
  };
}
