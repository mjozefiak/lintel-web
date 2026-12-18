'use client';

import { useEffect, useRef } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { mountHum } from './engine';
import { HumSvg, type HumState } from './HumSvg';
import { startJourney } from './journey';

/** Runs `run` when the page has loaded and the browser has nothing better to do. Returns a way to cancel. */
function afterLoad(run: () => void): () => void {
  let cancel = () => {};
  const idle = () => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 1500 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = window.setTimeout(run, 200);
      cancel = () => window.clearTimeout(id);
    }
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
  return () => {
    window.removeEventListener('load', idle);
    cancel();
  };
}

/**
 * The one live Hum of a page. It fills the box it is in, which needs a size and `position: relative`
 * (`.hum-seat`), and is rendered in the first of its seats (`Seat.tsx`). `state` is the pose the server
 * renders. `Boot` starts the engine after load and idle; until then, and if it never starts, Hum is a still
 * picture. Demos reach it with `getHum()` (`engine.ts`). The journey (`journey.ts`) moves it from seat to
 * seat as the page scrolls; it does not wait for `Boot`, because a seat is not a movement. `.hum-sq` is the
 * layer that a hop squashes while `.hum` travels.
 */
export function Hum({ state }: { state?: HumState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hum = ref.current;
    if (!hum) return;
    let stop = () => {};
    let journey: ReturnType<typeof startJourney> = null;
    const withdraw = startInOrder('hum', () => {
      stop = mountHum(hum).destroy;
    });
    const cancel = afterLoad(() => {
      journey = startJourney(hum);
    });
    return () => {
      cancel();
      withdraw();
      journey?.destroy();
      stop();
    };
  }, []);
  return (
    <div ref={ref} className="hum" aria-hidden="true">
      <div className="hum-sq">
        <HumSvg state={state} />
      </div>
    </div>
  );
}
