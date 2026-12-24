import type { KeyboardEvent, ReactNode, Ref } from 'react';

/** The texts of the demo: `demo` in `content/<locale>/meeting-notes.ts`. */
export type NotesCopy = Readonly<{
  caption: string;
  listTitle: string;
  dayToday: string;
  dayYesterday: string;
  dayFriday: string;
  row1Title: string;
  row1Time: string;
  row1Meta: string;
  row2Title: string;
  row2Time: string;
  row2Meta: string;
  row3Title: string;
  row3Time: string;
  row3Meta: string;
  row4Title: string;
  row4Time: string;
  row4Meta: string;
  title: string;
  meta: string;
  speakersLabel: string;
  speakerYou: string;
  speakerYouInitial: string;
  speakerKasia: string;
  speakerKasiaInitial: string;
  speakerMarek: string;
  speakerMarekInitial: string;
  tabNotes: string;
  tabTranscript: string;
  topicTitle: string;
  topicText: string;
  decisionsTitle: string;
  decision1: string;
  stepsTitle: string;
  step1: string;
  step2: string;
  questionsTitle: string;
  question1: string;
  tr1Time: string;
  tr1: string;
  tr2Time: string;
  tr2: string;
  tr3Time: string;
  tr3: string;
  tr4Time: string;
  tr4: string;
  tr5Time: string;
  tr5: string;
  skip: string;
  replay: string;
}>;

export type NotesTab = 'notes' | 'transcript';

/** `transcript` while the Transcript tab shows, `notes` while it goes back, `done` at the end. */
export type NotesPhase = 'transcript' | 'notes' | 'done';

const TABS = ['notes', 'transcript'] as const satisfies readonly NotesTab[];

/**
 * The notes demo: the notes window of the app, with its list of meetings, the speakers and the two
 * tabs, Notes and Transcript. The server renders it in its final state (the Notes tab, `done`);
 * `NotesDemo` renders the same markup and plays it. Without JavaScript the `<html>` element has no
 * `data-motion` (the head script sets it), so the stylesheet shows both panes one after the other
 * instead of putting the tab in charge; with JavaScript the tab and the keyboard control them.
 */
