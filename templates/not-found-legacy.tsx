import Link from 'next/link';
import '@/app/globals.css';
import { en } from '@/content/en';
import { pl } from '@/content/pl';
import { pathFor } from '@/lib/seo';

/**
 * The 404 page of the legacy look, which production serves until the launch: dark, with no head script and no
 * tags. Kept word for word; `app/global-not-found.tsx` picks it. Step 5.5 removes it with the flag.
 */
export function LegacyNotFound() {
  return (
    <html lang="en" data-theme="dark">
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
