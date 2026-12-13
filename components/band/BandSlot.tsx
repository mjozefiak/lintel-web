import '@/styles/band.css';
import { bandText } from '@/content/band';
import type { Locale } from '@/lib/i18n';
import { Band } from './Band';
import { stillFrame } from './engine';

/** Opacity of the sound path across the band: it fades out towards the edges. */
const FADE = [
  [0, 0],
  [0.18, 0.45],
  [0.36, 1],
  [0.64, 1],
  [0.82, 0.45],
  [1, 0],
] as const;

/**
 * The sound band in its fixed box, one per page: a decoration, so assistive technology skips it. The
 * empty seat in the middle is where Hum lands (step 1.8); it lies outside the band, which clips.
 * The page also renders `Boot`, which decides when the band may start; without it the band stays still.
 */
export function BandSlot({ locale }: { locale: Locale }) {
  const { bars, rib, ln, ec } = stillFrame();
  return (
    <div className="sb-slot">
      <Band>
        <svg
          className="sb-bars"
          viewBox="-720 0 1440 168"
          preserveAspectRatio="xMidYMid slice"
          focusable="false"
        >
          <defs>
            <linearGradient
              id="sb-fade"
              gradientUnits="userSpaceOnUse"
              x1="-720"
              y1="0"
              x2="720"
              y2="0"
            >
              {FADE.map(([offset, opacity]) => (
                <stop key={offset} className="sb-stop" offset={offset} stopOpacity={opacity} />
              ))}
            </linearGradient>
          </defs>
          <g className="sb-path">
            <path className="rib" fill="url(#sb-fade)" d={rib} />
            <path className="ec" fill="none" stroke="url(#sb-fade)" d={ec} />
            <path className="ln" fill="none" stroke="url(#sb-fade)" d={ln} />
          </g>
          {bars.map(({ x, y, height, tone }) => (
            <rect key={x} className={tone} x={x} y={y} width="4" height={height} rx="2" />
          ))}
        </svg>
        <p className="sb-cap">{bandText.caption[locale]}</p>
      </Band>
      <div className="sb-seat" id="band-seat" aria-hidden="true" />
    </div>
  );
}
