import type { Metadata } from 'next';
import '@/app/globals.css';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';
import { getMessages, type Locale } from '@/lib/i18n';
import { legalBreadcrumbs } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

/** The old legal page (design v5), which a build without the v7 flag has (`legal-route.ts`). */
export function legalRoute(locale: Locale) {
  return {
    generateMetadata: () => legalMetadata(locale),
    Page: () => <LegalPage locale={locale} />,
  };
}

function legalMetadata(locale: Locale): Metadata {
  const { legal, nav, discovery } = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'legal',
    title: discovery.legalTitle,
    description: legal.description,
    siteName: nav.brand,
    heading: legal.title,
    imageAlt: getMessages(locale).meta.title,
    env: process.env,
  });
}

async function LegalPage({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const { legal, nav, a11y } = messages;
  const release = await getRelease();
  const repoUrl = `https://github.com/${release.repo}`;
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
      <a className="skip" href="#main">
        {a11y.skip}
      </a>
      <Nav locale={locale} messages={messages} repoUrl={repoUrl} page="legal" />
      <main id="main" className="legal">
        <div className="wrap">
          <p className="lbl">{legal.eyebrow}</p>
          <h1 className="h-lg">{legal.title}</h1>
          <p className="lead">{legal.intro}</p>
          {legal.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.text}</p>
            </section>
          ))}
          <p>
            <a href={`${repoUrl}/blob/main/Resources/THIRD_PARTY_NOTICES.txt`} rel="noopener">
              {legal.notices}
            </a>
          </p>
          <p>
            <a href={pathFor(locale, 'home')}>{legal.back}</a>
          </p>
        </div>
      </main>
      <Footer messages={messages} repo={release.repo} locale={locale} />
    </>
  );
}
