import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import { BandSlot } from '@/components/band/BandSlot';
import { Hum } from '@/components/hum/Hum';
import { CornerHum, PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { direct, footer, menu } from '@/content/nav';
import { getMessages, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/**
 * Which seats of Hum the page has (spec step 1.8): `home` has the hero seat and the band, as home will;
 * `page` only a seat in the page content; `corner` none, so Hum starts in the back-to-top button.
 */
export type JourneyVariant = 'home' | 'page' | 'corner';

/**
 * The test pages of Hum's journey, below `fixtures/`: long enough to scroll past every seat. Like
 * `fixtures.tsx` they are never deployed (`scripts/postbuild.mjs` moves them out of `out/`) and are not in
 * the page registry. The texts are placeholders.
 */
export function journeyRoute(locale: Locale, variant: JourneyVariant) {
  // The tab title is the brand, which has a copy key: the discovery test (`tests/unit/discovery.test.ts`)
  // walks every route module and binds each metadata string to a key, deployed or not.
  const metadata: Metadata = {
    title: getMessages(locale).nav.brand,
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <JourneyPage locale={locale} variant={variant} /> };
}

/** A tall block of text, so that there is something to scroll through. */
function Filler({ name }: { name: string }) {
  return (
    <section className="band" data-block={name} aria-label={name}>
      <div className="wrap stack">
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i}>
            Placeholder text, only to make the page long. It says nothing about the product, and it
            has no seat. Block {name}, paragraph {i + 1}.
          </p>
        ))}
      </div>
    </section>
  );
}

function JourneyPage({ locale, variant }: { locale: Locale; variant: JourneyVariant }) {
  const home = pathFor(locale, 'home');
  return (
    <>
      <Header
        locale={locale}
        page="legal"
        download={{ href: home }}
        groups={menu}
        direct={direct}
      />
      <main id="main">
        {variant === 'home' && (
          <section className="band" data-block="hero" aria-label="Hero">
            <div className="wrap">
              {/* Step 2.3 puts this seat in the hero of home; here it is a box in the flow. */}
              <div id="mascot-slot" className="hum-seat" aria-hidden="true">
                <Hum state="done" />
              </div>
            </div>
          </section>
        )}
        <Filler name="before" />
        {variant === 'page' && (
          <section className="band" data-block="seat" aria-label="Seat">
            <div className="wrap">
              <PageSeat state="done" />
            </div>
          </section>
        )}
        {variant === 'home' && <BandSlot locale={locale} />}
        <Filler name="after" />
        <Filler name="end" />
      </main>
      <Footer
        locale={locale}
        page="legal"
        columns={footer}
        cornerSeat={variant === 'corner' ? <CornerHum state="idle" /> : undefined}
      />
      <Boot />
    </>
  );
}
