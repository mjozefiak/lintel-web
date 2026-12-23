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
import { DownloadButton, MoreLink } from '@/components/ui/Button';
import { FactSources, FactTable, SourceRef, factDay } from '@/components/ui/FactTable';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { comparisonFacts, competitorForms, type CompetitorId } from '@/content/competitors';
import { answersFor, compareCopy, sharedCopy, vsCopy } from '@/content/copy';
import { pageById, pagesOf, type PageId } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { comparisonGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

/** How many other comparisons a page links to (spec: three to five). */
const relatedLimit = 5;

type Props = { params: Promise<{ leaf: string }> };

/**
 * The comparisons that have a route. A legacy build exports them too, and `scripts/postbuild.mjs` leaves
 * them out of `out/`, like every page that only v7 has.
 */
const comparisons = () => pagesOf('v7').filter((p) => p.template === 'vs' && p.published);
const leafOf = (locale: Locale, page: PageId) => pageById(page).path[locale].split('/').at(-1)!;

function pageOf(locale: Locale, leaf: string): PageId {
  const page = comparisons().find(({ id }) => leafOf(locale, id) === leaf);
  if (!page) throw new Error(`no comparison page at ${locale} ${leaf}`);
  return page.id;
}

/** The routes of the one-to-one comparisons, `app/<locale>/<hub>/[leaf]/page.tsx`. */
export function vsRoute(locale: Locale) {
  return {
    generateStaticParams: () => comparisons().map(({ id }) => ({ leaf: leafOf(locale, id) })),
    generateMetadata: async ({ params }: Props) =>
      vsMetadata(locale, pageOf(locale, (await params).leaf)),
    Page: async ({ params }: Props) => (
      <VsPage locale={locale} page={pageOf(locale, (await params).leaf)} />
    ),
  };
}

function copyOf(locale: Locale, page: PageId) {
  const copy = vsCopy[locale][page];
  if (!copy) throw new Error(`content/copy.ts has no comparison copy for ${page}`);
  return copy;
}

function vsMetadata(locale: Locale, page: PageId): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page,
    ...copyOf(locale, page).meta,
    siteName: messages.nav.brand,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function VsPage({ locale, page }: { locale: Locale; page: PageId }) {
  const copy = copyOf(locale, page);
  const words = compareCopy[locale];
  const shared = sharedCopy[locale];
  const { brand } = getMessages(locale).nav;
  const competitor = page.replace(/^vs-/, '') as CompetitorId;
  const name = competitorForms[competitor]?.[0];
  if (!name) throw new Error(`content/competitors.ts has no name for ${competitor}`);
  // Throws, so the build fails, without a sourced point on where the other app is stronger.
  const facts = comparisonFacts(competitor);
  const number = (url: string) => facts.sources.findIndex((source) => source.url === url) + 1;
  const rows = facts.rows.map(({ field, value, sourceUrl }) => ({
    ...words.table.rows[field],
    other: value[locale],
    source: number(sourceUrl),
  }));
  const oldest = facts.sources.map(({ checkedOn }) => checkedOn).sort()[0]!;
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const related = comparisons()
    .filter(({ id }) => id !== page && pageById(id).published)
    .slice(0, relatedLimit);
  const download = <DownloadButton href={release.dmgUrl} label={shared.download} />;
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(release.publishedAt));
  return (
    <>
      <JsonLd
        data={comparisonGraph({
          site: siteUrl(process.env),
          locale,
          page,
          home: brand,
          answers,
          verification,
        })}
      />
      <Header locale={locale} page={page} download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band feature-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.answer} />
            <div className="actions feature-actions">{download}</div>
          </div>
        </section>

        <section className="band" data-section="why" aria-labelledby="h-why">
          <div className="wrap stack">
            <SectionHead id="h-why" title={words.why.title} />
            <ul className="feature-cards" aria-labelledby="h-why">
              {words.why.items.map(({ title, text }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" data-section="table" aria-labelledby="h-table">
          <div className="wrap stack">
            <SectionHead id="h-table" title={words.table.title} />
            <FactTable
              id="t-compare"
              caption={copy.caption.replace('{date}', factDay(locale, oldest))}
              columns={[words.table.topic, brand, name]}
              rows={rows}
              sourceLabel={words.table.source}
            />
          </div>
        </section>

        <section className="band" data-section="choose" aria-labelledby="h-choose">
          <div className="wrap stack">
            <SectionHead id="h-choose" title={copy.choose.title} />
            <div className="compare-choose">
              {[
                { id: 'us', title: copy.choose.usTitle, items: copy.choose.us },
                { id: 'them', title: copy.choose.themTitle, items: copy.choose.them },
              ].map(({ id, title, items }) => (
                <div key={id}>
                  <h3 id={`h-choose-${id}`}>{title}</h3>
                  <ul aria-labelledby={`h-choose-${id}`}>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band" data-section="stronger" aria-labelledby="h-stronger">
          <div className="wrap stack">
            <SectionHead id="h-stronger" title={copy.strongerTitle} lead={copy.strongerLead} />
            <ul className="feature-cards compare-grid" aria-labelledby="h-stronger">
              {facts.strengths.map(({ id, value, sourceUrl }) => (
                <li key={id}>
                  <p>
                    {value[locale]}{' '}
                    <SourceRef number={number(sourceUrl)} label={words.table.source} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap stack">
            <SectionHead id="h-faq" title={shared.faq} />
            <Faq items={answers} />
          </div>
        </section>

        <section className="band" data-section="sources" aria-labelledby="h-sources">
          <div className="wrap stack">
            <SectionHead id="h-sources" title={words.sources.title} />
            <div>
              <FactSources
                locale={locale}
                sources={facts.sources}
                checked={words.sources.checked}
                labelledBy="h-sources"
              />
              <MoreLink href={pathFor(locale, 'vs')}>{words.all}</MoreLink>
            </div>
          </div>
        </section>

        {related.length > 0 ? (
          <section className="band" data-section="related" aria-labelledby="h-related">
            <div className="wrap stack">
              <SectionHead id="h-related" title={words.related} />
              <GroupedRows
                labelledBy="h-related"
                rows={related.map(({ id }) => ({ title: label(id), href: pathFor(locale, id) }))}
              />
            </div>
          </section>
        ) : null}

        <section className="band" data-section="download" aria-labelledby="h-download">
          <div className="wrap stack">
            <SectionHead id="h-download" title={label('download')} />
            <div className="feature-download">
              {download}
              <ReleaseLine
                version={`${brand} ${release.version}`}
                details={[
                  shared.released
                    .replace('{date}', date)
                    .replace('{size}', `${megabytes(release.dmgSizeBytes)} MB`),
                  shared.requirements,
                ]}
                sha256={release.sha256}
              />
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} page={page} cornerSeat={<CornerHum />} />
      <Boot />
    </>
  );
}
