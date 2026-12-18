import { THEME_COLORS, themes } from '@/lib/theme';

/**
 * The two `theme-color` tags, one per system theme. Put them in <head> before the head script, which
 * gives both the colour of a stored or requested theme.
 *
 * Not in Next's `viewport` export: React hoists such a `<meta>` and finds it again by its `content`, so
 * after the script's change it would add a third one. With `itemProp` React leaves the tag where it is
 * and keeps the attributes it has.
 */
export function ThemeColorTags() {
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
