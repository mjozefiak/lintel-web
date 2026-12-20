'use client';

import { useId, useSyncExternalStore } from 'react';
import { controlText } from '@/content/controls';
import type { Locale } from '@/lib/i18n';
import { chooseMotion, currentMotion, subscribeMotion } from '@/lib/motion';

/**
 * Pauses and resumes all motion (WCAG 2.2.2): the group in the footer, which is the only motion control of
 * a page. When the system asks for less motion nothing moves, so there is nothing to pause: both buttons
 * are disabled and a line says why.
 */
export function MotionControl({ locale }: { locale: Locale }) {
  const motion = useSyncExternalStore(subscribeMotion, currentMotion, () => 'on' as const);
  const disabled = motion === 'off';
  const noteId = useId();

  return (
    <>
      <div
        className="pick pick-motion"
        role="group"
        aria-label={controlText.motion[locale]}
        aria-describedby={disabled ? noteId : undefined}
      >
        {(['on', 'paused'] as const).map((value) => {
          const label = (value === 'on' ? controlText.mOn : controlText.mPaused)[locale];
          return (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-pressed={motion === value}
              data-label={label}
              onClick={() => chooseMotion(value)}
            >
              {label}
            </button>
          );
        })}
      </div>
      <p className="pick-note" id={noteId}>
        {controlText.motionOff[locale]}
      </p>
    </>
  );
}
