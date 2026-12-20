'use client';

import { useSyncExternalStore } from 'react';
import { currentMotion, subscribeMotion } from '@/lib/motion';

const still = () => currentMotion() !== 'on';

/**
 * True when nothing may move: the system asks for less motion or the visitor paused it. False on the
 * server and while hydrating.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, still, () => false);
}
