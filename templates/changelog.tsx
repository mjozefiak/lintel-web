import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/feature.css';
import '@/styles/changelog.css';
import { CornerHum, PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { MoreLink } from '@/components/ui/Button';
import { SectionHead } from '@/components/ui/SectionHead';
import { changelog as en, releasedOn } from '@/content/en/changelog';
import { changelog as pl } from '@/content/pl/changelog';
import { getChangelog } from '@/lib/changelog';
import { getMessages, type Locale } from '@/lib/i18n';
import { pageGraph } from '@/lib/jsonld';
import { getRelease } from '@/lib/release';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';

const copies = { en, pl };
const languages = { en: 'en-GB', pl: 'pl-PL' } as const;

/**
 * The newest versions that the page shows. Older ones stay on GitHub, so the page stays within its HTML
 * budget however long the history gets.
 */
export const SHOWN_VERSIONS = 10;

/**
 * The routes of the Changelog page (step 3.3). The versions come from `lib/changelog.ts`, the
 * summary and the release day of each from `content/<locale>/changelog.ts`.
 */
export function changelogRoute(locale: Locale) {
  return {
    generateMetadata: () => changelogMetadata(locale),
    Page: () => <ChangelogPage locale={locale} />,
  };
}

function changelogMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'changelog',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function ChangelogPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const { brand } = getMessages(locale).nav;
  const [release, entries] = await Promise.all([getRelease(), getChangelog()]);
  const shown = entries.slice(0, SHOWN_VERSIONS);
  const empty = shown.length === 0;
  const date = new Intl.DateTimeFormat(languages[locale], { dateStyle: 'long', timeZone: 'UTC' });
  const releasesUrl = `https://github.com/${release.repo}/releases`;
  const releases = <MoreLink href={releasesUrl}>{copy.releases}</MoreLink>;
  return (
    <>
      <JsonLd
        data={pageGraph({
          site: siteUrl(process.env),
          locale,
          page: 'changelog',
          home: brand,
          answers: [],
        })}
      />
      <Header locale={locale} page="changelog" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band feature-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap stack">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.lead} />
            {empty ? (
              <div className="changelog-empty">
                <PageSeat state="idle" />
                <p>{copy.empty}</p>
                {releases}
              </div>
            ) : null}
          </div>
        </section>

        {empty ? null : (
          <section className="band" data-section="versions" aria-label={copy.name}>
            <div className="wrap changelog-list">
              {shown.map((entry) => {
                const heading = `v${entry.version}`;
                // The day of the release itself, as on the Download page; the notes may carry an earlier one.
                const day =
                  releasedOn[entry.version] ??
                  (release.source === 'github' && entry.version === release.version
                    ? release.publishedAt.slice(0, 10)
                    : entry.date);
                return (
                  <article key={entry.version} aria-labelledby={heading}>
                    <h2 id={heading}>{entry.version}</h2>
                    <p className="changelog-date">
                      <time dateTime={day}>{date.format(new Date(day))}</time>
                    </p>
                    {/* A release without a summary still has its date and its notes. */}
                    {copy.summaries[entry.version] ? (
                      <ul className="changelog-points">
                        {copy.summaries[entry.version]!.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    ) : null}
                    <MoreLink href={`${releasesUrl}/tag/${heading}`} aria-describedby={heading}>
                      {copy.notes}
                    </MoreLink>
                  </article>
                );
              })}
              <p>{releases}</p>
            </div>
          </section>
        )}
      </main>
      <Footer
        locale={locale}
        page="changelog"
        {...(empty ? { journey: true } : { cornerSeat: <CornerHum /> })}
      />
      <Boot />
    </>
  );
}
