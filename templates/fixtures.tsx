import type { Metadata } from 'next';
import '@/app/globals.css';
import { MotionControl } from '@/components/shell/MotionControl';
import { ThemeControl } from '@/components/shell/ThemeControl';
import type { Locale } from '@/lib/i18n';

/**
 * The test page of one language: the shell components that no published page uses yet. It is never
 * deployed, because `scripts/postbuild.mjs` moves it out of `out/`, and it is not in the page registry.
 */
export function fixturesRoute(locale: Locale) {
  const metadata: Metadata = {
    title: 'Test page',
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <FixturesPage locale={locale} /> };
}

function FixturesPage({ locale }: { locale: Locale }) {
  return (
    <>
      <header>
        <div className="wrap tools">
          <MotionControl locale={locale} />
          <ThemeControl locale={locale} />
        </div>
      </header>
      <main id="main" className="wrap">
        <h1 className="h-lg">Test page</h1>
        {/* A loop of the old pages: it may only run while motion is on. */}
        <span className="tcar" data-testid="loop" />
      </main>
      <footer>
        <div className="wrap tools">
          <MotionControl locale={locale} variant="group" />
          <ThemeControl locale={locale} variant="group" />
        </div>
      </footer>
    </>
  );
}
