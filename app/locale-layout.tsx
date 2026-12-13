import type { Metadata } from 'next';
import { ThemeColorTags } from '@/components/shell/ThemeColorTags';
import { BOOT_SCRIPT } from '@/lib/boot';
import type { Locale } from '@/lib/i18n';
import { siteUrl } from '@/lib/site';

export { siteViewport as viewport } from '@/lib/seo';

/** Only what is the same on every page: each template builds its own title, canonical and alternates. */
export const metadata: Metadata = { metadataBase: new URL(siteUrl(process.env)) };

/**
 * The document of one language, shared by `app/en/layout.tsx` and `app/pl/layout.tsx`. It imports no
 * stylesheet: each template imports its own, so no page loads another template's CSS.
 */
export function localeLayout(locale: Locale) {
  return function LocaleLayout({ children }: { children: React.ReactNode }) {
    return (
      // The head script adds its attributes before React hydrates, so React must not compare them.
      <html lang={locale} suppressHydrationWarning>
        <head>
          <ThemeColorTags />
          <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        </head>
        <body>{children}</body>
      </html>
    );
  };
}
