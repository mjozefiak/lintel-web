'use client';

import { useEffect, useRef } from 'react';
import { mayMove, watchMayMove } from '@/lib/visible';

/**
 * Shows in the pill the state of the step that has passed the middle of the screen. Where nothing may move
 * (reduced motion, Pause, forced colours) the pill keeps the last state, which the server rendered.
 */
export default function PillFollow() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = ref.current?.closest<HTMLElement>('.how-pill');
    const steps = [...(box?.closest('section')?.querySelectorAll('.step') ?? [])];
    if (!box || !steps.length || !('IntersectionObserver' in window)) return;
    const last = String(steps.length);
    const apply = () => {
      const passed = steps.filter(
        (step) => step.getBoundingClientRect().top < window.innerHeight / 2,
      );
      box.dataset.step = mayMove() ? String(Math.max(passed.length, 1)) : last;
    };
    // A step that crosses the middle of the screen is the moment to look again.
    const observer = new IntersectionObserver(apply, { rootMargin: '-50% 0px -50% 0px' });
    for (const step of steps) observer.observe(step);
    const stop = watchMayMove(apply);
    apply();
    return () => {
      observer.disconnect();
      stop();
      box.dataset.step = last;
    };
  }, []);
  return <span ref={ref} hidden />;
}
