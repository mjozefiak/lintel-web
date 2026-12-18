import type { ReactNode } from 'react';

/**
 * A real table whose first column holds the row headers. On a phone it scrolls inside its own box with
 * that column fixed, so the page never scrolls sideways; the box takes focus to scroll by keyboard.
 */
export function DataTable({
  id,
  caption,
  columns,
  rows,
}: {
  id: string;
  caption: ReactNode;
  columns: readonly ReactNode[];
  rows: readonly (readonly ReactNode[])[];
}) {
  return (
    <figure className="table">
      <figcaption id={id}>{caption}</figcaption>
      <div className="table-box" role="region" aria-labelledby={id} tabIndex={0}>
        <table aria-labelledby={id}>
          <thead>
            <tr>
              {columns.map((column, i) => (
                <th key={i} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([head, ...cells], i) => (
              <tr key={i}>
                <th scope="row">{head}</th>
                {cells.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
