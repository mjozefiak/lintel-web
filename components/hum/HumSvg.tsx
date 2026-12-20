/** What Hum can do (`docs/brand/hum/HUM.md`, "Poses"). The ninth pose, `hop`, is any state in the air: see `.is-air` in `styles/hum.css`. */
export const HUM_STATES = [
  'idle',
  'listening',
  'singing',
  'thinking',
  'acting',
  'done',
  'sleeping',
  'error',
] as const;
export type HumState = (typeof HUM_STATES)[number];

/** One eye with all its shapes. `x` is its centre; `styles/hum.css` shows one shape per state. */
function Eye({ side, x }: { side: 'left' | 'right'; x: number }) {
  return (
    <g className={`eye eye-${side}`}>
      <rect className="e-open f-on" x={x - 6} y="51" width="12" height="22" rx="6" />
      <path className="e-happy s-on" d={`M${x - 7} 65q7-9 14 0`} />
      <path className="e-shut s-on" d={`M${x - 7} 63q7 6 14 0`} />
      <circle className="e-dot f-on" cx={x} cy="64" r="4.5" />
    </g>
  );
}

/**
 * Hum from 48 px up, with the parts of every state. `data-state` picks the ones that show, so the server
 * renders the right pose and `engine.ts` only changes the attribute. On its own it is a still picture.
 * Ported from `docs/redesign/mascot-v2/a-hum/hum.svg`. Below 48 px use `HumSmall`.
 */
export function HumSvg({ state = 'idle', size = 128 }: { state?: HumState; size?: number }) {
  return (
    <svg
      className="mx-hum"
      data-state={state}
      viewBox="0 0 128 128"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="shadow f-ink" cx="64" cy="121" rx="30" ry="4" fillOpacity=".14" />
      <g className="ripples">
        <circle className="ripple-1 s-accent" cx="64" cy="64" r="46" strokeWidth="2.5" />
        <circle className="ripple-2 s-accent" cx="64" cy="64" r="46" strokeWidth="2" />
      </g>
      <g className="ring" transform="rotate(-105 64 64)">
        <circle
          className="s-quiet"
          cx="64"
          cy="64"
          r="56"
          strokeWidth="3"
          strokeOpacity=".4"
          pathLength="100"
          strokeDasharray="83.3 16.7"
        />
        <circle
          className="arc s-ink"
          cx="64"
          cy="64"
          r="56"
          strokeWidth="4.5"
          pathLength="100"
          strokeDasharray="50 50"
        />
      </g>
      <g className="ring-error" transform="rotate(-75 64 64)">
        <circle
          className="s-error"
          cx="64"
          cy="64"
          r="56"
          strokeWidth="4.5"
          pathLength="100"
          strokeDasharray="66.7 33.3"
        />
      </g>
      <g className="rig">
        <g className="lean">
          <g className="voice">
            <g className="orb">
              <circle className="f-accent" cx="64" cy="64" r="44" />
              <g className="light">
                <circle className="f-cream" cx="82" cy="50" r="20" fillOpacity=".13" />
                <circle className="f-cream" cx="48" cy="84" r="13" fillOpacity=".08" />
              </g>
              <path
                className="f-cream"
                fillOpacity=".55"
                d="M32 54a34 34 0 0 1 21-23 4 4 0 0 1 3 7 27 27 0 0 0-16 18 4 4 0 0 1-8-2z"
              />
            </g>
          </g>
          <g className="face">
            <g className="gaze">
              <Eye side="left" x={50} />
              <Eye side="right" x={78} />
              <path className="smile s-on" d="M58 81q6 5 12 0" />
              <path className="wobble s-on" d="M53 84q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0" />
            </g>
          </g>
        </g>
      </g>
      <g className="card">
        <rect className="f-card s-ink" x="94" y="64" width="28" height="21" rx="4" />
        <path className="s-quiet" d="M100 71h16M100 78h10" />
      </g>
      <g className="check">
        <circle className="f-ink" cx="101" cy="98" r="12" />
        <path className="s-page" strokeWidth="3.5" d="M95.5 98l4 4 7.5-7.5" />
      </g>
      <g className="sparkles">
        <path
          className="f-accent"
          d="M18 18l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2z"
        />
        <path className="f-accent" d="M110 12.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" />
        <path className="f-accent" d="M10 74.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" />
      </g>
      <g className="snore">
        <path className="s-quiet" strokeWidth="3" d="M100 30h7l-7 8h7" />
        <path className="s-quiet" strokeWidth="3.5" d="M110 8h9l-9 11h9" />
      </g>
    </svg>
  );
}
