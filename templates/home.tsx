import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/home.bundle.css';
import { BandSlot } from '@/components/band/BandSlot';
import { Dictation } from '@/components/demos/dictation';
import { homeIntegrationProducts, Integrations } from '@/components/demos/integrations';
import { HeroStory } from '@/components/demos/hero';
import { Launcher } from '@/components/demos/launcher';
import { Models } from '@/components/demos/models';
import { Notes } from '@/components/demos/notes';
import { HowPill } from '@/components/demos/pill';
import { Hum } from '@/components/hum/Hum';
import { Boot } from '@/components/islands/Boot';
import { JsonLd } from '@/components/JsonLd';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { Closing } from '@/components/ui/Closing';
import { DownloadButton, LinkButton, MoreLink } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import { HeroHum } from '@/components/ui/HeroHum';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { Soon, withSoon } from '@/components/ui/Soon';
import { StepRail } from '@/components/ui/StepRail';
import {
  CalendarIcon,
  CheckCircleIcon,
  LockIcon,
  MailIcon,
  MicrophoneIcon,
  PeopleIcon,
  TicketIcon,
} from '@/components/ui/icons';
import { answersFor, compareCopy, featureCopy, homeCopy, sharedCopy } from '@/content/copy';
import type { HomeComparison, HowChip } from '@/content/en/home';
import { getFact } from '@/content/facts';
import { compareLabel, shellText } from '@/content/nav';
import { pageById, type PageId } from '@/content/pages';
import { getMessages, type Locale } from '@/lib/i18n';
import { homePictureTitle } from '@/lib/design-assets';
import { homeGraph } from '@/lib/jsonld';
import { getRelease, megabytes } from '@/lib/release';
import { pageMetadata, pathFor } from '@/lib/seo';
import { pendingClaims, pendingKey } from '@/lib/soon';
import { siteUrl } from '@/lib/site';
import { getClaimEvidence } from '@/scripts/lib/claim-evidence.mjs';

/** The sections with a number above the title, in the order of the page. */
const NUMBERED = [
  'how',
  'dictation',
  'notes',
  'privacy',
  'models',
  'integrations',
  'launcher',
  'compare',
  'faq',
  'download',
] as const;

/** The comparisons that home names, in the order of the page. */
const COMPARISONS: readonly HomeComparison[] = ['vs-granola', 'vs-wispr-flow', 'vs-raycast'];

/** The short facts under each step of "How it works"; the keys of the last step are pictures. */
const STEP_CHIPS: readonly (readonly (readonly [HowChip, ReactNode])[])[] = [
  [
    ['audio', <MicrophoneIcon key="icon" />],
    ['languages', <CheckCircleIcon key="icon" />],
  ],
  [
    ['speakers', <PeopleIcon key="icon" />],
    ['encrypted', <LockIcon key="icon" />],
  ],
  [
    ['mail', <MailIcon key="icon" />],
    ['invite', <CalendarIcon key="icon" />],
    ['ticket', <TicketIcon key="icon" />],
  ],
  [
    ['approve', <kbd key="icon">⌘↩</kbd>],
    ['dismiss', <kbd key="icon">⌘⌫</kbd>],
  ],
];

/** Browsers may end a line after a hyphen; in the headline, a word such as "follow-ups" stays whole. */
const unbroken = (text: string): ReactNode[] =>
  text.split(/(\S*-\S*)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="nw">
        {part}
      </span>
    ) : (
      part
    ),
  );

/**
 * The home page of the v7 design (step 2.7). A build without the design flag takes `home-v5.tsx` instead
 * (`next.config.ts`). The comparisons section of the spec stays out while no comparison is published.
 */
export function homeRoute(locale: Locale) {
  return {
    generateMetadata: () => homeMetadata(locale),
    Page: () => <HomePage locale={locale} />,
  };
}

function homeMetadata(locale: Locale): Metadata {
  const messages = getMessages(locale);
  return pageMetadata({
    locale,
    page: 'home',
    ...homeCopy[locale].meta,
    siteName: messages.nav.brand,
    heading: homePictureTitle(homeCopy[locale].meta.title),
    imageAlt: messages.meta.title,
    env: process.env,
  });
}

