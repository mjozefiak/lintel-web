'use client';

import { useEffect, useRef } from 'react';

/**
 * Decorative scan-line canvas behind the hero. The drawing code is a separate chunk that is
 * imported when the browser is idle, so it never competes with the first paint.
 */
export function HeroField({ heroId, markId }: { heroId: string; markId: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const hero = document.getElementById(heroId);
    const mark = document.getElementById(markId);
    if (!element || !hero || !mark) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const start = () => {
      import('@/lib/field/draw').then(({ startField }) => {
        if (cancelled) return;
        destroy = startField(element, hero, mark).destroy;
      });
    };
    const hasIdle = typeof window.requestIdleCallback === 'function';
    const handle = hasIdle
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 200);
    return () => {
      cancelled = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      destroy?.();
    };
  }, [heroId, markId]);

  return <canvas ref={canvas} className="field" aria-hidden="true" />;
}
