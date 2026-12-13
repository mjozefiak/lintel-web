'use client';

import { ControlButton } from '@/components/ui/Button';
import { getHum } from './engine';
import { HUM_STATES } from './HumSvg';

/** Only for the test pages: sets Hum's state the way a demo does. */
export function HumFixture() {
  return (
    <div className="actions">
      {HUM_STATES.map((state) => (
        <ControlButton key={state} onClick={() => getHum()?.setState(state)}>
          {state}
        </ControlButton>
      ))}
    </div>
  );
}
