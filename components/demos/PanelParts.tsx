import { Fragment, type ReactNode } from 'react';
import { badgeColors, panel, pick } from '@/content/demos';
import type { Locale } from '@/lib/i18n';
import type { PanelContent, PanelRow } from '@/lib/launcher';

export function Highlighted({ name, matches }: { name: string; matches: number[] }) {
  if (matches.length === 0) return <>{name}</>;
  const set = new Set(matches);
  const parts: ReactNode[] = [];
  let buffer = '';
  let on = false;
  const flush = (key: number) => {
    if (!buffer) return;
    parts.push(on ? <b key={key}>{buffer}</b> : <Fragment key={key}>{buffer}</Fragment>);
    buffer = '';
  };
  for (let i = 0; i < name.length; i++) {
    const hit = set.has(i);
    if (hit !== on) {
      flush(i);
      on = hit;
    }
    buffer += name[i];
  }
  flush(name.length);
  return <>{parts}</>;
}

export function SearchIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="var(--secondary)"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M13 13l4.5 4.5" />
    </svg>
  );
}

export function MarkIcon() {
  return (
    <svg viewBox="0 0 256 256" aria-hidden="true">
      <path
        fill="var(--ink)"
        d="M99.01 19.82A112 112 0 1 1 19.82 99.01L64.25 110.92A66 66 0 1 0 110.92 64.25Z"
      />
      <circle fill="var(--accent)" cx="128" cy="128" r="34" />
    </svg>
  );
}

/** Section headers, rows (a listbox) and the empty-state message of a launcher panel. */
export function PanelList({
  content,
  selected,
  idPrefix,
  label,
  onHover,
  onPick,
}: {
  content: PanelContent;
  selected: number;
  idPrefix: string;
  label: string;
  onHover?: (index: number) => void;
  onPick?: (index: number) => void;
}) {
  let index = 0;
  return (
    <div className="lst" role="listbox" aria-label={label} id={`${idPrefix}-list`}>
      {content.sections.map((section, s) => (
        <Fragment key={s}>
          {section.title ? <div className="sh">{section.title}</div> : null}
          {section.rows.map((row: PanelRow) => {
            const i = index++;
            // A new element whenever the row at this place or its highlight changes, so a typing
            // demo never moves an existing element (that would count as a layout shift).
            return (
              <div
                key={`${i}-${row.key}-${row.matches.join('.')}`}
                id={`${idPrefix}-o${i}`}
                className="row"
                role="option"
                aria-selected={i === selected}
                onMouseMove={onHover && (() => onHover(i))}
                onClick={onPick && (() => onPick(i))}
              >
                <span className={`ai ${badgeColors[row.icon] ?? ''}`}>{row.icon}</span>
                <span className="t">
                  <Highlighted name={row.name} matches={row.matches} />
                </span>
                <span className="s">{row.sub}</span>
                <span className="r">{row.hint}</span>
              </div>
            );
          })}
        </Fragment>
      ))}
      {content.message ? (
        <div className="msg">
          <MarkIcon />
          <div>
            <div className="mt">{content.message.title}</div>
            <div className="ms">{content.message.text}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd>{children}</kbd>;
}

export function DefaultFooter({ locale, clip }: { locale: Locale; clip: boolean }) {
  const p = (k: keyof typeof panel) => pick(panel[k], locale);
  return clip ? (
    <>
      <span>
        <kbd>↩</kbd> {p('paste')}
      </span>
      <span>
        <kbd>⌘↩</kbd> {p('copyOnly')}
      </span>
      <span>
        <kbd>⌃X</kbd> {p('delete')}
      </span>
      <span>
        <kbd>Esc</kbd> {p('close')}
      </span>
    </>
  ) : (
    <>
      <span>
        <kbd>↩</kbd> {p('open')}
      </span>
      <span>
        <kbd>⌘↩</kbd> {p('reveal')}
      </span>
      <span>
        <kbd>⌘K</kbd> {p('actions')}
      </span>
    </>
  );
}
