import type { Metadata } from 'next';
import { ThemeColorTags } from '@/components/shell/ThemeColorTags';
import { BOOT_SCRIPT } from '@/lib/boot';
import { design, isV7 } from '@/lib/design';
import { iconsFor } from '@/lib/design-assets';
import type { Locale } from '@/lib/i18n';
import { viewportFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

export const viewport = viewportFor(design);

/** Only what is the same on every page: each template builds its own title, canonical and alternates. */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl(process.env)),
  ...iconsFor(design),
};

/**
 * The document of one language, shared by `app/en/layout.tsx` and `app/pl/layout.tsx`. It imports no
 * stylesheet: each template imports its own, so no page loads another template's CSS.
 */
export function localeLayout(locale: Locale) {
  return function LocaleLayout({ children }: { children: React.ReactNode }) {
    return (
      // The head script adds its attributes before React hydrates, so React must not compare them. The
      // legacy look is dark from the server on, as production is today; v7 follows the system (lib/design.ts).
      <html lang={locale} data-theme={isV7 ? undefined : 'dark'} suppressHydrationWarning>
        <head>
          <ThemeColorTags />
          <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        </head>
        <body>{children}</body>
      </html>
    );
  };
}
