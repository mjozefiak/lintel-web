import type { ReactNode, Ref } from 'react';
import {
  CalendarIcon,
  CheckCircleIcon,
  LockIcon,
  MailIcon,
  TicketIcon,
} from '@/components/ui/icons';
import { CARDS, FINAL, phaseOf, type Card, type Story } from './story';

/** The texts of the demo: `demo` in `content/<locale>/meeting-actions.ts`. */
export type HeroCopy = Readonly<{
  caption: string;
  title: string;
  statusRecording: string;
  statusWriting: string;
  statusFinding: string;
  statusReady: string;
  statusDone: string;
  transcriptLabel: string;
  people: string;
  speakerYou: string;
  speakerOla: string;
  speakerPiotr: string;
  line1Time: string;
  line1: string;
  line2Time: string;
  line2: string;
  line3Time: string;
  line3: string;
  line4Time: string;
  line4: string;
  line5Time: string;
  line5: string;
  actionsLabel: string;
  countListening: string;
  countWriting: string;
  countFinding: string;
  countReview: string;
  countAll: string;
  mailTitle: string;
  mailWho: string;
  mailQuote: string;
  mailApprove: string;
  mailDone: string;
  calTitle: string;
  calMeta: string;
  calWho: string;
  calQuote: string;
  calApprove: string;
  calDone: string;
  jiraTitle: string;
  jiraMeta: string;
  jiraWho: string;
  jiraQuote: string;
  jiraApprove: string;
  jiraDone: string;
  chipMail: string;
  chipCal: string;
  chipJira: string;
  trust: string;
  hint: string;
  hintSkipped: string;
  hintLeft: string;
  hintDone: string;
  undo: string;
  skip: string;
  replay: string;
}>;

/**
 * The second line of the invite and the ticket card. It names a catalogue product with its route badge,
 * so the server renders it (`index.tsx`): the script of the demo holds no catalogue markup, which a
 * legacy build must not ship in any file (PR #26).
 */
export type HeroMetas = Readonly<{ cal: ReactNode; jira: ReactNode }>;

/** Which line of text stands under the window. */
export type Hint = 'try' | 'skipped' | 'left' | 'done';

export const fill = (text: string, count: number) => text.replace('{n}', String(count));

/** One of several texts that share one box, so the box has the size of the longest of them. */
function Alt({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <span data-off={on ? undefined : ''} aria-hidden={on ? undefined : true}>
      {children}
    </span>
  );
}

const icons: Record<Card, () => ReactNode> = {
  mail: MailIcon,
  cal: CalendarIcon,
  jira: TicketIcon,
};

/**
 * The hero story: the window of a meeting with its transcript and the three cards of its follow-ups.
 * The server renders the final state, with the mail approved and two cards that wait; `HeroDemo` renders
 * the same markup and plays it. What changes is only shown or hidden, so the box keeps its size in every
 * state. Undo and the hint need JavaScript, so the server leaves them hidden; the button of a waiting card
 * is then a picture of it, which takes no focus.
 */
