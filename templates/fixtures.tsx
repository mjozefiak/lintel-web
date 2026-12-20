import type { Metadata } from 'next';
import '@/styles/base.css';
import '@/styles/shell.css';
import '@/styles/hum.css';
import { BandSlot } from '@/components/band/BandSlot';
import { SplitText } from '@/components/demos/SplitText';
import { TypedFixture } from '@/components/demos/TypedFixture';
import { Hum } from '@/components/hum/Hum';
import { HumFixture } from '@/components/hum/HumFixture';
import { HumSmall, SMALL_STATES } from '@/components/hum/HumSmall';
import { HUM_STATES, HumSvg } from '@/components/hum/HumSvg';
import { Boot } from '@/components/islands/Boot';
import { Footer } from '@/components/shell/Footer';
import { Header } from '@/components/shell/Header';
import { ControlButton, DownloadButton, LinkButton, MoreLink } from '@/components/ui/Button';
import { BetaChip, Chip } from '@/components/ui/Chip';
import { DataTable } from '@/components/ui/DataTable';
import { Faq } from '@/components/ui/Faq';
import { GroupedRows } from '@/components/ui/GroupedRows';
import * as icons from '@/components/ui/icons';
import { ReleaseLine } from '@/components/ui/ReleaseLine';
import { SectionHead } from '@/components/ui/SectionHead';
import { direct, footer, menu } from '@/content/nav';
import { pages } from '@/content/pages';
import { pl } from '@/content/pl';
import { getMessages, type Locale } from '@/lib/i18n';
import { pathFor } from '@/lib/seo';

/**
 * The test page of one language: the shell components and building blocks that no published page uses
 * yet. It is never deployed, because `scripts/postbuild.mjs` moves it out of `out/`, and it is not in the
 * page registry. The texts are placeholders, not product copy: English from the v7 prototype, Polish from
 * `content/pl.ts` where it has the string and a literal translation where it does not.
 */
export function fixturesRoute(locale: Locale) {
  // The tab title is the brand, which has a copy key: the discovery test (`tests/unit/discovery.test.ts`)
  // walks every route module and binds each metadata string to a key, deployed or not.
  const metadata: Metadata = {
    title: getMessages(locale).nav.brand,
    robots: { index: false, follow: false },
  };
  return { metadata, Page: () => <FixturesPage locale={locale} /> };
}

const SHA = '4f1c9a0e7b2d58c36e91a4b07d2f5c8e19b3a6d40c7e2f81b5a9d3c06e4f7a21';

const free = pl.faq.items.find((item) => item.question === 'Czy Lintel jest darmowy?');

const TEXT = {
  en: {
    eyebrow: 'Fixtures',
    title: 'Test page',
    lead: 'Every building block, with placeholder text.',
    sections: {
      buttons: 'Buttons',
      chips: 'Chips',
      icons: 'Icons',
      text: 'Typed text',
      table: 'Table',
      release: 'Release line',
    },
    download: 'Download for Mac',
    how: 'See How It Works',
    pause: 'Pause',
    replay: 'Replay',
    dictation: 'See Dictation',
    audio: 'Microphone and call audio',
    languages: 'Polish and English',
    approve: 'Approve',
    message: 'Hi Kasia, the design review is on Wednesday.',
    typed: 'I’ll bring the release checklist.',
    compare: {
      eyebrow: '08 / Compare',
      title: 'Compare Lintel',
      lead: 'Side by side with the apps people ask about, with the date each fact was checked.',
      hint: 'Meeting notes',
    },
    table: {
      caption: 'What can leave, and when',
      columns: ['What', 'Where it goes', 'When'],
      rows: [
        ['The transcript', 'The provider you chose', 'After you choose one in Settings'],
        ['The fields on a card', 'The app you connected', 'After you click'],
      ],
    },
    faq: {
      eyebrow: '09 / FAQ',
      title: 'Questions',
      items: [
        {
          question: 'Is Lintel free?',
          answer: 'Yes. Lintel is free and open source, under the MIT licence.',
        },
        {
          question: 'Which Macs does it run on?',
          answer: 'macOS 26 on a Mac with Apple silicon.',
        },
      ],
    },
    version: 'Version 0.3.0',
    date: '14 January 2027',
    free: 'Free and open source',
  },
  pl: {
    eyebrow: 'Testy',
    title: 'Strona testowa',
    lead: 'Wszystkie klocki, z tekstem zastępczym.',
    sections: {
      buttons: 'Przyciski',
      chips: 'Plakietki',
      icons: 'Ikony',
      text: 'Pisany tekst',
      table: 'Tabela',
      release: 'Wydanie',
    },
    download: pl.nav.download,
    how: 'Zobacz, jak to działa',
    pause: 'Wstrzymaj',
    replay: 'Odtwórz ponownie',
    dictation: 'Zobacz: Dyktowanie',
    audio: 'Mikrofon i dźwięk rozmowy',
    languages: 'Polski i angielski',
    approve: 'Zatwierdź',
    message: 'Cześć Kasiu, przegląd projektu jest w środę.',
    typed: 'Przyniosę listę kontrolną wydania.',
    compare: {
      eyebrow: '08 / Porównanie',
      title: 'Porównaj Lintela',
      lead: 'Obok aplikacji, o które ludzie pytają, z datą sprawdzenia każdego faktu.',
      hint: 'Notatki ze spotkań',
    },
    table: {
      caption: 'Co może opuścić Maca i kiedy',
      columns: ['Co', 'Dokąd trafia', 'Kiedy'],
      rows: [
        ['Transkrypt', 'Do wybranego dostawcy', 'Po wybraniu go w Ustawieniach'],
        ['Pola na karcie', 'Do podłączonej aplikacji', 'Po kliknięciu'],
      ],
    },
    faq: {
      eyebrow: '09 / FAQ',
      title: pl.faq.title,
      items: [
        ...(free ? [free] : []),
        {
          question: 'Na jakich Macach działa?',
          answer: 'Na Macach z Apple silicon i macOS 26.',
        },
      ],
    },
    version: 'Wersja 0.3.0',
    date: '14 stycznia 2027',
    free: 'Darmowy i open source',
  },
} as const;

