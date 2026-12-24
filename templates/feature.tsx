import type { Metadata } from 'next';
import { Fragment, type ComponentType } from 'react';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/steps.css';
import '@/styles/feature.css';
import { JsonLd } from '@/components/JsonLd';
import type { HumState } from '@/components/hum/HumSvg';
import { PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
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
import { answersFor, featureCopy, sharedCopy, type FeatureId } from '@/content/copy';
import { getFact } from '@/content/facts';
import { compareLabel } from '@/content/nav';
import { pageById, type PageId } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { pendingKey } from '@/lib/soon';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

/** What a feature page brings besides its copy. It lives next to the demo (`components/demos/<name>/`). */
export type FeatureParts = {
  /** The server renders it in its final state. */
  Demo: ComponentType<{ locale: Locale }>;
  /** Hum beside "How it works". */
  pose: HumState;
  /** A demo that needs the width of the page stands below the title instead of beside it. */
  wide?: boolean;
  /**
   * Comparisons that fit the feature, shown once published: one as a link under "Details", more as a
   * band of their own.
   */
  compare?: readonly PageId[];
};

/**
 * The routes of a feature page (Meeting actions, Meeting notes, Dictation, Launcher). The copy is
 * `content/<locale>/<page>.ts`, the questions are in `content/<locale>/answers.ts`.
 */
export function featureRoute(locale: Locale, page: FeatureId, parts: FeatureParts) {
  return {
    generateMetadata: () => featureMetadata(locale, page),
    Page: () => <FeaturePage locale={locale} page={page} {...parts} />,
  };
}

function featureMetadata(locale: Locale, page: FeatureId): Metadata {
  const { meta, og, title } = featureCopy(locale, page);
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page,
    ...meta,
    og,
    siteName: messages.nav.brand,
    heading: title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function FeaturePage({
  locale,
  page,
  Demo,
  pose,
  wide = false,
  compare = [],
}: { locale: Locale; page: FeatureId } & FeatureParts) {
  const copy = featureCopy(locale, page);
  const memory = getFact('local-follow-up-memory');
  const shared = sharedCopy[locale];
  const { brand } = getMessages(locale).nav;
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const comparisons = compare.filter((id) => pageById(id).published);
  const download = (
    <DownloadButton
      href={release.dmgUrl}
      label={shared.download}
      page={pathFor(locale, 'download')}
    />
  );
  // Cards for two or more pairs of a title and its text; single sentences are rows of one list, and so
  // is a lone pair, which as a card of its own would stretch over the page.
  const pairs = copy.details.filter(({ title }) => title);
  const cards = pairs.length > 1 ? pairs : [];
  const rows = copy.details.filter((detail) => !cards.includes(detail));
  // A step about what no release has yet carries its own sign.
  const steps = copy.steps.map((step, index) => {
    const claims = pendingKey(`pages.${page}.steps.${index}.text`);
    return { ...step, extra: claims.length ? <Soon locale={locale} claims={claims} /> : null };
  });
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(release.publishedAt));
  return (
    <>
      <JsonLd
        data={pageGraph({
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
          <div className="wrap feature-split" data-wide={wide || undefined}>
            <div>
              <SectionHead
                level={1}
                id="h-page"
                title={copy.title}
                lead={copy.answer}
                sign={<Soon locale={locale} claims={pendingKey(`pages.${page}.title`)} />}
              />
              <div className="actions feature-actions">{download}</div>
            </div>
            <div data-section="demo">
              <Demo locale={locale} />
            </div>
          </div>
        </section>

        <section className="band" data-section="how" aria-labelledby="h-how">
          <div className="wrap feature-split feature-how">
            <div>
              <SectionHead id="h-how" title={shared.how} />
              <PageSeat state={pose} />
            </div>
            <StepRail steps={steps} labelledBy="h-how" />
          </div>
        </section>

        <section className="band" data-section="details" aria-labelledby="h-details">
          <div className="wrap stack">
            <SectionHead id="h-details" title={shared.details} />
            {cards.length ? (
              <ul className="feature-cards" aria-labelledby="h-details">
                {cards.map(({ title, text }) => (
                  <li className="rv-s" key={text}>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {rows.length ? (
              <ul className="rows feature-rows" aria-labelledby="h-details">
                {rows.map(({ title, text }) => (
                  <li key={text}>
                    {title ? <h3>{title}</h3> : null}
                    <p>{text}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {comparisons.length === 1 ? (
              // Still the "Compare" section of the page: only there, in a text, a competitor is named.
              <section data-section="compare" aria-label={compareLabel[locale]}>
                <MoreLink href={pathFor(locale, comparisons[0]!)}>
                  {label(comparisons[0]!)}
                </MoreLink>
              </section>
            ) : null}
          </div>
        </section>

        <section className="band" data-section="leaves" aria-labelledby="h-leaves">
          <div className="wrap feature-split">
            <SectionHead id="h-leaves" title={shared.leaves} />
            <div className="feature-text">
              {copy.leaves.map((text, index) => (
                <Fragment key={text}>
                  <p>{text.replace('{memory}', `${memory.value} ${memory.unit}`)}</p>
                  <Soon locale={locale} claims={pendingKey(`pages.${page}.leaves.${index}`)} />
                </Fragment>
              ))}
              {pageById('privacy').published ? (
                <MoreLink href={pathFor(locale, 'privacy')}>{label('privacy')}</MoreLink>
              ) : null}
            </div>
          </div>
        </section>

        {comparisons.length > 1 ? (
          <section className="band" data-section="compare" aria-labelledby="h-compare">
            <div className="wrap stack">
              <SectionHead id="h-compare" title={compareLabel[locale]} />
              <GroupedRows
                labelledBy="h-compare"
                rows={comparisons.map((id) => ({ title: label(id), href: pathFor(locale, id) }))}
              />
            </div>
          </section>
        ) : null}

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap stack">
            <SectionHead id="h-faq" title={shared.faq} />
            <Faq items={withSoon(locale, answers)} />
          </div>
        </section>

        <Closing
          locale={locale}
          meeting={page === 'meeting-notes'}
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
      <Footer locale={locale} page={page} journey />
      <Boot />
    </>
  );
}
