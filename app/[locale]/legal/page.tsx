import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';
import { getMessages, isLocale } from '@/lib/i18n';
import { legalBreadcrumbs } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { legal, nav } = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'legal',
    title: `${legal.title} | ${nav.brand}`,
    description: legal.description,
    siteName: nav.brand,
    imageAlt: getMessages(locale).meta.title,
    env: process.env,
  });
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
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
            <a href={`${repoUrl}/blob/main/THIRD_PARTY_NOTICES.txt`} rel="noopener">
              {legal.notices}
            </a>
          </p>
          <p>
            <a href={pathFor(locale, '')}>{legal.back}</a>
          </p>
        </div>
      </main>
      <Footer messages={messages} repo={release.repo} locale={locale} />
    </>
  );
}
