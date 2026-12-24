import { Soon } from '@/components/ui/Soon';
import { CheckCircleIcon } from '@/components/ui/icons';
import { homeCopy } from '@/content/copy';
import type { Locale } from '@/lib/i18n';
import { pendingKey } from '@/lib/soon';
import { PillIsland } from './Island';

/** One per step. The released pill has one word while Lintel writes and prepares, so two steps share it. */
const STATES = ['recording', 'working', 'working', 'ready'] as const;

/** The mark of Lintel, as in `components/shell/Brand.tsx`, turning while the pill works. */
const Ring = () => (
  <svg className="pill-ring" viewBox="0 0 256 256" focusable="false">
    <circle cx="128" cy="128" r="89" fill="none" />
    <circle cx="128" cy="128" r="34" />
  </svg>
);

/**
 * The small Lintel pill beside the steps of "How it works": a picture, one state per step, all in one box
 * of a fixed size. The server renders the last state; the script shows the state of the step in view while
 * things may move (`PillFollow.tsx`). The state with follow-ups carries the sign.
 */
export function HowPill({ locale }: { locale: Locale }) {
  const { pill } = homeCopy[locale].how;
  return (
    <div className="how-pill" data-step={STATES.length} aria-hidden="true">
      {STATES.map((state, index) => (
        <div className="pill-state" key={index} data-n={index + 1}>
          <span className="pill">
            {state === 'ready' ? <CheckCircleIcon /> : <Ring />}
            {state === 'recording' ? (
              <span className="pill-bars">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            ) : null}
            {pill[state]}
            {state === 'ready' ? <span className="pill-open">{pill.open}</span> : null}
          </span>
          <Soon locale={locale} claims={pendingKey(`pages.home.how.pill.${state}`)} />
        </div>
      ))}
      <p className="pill-cap">{pill.caption}</p>
      <PillIsland locale={locale} />
    </div>
  );
}
