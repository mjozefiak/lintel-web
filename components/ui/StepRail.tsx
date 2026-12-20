import type { ReactNode } from 'react';

export type RailStep = { title?: string; text: string; extra?: ReactNode };

/**
 * Numbered steps along a line that fills while the visitor scrolls past it. Needs `styles/steps.css`.
 * Without scroll timelines, and without motion, the line is filled from the start.
 */
export function StepRail({
  steps,
  labelledBy,
}: {
  steps: readonly RailStep[];
  labelledBy: string;
}) {
  return (
    <div className="step-rail">
      <span className="rail" aria-hidden="true">
        <i />
      </span>
      <ol className="steps" aria-labelledby={labelledBy}>
        {/* No reveal (`rv-s`): on a tall screen the first steps are already in view when a page opens. */}
        {steps.map(({ title, text, extra }) => (
          <li className="step" key={text}>
            {title ? <h3>{title}</h3> : null}
            <p>{text}</p>
            {extra ? <div className="chips">{extra}</div> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
