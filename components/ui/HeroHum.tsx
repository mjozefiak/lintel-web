'use client';

import { useEffect } from 'react';
import { getHum } from '@/components/hum/engine';
import { getJourney } from '@/components/hum/journey';

/** What Hum does in each phase of the hero story (`data-phase`), as in the v7 prototype. */
const STATES = {
  rec: 'listening',
  think: 'thinking',
  act: 'acting',
  ready: 'idle',
  done: 'done',
} as const;

/**
 * Lets Hum in the hero follow the hero story. It watches the whole stage, because the demo replaces the
 * server's markup when it loads. Away from the hero the journey decides the pose, so nothing is set there.
 */
export function HeroHum() {
  useEffect(() => {
    const stage = document.getElementById('mascot-slot')?.parentElement;
    if (!stage) return;
    const observer = new MutationObserver(() => {
      const journey = getJourney();
      if (journey && !journey.at('hero')) return;
      const phase = stage.querySelector('[data-demo="hero"]')?.getAttribute('data-phase');
      const state = STATES[phase as keyof typeof STATES];
      if (state) getHum()?.setState(state);
    });
    observer.observe(stage, { subtree: true, attributes: true, attributeFilter: ['data-phase'] });
    return () => observer.disconnect();
  }, []);
  return null;
}
