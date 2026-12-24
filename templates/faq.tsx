import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/faq.css';
import { CornerHum } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { Faq } from '@/components/ui/Faq';
import { SectionHead } from '@/components/ui/SectionHead';
import { withSoon } from '@/components/ui/Soon';
import { answerBlocks } from '@/content/copy';
import { faq as en } from '@/content/en/faq';
import { faq as pl } from '@/content/pl/faq';
import { faqGroups } from '@/lib/faq';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

const copies = { en, pl };

/**
 * Every question that a visitor may ask before downloading (spec, "FAQ"), from all blocks of
 * `content/<locale>/answers.ts`: an answer is written once, and a block added later shows up by itself.
 */
export function faqRoute(locale: Locale) {
  return {
    generateMetadata: () => faqMetadata(locale),
    Page: () => <FaqPage locale={locale} />,
  };
}

function faqMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'faq',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function FaqPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const { brand } = getMessages(locale).nav;
  const groups = faqGroups(Object.values(answerBlocks[locale]).flat());
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  return (
    <>
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'faq',
          home: brand,
          // Exactly what the page shows; `pageGraph` keeps those with shipped and verified claims.
          answers: groups.flatMap(({ answers }) => answers),
          verification,
        })}
      />
      <Header locale={locale} page="faq" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band faq-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.lead} />
          </div>
        </section>

        <div className="band">
          <div className="wrap faq-groups">
            {groups.map(({ id, answers }) => (
              <section key={id} id={id} data-section={id} aria-labelledby={`h-${id}`}>
                <h2 id={`h-${id}`}>{copy.groups[id]}</h2>
                <Faq items={withSoon(locale, answers)} />
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer locale={locale} page="faq" cornerSeat={<CornerHum />} />
      <Boot />
    </>
  );
}
