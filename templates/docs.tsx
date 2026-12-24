import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/steps.css';
import '@/styles/docs.css';
import { CornerHum } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { MoreLink } from '@/components/ui/Button';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { SectionHead } from '@/components/ui/SectionHead';
import { StepRail } from '@/components/ui/StepRail';
import { sharedCopy } from '@/content/copy';
import { docs as en } from '@/content/en/docs';
import { docs as pl } from '@/content/pl/docs';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

const copies = { en, pl };

export type DocsSection = keyof (typeof en)['sections'];

type Content = {
  title: string;
  intro?: string;
  steps?: readonly { text: string }[];
  rows?: readonly { name: string; keys?: string; text: string }[];
  notes?: readonly { text: string }[];
  report?: string;
};

/**
 * The short instructions for the released app (spec, "Docs"). The copy is `content/<locale>/docs.ts`; its
 * keys are the anchors of the sections, the same in both languages.
 */
export function docsRoute(locale: Locale) {
  return {
    generateMetadata: () => docsMetadata(locale),
    Page: () => <DocsPage locale={locale} />,
  };
}

function docsMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'docs',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function DocsPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const { brand } = getMessages(locale).nav;
  const release = await getRelease();
  const sections = Object.entries(copy.sections) as [DocsSection, Content][];
  // What follows the text of one section and leaves the site.
  const links: Partial<Record<DocsSection, ReactNode>> = {
    install: <MoreLink href={release.dmgUrl}>{sharedCopy[locale].download}</MoreLink>,
    troubleshooting: (
      <MoreLink href={`https://github.com/${release.repo}/issues/new/choose`}>
        {copy.sections.troubleshooting.report}
      </MoreLink>
    ),
  };
  return (
    <>
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'docs',
          home: brand,
          answers: [],
        })}
      />
      <Header locale={locale} page="docs" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band docs-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.lead} />
          </div>
        </section>

        <div className="band">
          <div className="wrap docs-layout">
            <nav className="docs-toc" aria-labelledby="h-toc">
              <p className="eyebrow" id="h-toc">
                {copy.toc}
              </p>
              <ul>
                {sections.map(([id, { title }]) => (
                  <li key={id}>
                    <a href={`#${id}`}>{title}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="docs-body">
              {sections.map(([id, { title, intro, steps, rows, notes }]) => (
                <section key={id} id={id} data-section={id} aria-labelledby={`h-${id}`}>
                  <h2 id={`h-${id}`}>{title}</h2>
                  {intro ? <p className="docs-intro">{intro}</p> : null}
                  {steps ? <StepRail steps={steps} labelledBy={`h-${id}`} /> : null}
                  {rows ? (
                    <GroupedRows
                      labelledBy={`h-${id}`}
                      rows={rows.map(({ name, keys, text }) => ({
                        title: name,
                        hint: keys ? (
                          <>
                            <kbd>{keys}</kbd> {text}
                          </>
                        ) : (
                          text
                        ),
                      }))}
                    />
                  ) : null}
                  {notes?.map(({ text }) => (
                    <p key={text} className="docs-note">
                      {text}
                    </p>
                  ))}
                  {links[id]}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer locale={locale} page="docs" cornerSeat={<CornerHum />} />
      <Boot />
    </>
  );
}
