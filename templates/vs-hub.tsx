import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/feature.css';
import '@/styles/compare.css';
import { JsonLd } from '@/components/JsonLd';
import { CornerHum } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { SectionHead } from '@/components/ui/SectionHead';
import { answersFor, hubCopy, sharedCopy, vsCopy } from '@/content/copy';
import { pageById, publishedPages } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

/** The lists of the hub, each with the pages of one template. A list without a page is left out. */
const lists = ['vs', 'alternatives', 'best'] as const;

/** The routes of the comparison hub. The copy is `content/<locale>/vs/hub.ts`. */
export function vsHubRoute(locale: Locale) {
  return {
    generateMetadata: () => vsHubMetadata(locale),
    Page: () => <VsHubPage locale={locale} />,
  };
}

function vsHubMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'vs',
    ...hubCopy[locale].meta,
    siteName: messages.nav.brand,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function VsHubPage({ locale }: { locale: Locale }) {
  const copy = hubCopy[locale];
  const { brand } = getMessages(locale).nav;
  const answers = answersFor(locale, copy.faq);
  const release = await getRelease();
  return (
    <>
      {/* The hub's structured data is its breadcrumbs only (spec, "Structured data"). */}
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'vs',
          home: brand,
          answers: [],
        })}
      />
      <Header locale={locale} page="vs" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band feature-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.answer} />
          </div>
        </section>

        <section className="band" data-section="method" aria-labelledby="h-method">
          <div className="wrap stack">
            <SectionHead id="h-method" title={copy.method.title} />
            <ul className="feature-cards compare-grid" aria-labelledby="h-method">
              {copy.method.points.map((point) => (
                <li key={point}>
                  <p>{point}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {lists.map((template) => {
          const found = publishedPages.filter((page) => page.template === template);
          return found.length > 0 ? (
            <section
              className="band"
              key={template}
              data-section={`list-${template}`}
              aria-labelledby={`h-${template}`}
            >
              <div className="wrap stack">
                <SectionHead id={`h-${template}`} title={copy.lists[template]} />
                <GroupedRows
                  labelledBy={`h-${template}`}
                  rows={found.map(({ id }) => ({
                    title: pageById(id).label[locale],
                    hint: vsCopy[locale][id]?.hint,
                    href: pathFor(locale, id),
                  }))}
                />
              </div>
            </section>
          ) : null;
        })}

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap stack">
            <SectionHead id="h-faq" title={sharedCopy[locale].faq} />
            <Faq items={answers} />
          </div>
        </section>
      </main>
      <Footer locale={locale} page="vs" cornerSeat={<CornerHum />} journey />
      <Boot />
    </>
  );
}
