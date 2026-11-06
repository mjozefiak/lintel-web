'use client';

import { useEffect, useState } from 'react';
import { Timeline } from '@/lib/demos/timeline';
import { useReducedMotion } from '@/lib/demos/useReducedMotion';

/** One `Timeline` per component: cancelled on unmount, instant when the visitor wants less motion. */
export function useTimeline(): Timeline {
  const reduced = useReducedMotion();
  const [timeline] = useState(() => new Timeline());
  useEffect(() => {
    timeline.setInstant(reduced);
  }, [timeline, reduced]);
  useEffect(() => () => timeline.cancel(), [timeline]);
  return timeline;
}
