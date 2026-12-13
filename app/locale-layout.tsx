import type { Metadata, Viewport } from 'next';
import type { Locale } from '@/lib/i18n';
import { THEME_COLORS } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { THEME_BOOTSTRAP } from '@/lib/theme';

// The site is dark unless the visitor picks light (no prefers-color-scheme switch), so one theme color.
export const viewport: Viewport = { themeColor: THEME_COLORS.dark, colorScheme: 'dark' };

/** Only what is the same on every page: each template builds its own title, canonical and alternates. */
export const metadata: Metadata = { metadataBase: new URL(siteUrl(process.env)) };

/**
 * The document of one language, shared by `app/en/layout.tsx` and `app/pl/layout.tsx`. It imports no
 * stylesheet: each template imports its own, so no page loads another template's CSS.
 */
export function localeLayout(locale: Locale) {
  return function LocaleLayout({ children }: { children: React.ReactNode }) {
    return (
      <html lang={locale} data-theme="dark">
        <head>
          <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        </head>
        <body>{children}</body>
      </html>
    );
  };
}
