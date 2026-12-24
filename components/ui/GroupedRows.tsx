import type { ReactNode } from 'react';
import { RightIcon } from './icons';

export type Row = { title: ReactNode; hint?: ReactNode; href?: string };

/** Rows in one card with hairlines between them. A row with `href` is a link over its whole width. */
export function GroupedRows({ rows, labelledBy }: { rows: readonly Row[]; labelledBy?: string }) {
  return (
    <ul className="rows" aria-labelledby={labelledBy}>
      {rows.map(({ title, hint, href }, i) => {
        const text = (
          <span className="row-text">
            <span className="row-title">{title}</span>
            {/* The space keeps the two apart where the page is read as text. */}
            {hint ? ' ' : null}
            {hint ? <span className="row-hint">{hint}</span> : null}
          </span>
        );
        return (
          <li key={i}>
            {href ? (
              <a className="row" href={href}>
                {text}
                <RightIcon />
              </a>
            ) : (
              <div className="row">{text}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
