'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startInOrder } from '@/components/islands/Boot';
import { ControlButton } from '@/components/ui/Button';
import { PauseIcon, PlayIcon } from '@/components/ui/icons';
import { mayMove, pageShown, watch, watchMayMove, watchPage } from '@/lib/visible';

/**
 * Lets the strip of names move: after the page has loaded, while it is in view, the tab is shown, motion is
 * on and the visitor has not paused it. The stylesheet moves it only under `data-live`. The button pauses
 * this strip alone and never touches the setting of the whole page; it shows when it has the focus. Where
 * nothing may move there is nothing to pause, so there is no button.
 */
export default function StripControl({ pause, resume }: { pause: string; resume: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const controllable = useSyncExternalStore(watchMayMove, mayMove, () => false);

  useEffect(() => startInOrder('demos', () => setStarted(true)), []);

  useEffect(() => {
    const strip = box.current?.closest('.int-strip-wrap')?.querySelector<HTMLElement>('.int-strip');
    if (!strip || !started || paused) return;
    let inView = false;
    const sync = () => strip.toggleAttribute('data-live', inView && pageShown() && mayMove());
    const stops = [
      watch(
        strip,
        (now) => {
          inView = now;
          sync();
        },
        { threshold: 0 },
      ),
      watchPage(sync),
      watchMayMove(sync),
    ];
    return () => {
      for (const stop of stops) stop();
      strip.removeAttribute('data-live');
    };
  }, [started, paused]);

  return (
    <div ref={box} className="int-strip-control">
      {controllable ? (
        <ControlButton
          icon={paused ? <PlayIcon /> : <PauseIcon />}
          onClick={() => setPaused(!paused)}
        >
          {paused ? resume : pause}
        </ControlButton>
      ) : null}
    </div>
  );
}
