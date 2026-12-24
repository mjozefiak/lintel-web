import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/about.css';
import { PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { MoreLink } from '@/components/ui/Button';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { SectionHead } from '@/components/ui/SectionHead';
import { Soon } from '@/components/ui/Soon';
import { about as en } from '@/content/en/about';
import { links, shellText } from '@/content/nav';
import { about as pl } from '@/content/pl/about';
import { getMessages, type Locale } from '@/lib/i18n';
import { aboutGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pendingKey } from '@/lib/soon';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

const copies = { en, pl };

/** The routes of the About page. The copy is `content/<locale>/about.ts`. */
export function aboutRoute(locale: Locale) {
  return {
    generateMetadata: () => aboutMetadata(locale),
    Page: () => <AboutPage locale={locale} />,
  };
}

function aboutMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'about',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function AboutPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const { brand } = getMessages(locale).nav;
  const release = await getRelease();
  const repo = `https://github.com/${release.repo}`;
  const { makers, account, server } = copy.who;
  return (
    <>
      <JsonLd data={aboutGraph({ site: siteUrl(process.env), locale, brand, release })} />
      <Header locale={locale} page="about" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band about-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap about-split">
            <SectionHead
              level={1}
              id="h-page"
              title={copy.title}
              lead={copy.lead}
              sign={
                <Soon
                  locale={locale}
                  claims={pendingKey('pages.about.lead')}
                  about={shellText.soonFollowUps[locale]}
                />
              }
            />
            <PageSeat state="idle" />
          </div>
        </section>

        <section className="band" data-section="who" aria-labelledby="h-who">
          <div className="wrap stack">
            <SectionHead id="h-who" title={copy.who.title} />
            <ul className="about-cards" aria-labelledby="h-who">
              {[makers, account, server].map(({ title, text }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          className="band"
          id={links.source.anchor[locale]}
          data-section="source"
          aria-labelledby="h-source"
        >
          <div className="wrap">
            <SectionHead id="h-source" title={links.source.label[locale]} lead={copy.source.text} />
            <MoreLink href={repo}>{copy.source.link}</MoreLink>
          </div>
        </section>

        <section className="band" data-section="contact" aria-labelledby="h-contact">
          <div className="wrap stack">
            <SectionHead id="h-contact" title={copy.contact.title} />
            <div className="about-rows">
              <GroupedRows
                labelledBy="h-contact"
                rows={[
                  { ...copy.contact.issues, href: `${repo}/issues/new/choose` },
                  // The address that the footer and the menu give as the security contact.
                  { ...copy.contact.security, href: links.security.href },
                ]}
              />
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} page="about" journey />
      <Boot />
    </>
  );
}
