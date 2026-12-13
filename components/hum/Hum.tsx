'use client';

import { useEffect, useRef } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { mountHum } from './engine';
import { HumSvg, type HumState } from './HumSvg';

/**
 * The one live Hum of a page. It fills the box it is in, which needs a size and `position: relative`
 * (`.hum-seat`). `state` is the pose the server renders. `Boot` starts the engine after load and idle; until
 * then, and if it never starts, Hum is a still picture. Demos reach it with `getHum()` (`engine.ts`).
 * `.hum-sq` is the layer that a hop squashes while `.hum` travels (step 1.8).
 */
export function Hum({ state }: { state?: HumState }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hum = ref.current;
    if (!hum) return;
    let stop = () => {};
    const withdraw = startInOrder('hum', () => {
      stop = mountHum(hum).destroy;
    });
    return () => {
      withdraw();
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
