import { notFound } from 'next/navigation';
import '../demos.css';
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
import { getMessages, isLocale } from '@/lib/i18n';
import { homeGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { siteUrl } from '@/lib/site';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getMessages(locale);
  const release = await getRelease();
  const repoUrl = `https://github.com/${release.repo}`;
  return (
    <>
      <JsonLd data={homeGraph({ site: siteUrl(process.env), locale, messages, release })} />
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
