import type { ReactNode } from 'react';
import { pick, record, type Pair } from '@/content/demos';
import { notes } from '@/content/demos';
import type { Locale } from '@/lib/i18n';

export type RecordPhase = 'idle' | 'rec' | 'gen' | 'done';
export type RecordState = {
  phase: RecordPhase;
  /** Transcript blocks shown so far (0..6). */
  lines: number;
  /** Note blocks shown so far (0..9). */
  blocks: number;
  /** Clock in the status, e.g. 12:42. */
  clock: string;
};

export const RECORD_DONE: RecordState = { phase: 'done', lines: 6, blocks: 9, clock: '12:46' };
export const RECORD_LINES = record.lines.length;
export const RECORD_BLOCKS = record.summary.length;

const t = (p: Pair, l: Locale) => pick(p, l);
const transcript = notes[0]?.transcript ?? [];

/** The Record section window: transcript on the left, notes on the right. Pure view of `RecordState`. */
export function RecordView({
  locale,
  state,
  control,
}: {
  locale: Locale;
  state: RecordState;
  control?: ReactNode;
}) {
  const status =
    state.phase === 'rec'
      ? t(record.recording, locale) + state.clock
      : state.phase === 'gen'
        ? t(record.writing, locale)
        : state.phase === 'done'
          ? t(record.done, locale)
          : t(record.ready, locale);
  const dot =
    state.phase === 'idle'
      ? ''
      : state.phase === 'done'
        ? 'ok'
        : state.phase === 'gen'
          ? 'gen'
          : 'rec';
  return (
    <div className="nw nwv" data-screen="land-record-demo">
      <div className="crb">
        <span className="pth">{t(record.path, locale)}</span>
        <span className="sp" />
        <span className="recst">
          <i className={`rdot ${dot}`} />
          <span>{status}</span>
        </span>
        {control}
      </div>
      <div className="recbody">
        <div className="recpane">
          <div className="ish">{t(record.transcript, locale)}</div>
          <div>
            {transcript.map((line, i) => (
              <div className={`blk${i < state.lines ? ' on' : ''}`} key={line.at}>
                <div className="gt">{line.at}</div>
                <div className="bd">
                  <p>
                    <b>{line.who === 'You' ? (locale === 'pl' ? 'Ty' : 'You') : line.who}</b>{' '}
                    {t(line.text, locale)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="recpane">
          <div className="ish">{t(record.notes, locale)}</div>
          <div>
            {record.summary.map((n, i) => {
              const gt = <div className="gt ag">AI</div>;
              const on = i < state.blocks ? ' on' : '';
              if (n.kind === 'h') {
                return (
                  <div className={`blk${on}`} key={i}>
                    {gt}
                    <div className="bd">
                      <div className="bh">{t(n.text, locale)}</div>
                    </div>
                  </div>
                );
              }
              const inner = (
                <>
                  {t(n.text, locale)} <span className="qc">{n.at}</span>
                </>
              );
              return (
                <div className={`blk${on}`} key={i}>
                  {gt}
                  <div className="bd">
                    {n.kind === 'li' ? (
                      <ul>
                        <li>{inner}</li>
                      </ul>
                    ) : (
                      <p>{inner}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className={`gen${state.phase === 'gen' ? ' show' : ''}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
      <div className="sbar">
        <span className="sb">
          <span>
            <span className="dot ok" /> {t(record.model, locale)}
          </span>
        </span>
        <span className="sp" />
        <span className="sb">{t(record.encrypted, locale)}</span>
      </div>
    </div>
  );
}
