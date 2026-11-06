import type { ReactNode } from 'react';
import { dictate, pick, type Pair } from '@/content/demos';
import type { Locale } from '@/lib/i18n';

export type DictateState = {
  hud: 'ready' | 'listening' | 'cleaning' | 'done';
  /** Number of raw words heard so far; the full count means the whole raw sentence. */
  words: number;
  heardDone: boolean;
  /** 0 = placeholder, 1 = the cleaned text, 2 = the cleaned text just pasted. */
  out: 0 | 1 | 2;
  /** Level of the seven bars, 0..4 (0 = flat). */
  bars: readonly number[];
  seconds: number;
};

export const FLAT_BARS = [0, 0, 0, 0, 0, 0, 0] as const;
export const DICTATE_DONE: DictateState = {
  hud: 'done',
  words: 99,
  heardDone: true,
  out: 1,
  bars: FLAT_BARS,
  seconds: 5,
};

const t = (p: Pair, l: Locale) => pick(p, l);

/** The dictation demo: the capsule over a wall, what was heard, and where the text lands. */
export function DictateView({
  locale,
  state,
  control,
}: {
  locale: Locale;
  state: DictateState;
  control?: ReactNode;
}) {
  const raw = t(dictate.raw, locale).split(' ');
  const heard = raw.slice(0, state.words).join(' ');
  return (
    <div className="dict">
      <div className="wall">
        <div className="capsule" aria-hidden="true">
          <span className="mic" />
          <span>{t(dictate.hud[state.hud], locale)}</span>
          <span className="bars">
            {state.bars.map((level, i) => (
              <i key={i} className={`lv${level}`} />
            ))}
          </span>
          <span className="hs">0:0{Math.min(9, state.seconds)}</span>
        </div>
      </div>
      <p className={`heard${state.heardDone ? ' done' : ''}`}>{heard}</p>
      <div className="doc">
        <small>{t(dictate.doc, locale)}</small>
        <span className={state.out === 0 ? 'ph' : state.out === 2 ? 'pasted' : undefined}>
          {state.out === 0 ? t(dictate.placeholder, locale) : t(dictate.out, locale)}
        </span>
      </div>
      <div className="ctl">{control}</div>
    </div>
  );
}
