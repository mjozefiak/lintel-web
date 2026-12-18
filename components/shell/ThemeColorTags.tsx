import { isV7 } from '@/lib/design';
import { THEME_COLORS, themes } from '@/lib/theme';

/**
 * The `theme-color` tags. v7 has two, one per system theme; the legacy look has the one dark tag that
 * production has today (`lib/design.ts`). Put them in <head> before the head script, which gives them the
 * colour of a stored or requested theme.
 *
 * Not in Next's `viewport` export: React hoists such a `<meta>` and finds it again by its `content`, so
 * after the script's change it would add a third one. With `itemProp` React leaves the tag where it is
 * and keeps the attributes it has.
 */
export function ThemeColorTags() {
  if (!isV7)
    return (
      <meta
        name="theme-color"
        itemProp="theme-color"
        content={THEME_COLORS.dark}
        suppressHydrationWarning
      />
    );
  return themes.map((theme) => (
    <meta
      key={theme}
      name="theme-color"
      itemProp="theme-color"
      media={`(prefers-color-scheme: ${theme})`}
      content={THEME_COLORS[theme]}
      suppressHydrationWarning
    />
  ));
}
