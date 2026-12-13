import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { ThemeColorTags } from '@/components/shell/ThemeColorTags';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { BOOT_SCRIPT } from '@/lib/boot';
import { pathFor } from '@/lib/seo';

export { siteViewport as viewport } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Lintel',
  robots: { index: false, follow: false },
};

/**
 * Cloudflare Pages serves one root `404.html` for every unknown path and cannot tell the locale, so
 * the page speaks both languages and links to both homes. It has the head script, so a stored theme also
 * applies here, but no controls.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeColorTags />
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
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
    </html>
  );
}