export function HeroView({
  copy,
  metas,
  id,
  story = FINAL,
  interactive = false,
  running = false,
  hint = null,
  announcement = '',
  ref,
  controls,
  onApprove,
  onUndo,
  onCardFocus,
}: {
  copy: HeroCopy;
  metas: HeroMetas;
  /** Makes the ids of the demo unique; two of them can stand on one page. */
  id: string;
  story?: Story;
  interactive?: boolean;
  running?: boolean;
  hint?: Hint | null;
  announcement?: string;
  ref?: Ref<HTMLDivElement>;
  controls?: ReactNode;
  onApprove?: (card: Card, had: boolean) => void;
  onUndo?: (card: Card, had: boolean) => void;
  onCardFocus?: () => void;
}) {
  const phase = phaseOf(story);
  const left = CARDS.length - story.approved.length;
  const lines = [
    { card: undefined, who: copy.speakerOla, time: copy.line1Time, said: copy.line1 },
    { card: undefined, who: copy.speakerYou, time: copy.line2Time, said: copy.line2 },
    { card: 'jira', who: copy.speakerOla, time: copy.line3Time, said: copy.line3 },
    { card: 'cal', who: copy.speakerPiotr, time: copy.line4Time, said: copy.line4 },
    { card: 'mail', who: copy.speakerYou, time: copy.line5Time, said: copy.line5 },
  ] as const;
  const cards = {
    mail: {
      title: copy.mailTitle,
      meta: null,
      who: copy.mailWho,
      quote: copy.mailQuote,
      approve: copy.mailApprove,
      done: copy.mailDone,
    },
    cal: {
      title: copy.calTitle,
      meta: metas.cal,
      who: copy.calWho,
      quote: copy.calQuote,
      approve: copy.calApprove,
      done: copy.calDone,
    },
    jira: {
      title: copy.jiraTitle,
      meta: metas.jira,
      who: copy.jiraWho,
      quote: copy.jiraQuote,
      approve: copy.jiraApprove,
      done: copy.jiraDone,
    },
  };
  const count =
    phase === 'rec'
      ? 'listen'
      : phase === 'think'
        ? 'write'
        : phase === 'act' && story.cards === 0
          ? 'find'
          : phase === 'act'
            ? story.cards
            : left || 'all';
  // The button that the card under focus had is gone after a click; the demo moves the focus on.
  const had = (button: HTMLElement) =>
    button.closest('.hero-card')?.contains(document.activeElement) ?? false;
  return (
    <div
      className="hero-demo"
      data-demo="hero"
      data-phase={phase}
      data-running={running || undefined}
      ref={ref}
    >
      <div className="hero-win">
        <div className="hero-bar">
          <span className="hero-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <p className="hero-title">{copy.title}</p>
          <span className="hero-status" aria-hidden="true">
            <Alt on={phase === 'rec'}>
              <i className="hero-live" />
              {copy.statusRecording}
            </Alt>
            <Alt on={phase === 'think'}>
              <i className="hero-ring" />
              {copy.statusWriting}
            </Alt>
            <Alt on={phase === 'act'}>
              <i className="hero-ring" />
              {copy.statusFinding}
            </Alt>
            <Alt on={phase === 'ready'}>
              <CheckCircleIcon />
              {copy.statusReady}
            </Alt>
            <Alt on={phase === 'done'}>
              <CheckCircleIcon />
              {copy.statusDone}
            </Alt>
          </span>
        </div>
        <div className="hero-body">
          <p className="hero-label">
            <span>
              <i className="hero-live" aria-hidden="true" />
              {copy.transcriptLabel}
            </span>
            <span className="hero-label-side">{copy.people}</span>
          </p>
          <ol className="hero-lines">
            {lines.map(({ card, who, time, said }, index) => (
              <li
                className="hero-line"
                key={time}
                data-line={card}
                data-off={index < story.lines ? undefined : ''}
                data-lit={card && story.lit === card ? '' : undefined}
              >
                <b className="hero-who">{who}</b>
                <span className="hero-time">{time}</span>
                <span className="hero-said">{said}</span>
              </li>
            ))}
          </ol>
          <p className="hero-label">
            <span>{copy.actionsLabel}</span>
            <span className="hero-label-side hero-count">
              <Alt on={count === 'listen'}>{copy.countListening}</Alt>
              <Alt on={count === 'write'}>{copy.countWriting}</Alt>
              <Alt on={count === 'find'}>{copy.countFinding}</Alt>
              {[1, 2, 3].map((n) => (
                <Alt on={count === n} key={n}>
                  {fill(copy.countReview, n)}
                </Alt>
              ))}
              <Alt on={count === 'all'}>{copy.countAll}</Alt>
            </span>
          </p>
          <ul className="hero-cards" onFocus={onCardFocus}>
            {CARDS.map((card, index) => {
              const { title, meta, who, quote, approve, done } = cards[card];
              const Icon = icons[card];
              const shown = index < story.cards;
              const approved = story.approved.includes(card);
              const undoable = interactive && approved && !story.settled.includes(card);
              const waiting = !approved;
              return (
                <li
                  className="hero-card"
                  key={card}
                  data-card={card}
                  data-off={shown ? undefined : ''}
                  data-state={waiting ? 'waiting' : undoable ? 'approved' : 'done'}
                >
                  <span className="hero-tile" aria-hidden="true">
                    <Icon />
                  </span>
                  <div className="hero-card-text">
                    <p className="hero-card-title" id={`${id}-${card}`}>
                      {title}
                    </p>
                    {meta ? <p className="hero-meta">{meta}</p> : null}
                    <p className="hero-quote">
                      <b>{who}</b> {quote}
                    </p>
                  </div>
                  <div className="hero-go">
                    <span className="hero-slot">
                      {interactive ? (
                        <button
                          className="hero-approve"
                          type="button"
                          data-off={waiting ? undefined : ''}
                          aria-hidden={waiting ? undefined : true}
                          aria-describedby={`${id}-${card}`}
                          tabIndex={waiting ? undefined : -1}
                          onClick={
                            onApprove
                              ? (event) => onApprove(card, had(event.currentTarget))
                              : undefined
                          }
                        >
                          {approve}
                        </button>
                      ) : (
                        <span
                          className="hero-approve"
                          data-off={waiting ? undefined : ''}
                          aria-hidden={waiting ? undefined : true}
                        >
                          {approve}
                        </span>
                      )}
                      <span
                        className="hero-done"
                        data-off={approved ? undefined : ''}
                        aria-hidden={approved ? undefined : true}
                        tabIndex={-1}
                      >
                        <CheckCircleIcon />
                        {done}
                      </span>
                    </span>
                    <button
                      className="hero-undo"
                      type="button"
                      data-off={undoable ? undefined : ''}
                      aria-hidden={undoable ? undefined : true}
                      aria-describedby={`${id}-${card}`}
                      tabIndex={undoable ? undefined : -1}
                      onClick={
                        onUndo ? (event) => onUndo(card, had(event.currentTarget)) : undefined
                      }
                    >
                      {copy.undo}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="hero-trust">
            <LockIcon />
            {copy.trust}
          </p>
        </div>
        <span className="hero-fly" aria-hidden="true" />
        <span className="hero-ptr" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 22 22" focusable="false">
            <path d="M4 2.5l13.5 9-6.2 1.2-3.4 5.8z" />
          </svg>
        </span>
      </div>
      <div className="hero-controls">
        <div className="hero-buttons">{controls}</div>
        <p className="hero-hint">
          <Alt on={hint === 'try'}>{copy.hint}</Alt>
          <Alt on={hint === 'skipped'}>{copy.hintSkipped}</Alt>
          {[1, 2].map((n) => (
            <Alt on={hint === 'left' && left === n} key={n}>
              {fill(copy.hintLeft, n)}
            </Alt>
          ))}
          <Alt on={hint === 'done'}>{copy.hintDone}</Alt>
        </p>
      </div>
      <p className="sr" role="status">
        {announcement}
      </p>
    </div>
  );
}
