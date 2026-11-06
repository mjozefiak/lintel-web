import { Fragment, type Dispatch, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/demos/icons';
import {
  notes as noteData,
  pick,
  revisedDue,
  ui,
  type NoteBlock,
  type NoteComment,
  type NoteData,
  type Pair,
} from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import {
  openComments,
  type NotesAction,
  type NotesState,
  type NoteState,
} from '@/lib/notes/reducer';

/**
 * The Notes window replica. It is a pure view of `NotesState`: the server renders it once with the
 * initial state (the no-JS and SEO version) and the lazy island renders the same markup with
 * a `dispatch`, so hydration swaps behaviour in without changing a single box size.
 */
export type NotesViewProps = {
  locale: Locale;
  state: NotesState;
  dispatch?: Dispatch<NotesAction>;
  /** Text shown in the status bar for a moment (copied, comment added). */
  flash?: string | null;
  /** Ids used to tie the tabs to the panel; stable between server and client. */
  uid: string;
  /** The Copy Markdown button (the demo only announces it; nothing is copied). */
  onCopy?: () => void;
};

const t = (pair: Pair, locale: Locale) => pick(pair, locale);

function authorLabel(author: 'ai' | 'you' | 'stt', locale: Locale): string {
  return author === 'ai' ? 'AI' : author === 'stt' ? 'STT' : t(ui.you, locale);
}
const authorClass = (author: 'ai' | 'you' | 'stt') => (author === 'ai' ? 'ag' : author);

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

function Marked({ text, quote }: { text: string; quote?: string }) {
  if (!quote) return <>{text}</>;
  const at = text.indexOf(quote);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className="cm">{quote}</span>
      {text.slice(at + quote.length)}
    </>
  );
}

function openQuoteFor(note: NoteState, block: string, locale: Locale): string | undefined {
  const comment = openComments(note).find((c) => c.block === block && typeof c.quote !== 'string');
  return comment && typeof comment.quote !== 'string' ? t(comment.quote, locale) : undefined;
}

function reviseLabel(state: NotesState, note: NoteState, locale: Locale): string {
  if (state.locked) {
    const p = state.progress;
    return t(ui.agentWriting, locale) + (p ? `${p.done}/${p.total}` : '…');
  }
  const n = openComments(note).length;
  if (n === 0) return t(ui.noRevise, locale);
  return n === 1 ? t(ui.statusRevise.one, locale) : fill(t(ui.statusRevise.many, locale), { n });
}

export function reportText(
  report: { revised: number; skipped: number; untouched: number },
  locale: Locale,
): string {
  const base = fill(t(ui.report.base, locale), { rev: report.revised, skip: report.skipped });
  return report.untouched > 0
    ? base + fill(t(ui.report.demo, locale), { n: report.untouched })
    : base;
}

function groupName(group: 0 | 1, locale: Locale) {
  return t(group === 0 ? ui.today : ui.yesterday, locale);
}

