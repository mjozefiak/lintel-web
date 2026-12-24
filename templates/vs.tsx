import type { Metadata } from 'next';
import { Fragment } from 'react';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/feature.css';
import '@/styles/vs.css';
import { JsonLd } from '@/components/JsonLd';
import { CornerHum } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { DownloadButton, MoreLink } from '@/components/ui/Button';
import { CompareCards, CompareTable, sourcesOf, type Sides } from '@/components/ui/Comparison';
import { FactSources, factDay } from '@/components/ui/FactSources';
import { Faq } from '@/components/ui/Faq';
import { CheckIcon } from '@/components/ui/icons';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { withSoon } from '@/components/ui/Soon';
import { comparisonFor } from '@/content/compare-matrix';
import { competitorName, type CompetitorId } from '@/content/competitors';
import { answersFor, compareCopy, sharedCopy, vsCopy } from '@/content/copy';
import { pageById, pagesOf, type PageId } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { comparisonGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { relatedTo } from '@/lib/related';
import { pageMetadata, pathFor } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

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
  const name = competitorName(competitor, locale);
  if (!name) throw new Error(`content/competitors.ts has no name for ${competitor}`);
  const { checkedSince, highlights, groups } = comparisonFor(competitor);
  // Throws, so the build fails, without the cards, and without a row where the other app is stronger.
  if (!highlights.length)
    throw new Error(`content/compare-matrix.ts has no cards for ${competitor}`);
  // Every group with a row where the other app has what Lintel lacks, or only has soon: what the line under
  // the cards leads to.
  const behind = groups.filter(({ rows }) =>
    rows.some(
      ({ lintel, other }) =>
        (lintel.mark === 'no' || lintel.mark === 'soon') && other.mark === 'yes',
    ),
  );
  if (!behind.length)
    throw new Error(`content/compare-matrix.ts has no row where ${name} has what Lintel lacks`);
  const sources = sourcesOf([...highlights, ...groups.flatMap(({ rows }) => rows)]);
  const sides: Sides = {
    locale,
    us: brand,
    them: name,
    sourceLabel: words.table.source,
    numberOf: (url) => sources.findIndex((source) => source.url === url) + 1,
  };
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const related = relatedTo(
    comparisons().map(({ id }) => id),
    page,
  );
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
      <main id="main" className="vs">
        <section className="band vs-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.answer} />
            <div className="actions">{download}</div>
          </div>
        </section>

        <section className="band vs-poster" data-section="cards" aria-labelledby="h-cards">
          <div className="wrap">
            <h2 id="h-cards" className="sr">
              {words.cards}
            </h2>
            <CompareCards {...sides} rows={highlights} labelledBy="h-cards" />
            {/* What Lintel lacks, said right under what speaks for it. */}
            <p className="vs-but">
              {copy.strongerLead}
              {behind.map(({ id, title }, i) => (
                <Fragment key={id}>
                  {i ? ' · ' : ' '}
                  <a href={`#group-${id}`}>{title[locale]}</a>
                </Fragment>
              ))}
            </p>
          </div>
        </section>

        <section className="band" data-section="table" aria-labelledby="h-table">
          <div className="wrap vs-column stack">
            <SectionHead id="h-table" title={words.table.title} />
            <div>
              <CompareTable
                {...sides}
                groups={groups}
                topic={words.table.topic}
                labelledBy="h-table"
                describedBy="vs-checked"
              />
              <p className="vs-checked" id="vs-checked">
                {copy.caption.replace('{date}', factDay(locale, checkedSince))}
              </p>
            </div>
          </div>
        </section>

        <section className="band" data-section="choose" aria-labelledby="h-choose">
          <div className="wrap vs-column stack">
            <SectionHead id="h-choose" title={copy.choose.title} />
            <div className="vs-choose">
              {[
                { id: 'us', title: copy.choose.usTitle, items: copy.choose.us },
                {
                  id: 'them',
                  title: copy.choose.themTitle,
                  items: copy.choose.them.map(({ text }) => text),
                },
              ].map(({ id, title, items }) => (
                <div key={id}>
                  <h3 id={`h-choose-${id}`}>{title}</h3>
                  <ul aria-labelledby={`h-choose-${id}`}>
                    {items.map((item) => (
                      <li key={item}>
                        <CheckIcon />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap vs-column stack">
            <SectionHead id="h-faq" title={shared.faq} />
            <Faq items={withSoon(locale, answers)} />
          </div>
        </section>

        <section className="band" data-section="sources" aria-labelledby="h-sources">
          <div className="wrap vs-column stack">
            <SectionHead id="h-sources" title={words.sources.title} />
            <div>
              <FactSources
                locale={locale}
                sources={sources}
                checked={words.sources.checked}
                labelledBy="h-sources"
              />
              <MoreLink href={pathFor(locale, 'vs')}>{words.all}</MoreLink>
            </div>
          </div>
        </section>

        {related.length > 0 ? (
          <section className="band" data-section="related" aria-labelledby="h-related">
            <div className="wrap vs-column stack">
              <SectionHead id="h-related" title={words.related} />
              <GroupedRows
                labelledBy="h-related"
                rows={related.map((id) => ({ title: label(id), href: pathFor(locale, id) }))}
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
