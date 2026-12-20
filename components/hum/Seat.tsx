import { Hum } from './Hum';
import type { HumState } from './HumSvg';

/**
 * The seat of Hum in the content of a page, such as beside "How it works" (`#page-seat`). A page has at most
 * one, and no other `<Hum>`: this is where Hum starts, in the pose of the page (`state`), and where it comes
 * back to. Once the visitor has scrolled past it, Hum moves to the corner (`journey.ts`). The seat is a
 * fixed-size box (`.hum-seat`), so a hop never shifts the page. It is not announced: Hum is a decoration.
 */
export function PageSeat({ state }: { state: HumState }) {
  return (
    <div id="page-seat" className="hum-seat" aria-hidden="true">
      <Hum state={state} />
    </div>
  );
}

/**
 * Hum in the back-to-top button, for a page without any other seat. Pass it to `Footer` as `cornerSeat`.
 * The corner is where Hum waits on every page, so this is the one `<Hum>` of such a page.
 */
export function CornerHum({ state = 'idle' }: { state?: HumState }) {
  return <Hum state={state} />;
}
