import type { ReactNode, Ref } from 'react';
import { SplitText } from '@/components/demos/SplitText';

/** The texts of the demo: `demo` in `content/<locale>/dictation.ts`. */
export type DictationCopy = Readonly<{
  caption: string;
  window: string;
  to: string;
  recipient: string;
  subjectLabel: string;
  subject: string;
  heardLabel: string;
  heard: readonly { text: string; cut?: boolean }[];
  result: string;
  shortcut: string;
  hold: string;
  listening: string;
  tidying: string;
  done: string;
  skip: string;
  replay: string;
}>;

/** `listen` while someone talks, `tidy` after that, `type` while the text arrives, `done` at the end. */
export type Phase = 'listen' | 'tidy' | 'type' | 'done';

/**
 * The dictation demo: an email window with what was said and what was typed. The server renders it in its
 * final state (`done`); `DictationDemo` renders the same markup and plays it. `controls` has a row of its
 * own in every state, so nothing moves when they appear.
 */
export function DictationView({
  copy,
  phase = 'done',
  ref,
  controls,
}: {
  copy: DictationCopy;
  phase?: Phase;
  ref?: Ref<HTMLDivElement>;
  controls?: ReactNode;
}) {
  return (
    <div className="dict-demo" data-demo="dictation" data-phase={phase} ref={ref}>
      <div className="compose">
        <div className="compose-bar">
          <span className="compose-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="compose-title">{copy.window}</span>
        </div>
        <p className="compose-field">
          <span>{copy.to}</span> <span>{copy.recipient}</span>
        </p>
        <p className="compose-field">
          <span>{copy.subjectLabel}</span> <span>{copy.subject}</span>
        </p>
        <div className="compose-body">
          <p className="dict-result" data-part="result">
            <SplitText text={copy.result} />
            <span className="caret" aria-hidden="true" />
          </p>
          <div className="dict-heard">
            <p className="dict-label">{copy.heardLabel}</p>
            <p data-part="heard">
              {copy.heard.map(({ text, cut }) =>
                cut ? (
                  <span className="cut" key={text}>
                    <SplitText text={text} />
                  </span>
                ) : (
                  <SplitText key={text} text={text} />
                ),
              )}
            </p>
          </div>
          <div className="dict-hud" aria-hidden="true">
            <span className="dict-bars">
              {Array.from({ length: 7 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span className="dict-status">
              <span data-for="listen">{copy.listening}</span>
              <span data-for="tidy">{copy.tidying}</span>
              <span data-for="type done">{copy.done}</span>
            </span>
          </div>
        </div>
      </div>
      <p className="demo-caption" id="cap-dictation">
        {copy.caption}
      </p>
      <div className="dict-controls">{controls}</div>
    </div>
  );
}
