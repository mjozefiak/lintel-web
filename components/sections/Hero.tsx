import { DemoBox } from '@/components/DemoBox';
import { HeroField } from '@/components/HeroField';
import type { Messages } from '@/content/messages';
import { megabytes, type ReleaseInfo } from '@/lib/release';

export function Hero({ messages, release }: { messages: Messages; release: ReleaseInfo }) {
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
          <DemoBox size="hero" label={hero.demoLabel}>
            <div className="demo-fallback">
              <h2>{hero.demoTitle}</h2>
              <p>{hero.demoSummary}</p>
            </div>
          </DemoBox>
          <p className="hint">{hero.demoHint}</p>
        </div>
      </div>
    </section>
  );
}
