import type { ChangeEvent, KeyboardEvent, Ref } from 'react';
import { DefaultFooter, PanelList, SearchIcon } from '@/components/demos/PanelParts';
import { panel, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import type { ClipFilter, Mode, PanelContent } from '@/lib/launcher';

export type LauncherViewState = {
  mode: Mode;
  query: string;
  selected: number;
  filter: ClipFilter;
  content: PanelContent;
  /** One-line result of the last action ("Opened Notes"), replacing the footer for a moment. */
  note: string | null;
};

export type LauncherHandlers = {
  inputRef: Ref<HTMLInputElement>;
  onQuery: (e: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onFilter: (f: ClipFilter) => void;
  onHover: (i: number) => void;
  onPick: (i: number) => void;
  onTry: (sample: string) => void;
  onKey: (k: 'open' | 'clip' | 'esc') => void;
  live: string;
};

const TRY = ['saf', 'qr', '~/'] as const;

/** The hero launcher stage: the panel, the "try" hint and the shortcut chips. */
export function LauncherView({
  locale,
  state,
  handlers,
}: {
  locale: Locale;
  state: LauncherViewState;
  handlers?: LauncherHandlers;
}) {
  const p = (k: keyof typeof panel) => pick(panel[k], locale);
  const clip = state.mode === 'clip';
  const row = state.content.flat[state.selected];
  const filters: Array<[ClipFilter, string, string]> = [
    ['all', p('all'), '⌘1'],
    ['text', p('text'), '⌘2'],
    ['link', p('links'), '⌘3'],
  ];
  return (
    <div className="stage-in">
      <div className={`panel${clip ? ' clip' : ''}`} data-screen="land-hero-panel">
        <div className="pfield">
          <SearchIcon />
          <input
            ref={handlers?.inputRef}
            type="text"
            name="query"
            role="combobox"
            aria-expanded="true"
            aria-controls="launcher-list"
            aria-autocomplete="list"
            aria-activedescendant={
              state.content.flat.length ? `launcher-o${state.selected}` : undefined
            }
            aria-label={p('placeholder')}
            placeholder={clip ? p('searchClipboard') : p('placeholder')}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={state.query}
            readOnly={!handlers}
            onChange={handlers?.onQuery}
            onKeyDown={handlers?.onKeyDown}
          />
          {clip ? <span className="tag">{p('clipboardTag')}</span> : null}
        </div>
        <div className="flt" role="group" aria-label={p('filter')}>
          {filters.map(([key, label, k]) => (
            <button
              key={key}
              type="button"
              aria-pressed={state.filter === key}
              tabIndex={clip ? 0 : -1}
              onClick={handlers && (() => handlers.onFilter(key))}
            >
              {label} <kbd>{k}</kbd>
            </button>
          ))}
        </div>
        <div className="body">
          <PanelList
            content={state.content}
            selected={state.selected}
            idPrefix="launcher"
            label={p('results')}
            onHover={handlers?.onHover}
            onPick={handlers?.onPick}
          />
          <div className="prev" aria-label={p('preview')}>
            {clip && row?.clip ? (
              <>
                <pre>{row.clip.value}</pre>
                <div className="pm">
                  {row.clip.app} · {row.hint} · {row.clip.value.length} {p('characters')}
                </div>
              </>
            ) : null}
          </div>
        </div>
        <div className="foot">
          {state.note ? (
            <span className="st">{state.note}</span>
          ) : (
            <DefaultFooter locale={locale} clip={clip} />
          )}
        </div>
      </div>
      <p className="hint kh">
        {p('hintTry')}{' '}
        {TRY.map((sample) =>
          handlers ? (
            <button
              key={sample}
              type="button"
              className="try"
              onClick={() => handlers.onTry(sample)}
            >
              <kbd>{sample}</kbd>
            </button>
          ) : (
            <kbd key={sample}>{sample}</kbd>
          ),
        )}
      </p>
      <div className="sr" role="status" aria-live="polite">
        {handlers?.live}
      </div>
      <div className="keys" role="group" aria-label={p('shortcuts')}>
        <button className="kc" type="button" onClick={handlers && (() => handlers.onKey('open'))}>
          <span className="k">⌘ Space</span>
          <span>{p('keyOpen')}</span>
        </button>
        <button className="kc" type="button" onClick={handlers && (() => handlers.onKey('clip'))}>
          <span className="k">⌘ ⇧ V</span>
          <span>{p('keyClip')}</span>
        </button>
        <button className="kc" type="button" onClick={handlers && (() => handlers.onKey('esc'))}>
          <span className="k">Esc</span>
          <span>{p('keyEsc')}</span>
        </button>
      </div>
    </div>
  );
}
