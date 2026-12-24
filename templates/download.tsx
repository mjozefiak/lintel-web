import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import '@/styles/steps.css';
import '@/styles/feature.css';
import '@/styles/download.css';
import { PageSeat } from '@/components/hum/Seat';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { DownloadButton } from '@/components/ui/Button';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { StepRail } from '@/components/ui/StepRail';
import { answersFor, sharedCopy } from '@/content/copy';
import { download as en } from '@/content/en/download';
import { getFact } from '@/content/facts';
import { download as pl } from '@/content/pl/download';
import { getMessages, type Locale } from '@/lib/i18n';
import { downloadGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

const copies = { en, pl };
const languages = { en: 'en-GB', pl: 'pl-PL' } as const;

/**
 * The routes of the Download page (step 3.2). The copy is `content/<locale>/download.ts`, the questions are
 * in `content/<locale>/answers.ts`, and everything about the release comes from `lib/release.ts`.
 */
export function downloadRoute(locale: Locale) {
  return {
    generateMetadata: () => downloadMetadata(locale),
    Page: () => <DownloadPage locale={locale} />,
  };
}

function downloadMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'download',
    ...copies[locale].meta,
    siteName: messages.nav.brand,
    heading: copies[locale].title,
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function DownloadPage({ locale }: { locale: Locale }) {
  const copy = copies[locale];
  const shared = sharedCopy[locale];
  const messages = getMessages(locale);
  const { brand } = messages.nav;
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  // With only the snapshot there is no release to name: the button leads to the list of releases.
  const found = release.source === 'github';
  const href = found ? release.dmgUrl : `https://github.com/${release.repo}/releases`;
  const button = <DownloadButton href={href} label={shared.download} />;
  const sha256 = found ? release.sha256 : null;
  const fileSize = `${megabytes(release.dmgSizeBytes)} MB`;
  const file = decodeURIComponent(release.dmgUrl.slice(release.dmgUrl.lastIndexOf('/') + 1));
  const space = getFact('model-download-space');
  const number = new Intl.NumberFormat(languages[locale]).format(Number(space.value));
  const { system, processor, space: free } = copy.requirements;
  const { microphone, typing, call } = copy.access;
  return (
    <>
      <JsonLd
        data={downloadGraph({
          site: siteUrl(process.env),
          locale,
          messages,
          release,
          fileSize,
          answers,
          verification,
        })}
      />
      <Header locale={locale} page="download" download={{ href }} />
      <main id="main">
        <section className="band feature-top" data-section="top" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" title={copy.title} lead={copy.answer} />
            <div className="actions feature-actions">{button}</div>
            <div className="download-release">
              {found ? (
                <ReleaseLine
                  version={`${brand} ${release.version}`}
                  details={[
                    shared.released
                      .replace(
                        '{date}',
                        new Intl.DateTimeFormat(languages[locale], {
                          dateStyle: 'long',
                          timeZone: 'UTC',
                        }).format(new Date(release.publishedAt)),
                      )
                      .replace('{size}', fileSize),
                    shared.requirements,
                  ]}
                  sha256={sha256}
                />
              ) : (
                <p className="release">{copy.releasesHint}</p>
              )}
            </div>
          </div>
        </section>

        <section className="band" data-section="requirements" aria-labelledby="h-requirements">
          <div className="wrap stack">
            <SectionHead id="h-requirements" title={copy.requirements.title} />
            <GroupedRows
              labelledBy="h-requirements"
              rows={[
                { title: system.title, hint: system.text },
                { title: processor.title, hint: processor.text },
                { title: free.title, hint: free.text.replace('{size}', `${number} ${space.unit}`) },
              ]}
            />
          </div>
        </section>

        <section className="band" data-section="install" aria-labelledby="h-install">
          <div className="wrap feature-split feature-how">
            <div>
              <SectionHead id="h-install" title={copy.install.title} />
              <PageSeat state="done" />
            </div>
            <StepRail steps={copy.install.steps} labelledBy="h-install" />
          </div>
        </section>

        <section className="band" data-section="access" aria-labelledby="h-access">
          <div className="wrap stack">
            <SectionHead id="h-access" title={copy.access.title} />
            <ul className="feature-cards" aria-labelledby="h-access">
              {[microphone, typing, call].map(({ title, text }) => (
                <li className="rv-s" key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <p className="download-later">{copy.accessLater}</p>
          </div>
        </section>

        {/* Without a checksum there is nothing to compare the file with. */}
        {sha256 ? (
          <section className="band" data-section="check" aria-labelledby="h-check">
            <div className="wrap stack">
              <SectionHead id="h-check" title={copy.check.title} lead={copy.check.text} />
              <pre className="download-command">
                <code>shasum -a 256 ~/Downloads/{file}</code>
              </pre>
            </div>
          </section>
        ) : null}

        <section className="band" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap stack">
            <SectionHead id="h-faq" title={shared.faq} />
            <Faq items={answers} />
          </div>
        </section>
      </main>
      <Footer locale={locale} page="download" journey />
      <Boot />
    </>
  );
}
