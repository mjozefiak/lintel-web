'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { currentMotion, subscribeMotion } from '@/lib/motion';
import { watch } from '@/lib/visible';

/**
 * The box of the sound band around its server-rendered still frame (`children`). In its turn after load
 * and idle (`Boot`) it waits until the band is near the screen and motion is on, and only then loads the
 * engine. Until then, and if that fails, the frame on screen simply stays.
 */
export function Band({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = ref.current;
    if (!band) return;
    const waits: Array<() => void> = [];
    const stopWaiting = () => {
      for (const stop of waits.splice(0)) stop();
    };
    let near = false;
    let gone = false;
    let unmount: (() => void) | undefined;

    const load = () => {
      if (!near || currentMotion() !== 'on') return;
      stopWaiting();
      import('./engine')
        .then(({ mountBand }) => {
          if (!gone) unmount = mountBand(band);
        })
        .catch(() => {
          /* the still frame stays */
        });
    };
    const withdraw = startInOrder('band', () => {
      waits.push(
        subscribeMotion(load),
        watch(
          band,
          (visible) => {
            near = visible;
            load();
          },
          { rootMargin: '200px 0px', threshold: 0 },
        ),
      );
    });

    return () => {
      gone = true;
      withdraw();
      stopWaiting();
      unmount?.();
    };
  }, []);

  return (
    <div ref={ref} className="sb" aria-hidden="true">
      {children}
    </div>
  );
}
