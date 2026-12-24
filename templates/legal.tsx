import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/legal.css';
import { CornerHum } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { MoreLink } from '@/components/ui/Button';
import { SectionHead } from '@/components/ui/SectionHead';
import { legal as en } from '@/content/en/legal';
import { shellText, trademarksAnchor } from '@/content/nav';
import { legal as pl } from '@/content/pl/legal';
import { getMessages, type Locale } from '@/lib/i18n';
import { legalBreadcrumbs } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

const copies = { en, pl };

/** The section that lists what the browser keeps, then the two whose text names another place, with a link to it. */
const THIS_WEBSITE = 1;
const APP_AND_DATA = 4;
const LICENSE = 5;

/**
 * The routes of the legal page in a v7 build (step 3.8). Its text is `legal` in `content/<locale>.ts`,
 * which the old page shows too, and `content/<locale>/legal.ts` for what only this page adds.
 */
export function legalRoute(locale: Locale) {
  return {
    generateMetadata: () => legalMetadata(locale),
    Page: () => <LegalPage locale={locale} />,
  };
}

function legalMetadata(locale: Locale): Metadata {
  const { legal, nav, discovery, meta } = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'legal',
    title: discovery.legalTitle,
    description: legal.description,
    siteName: nav.brand,
    heading: legal.title,
    imageAlt: meta.title,
    env: process.env,
  });
}

async function LegalPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const { legal, nav } = getMessages(locale);
  const release = await getRelease();
  const notices = `https://github.com/${release.repo}/blob/main/Resources/THIRD_PARTY_NOTICES.txt`;
  return (
    <>
      <JsonLd
        data={legalBreadcrumbs({
          site: siteUrl(process.env),
          locale,
          home: nav.brand,
          legal: legal.title,
        })}
      />
      <Header locale={locale} page="legal" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band legal-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={legal.title} lead={legal.intro} />
          </div>
        </section>

        <div className="band">
          <div className="wrap legal-doc">
            {legal.sections.map(({ heading, text }, index) => (
              <section key={heading} aria-labelledby={`h-legal-${index}`}>
                <h2 id={`h-legal-${index}`}>{heading}</h2>
                <p>{text}</p>
                {index === THIS_WEBSITE ? <p>{copy.motion}</p> : null}
                {index === APP_AND_DATA ? (
                  <MoreLink href={`${pathFor(locale, 'home')}#privacy`}>
                    {copy.privacyLink}
                  </MoreLink>
                ) : null}
                {index === LICENSE ? (
                  <MoreLink href={notices} rel="noopener">
                    {legal.notices}
                  </MoreLink>
                ) : null}
              </section>
            ))}
            <section id={trademarksAnchor[locale]} data-section="marks" aria-labelledby="h-marks">
              <h2 id="h-marks">{copy.marks.title}</h2>
              <p>{copy.marks.note}</p>
              <p>{shellText.credLlamaFull[locale]}</p>
            </section>
          </div>
        </div>
      </main>
      {/* A sober page: Hum is only in the back-to-top button (spec, "Hum and the sound band"). */}
      <Footer locale={locale} page="legal" cornerSeat={<CornerHum />} />
      <Boot />
    </>
  );
}
