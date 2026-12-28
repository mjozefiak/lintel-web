import '@/app/globals.css';
import '@/app/privacy.css';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';
import { privacyCopy } from '@/content/copy';
import { getMessages, type Locale } from '@/lib/i18n';
import { getRelease } from '@/lib/release';
import { Blocks, LeaveTable, privacyGraph, privacyMetadata, Updated } from './privacy-parts';

/** The privacy policy on the layout of the legal page (design v5), LIN-117. Step 5.5 removes it. */
export function privacyRoute(locale: Locale) {
  return {
    generateMetadata: () => privacyMetadata(locale),
    Page: () => <PrivacyPage locale={locale} />,
  };
}

async function PrivacyPage({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const copy = privacyCopy[locale];
  const release = await getRelease();
  const repoUrl = `https://github.com/${release.repo}`;
  const sections = [copy.stays, copy.leave, ...copy.rest];
  return (
    <>
      <JsonLd data={privacyGraph(locale)} />
      <a className="skip" href="#main">
        {messages.a11y.skip}
      </a>
      <Nav locale={locale} messages={messages} repoUrl={repoUrl} page="privacy" />
      <main id="main" className="legal privacy">
        <div className="wrap">
          <p className="lbl">{copy.eyebrow}</p>
          <h1 className="h-lg">{copy.title}</h1>
          <p className="lead">{copy.tagline}</p>
          <ul>
            <li>
              <Updated locale={locale} />
            </li>
            {copy.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
          {copy.intro.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {sections.map((section, i) => (
            <section key={section.heading} aria-labelledby={`privacy-s${i + 1}`}>
              <h2 id={`privacy-s${i + 1}`}>{section.heading}</h2>
              {section === copy.leave ? (
                <LeaveTable
                  leave={copy.leave}
                  labelledBy={`privacy-s${i + 1}`}
                  boxClass="tbl-wrap"
                  tableClass="tbl"
                />
              ) : null}
              <Blocks blocks={section.blocks} />
            </section>
          ))}
        </div>
      </main>
      <Footer messages={messages} repo={release.repo} locale={locale} />
    </>
  );
}