export function NotesView({ locale, state, dispatch, flash, uid, onCopy }: NotesViewProps) {
  const data = noteData.find((n) => n.id === state.current) as NoteData;
  const note = state.notes[state.current] as NoteState;
  const live = dispatch !== undefined;
  const q = state.query.trim().toLowerCase();
  const filtered = noteData.filter(
    (n) => !q || `${n.title[0]} ${n.title[1]}`.toLowerCase().includes(q),
  );
  const tabId = (id: string) => `${uid}-tab-${id}`;
  const panelId = `${uid}-doc`;

  const sub = (n: NoteData): { text: string; tone: string } | null => {
    if (n.id === 'orch' && state.notes['orch']?.revised) {
      return { text: t(ui.revisedBy, locale), tone: 'acc' };
    }
    if (!n.sub) return null;
    const show = n.id === state.current || n.dot !== 'ok';
    return n.dot === 'mute' || !show ? null : { text: t(n.sub, locale), tone: n.subTone ?? 'acc' };
  };

  const comment = (block: string): ReactNode =>
    live && !state.locked ? (
      <button
        type="button"
        className="cbub"
        aria-label={t(ui.commentBlock, locale)}
        title={t(ui.comment, locale)}
        data-comment-for={block}
        onClick={() => dispatch({ type: 'openComment', block })}
      >
        <Icon name="comment" />
      </button>
    ) : null;

  const popover = (block: string): ReactNode => {
    if (state.popover?.block !== block) return null;
    const b = data.blocks.find((x) => x.id === block);
    const full = b && b.kind !== 'tasks' ? t(b.text, locale) : t(ui.thisBlock, locale);
    const quote = full.length > 46 ? `${full.slice(0, 45)}…` : full;
    return (
      <form
        className="pop"
        role="dialog"
        aria-label={t(ui.newComment, locale)}
        onSubmit={(e) => {
          e.preventDefault();
          const area = e.currentTarget.elements.namedItem('comment') as HTMLTextAreaElement | null;
          const text = area?.value.trim() ?? '';
          if (!text) {
            area?.focus();
            return;
          }
          dispatch?.({
            type: 'addComment',
            text,
            quote: quote.length > 30 ? `${quote.slice(0, 29)}…` : quote,
          });
        }}
      >
        <div className="pt">
          <Icon name="comment" /> {t(ui.comment, locale)}
        </div>
        <div className="tq">“{quote}”</div>
        <label className="pi">
          <span className="sr">{t(ui.writeComment, locale)}</span>
          <textarea
            name="comment"
            rows={2}
            placeholder={t(ui.writeComment, locale)}
            data-popover-field=""
          />
        </label>
        <div className="pa">
          <button
            type="button"
            className="lnk"
            onClick={() => dispatch?.({ type: 'cancelComment' })}
          >
            {t(ui.cancel, locale)}
          </button>
          <button type="submit" className="btn pri sm">
            {t(ui.comment, locale)}
          </button>
        </div>
      </form>
    );
  };

  const renderBlock = (b: NoteBlock): ReactNode => {
    let inner: ReactNode;
    if (b.kind === 'h') {
      inner = <div className="bh">{t(b.text, locale)}</div>;
    } else if (b.kind === 'tasks') {
      const dueComment = openComments(note).some((c) => c.block === 'b7');
      inner = (
        <table>
          <thead>
            <tr>
              <th>#</th>
              {ui.taskCols.map((c) => (
                <th key={c[0]}>{t(c, locale)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(data.tasks ?? []).map((row, i) => {
              const due = i === 0 && note.revised ? t(revisedDue, locale) : t(row.due, locale);
              return (
                <tr key={row.id} className={row.at ? undefined : 'you'}>
                  <td>{row.id}</td>
                  <td>{t(row.title, locale)}</td>
                  <td>{row.owner}</td>
                  <td>
                    {i === 0 && !note.revised && dueComment ? (
                      <span className="cm">{due}</span>
                    ) : (
                      due
                    )}
                  </td>
                  <td>
                    {row.at ? (
                      <span className="qc">{row.at}</span>
                    ) : (
                      <span className="by">{t(ui.addedByYou, locale)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      );
    } else {
      const body = (
        <>
          <Marked text={t(b.text, locale)} quote={openQuoteFor(note, b.id, locale)} />
          {b.at ? (
            <>
              {' '}
              <span className="qc">{b.at}</span>
            </>
          ) : null}
        </>
      );
      inner =
        b.kind === 'p' ? (
          <p>{body}</p>
        ) : (
          <ul>
            <li>{body}</li>
          </ul>
        );
    }
    return (
      <div className="blk" key={b.id} data-b={b.id}>
        <div className={`gt ${authorClass(b.author)}`}>{authorLabel(b.author, locale)}</div>
        <div className="bd">{inner}</div>
        {comment(b.id)}
        {popover(b.id)}
      </div>
    );
  };

  const doc: ReactNode =
    state.layer === 'transcript' ? (
      data.raw ? (
        <div className="blk">
          <div className="gt stt">STT</div>
          <div className="bd">
            <p>{t(data.raw, locale)}</p>
          </div>
        </div>
      ) : (
        data.transcript.map((line) => (
          <div className="blk" key={line.at}>
            <div className="gt">{line.at}</div>
            <div className="bd">
              <p>
                <b>{line.who === 'You' ? t(ui.you, locale) : line.who}</b> {t(line.text, locale)}
              </p>
            </div>
          </div>
        ))
      )
    ) : (
      data.blocks.map(renderBlock)
    );

  const tabIcon = (n: NoteData): IconName => (n.kind === 'meeting' ? 'people' : 'mic');
  const hideLabel = `${t(ui.hideContent, locale)} ⌘⇧H`;

  const insp = () => {
    const open = openComments(note);
    const resolved = note.comments.filter((c) => c.status === 'resolved');
    const rest = note.comments.filter((c) => c.status !== 'resolved');
    const visible = state.filter === 'resolved' ? resolved : rest;
    const tabs: Array<[IconName, 'comments' | 'history' | 'details', Pair, number]> = [
      ['comment', 'comments', ui.comments, note.comments.length],
      ['clock', 'history', ui.history, 0],
      ['sliders', 'details', ui.details, 0],
    ];
    let body: ReactNode;
    let footer: ReactNode = null;
    if (state.tab === 'comments') {
      body = (
        <>
          <div className="ipf">
            <button
              type="button"
              className={`chip3${state.filter === 'open' ? ' on' : ''}`}
              aria-pressed={state.filter === 'open'}
              onClick={dispatch && (() => dispatch({ type: 'filter', filter: 'open' }))}
            >
              {t(ui.open, locale)} {rest.length}
            </button>
            <button
              type="button"
              className={`chip3${state.filter === 'resolved' ? ' on' : ''}`}
              aria-pressed={state.filter === 'resolved'}
              onClick={dispatch && (() => dispatch({ type: 'filter', filter: 'resolved' }))}
            >
              {t(ui.resolved, locale)} {resolved.length}
            </button>
          </div>
          {visible.length === 0 ? <div className="hp2">{t(ui.noComments, locale)}</div> : null}
          {visible.map((c) => (
            <Thread key={c.id} c={c} locale={locale} locked={state.locked} dispatch={dispatch} />
          ))}
        </>
      );
      footer = (
        <>
          <button
            type="button"
            className="btn pri revise"
            disabled={state.locked || open.length === 0}
            onClick={dispatch && (() => dispatch({ type: 'startRevise' }))}
          >
            <Icon name="refresh" /> {reviseLabel(state, note, locale)}
          </button>
          {state.report ? <div className="hp2 ink">{reportText(state.report, locale)}</div> : null}
          <div className="hp2">{t(ui.agentRule, locale)}</div>
        </>
      );
    } else if (state.tab === 'history') {
      body = (
        <>
          <div className="ipf">
            <span className="chip3 on">{t(ui.all, locale)}</span>
            <span className="chip3">AI</span>
            <span className="chip3">{t(ui.you, locale)}</span>
          </div>
          {note.history.map((e, i) => (
            <div className="he" key={`${e.at}-${e.by}-${i}`}>
              <span className={`hd ${authorClass(e.by)}`} />
              <div>
                <div className="hm">
                  <b>{authorLabel(e.by, locale)}</b> · {t(ui.today2, locale)}
                  {e.at}
                </div>
                <div className="hx">{t(e.text, locale)}</div>
                {e.compare ? (
                  <>
                    <div className="ta">
                      <button
                        type="button"
                        className="lnk"
                        aria-expanded={!!state.compare[i]}
                        onClick={dispatch && (() => dispatch({ type: 'toggleCompare', index: i }))}
                      >
                        {state.compare[i] ? t(ui.hideCompare, locale) : t(ui.compare, locale)}
                      </button>
                    </div>
                    {state.compare[i] ? (
                      <div className="df">
                        <div className="dl rm">
                          <span className="gm">−</span>
                          <span className="gx">{t(e.compare[0], locale)}</span>
                        </div>
                        <div className="dl ad">
                          <span className="gm">+</span>
                          <span className="gx">{t(e.compare[1], locale)}</span>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </>
      );
      footer = <div className="hp2">{t(ui.historyNote, locale)}</div>;
    } else {
      const kv = (k: Pair, v: string) => (
        <div className="kv">
          <span>{t(k, locale)}</span>
          <span>{v}</span>
        </div>
      );
      body = (
        <>
          <div className="ish">{t(ui.note, locale)}</div>
          {kv(ui.source, data.chips[2] ? t(data.chips[2], locale) : '')}
          {kv(ui.language, 'PL, EN')}
          {kv(ui.speech, t(ui.onDevice, locale))}
          {kv(ui.notesModel, `${t(ui.onDevice, locale)} · v3`)}
          {kv(ui.audio, t(ui.deleted, locale))}
          {kv(ui.keptUntil, t(ui.keptValue, locale))}
          <div className="ish">{t(ui.actions, locale)}</div>
          <div className="acl">
            <span>
              <Icon name="copy" /> {t(ui.copyMarkdown, locale)}
              <kbd>⌘⇧C</kbd>
            </span>
            <span>
              <Icon name="down" /> {t(ui.saveMd, locale)}
            </span>
            <span>
              <Icon name="refresh" /> {t(ui.regenerate, locale)}
            </span>
          </div>
        </>
      );
    }
    return (
      <aside className="insp" aria-label={t(ui.inspector, locale)}>
        <div className="its">
          <div className="itl" role="tablist" aria-label={t(ui.inspector, locale)}>
            {tabs.map(([icon, key, label, count]) => {
              const on = state.tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  className={`it${on ? ' on' : ''}`}
                  aria-selected={on}
                  aria-label={
                    on ? undefined : count ? `${t(label, locale)} ${count}` : t(label, locale)
                  }
                  onClick={dispatch && (() => dispatch({ type: 'tab', tab: key }))}
                >
                  <Icon name={icon} />
                  {on ? <b>{t(label, locale)}</b> : null}
                  {count ? <sup>{count}</sup> : null}
                </button>
              );
            })}
          </div>
          <span className="sp" />
          <span className="it" aria-hidden="true">
            <Icon name="sidebar" />
          </span>
        </div>
        <div className="ip">{body}</div>
        <div className="ipb">{footer}</div>
      </aside>
    );
  };

  return (
    <div
      className={`nw${state.hide ? ' hide' : ''}${state.locked ? ' locked' : ''}`}
      data-screen="land-notes-window"
    >
      <div className="wb">
        <aside className="ex" aria-label={t(ui.notesLabel, locale)}>
          <div className="lights" aria-hidden="true">
            <i />
            <i />
            <i />
            <span className="sbt">
              <Icon name="sidebar" />
            </span>
          </div>
          <label className="exs">
            <Icon name="search" />
            <input
              type="search"
              name="notes-search"
              autoComplete="off"
              placeholder={t(ui.searchNotes, locale)}
              aria-label={t(ui.searchNotes, locale)}
              value={state.query}
              readOnly={!live}
              onChange={dispatch && ((e) => dispatch({ type: 'query', query: e.target.value }))}
            />
            <kbd>⌘P</kbd>
          </label>
          <div className="exl">
            <span>
              {t(ui.notesLabel, locale)} <b>3</b>
            </span>
            <span className="ico" aria-hidden="true">
              <Icon name="filter" />
              <Icon name="caret" />
              <Icon name="plus" />
            </span>
          </div>
          <div className="exb">
            {filtered.length === 0 ? <div className="nr">{t(ui.noMatch, locale)}</div> : null}
            {([0, 1] as const).map((g) => {
              const list = filtered.filter((n) => n.group === g);
              if (list.length === 0) return null;
              return (
                <Fragment key={g}>
                  <div className="grp">
                    <Icon name="caret" />
                    {groupName(g, locale)}
                    <span>{list.length}</span>
                  </div>
                  {list.map((n) => {
                    const s = sub(n);
                    const on = n.id === state.current;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        className={`tr2${on ? ' on' : ''}`}
                        aria-current={on ? 'true' : undefined}
                        onClick={dispatch && (() => dispatch({ type: 'select', id: n.id }))}
                      >
                        <span className={`dot ${n.dot}`} />
                        <span className="tx">
                          <span className="a">{t(n.title, locale)}</span>
                          <span className="b">{t(n.line, locale)}</span>
                          {s ? <span className={`c ${s.tone}`}>{s.text}</span> : null}
                        </span>
                      </button>
                    );
                  })}
                </Fragment>
              );
            })}
          </div>
          <div className="exf">
            <span aria-hidden="true">
              <Icon name="gear" />
            </span>
            <span className="sp" />
            <span className="lnk2">
              {t(ui.settings, locale)} <kbd>⌘,</kbd>
            </span>
          </div>
        </aside>
        <div className="cn">
          <div className="tbs">
            <div className="tbl" role="tablist" aria-label={t(ui.notesLabel, locale)}>
              {noteData.map((n) => {
                const on = n.id === state.current;
                return (
                  <button
                    key={n.id}
                    id={tabId(n.id)}
                    type="button"
                    role="tab"
                    className={`tb${on ? ' on' : ''}`}
                    aria-selected={on}
                    aria-controls={panelId}
                    onClick={dispatch && (() => dispatch({ type: 'select', id: n.id }))}
                  >
                    <Icon name={tabIcon(n)} />
                    <span className="tt">{t(n.title, locale)}</span>
                    {n.id === 'orch' && on ? (
                      <span className="mk" title={t(ui.editedByYou, locale)}>
                        ●
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className="tb pl" aria-hidden="true">
              <Icon name="plus" />
            </div>
            <span className="sp" />
            <div className="cmdb" aria-hidden="true">
              <Icon name="play" /> <kbd>⌘K</kbd>
            </div>
          </div>
          <div className="crb">
            <span className="pth">
              {groupName(data.group, locale)} / {t(data.title, locale)}
            </span>
            <span className="sp" />
            <span className="ibs">
              <span className="ib on" title={t(ui.edit, locale)} aria-hidden="true">
                <Icon name="pen" />
              </span>
              <button
                type="button"
                className="ib"
                title={t(ui.compareVersions, locale)}
                aria-label={t(ui.compareVersions, locale)}
                onClick={
                  dispatch &&
                  (() => {
                    dispatch({ type: 'tab', tab: 'history' });
                  })
                }
              >
                <Icon name="diff" />
              </button>
              <span className="ib" title={t(ui.outline, locale)} aria-hidden="true">
                <Icon name="outline" />
              </span>
              <button
                type="button"
                className="ib"
                title={t(ui.copyMarkdown, locale)}
                aria-label={t(ui.copyMarkdown, locale)}
                onClick={onCopy}
              >
                <Icon name="copy" />
              </button>
              <button
                type="button"
                className={`ib${state.hide ? ' on' : ''}`}
                aria-pressed={state.hide}
                title={hideLabel}
                aria-label={hideLabel}
                onClick={dispatch && (() => dispatch({ type: 'toggleHide' }))}
              >
                <Icon name={state.hide ? 'eyeoff' : 'eye'} />
              </button>
            </span>
          </div>
          <div className="fmt">
            {['¶', 'H1', 'H2', 'H3'].map((x) => (
              <span className="f" key={x}>
                {x}
              </span>
            ))}
            <i />
            <span className="f">
              <b>B</b>
            </span>
            <span className="f">
              <em>I</em>
            </span>
            <span className="f">
              <s>S</s>
            </span>
            <i />
            <span className="f">
              <Icon name="ul" />
            </span>
            <span className="f">
              <Icon name="task" />
            </span>
            <span className="f">
              <Icon name="quote" />
            </span>
            <span className="f">
              <Icon name="link" />
            </span>
            <i />
            <button
              type="button"
              className="f cb"
              onClick={dispatch && (() => dispatch({ type: 'openComment', block: 'b2' }))}
            >
              <Icon name="comment" /> {t(ui.comment, locale)} <kbd>⌘⇧M</kbd>
            </button>
          </div>
          <div className="ed" id={panelId} role="tabpanel" aria-labelledby={tabId(state.current)}>
            <div className="dh">
              <div className="dt">{t(data.title, locale)}</div>
              <div className="dm">
                {data.chips.map((c) => (
                  <span className="chip2" key={c[0]}>
                    {t(c, locale)}
                  </span>
                ))}
                <span className="sp" />
                <span className="vs" role="tablist" aria-label={t(ui.layer, locale)}>
                  <button
                    type="button"
                    role="tab"
                    className={state.layer === 'notes' ? 'on' : undefined}
                    aria-selected={state.layer === 'notes'}
                    onClick={dispatch && (() => dispatch({ type: 'layer', layer: 'notes' }))}
                  >
                    {data.kind === 'dictation' ? t(ui.cleaned, locale) : t(ui.notesLayer, locale)}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={state.layer === 'transcript' ? 'on' : undefined}
                    aria-selected={state.layer === 'transcript'}
                    onClick={dispatch && (() => dispatch({ type: 'layer', layer: 'transcript' }))}
                  >
                    {t(data.secondLayer, locale)}
                  </button>
                </span>
              </div>
            </div>
            {doc}
          </div>
        </div>
        {insp()}
      </div>
      <div className="sbar">
        <span className="sb">
          <span>
            <span className={`dot ${state.locked ? 'acc' : 'ok'}`} />{' '}
            {flash ??
              (state.locked
                ? t(ui.agentWriting, locale) +
                  (state.progress ? `${state.progress.done}/${state.progress.total}` : '…')
                : t(ui.modelReady, locale))}
          </span>
          <span>
            <Icon name="lock" /> {t(ui.encrypted, locale)}
          </span>
        </span>
        <span className="sp" />
        <span className="sb">{t(ui.noteCount, locale)}</span>
      </div>
    </div>
  );
}

function Thread({
  c,
  locale,
  locked,
  dispatch,
}: {
  c: NoteComment;
  locale: Locale;
  locked: boolean;
  dispatch?: Dispatch<NotesAction>;
}) {
  const quote = typeof c.quote === 'string' ? c.quote : t(c.quote, locale);
  const text = typeof c.text === 'string' ? c.text : t(c.text, locale);
  const resolved = c.status === 'resolved';
  return (
    <div className={`th${resolved ? ' res' : ''}`}>
      <div className="tq">“{quote}”</div>
      <div className="tm">
        <b>{c.by === 'ai' ? 'AI' : t(ui.you, locale)}</b> · {t(ui.today2, locale)}
        {c.at}
      </div>
      <div className="tx2">{text}</div>
      {c.status === 'skipped' ? <div className="by">{t(ui.skipped, locale)}</div> : null}
      {c.status === 'demo' ? <div className="by">{t(ui.notRewritten, locale)}</div> : null}
      <div className="ta">
        <button
          type="button"
          className="lnk"
          onClick={dispatch && (() => dispatch({ type: 'toggleResolved', id: c.id }))}
        >
          {resolved ? t(ui.reopen, locale) : t(ui.resolve, locale)}
        </button>
        {resolved || locked ? null : (
          <button
            type="button"
            className="lnk"
            onClick={dispatch && (() => dispatch({ type: 'startRevise', only: c.id }))}
          >
            {t(ui.ask, locale)}
          </button>
        )}
      </div>
    </div>
  );
}