function FixturesPage({ locale }: { locale: Locale }) {
  const t = TEXT[locale];
  const home = pathFor(locale, 'home');
  // The longest labels of this language, for the narrow widths.
  const labels = pages
    .map((page) => page.label[locale])
    .sort((a, b) => b.length - a.length)
    .slice(0, 4);
  return (
    <>
      {/* The whole menu, as if every page were published. `legal` has another path in each language. */}
      <Header
        locale={locale}
        page="legal"
        download={{ href: home }}
        groups={menu}
        direct={direct}
      />
      <main id="main">
        <section className="band" data-block="page-head" aria-labelledby="h-page">
          <div className="wrap">
            <SectionHead level={1} id="h-page" eyebrow={t.eyebrow} title={t.title} lead={t.lead} />
          </div>
        </section>

        <section className="band" data-block="buttons" aria-label={t.sections.buttons}>
          <div className="wrap">
            <div className="actions">
              <DownloadButton href={home} label={t.download} beta="Beta" />
              <DownloadButton href={home} label={t.download} beta={null} small />
              <LinkButton variant="secondary" href={home}>
                {t.how}
              </LinkButton>
              <ControlButton icon={<icons.PauseIcon />}>{t.pause}</ControlButton>
              <ControlButton icon={<icons.ReplayIcon />}>{t.replay}</ControlButton>
            </div>
            <MoreLink href={home}>{t.dictation}</MoreLink>
          </div>
        </section>

        <section className="band" data-block="chips" aria-label={t.sections.chips}>
          <div className="wrap chips">
            <Chip icon={<icons.MicrophoneIcon />}>{t.audio}</Chip>
            <Chip icon={<icons.CheckIcon />}>{t.languages}</Chip>
            <Chip>
              <kbd>⌘↩</kbd>
              {t.approve}
            </Chip>
            <BetaChip label="Beta" />
          </div>
        </section>

        <section className="band" data-block="icons" aria-label={t.sections.icons}>
          <div className="wrap chips">
            {Object.entries(icons).map(([name, Icon]) => (
              <Icon key={name} />
            ))}
          </div>
        </section>

        <section className="band" data-block="text" aria-label={t.sections.text}>
          <div className="wrap">
            <p>
              <SplitText text={t.message} />
            </p>
            <TypedFixture text={t.typed} />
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
                eyebrow={t.compare.eyebrow}
                title={t.compare.title}
                lead={t.compare.lead}
              />
            </div>
            <div className="rv-s">
              <GroupedRows
                labelledBy="h-rows"
                rows={[
                  ...labels.map((title) => ({ title, hint: t.compare.hint, href: home })),
                  { title: 'macOS 26', hint: 'Apple silicon' },
                ]}
              />
            </div>
          </div>
        </section>

        <section className="band" data-block="table" aria-label={t.sections.table}>
          <div className="wrap rv-l">
            <DataTable
              id="cap-table"
              caption={t.table.caption}
              columns={t.table.columns}
              rows={[...t.table.rows, [labels[0], labels[1], labels[2]]]}
            />
          </div>
        </section>

        <section className="band" data-block="faq" aria-labelledby="h-faq">
          <div className="wrap stack rv">
            <SectionHead id="h-faq" eyebrow={t.faq.eyebrow} title={t.faq.title} />
            <Faq items={t.faq.items} />
          </div>
        </section>

        <section className="band" data-block="release" aria-label={t.sections.release}>
          <div className="wrap rv-s">
            <ReleaseLine
              version={t.version}
              beta="Beta"
              details={[t.date, 'macOS 26', 'Apple silicon', t.free]}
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
        {/* Last on the page, so it starts below the screen. */}
        <BandSlot locale={locale} />
      </main>
      <Footer locale={locale} page="legal" columns={footer} />
      <Boot />
    </>
  );
}
