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
import { pl } from '@/content/pl';
import { Faq } from '@/components/ui/Faq';
import { LinkButton } from '@/components/ui/Button';
import { SectionHead } from '@/components/ui/SectionHead';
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
 * the page registry. The English texts are placeholders. The Polish page has the texts of the Polish home
 * (`content/pl.ts`), whose lengths differ from English, and its real controls (a button, the questions of
 * the FAQ): the home of v7 does not use Hum before step 2.7, so this is the page that tests Hum with Polish
 * copy.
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

/** The paragraphs of the Polish home, which the Polish filler cycles through. */
const PARAGRAPHS = [
  pl.hero.lead,
  pl.manifesto,
  pl.features.record.text,
  pl.features.correct.text,
  pl.features.dictate.text,
  pl.around.text,
];

/** A tall block of text, so that there is something to scroll through. */
function Filler({ name, locale }: { name: string; locale: Locale }) {
  if (locale === 'pl')
    return (
      <section className="band" data-block={name} aria-label={name}>
        <div className="wrap stack">
          {Array.from({ length: 14 }, (_, i) => (
            <p key={i}>{PARAGRAPHS[(i + name.length) % PARAGRAPHS.length]}</p>
          ))}
        </div>
      </section>
    );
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
              {locale === 'pl' && (
                <>
                  <SectionHead
                    level={1}
                    id="h-page"
                    eyebrow={pl.hero.eyebrow}
                    title={`${pl.hero.line1} ${pl.hero.line2}`}
                    lead={pl.hero.lead}
                  />
                  <LinkButton href={home}>{pl.hero.cta}</LinkButton>
                </>
              )}
            </div>
          </section>
        )}
        <Filler name="before" locale={locale} />
        {variant === 'page' && (
          <section className="band" data-block="seat" aria-label="Seat">
            <div className="wrap">
              <PageSeat state="done" />
            </div>
          </section>
        )}
        {variant === 'home' && <BandSlot locale={locale} />}
        <Filler name="after" locale={locale} />
        {locale === 'pl' && (
          <section className="band" data-block="faq" aria-label={pl.faq.title}>
            <div className="wrap stack">
              <SectionHead id="h-faq" eyebrow={pl.faq.eyebrow} title={pl.faq.title} />
              <Faq items={pl.faq.items.slice(0, 4)} />
            </div>
          </section>
        )}
        <Filler name="end" locale={locale} />
      </main>
      <Footer
        locale={locale}
        page="legal"
        columns={footer}
        cornerSeat={variant === 'corner' ? <CornerHum state="idle" /> : undefined}
        journey
      />
      <Boot />
    </>
  );
}