export function NotesView({
  copy,
  phase = 'done',
  tab = 'notes',
  ref,
  controls,
  onSelect,
  onKeyDown,
  onPaneFocus,
}: {
  copy: NotesCopy;
  phase?: NotesPhase;
  tab?: NotesTab;
  ref?: Ref<HTMLDivElement>;
  controls?: ReactNode;
  onSelect?: (tab: NotesTab) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  onPaneFocus?: () => void;
}) {
  const labels: Record<NotesTab, string> = {
    notes: copy.tabNotes,
    transcript: copy.tabTranscript,
  };
  const days = [
    { label: copy.dayToday, rows: [1, 2] },
    { label: copy.dayYesterday, rows: [3] },
    { label: copy.dayFriday, rows: [4] },
  ] as const;
  const rows: Record<number, { title: string; time: string; meta: string }> = {
    1: { title: copy.row1Title, time: copy.row1Time, meta: copy.row1Meta },
    2: { title: copy.row2Title, time: copy.row2Time, meta: copy.row2Meta },
    3: { title: copy.row3Title, time: copy.row3Time, meta: copy.row3Meta },
    4: { title: copy.row4Title, time: copy.row4Time, meta: copy.row4Meta },
  };
  return (
    <div className="notes-demo" data-demo="notes" data-phase={phase} data-tab={tab} ref={ref}>
      <div className="notes-win">
        <div className="notes-body">
          <div className="notes-list" aria-hidden="true">
            <span className="notes-dots">
              <i />
              <i />
              <i />
            </span>
            <div className="notes-list-title">{copy.listTitle}</div>
            {days.map(({ label, rows: numbers }) => (
              <div key={label}>
                <div className="notes-day">{label}</div>
                {numbers.map((number) => {
                  const row = rows[number]!;
                  return (
                    <div
                      className="notes-row"
                      key={row.title}
                      data-current={number === 2 || undefined}
                    >
                      <span className="notes-mark" />
                      <span className="notes-row-title">{row.title}</span>
                      <span className="notes-row-time">{row.time}</span>
                      <span className="notes-row-meta">{row.meta}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="notes-det">
            <p className="notes-title">{copy.title}</p>
            <p className="notes-meta">{copy.meta}</p>
            <ul className="notes-spk" aria-label={copy.speakersLabel}>
              <li>
                <span className="notes-av" aria-hidden="true">
                  {copy.speakerYouInitial}
                </span>
                {copy.speakerYou}
              </li>
              <li>
                <span className="notes-av" aria-hidden="true">
                  {copy.speakerKasiaInitial}
                </span>
                {copy.speakerKasia}
              </li>
              <li>
                <span className="notes-av" aria-hidden="true">
                  {copy.speakerMarekInitial}
                </span>
                {copy.speakerMarek}
              </li>
            </ul>
            <div className="notes-tabs" role="tablist" aria-label={copy.title}>
              {TABS.map((id, index) => {
                const on = tab === id;
                return (
                  <button
                    key={id}
                    className="notes-tab"
                    type="button"
                    role="tab"
                    id={`notes-tab-${id}`}
                    aria-selected={on}
                    aria-controls={`notes-pane-${id}`}
                    tabIndex={on ? 0 : -1}
                    onClick={onSelect ? () => onSelect(id) : undefined}
                    onKeyDown={onKeyDown ? (event) => onKeyDown(event, index) : undefined}
                  >
                    {labels[id]}
                  </button>
                );
              })}
            </div>
            <div className="notes-panes" onFocus={onPaneFocus}>
              <div
                className="notes-pane"
                role="tabpanel"
                id="notes-pane-notes"
                aria-labelledby="notes-tab-notes"
                tabIndex={0}
                data-pane="notes"
              >
                <div className="notes-doc">
                  <p className="notes-h">{copy.topicTitle}</p>
                  <p>{copy.topicText}</p>
                  <p className="notes-h">{copy.decisionsTitle}</p>
                  <ul className="notes-ul">
                    <li data-lit-target="decision">{copy.decision1}</li>
                  </ul>
                  <p className="notes-h">{copy.stepsTitle}</p>
                  <ul className="notes-todo">
                    <li data-lit-target="step">{copy.step1}</li>
                    <li>{copy.step2}</li>
                  </ul>
                  <p className="notes-h">{copy.questionsTitle}</p>
                  <ul className="notes-ul">
                    <li>{copy.question1}</li>
                  </ul>
                </div>
              </div>
              <div
                className="notes-pane"
                role="tabpanel"
                id="notes-pane-transcript"
                aria-labelledby="notes-tab-transcript"
                tabIndex={0}
                data-pane="transcript"
              >
                <div className="notes-tr">
                  <p className="notes-tr-row" data-lit-target="tr">
                    <span className="notes-who">{copy.speakerKasia}</span>
                    <span className="notes-time">{copy.tr1Time}</span>
                    <span className="notes-said">{copy.tr1}</span>
                  </p>
                  <p className="notes-tr-row" data-lit-target="tr">
                    <span className="notes-who">{copy.speakerYou}</span>
                    <span className="notes-time">{copy.tr2Time}</span>
                    <span className="notes-said">{copy.tr2}</span>
                  </p>
                  <p className="notes-tr-row" data-lit-target="tr">
                    <span className="notes-who">{copy.speakerMarek}</span>
                    <span className="notes-time">{copy.tr3Time}</span>
                    <span className="notes-said">{copy.tr3}</span>
                  </p>
                  <p className="notes-tr-row" data-lit-target="tr">
                    <span className="notes-who">{copy.speakerKasia}</span>
                    <span className="notes-time">{copy.tr4Time}</span>
                    <span className="notes-said">{copy.tr4}</span>
                  </p>
                  <p className="notes-tr-row" data-lit-target="tr">
                    <span className="notes-who">{copy.speakerMarek}</span>
                    <span className="notes-time">{copy.tr5Time}</span>
                    <span className="notes-said">{copy.tr5}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="demo-caption" id="cap-meeting-notes">
        {copy.caption}
      </p>
      <div className="notes-controls">{controls}</div>
    </div>
  );
}
