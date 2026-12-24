import type { ReactNode, Ref } from 'react';
import { SplitText } from '@/components/demos/SplitText';
import { FileIcon, SearchIcon } from '@/components/ui/icons';

/** The texts of the demo: `demo` in `content/<locale>/launcher.ts`, without the facts. */
export type LauncherCopy = Readonly<{
  caption: string;
  query: string;
  groupFiles: string;
  row1Name: string;
  row1Path: string;
  row2Name: string;
  row2Path: string;
  keyOpen: string;
  open: string;
  keyNext: string;
  next: string;
  skip: string;
  replay: string;
}>;

/** `type` while the query is typed, `walk` while the selection moves, `done` at the end. */
export type LauncherPhase = 'type' | 'walk' | 'done';
export type LauncherKey = 'open' | 'next';

/**
 * A picture of the launcher panel searching the files. It shows only what the app does: the Files section,
 * Return to open the selected row and the arrow keys to move (PanelController.swift and SearchField.swift
 * in the app). The server renders it in its final state (`done`, first row selected); `LauncherDemo`
 * renders the same markup and plays it. `controls` has a row of its own in every state, so nothing moves
 * when they appear.
 */
export function LauncherView({
  copy,
  phase = 'done',
  selected = 0,
  pressed,
  ref,
  controls,
}: {
  copy: LauncherCopy;
  phase?: LauncherPhase;
  selected?: number;
  pressed?: LauncherKey;
  ref?: Ref<HTMLDivElement>;
  controls?: ReactNode;
}) {
  const rows = [
    { name: copy.row1Name, path: copy.row1Path },
    { name: copy.row2Name, path: copy.row2Path },
  ];
  const keys = [
    { id: 'open', key: copy.keyOpen, label: copy.open },
    { id: 'next', key: copy.keyNext, label: copy.next },
  ] as const;
  return (
    <div className="launch-demo" data-demo="launcher" data-phase={phase} ref={ref}>
      <div className={phase === 'type' ? 'launch-panel typing' : 'launch-panel'}>
        <p className="launch-field">
          <SearchIcon />
          <span className="launch-query" data-part="query">
            <SplitText text={copy.query} />
          </span>
          <span className="caret" aria-hidden="true" />
        </p>
        <div className="launch-results">
          <p className="launch-group">{copy.groupFiles}</p>
          <ul className="launch-rows">
            {rows.map(({ name, path }, index) => (
              <li className="launch-row" data-selected={index === selected || undefined} key={name}>
                <span className="launch-tile">
                  <FileIcon />
                </span>
                <span className="launch-text">
                  <span className="launch-name">{name}</span>
                  <span className="launch-path">{path}</span>
                </span>
                <span className="launch-enter" aria-hidden="true">
                  {copy.keyOpen}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="launch-foot" aria-hidden="true">
          {keys.map(({ id, key, label }) => (
            <span key={id}>
              <kbd data-pressed={pressed === id || undefined}>{key}</kbd>
              {label}
            </span>
          ))}
        </p>
      </div>
      <p className="demo-caption" id="cap-launcher">
        {copy.caption}
      </p>
      <div className="launch-controls">{controls}</div>
    </div>
  );
}
