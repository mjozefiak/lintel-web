import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import '../globals.css';
import '../demos.css';
import { getMessages, isLocale, locales } from '@/lib/i18n';
import { THEME_COLORS, pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { THEME_BOOTSTRAP } from '@/lib/theme';

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// The site is dark unless the visitor picks light (no prefers-color-scheme switch), so one theme color.
export const viewport: Viewport = { themeColor: THEME_COLORS.dark, colorScheme: 'dark' };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    metadataBase: new URL(siteUrl(process.env)),
    ...pageMetadata({
      locale,
      page: '',
      title: messages.meta.title,
      description: messages.meta.description,
      siteName: messages.nav.brand,
      imageAlt: messages.meta.title,
      env: process.env,
    }),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} data-theme="dark">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