async function HomePage({ locale }: { locale: Locale }) {
  const copy = homeCopy[locale];
  const shared = sharedCopy[locale];
  const messages = getMessages(locale);
  const answers = answersFor(locale, copy.faq);
  const [release, verification] = await Promise.all([getRelease(), getClaimEvidence()]);
  const label = (id: PageId) => pageById(id).label[locale];
  const eyebrow = (section: (typeof NUMBERED)[number], name: string) =>
    `${String(NUMBERED.indexOf(section) + 1).padStart(2, '0')} / ${name}`;
  const download = (
    <DownloadButton
      href={release.dmgUrl}
      label={shared.download}
      page={pathFor(locale, 'download')}
    />
  );
  const comparisons = [
    ...COMPARISONS.filter((id) => pageById(id).published).map((id) => ({
      title: label(id),
      hint: copy.compare.rows[id],
      href: pathFor(locale, id),
    })),
    ...(pageById('vs').published
      ? [{ title: compareCopy[locale].all, href: pathFor(locale, 'vs') }]
      : []),
  ];
  const memory = getFact('local-follow-up-memory');
  const steps = copy.how.steps.map((step, index) => {
    const chips = STEP_CHIPS[index] ?? [];
    const claims = pendingKey(
      `pages.home.how.steps.${index}`,
      ...chips.map(([chip]) => `pages.home.how.chips.${chip}`),
    );
    return {
      ...step,
      text: step.text.replace('{memory}', `${memory.value} ${memory.unit}`),
      extra: (
        <>
          <Soon locale={locale} claims={claims} />
          {chips.map(([chip, icon]) => (
            <Chip key={chip} icon={icon}>
              {copy.how.chips[chip]}
            </Chip>
          ))}
        </>
      ),
    };
  });
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'pl-PL', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(release.publishedAt));
  const releaseLine = (sha256: string | null) => (
    <ReleaseLine
      version={`${messages.nav.brand} ${release.version}`}
      details={[
        shared.released
          .replace('{date}', date)
          .replace('{size}', `${megabytes(release.dmgSizeBytes)} MB`),
        shared.requirements,
      ]}
      sha256={sha256}
    />
  );
  const more = (page: PageId, text: string) => (
    <p className="home-more">
      <MoreLink href={pathFor(locale, page)}>{text}</MoreLink>
    </p>
  );
  return (
    <>
      <JsonLd
        data={homeGraph({
          site: siteUrl(process.env),
          locale,
          messages: { ...messages, meta: copy.meta },
          release,
          verification,
          answers,
        })}
      />
      <Header locale={locale} page="home" download={{ href: release.dmgUrl }} />
      <main id="main">
        <section className="band home-hero" id="top" data-section="top" aria-labelledby="h-page">
          <div className="wrap home-hero-grid">
            {/* The headline stands before Hum in the markup: it is the largest first paint. */}
            <div>
              <SectionHead
                level={1}
                id="h-page"
                title={copy.title.split(/(?<=\.) /).map((sentence) => (
                  <Fragment key={sentence}>
                    <span>{unbroken(sentence)}</span>{' '}
                  </Fragment>
                ))}
                lead={copy.lead}
                sign={
                  <Soon
                    locale={locale}
                    claims={pendingKey('pages.home.title')}
                    about={shellText.soonFollowUps[locale]}
                  />
                }
              />
              <div className="actions home-actions">
                {download}
                <LinkButton href="#how" variant="secondary">
                  {copy.howLink}
                </LinkButton>
              </div>
              {releaseLine(null)}
            </div>
            <div className="home-stage" data-section="demo">
              <div id="mascot-slot" className="hum-seat" aria-hidden="true">
                {/* The pose of the end of the story, where two cards still wait. */}
                <Hum state="idle" />
              </div>
              <HeroStory locale={locale} />
              <HeroHum />
            </div>
          </div>
        </section>

        <BandSlot locale={locale} />

        <section className="band" id="how" data-section="how" aria-labelledby="h-how">
          <span className="home-anchor" id="features" />
          <div className="wrap stack">
            <SectionHead id="h-how" eyebrow={eyebrow('how', shared.how)} title={copy.how.title} />
            <div className="home-how">
              <HowPill locale={locale} />
              <StepRail steps={steps} labelledBy="h-how" />
            </div>
          </div>
        </section>

        <section
          className="band"
          id="dictation"
          data-section="dictation"
          aria-labelledby="h-dictation"
        >
          <div className="wrap feature-split">
            <div>
              <SectionHead
                id="h-dictation"
                eyebrow={eyebrow('dictation', label('dictation'))}
                title={copy.dictation.title}
                lead={copy.dictation.text}
              />
              {more('dictation', copy.dictation.link)}
            </div>
            <Dictation locale={locale} />
          </div>
        </section>

        <section className="band" id="notes" data-section="notes" aria-labelledby="h-notes">
          <div className="wrap home-wide">
            <div>
              <SectionHead
                id="h-notes"
                eyebrow={eyebrow('notes', label('meeting-notes'))}
                title={copy.notes.title}
                lead={copy.notes.text}
              />
              {more('meeting-notes', copy.notes.link)}
            </div>
            <Notes locale={locale} />
          </div>
        </section>

        <section className="band" id="privacy" data-section="privacy" aria-labelledby="h-privacy">
          <div className="wrap feature-split">
            <div>
              <SectionHead
                id="h-privacy"
                eyebrow={eyebrow('privacy', label('privacy'))}
                title={copy.privacy.title}
              />
              <p className="home-consent">{copy.privacy.consent}</p>
              {pageById('privacy').published ? more('privacy', label('privacy')) : null}
            </div>
            <ul className="feature-cards home-cards" aria-labelledby="h-privacy">
              {copy.privacy.items.map(({ title, text }, index) => (
                <li className="rv-s" key={text}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <Soon locale={locale} claims={pendingKey(`pages.home.privacy.items.${index}`)} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" id="models" data-section="models" aria-labelledby="h-models">
          <div className="wrap home-wide">
            <div>
              <SectionHead
                id="h-models"
                eyebrow={eyebrow('models', label('models'))}
                title={copy.models.title}
                lead={copy.models.text}
              />
              {more('models', copy.models.link)}
            </div>
            <Models locale={locale} compact />
          </div>
        </section>

        <section
          className="band"
          id="integrations"
          data-section="integrations"
          aria-labelledby="h-integrations"
        >
          <div className="wrap home-int-head">
            <SectionHead
              id="h-integrations"
              eyebrow={eyebrow('integrations', label('integrations'))}
              sign={
                <Soon
                  locale={locale}
                  claims={[
                    ...pendingKey('pages.home.integrations.title'),
                    ...pendingClaims(homeIntegrationProducts.map(({ id }) => id)),
                  ]}
                />
              }
              title={copy.integrations.title}
            />
            {more('integrations', copy.integrations.link)}
          </div>
          <Integrations locale={locale} level={3} compact />
        </section>

        <section
          className="band"
          id="launcher"
          data-section="launcher"
          aria-labelledby="h-launcher"
        >
          <div className="wrap feature-split">
            <div>
              <SectionHead
                id="h-launcher"
                eyebrow={eyebrow('launcher', label('launcher'))}
                title={copy.launcher.title}
                lead={featureCopy(locale, 'launcher').answer}
              />
              {more('launcher', copy.launcher.link)}
            </div>
            <Launcher locale={locale} />
          </div>
        </section>

        {comparisons.length ? (
          <section className="band" id="compare" data-section="compare" aria-labelledby="h-compare">
            <div className="wrap home-two">
              <SectionHead
                id="h-compare"
                eyebrow={eyebrow('compare', compareLabel[locale])}
                title={copy.compare.title}
                lead={copy.compare.lead}
              />
              <GroupedRows labelledBy="h-compare" rows={comparisons} />
            </div>
          </section>
        ) : null}

        <section className="band" id="faq" data-section="faq" aria-labelledby="h-faq">
          <div className="wrap home-two">
            <SectionHead
              id="h-faq"
              eyebrow={eyebrow('faq', copy.questions.eyebrow)}
              title={copy.questions.title}
            />
            <Faq items={withSoon(locale, answers)} />
          </div>
        </section>

        <Closing
          locale={locale}
          meeting
          id="download"
          eyebrow={eyebrow('download', label('download'))}
          download={download}
          release={releaseLine(release.sha256)}
        >
          <span className="home-anchor" id="install" />
        </Closing>
      </main>
      <Footer locale={locale} page="home" journey />
      <Boot />
    </>
  );
}
