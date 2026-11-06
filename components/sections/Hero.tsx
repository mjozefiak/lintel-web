import { DemoBox } from '@/components/DemoBox';
import { HeroField } from '@/components/HeroField';
import { NotesView } from '@/components/demos/NotesView';
import { LazyIsland } from '@/components/islands/LazyIsland';
import type { Messages } from '@/content/messages';
import type { Locale } from '@/lib/i18n';
import { initialNotesState } from '@/lib/notes/reducer';
import { megabytes, type ReleaseInfo } from '@/lib/release';

export function Hero({
  messages,
  release,
  locale,
}: {
  messages: Messages;
  release: ReleaseInfo;
  locale: Locale;
}) {
  const { hero } = messages;
  return (
    <section className="hero" id="top" data-screen="land-hero">
      <HeroField heroId="top" markId="hero-title" />
      <div className="wrap">
        <p className="lbl">{hero.eyebrow}</p>
        <h1 id="hero-title">
          <span className="l1">{hero.line1}</span>
          <span className="l2">{hero.line2}</span>
        </h1>
        <div className="top">
          <p className="lead">{hero.lead}</p>
          <div className="cta-col">
            <a className="btn" href="#install">
              {hero.cta}
            </a>
            <p className="meta">
              {hero.requirements} · {megabytes(release.dmgSizeBytes)} MB · MIT
            </p>
          </div>
        </div>
        <div className="winwrap">
          <DemoBox size="hero" label={hero.demoLabel} live>
            <LazyIsland name="notes" locale={locale} trigger="idle">
              <NotesView locale={locale} state={initialNotesState()} uid="nw" />
            </LazyIsland>
          </DemoBox>
          <p className="hint">{hero.demoHint}</p>
        </div>
      </div>
    </section>
  );
}
