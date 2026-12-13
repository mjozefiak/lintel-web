import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/hum.css';
import { SplitText } from '@/components/demos/SplitText';
import { TypedFixture } from '@/components/demos/TypedFixture';
import { Hum } from '@/components/hum/Hum';
import { HumFixture } from '@/components/hum/HumFixture';
import { HumSmall, SMALL_STATES } from '@/components/hum/HumSmall';
import { HUM_STATES, HumSvg } from '@/components/hum/HumSvg';
import { Boot } from '@/components/islands/Boot';
import { MotionControl } from '@/components/shell/MotionControl';
import { ThemeControl } from '@/components/shell/ThemeControl';
import { ControlButton, DownloadButton, LinkButton, MoreLink } from '@/components/ui/Button';
import { BetaChip, Chip } from '@/components/ui/Chip';
import { DataTable } from '@/components/ui/DataTable';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import * as icons from '@/components/ui/icons';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { pages } from '@/content/pages';
import type { Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/**
 * The test page of one language: the shell components and building blocks that no published page uses
 * yet. It is never deployed, because `scripts/postbuild.mjs` moves it out of `out/`, and it is not in the
 * page registry. The English texts are placeholders from the v7 prototype, not product copy.
 */
export function fixturesRoute(locale: Locale) {
  const metadata: Metadata = {
    title: 'Test page',
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <FixturesPage locale={locale} /> };
}

const SHA = '4f1c9a0e7b2d58c36e91a4b07d2f5c8e19b3a6d40c7e2f81b5a9d3c06e4f7a21';

function FixturesPage({ locale }: { locale: Locale }) {
  const home = pathFor(locale, 'home');
  // The longest labels of this language, for the narrow widths.
  const labels = pages
    .map((page) => page.label[locale])
    .sort((a, b) => b.length - a.length)
    .slice(0, 4);
  return (
    <>
      <header>
        <div className="wrap actions">
          <MotionControl locale={locale} />
          <ThemeControl locale={locale} />
        </div>
      </header>
      <main id="main">
        <section className="band" data-block="page-head" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead
              level={1}
              id="h-page"
              eyebrow="Fixtures"
              title="Test page"
              lead="Every building block, with placeholder text."
            />
          </div>
        </section>

        <section className="band" data-block="buttons" aria-label="Buttons">
          <div className="wrap">
            <div className="actions">
              <DownloadButton href={home} label="Download for Mac" beta="Beta" />
              <DownloadButton href={home} label="Download for Mac" beta={null} small />
              <LinkButton variant="secondary" href={home}>
                See How It Works
              </LinkButton>
              <ControlButton icon={<icons.PauseIcon />}>Pause</ControlButton>
              <ControlButton icon={<icons.ReplayIcon />}>Replay</ControlButton>
            </div>
            <MoreLink href={home}>See Dictation</MoreLink>
          </div>
        </section>

        <section className="band" data-block="chips" aria-label="Chips">
          <div className="wrap chips">
            <Chip icon={<icons.MicrophoneIcon />}>Microphone and call audio</Chip>
            <Chip icon={<icons.CheckIcon />}>Polish and English</Chip>
            <Chip>
              <kbd>⌘↩</kbd>Approve
            </Chip>
            <BetaChip label="Beta" />
          </div>
        </section>

        <section className="band" data-block="icons" aria-label="Icons">
          <div className="wrap chips">
            {Object.entries(icons).map(([name, Icon]) => (
              <Icon key={name} />
            ))}
          </div>
        </section>

        <section className="band" data-block="text" aria-label="Typed text">
          <div className="wrap">
            <p>
              <SplitText text="Hi Kasia, the design review is on Wednesday." />
            </p>
            <TypedFixture text="I’ll bring the release checklist." />
            {/* A loop: it may only run while motion is on. */}
            <span className="typing">
              <span className="caret" data-testid="loop" />
            </span>
          </div>
        </section>

        <section className="band" data-block="rows" aria-labelledby="h-rows">
          <div className="wrap stack">
            <div className="rv">
              <SectionHead
                id="h-rows"
                eyebrow="08 / Compare"
                title="Compare Lintel"
                lead="Side by side with the apps people ask about, with the date each fact was checked."
              />
            </div>
            <div className="rv-s">
              <GroupedRows
                labelledBy="h-rows"
                rows={[
                  ...labels.map((title) => ({ title, hint: 'Meeting notes', href: home })),
                  { title: 'macOS 26', hint: 'Apple silicon' },
                ]}
              />
            </div>
          </div>
        </section>

        <section className="band" data-block="table" aria-label="Table">
          <div className="wrap rv-l">
            <DataTable
              id="cap-table"
              caption="What can leave, and when"
              columns={['What', 'Where it goes', 'When']}
              rows={[
                ['The transcript', 'The provider you chose', 'After you choose one in Settings'],
                ['The fields on a card', 'The app you connected', 'After you click'],
                [labels[0], labels[1], labels[2]],
              ]}
            />
          </div>
        </section>

        <section className="band" data-block="faq" aria-labelledby="h-faq">
          <div className="wrap stack rv">
            <SectionHead id="h-faq" eyebrow="09 / FAQ" title="Questions" />
            <Faq
              items={[
                {
                  question: 'Is Lintel free?',
                  answer: 'Yes. Lintel is free and open source, under the MIT licence.',
                },
                {
                  question: 'Which Macs does it run on?',
                  answer: 'macOS 26 on a Mac with Apple silicon.',
                },
              ]}
            />
          </div>
        </section>

        <section className="band" data-block="release" aria-label="Release line">
          <div className="wrap rv-s">
            <ReleaseLine
              version="Version 0.3.0"
              beta="Beta"
              details={['14 January 2027', 'macOS 26', 'Apple silicon', 'Free and open source']}
              sha256={SHA}
            />
          </div>
        </section>

        <section className="band" data-block="hum" aria-label="Hum">
          <div className="wrap stack">
            <div className="hum-seat">
              <Hum state="done" />
            </div>
            <HumFixture />
            {/* Still drawings, only to compare them with the brand files. A page has one Hum. */}
            <div className="actions">
              {HUM_STATES.map((state) => (
                <div key={state} data-pose={state}>
                  <HumSvg state={state} />
                </div>
              ))}
              <div data-pose="hop" className="is-air">
                <HumSvg />
              </div>
            </div>
            <div className="actions">
              {SMALL_STATES.map((state) => (
                <div key={state} data-small={`32-${state}`}>
                  <HumSmall grid={32} state={state} />
                </div>
              ))}
              {(['idle', 'done'] as const).map((state) => (
                <div key={state} data-small={`16-${state}`}>
                  <HumSmall grid={16} state={state} />
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap actions">
          <MotionControl locale={locale} variant="group" />
          <ThemeControl locale={locale} variant="group" />
        </div>
      </footer>
      <Boot />
    </>
  );
}
