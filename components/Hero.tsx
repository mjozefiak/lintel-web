import type { Messages } from '@/content/messages';

export function Hero({ messages }: { messages: Messages }) {
  const { hero } = messages;
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <p className="lbl">{hero.eyebrow}</p>
        <h1>
          <span className="l1">{hero.line1}</span>
          <span className="l2">{hero.line2}</span>
        </h1>
        <p className="lead">{hero.lead}</p>
        <div className="cta-row">
          <a className="btn big" href="#install">
            {hero.cta}
          </a>
          <p className="meta">{hero.requirements}</p>
        </div>
      </div>
    </section>
  );
}
