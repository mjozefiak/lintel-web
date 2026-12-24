import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/steps.css';
import '@/styles/feature.css';
import '@/styles/integrations.css';
import '@/styles/logos.css';
import '@/styles/catalog.css';
import '@/styles/demo-integrations.css';
import {
  canConnect,
  cardRoute,
  Integrations,
  integrationProducts,
} from '@/components/demos/integrations';
import { PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { Closing } from '@/components/ui/Closing';
import { DownloadButton, MoreLink } from '@/components/ui/Button';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { Soon, withSoon } from '@/components/ui/Soon';
import { StepRail } from '@/components/ui/StepRail';
import { isRouted, routeClaims, routes, type CatalogProduct } from '@/content/catalog';
import { answersFor, sharedCopy } from '@/content/copy';
import { catalogBadges as enBadges } from '@/content/en';
import { integrations as en } from '@/content/en/integrations';
import { trademarksAnchor } from '@/content/nav';
import { pageById, type PageId } from '@/content/pages';
import { catalogBadges as plBadges } from '@/content/pl';
import { integrations as pl } from '@/content/pl/integrations';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { pendingClaims, pendingKey, pendingSection } from '@/lib/soon';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

const copies = { en, pl };
const badges = { en: enBadges, pl: plBadges };

/**
 * The routes of the Integrations page. The copy is `content/<locale>/integrations.ts`, the names and their
 * badges come from `content/catalog.ts`. `products` is for the test page of the state after a release.
 */
export function integrationsRoute(
  locale: Locale,
  products: readonly CatalogProduct[] = integrationProducts,
) {
  return {
    generateMetadata: () => integrationsMetadata(locale),
    Page: () => <IntegrationsPage locale={locale} products={products} />,
  };
}

function integrationsMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'integrations',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function IntegrationsPage({
  locale,
  products,
}: {
  locale: Locale;
  products: readonly CatalogProduct[];
}) {
  const copy = copies[locale];
  const shared = sharedCopy[locale];
  const { brand } = getMessages(locale).nav;
  // Until a release can connect something, the page has no questions: they would not be about
  // integrations, and there is nothing yet to ask about one.
  const answers = products.some(canConnect) ? answersFor(locale, copy.faq) : [];
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const download = (
    <DownloadButton
      href={release.dmgUrl}
      label={shared.download}
      page={pathFor(locale, 'download')}
    />
  );
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(release.publishedAt));
  const routeText: Readonly<Record<string, string>> = copy.routes;
  // The badges that stand beside a name on this page, in the order of the catalogue's routes.
  const badgesShown = new Set(products.map(cardRoute));
  const routesShown = routes.filter((route) => badgesShown.has(route));
  const pending = copy.steps.map((_, index) => pendingKey(`pages.integrations.steps.${index}`));
  // While no step works in a release, one sign by the title says so for all of them.
  const allPending = pendingSection(pending);
  const steps = copy.steps.map((step, index) => ({
    ...step,
    extra:
      !allPending.length && pending[index]!.length ? (
        <Soon locale={locale} claims={pending[index]!} />
      ) : null,
  }));
  return (
    <>
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'integrations',
          home: brand,
          answers,
          verification,
        })}
      />
      <Header locale={locale} page="integrations" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band feature-top int-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            {/* It stands for the whole page, the strip of names under it too. */}
            <SectionHead
              level={1}
              id="h-page"
              sign={
                <Soon
                  locale={locale}
                  claims={[
                    ...pendingKey('pages.integrations.title'),
                    ...pendingClaims(integrationProducts.map(({ id }) => id)),
                  ]}
                />
              }
              title={copy.title}
              lead={copy.answer}
            />
            <div className="actions">{download}</div>
          </div>
        </section>

        <section className="band int-catalog" data-section="demo">
          <Integrations locale={locale} products={products} />
        </section>

        <section className="band" data-section="how" aria-labelledby="h-how">
          <div className="wrap feature-split feature-how">
            <div>
              <SectionHead
                id="h-how"
                title={shared.how}
                sign={<Soon locale={locale} claims={allPending} />}
              />
              <PageSeat state="acting" />
            </div>
            <StepRail steps={steps} labelledBy="h-how" />
          </div>
        </section>

        <section className="band" data-section="routes" aria-labelledby="h-routes">
          <div className="wrap stack int-legend">
            <SectionHead id="h-routes" title={copy.routes.title} />
            <GroupedRows
              labelledBy="h-routes"
              rows={routesShown.map((route) => ({
                title: (
                  <span className="catalog-item">
                    <span className="catalog-badge" data-route={route}>
                      {badges[locale][route]}
                    </span>
                  </span>
                ),
                // A route through a connector that no release has says so.
                hint: (
                  <>
                    {routeText[route]}{' '}
                    <Soon
                      locale={locale}
                      claims={[
                        ...(isRouted(route) ? pendingClaims([routeClaims[route]]) : []),
                        ...pendingKey(`pages.integrations.routes.${route}`),
                      ]}
                    />
                  </>
                ),
              }))}
            />
            <MoreLink href={`${pathFor(locale, 'legal')}#${trademarksAnchor[locale]}`}>
              {copy.trademarks}
            </MoreLink>
          </div>
        </section>

        {/* The approved copy has no sentence about what leaves the Mac here, so it is only the link. */}
        {pageById('privacy').published ? (
          <section className="band" data-section="leaves" aria-labelledby="h-leaves">
            <div className="wrap">
              <SectionHead id="h-leaves" title={shared.leaves} />
              <MoreLink href={pathFor(locale, 'privacy')}>{label('privacy')}</MoreLink>
            </div>
          </section>
        ) : null}

        {answers.length ? (
          <section className="band" data-section="faq" aria-labelledby="h-faq">
            <div className="wrap stack">
              <SectionHead id="h-faq" title={shared.faq} />
              <Faq items={withSoon(locale, answers)} />
            </div>
          </section>
        ) : null}

        <Closing
          locale={locale}
          download={download}
          release={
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
          }
        />
      </main>
      <Footer locale={locale} page="integrations" journey />
      <Boot />
    </>
  );
}
