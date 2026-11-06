import { getFact } from '@/content/facts';
import type { Messages } from '@/content/messages';

export function Stat({
  fact,
  label,
  caption,
  unit,
}: {
  fact: string;
  label: string;
  caption: string;
  unit?: string;
}) {
  const f = getFact(fact);
  const shownUnit = unit ?? f.unit;
  return (
    <div className="stat">
      <div className="n">
        {f.value}
        {shownUnit ? <small>{shownUnit}</small> : null}
      </div>
      <p className="l">{label}</p>
      <p className="c">{caption}</p>
    </div>
  );
}

export function Stats({ messages }: { messages: Messages }) {
  return (
    <div className="wrap" data-screen="land-stats">
      <div className="stats">
        {messages.stats.map((s) => (
          <Stat key={s.fact} {...s} />
        ))}
      </div>
    </div>
  );
}
