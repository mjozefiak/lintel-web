'use client';

import { useEffect, useState } from 'react';
import { Timeline } from '@/lib/demos/timeline';
import { useReducedMotion } from '@/lib/demos/useReducedMotion';

/**
 * One `Timeline` per component: cancelled on unmount. While nothing may move it is instant, and a run
 * that is under way jumps to its end.
 */
export function useTimeline(): Timeline {
  const reduced = useReducedMotion();
  const [timeline] = useState(() => new Timeline());
  useEffect(() => {
    timeline.setInstant(reduced);
    if (reduced) timeline.skip();
  }, [timeline, reduced]);
  useEffect(() => () => timeline.cancel(), [timeline]);
  return timeline;
}
