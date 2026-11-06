import type { ReactNode } from 'react';
import { DefaultFooter, PanelList, SearchIcon } from '@/components/demos/PanelParts';
import { panel, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import type { ClipFilter, PanelContent } from '@/lib/launcher';

const label = (k: keyof typeof panel, locale: Locale) => pick(panel[k], locale);

export type FilesMode = 'files' | 'paths';

/** "Find files" tile: a launcher panel that types by itself, plus the files / paths tabs. */
export function FilesTileView({
  locale,
  mode,
  typed,
  content,
  onMode,
  caret = true,
}: {
  locale: Locale;
  mode: FilesMode;
  typed: string;
  content: PanelContent;
  onMode?: (m: FilesMode) => void;
  caret?: boolean;
}) {
  return (
    <div className="tile-in">
      <div className="panel">
        <div className="pfield">
          <SearchIcon />
          <span className="qtxt">{typed}</span>
          {caret ? <i className="tcar" aria-hidden="true" /> : null}
        </div>
        <div className="body">
          <PanelList
            content={content}
            selected={0}
            idPrefix="files"
            label={label('files', locale)}
          />
        </div>
        <div className="foot">
          <DefaultFooter locale={locale} clip={false} />
        </div>
      </div>
      <div className="seg" role="tablist" aria-label={label('searchType', locale)}>
        {(['files', 'paths'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={onMode && (() => onMode(m))}
          >
            {label(m === 'files' ? 'tabFiles' : 'tabPaths', locale)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Clipboard tile: list mode with a preview pane. The footer shows the last action for a moment. */
export function ClipboardTileView({
  locale,
  filter,
  selected,
  content,
  note,
  onFilter,
  onPick,
}: {
  locale: Locale;
  filter: ClipFilter;
  selected: number;
  content: PanelContent;
  note: string | null;
  onFilter?: (f: ClipFilter) => void;
  onPick?: (i: number) => void;
}) {
  const row = content.flat[selected];
  const filters: Array<[ClipFilter, ReactNode]> = [
    ['all', label('all', locale)],
    ['text', label('text', locale)],
    ['link', label('links', locale)],
  ];
  return (
    <div className="tile-in">
      <div className="panel clip">
        <div className="pfield">
          <SearchIcon />
          <span className="qtxt ph">{label('searchClipboard', locale)}</span>
          <span className="tag">{label('clipboardTag', locale)}</span>
        </div>
        <div className="flt" role="group" aria-label={label('filter', locale)}>
          {filters.map(([key, text]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={onFilter && (() => onFilter(key))}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="body">
          <PanelList
            content={content}
            selected={selected}
            idPrefix="clip"
            label={label('clipboardHistory', locale)}
            onPick={onPick}
          />
          <div className="prev" aria-label={label('preview', locale)}>
            {row?.clip ? (
              <>
                <pre>{row.clip.value}</pre>
                <div className="pm">
                  {row.clip.app} · {row.hint} · {row.clip.value.length}{' '}
                  {label('characters', locale)}
                </div>
              </>
            ) : null}
          </div>
        </div>
        <div className="foot">
          {note ? <span className="st">{note}</span> : <DefaultFooter locale={locale} clip />}
        </div>
      </div>
    </div>
  );
}
