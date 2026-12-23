import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/steps.css';
import '@/styles/feature.css';
import '@/styles/models.css';
import '@/styles/logos.css';
import '@/styles/catalog.css';
import '@/styles/demo-models.css';
import { GroupSoon, Models, modelGroups, modelProducts } from '@/components/demos/models';
import { PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { DownloadButton, MoreLink } from '@/components/ui/Button';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { Soon, withSoon } from '@/components/ui/Soon';
import { StepRail } from '@/components/ui/StepRail';
import { catalogBadge, catalogClaim, routes } from '@/content/catalog';
import { answersFor, sharedCopy } from '@/content/copy';
import { catalogBadges as enBadges } from '@/content/en';
import { models as en } from '@/content/en/models';
import { getFact } from '@/content/facts';
import { pageById, type PageId } from '@/content/pages';
import { catalogBadges as plBadges } from '@/content/pl';
import { models as pl } from '@/content/pl/models';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { pendingKey } from '@/lib/soon';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

const copies = { en, pl };
const badges = { en: enBadges, pl: plBadges };

const badgesShown = new Set(
  modelProducts.map((product) => catalogBadge(product, catalogClaim(product).status)),
);
/** The badges that stand beside a name on this page, in the order of the catalogue's routes. */
const routesShown = routes.filter((route) => badgesShown.has(route));

/**
 * The routes of the Models page. The copy is `content/<locale>/models.ts`, the questions are in
 * `content/<locale>/answers.ts`, the names and their badges come from `content/catalog.ts`.
 */
export function modelsRoute(locale: Locale) {
  return {
    generateMetadata: () => modelsMetadata(locale),
    Page: () => <ModelsPage locale={locale} />,
  };
}

function modelsMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'models',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function ModelsPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const shared = sharedCopy[locale];
  const { brand } = getMessages(locale).nav;
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const download = <DownloadButton href={release.dmgUrl} label={shared.download} />;
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(release.publishedAt));
  const sent = {
    mac: copy.demo.where.local,
    acc: copy.leavesCloud,
    own: copy.demo.where.own,
  };
  const routeText: Readonly<Record<string, string>> = copy.routes;
  const memory = getFact('local-follow-up-memory');
  return (
    <>
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'models',
          home: brand,
          answers,
          verification,
        })}
      />
      <Header locale={locale} page="models" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section
          className="band feature-top models-top"
          data-section="top"
          aria-labelledby="h-page"
        >
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.answer} />
            <div className="actions">{download}</div>
          </div>
        </section>

        <section className="band" data-section="demo" aria-labelledby="h-models">
          <div className="wrap stack models-picker">
            <SectionHead id="h-models" title={copy.browse} />
            <Models locale={locale} />
            <p className="models-note">
              {copy.followUps.replace('{memory}', `${memory.value} ${memory.unit}`)}
            </p>
            <Soon locale={locale} claims={pendingKey('pages.models.followUps')} />
          </div>
        </section>

        <section className="band" data-section="how" aria-labelledby="h-how">
          <div className="wrap feature-split feature-how">
            <div>
              <SectionHead id="h-how" title={shared.how} />
              <PageSeat state="thinking" />
            </div>
            <StepRail steps={copy.steps} labelledBy="h-how" />
          </div>
        </section>

        <section className="band" data-section="routes" aria-labelledby="h-routes">
          <div className="wrap stack models-badges">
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
                hint: routeText[route],
              }))}
            />
          </div>
        </section>

        <section className="band" data-section="leaves" aria-labelledby="h-leaves">
          <div className="wrap stack">
            <SectionHead id="h-leaves" title={shared.leaves} />
            <ul className="feature-cards" aria-labelledby="h-leaves">
              {modelGroups.map((group) => (
                <li className="rv-s" key={group}>
                  <h3>{copy.demo.groups[group].title}</h3>
                  <p>{sent[group]}</p>
                  <GroupSoon locale={locale} group={group} />
                </li>
              ))}
            </ul>
            {pageById('privacy').published ? (
              <MoreLink href={pathFor(locale, 'privacy')}>{label('privacy')}</MoreLink>
            ) : null}
          </div>
        </section>

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap stack">
            <SectionHead id="h-faq" title={shared.faq} />
            <Faq items={withSoon(locale, answers)} />
          </div>
        </section>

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
      <Footer locale={locale} page="models" journey />
      <Boot />
    </>
  );
}
