import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { ThemeColorTags } from '@/components/shell/ThemeColorTags';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { BOOT_SCRIPT } from '@/lib/boot';
import { isV7 } from '@/lib/design';
import { pathFor, siteViewport } from '@/lib/seo';

// The legacy 404 page has no `color-scheme` tag, as in production today.
export const viewport: Viewport = isV7 ? siteViewport : {};

export const metadata: Metadata = {
  title: 'Lintel',
  robots: { index: false, follow: false },
};

/**
 * Cloudflare Pages serves one root `404.html` for every unknown path and cannot tell the locale, so
 * the page speaks both languages and links to both homes. The v7 page has the head script, so a stored
 * theme also applies here, but no controls. The legacy page is dark, with no script and no tags, as today.
 */
export default function GlobalNotFound() {
  const body = (
    <body>
      <main id="main" className="nf wrap">
        <h1 className="h-lg">{en.notFound.title}</h1>
        <p className="lead">
          {en.notFound.text}{' '}
          <Link href={pathFor('en', 'home')} prefetch={false}>
            {en.notFound.home}
          </Link>
        </p>
        <p className="lead" lang="pl">
          {pl.notFound.title}. {pl.notFound.text}{' '}
          <Link href={pathFor('pl', 'home')} prefetch={false}>
            {pl.notFound.home}
          </Link>
        </p>
      </main>
    </body>
  );
  if (!isV7)
    return (
      <html lang="en" data-theme="dark">
        {body}
      </html>
    );
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeColorTags />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      {body}
    </html>
  );
}
