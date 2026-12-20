import type { ReactNode } from 'react';

export const SMALL_STATES = [
  'idle',
  'listening',
  'thinking',
  'acting',
  'done',
  'sleeping',
  'error',
] as const;
export type HumSmallState = (typeof SMALL_STATES)[number];

const Orb = () => <circle className="f-accent" cx="16" cy="16" r="11" />;

/** The 32 grid. The orb has the same size in every state, so states can swap in place. */
const GRID_32: Record<HumSmallState, ReactNode> = {
  idle: (
    <>
      <Orb />
      <rect className="f-on" x="10" y="12" width="3" height="6" rx="1.5" />
      <rect className="f-on" x="19" y="12" width="3" height="6" rx="1.5" />
    </>
  ),
  listening: (
    <>
      <circle className="s-accent" cx="16" cy="16" r="14" strokeWidth="2" strokeOpacity=".55" />
      <Orb />
      <rect className="f-on" x="9" y="12" width="4" height="6" rx="2" />
      <rect className="f-on" x="19" y="12" width="4" height="6" rx="2" />
    </>
  ),
  thinking: (
    <>
      <circle
        className="s-ink"
        transform="rotate(-105 16 16)"
        cx="16"
        cy="16"
        r="14"
        strokeWidth="2"
        pathLength="100"
        strokeDasharray="50 50"
      />
      <Orb />
      <rect className="f-on" x="12" y="9" width="3" height="6" rx="1.5" />
      <rect className="f-on" x="21" y="11" width="3" height="3" rx="1.5" />
    </>
  ),
  acting: (
    <>
      <Orb />
      <rect className="f-on" x="12" y="12" width="3" height="6" rx="1.5" />
      <rect className="f-on" x="21" y="12" width="3" height="6" rx="1.5" />
      <rect className="f-ink" x="21" y="20" width="10" height="8" rx="2" />
      <path className="f-page" d="M23 22h6v1h-6zM23 25h4v1h-4z" />
    </>
  ),
  done: (
    <>
      <Orb />
      <path
        className="s-on"
        strokeWidth="2"
        d="M10 17v-1a2 2 0 0 1 4 0v1M18 17v-1a2 2 0 0 1 4 0v1"
      />
      <circle className="f-ink" cx="26" cy="25" r="5" />
      <path className="s-page" strokeWidth="1.75" d="M23.75 25l1.75 1.75 3-3.5" />
    </>
  ),
  sleeping: (
    <>
      <Orb />
      <path className="s-on" strokeWidth="2" d="M10 16a2 2 0 0 0 4 0M18 16a2 2 0 0 0 4 0" />
      <path className="s-quiet" strokeWidth="2" d="M25 3h5l-5 6h5" />
    </>
  ),
  error: (
    <>
      <circle
        className="s-error"
        transform="rotate(-75 16 16)"
        cx="16"
        cy="16"
        r="14"
        strokeWidth="2"
        pathLength="100"
        strokeDasharray="66.7 33.3"
      />
      <g transform="rotate(-10 16 16)">
        <Orb />
        <circle className="f-on" cx="12" cy="15" r="1.75" />
        <circle className="f-on" cx="20" cy="15" r="1.25" />
        <path className="s-on" strokeWidth="1.75" d="M12 21q2-2 4 0t4 0" />
      </g>
    </>
  ),
};

/** The 16 grid, for Hum alone. The orb fills the box and the eyes are whole pixels. */
const GRID_16: Record<'idle' | 'done', ReactNode> = {
  idle: (
    <>
      <circle className="f-accent" cx="8" cy="8" r="8" />
      <rect className="f-on" x="4" y="5" width="2" height="4" rx="1" />
      <rect className="f-on" x="10" y="5" width="2" height="4" rx="1" />
    </>
  ),
  done: (
    <>
      <circle className="f-accent" cx="8" cy="8" r="8" />
      <path
        className="f-on"
        d="M4 6h2v1h1v2h-1v-2h-2v2h-1v-2h1zM10 6h2v1h1v2h-1v-2h-2v2h-1v-2h1z"
      />
    </>
  ),
};

/**
 * Hum below 48 px, where the full drawing blurs: a still picture in the colours of the theme. `grid` 32 is
 * for 32 to 47 px and has seven states; `grid` 16 is for Hum alone from 16 to 47 px
 * (`docs/brand/hum/HUM.md`, "Sizes"). The shapes are those of `docs/brand/hum/assets/small/`.
 */
export function HumSmall({
  size,
  ...drawing
}: { size?: number } & (
  { grid: 16; state: keyof typeof GRID_16 } | { grid: 32; state: HumSmallState }
)) {
  return (
    <svg
      className="hum-small"
      viewBox={`0 0 ${drawing.grid} ${drawing.grid}`}
      width={size ?? drawing.grid}
      height={size ?? drawing.grid}
      aria-hidden="true"
      focusable="false"
    >
      {drawing.grid === 16 ? GRID_16[drawing.state] : GRID_32[drawing.state]}
    </svg>
  );
}
