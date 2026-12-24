import type { Metadata } from 'next';
import '@/app/globals.css';
import '@/app/demos.css';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';
import { Around } from '@/components/sections/Around';
import { Faq } from '@/components/sections/Faq';
import { Features } from '@/components/sections/Features';
import { Hero } from '@/components/sections/Hero';
import { Install } from '@/components/sections/Install';
import { Manifesto } from '@/components/sections/Manifesto';
import { Privacy } from '@/components/sections/Privacy';
import { Stats } from '@/components/sections/Stats';
import { getMessages, type Locale } from '@/lib/i18n';
import { homeGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata } from '@/lib/seo';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';
import { siteUrl } from '@/lib/site';

/** The old home page (design v5). Step 2.7 replaces it. */
export function homeRoute(locale: Locale) {
  return {
    generateMetadata: () => homeMetadata(locale),
    Page: () => <HomePage locale={locale} />,
  };
}

function homeMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'home',
    title: messages.meta.title,
    description: messages.meta.description,
    siteName: messages.nav.brand,
    heading: messages.meta.title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function HomePage({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const repoUrl = `https://github.com/${release.repo}`;
  return (
    <>
      <JsonLd
        data={homeGraph({ site: siteUrl(process.env), locale, messages, release, verification })}
      />
      <a className="skip" href="#main">
        {messages.a11y.skip}
      </a>
      <div className="scrollbar" aria-hidden="true" />
      <Nav locale={locale} messages={messages} repoUrl={repoUrl} />
      <main id="main">
        <Hero messages={messages} release={release} locale={locale} />
        <Stats messages={messages} />
        <Manifesto messages={messages} />
        <Features messages={messages} locale={locale} />
        <Around messages={messages} locale={locale} />
        <Privacy messages={messages} repoUrl={repoUrl} />
        <Install messages={messages} release={release} notarized={process.env.NOTARIZED === '1'} />
        <Faq messages={messages} />
      </main>
      <Footer messages={messages} repo={release.repo} locale={locale} />
    </>
  );
}
