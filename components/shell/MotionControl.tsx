'use client';

import { useId, useSyncExternalStore } from 'react';
import { controlText } from '@/content/controls';
import type { Locale } from '@/lib/i18n';
import { chooseMotion, currentMotion, subscribeMotion } from '@/lib/motion';
import { ShellIcon } from './ShellIcon';

/**
 * Pauses and resumes all motion (WCAG 2.2.2). Pages have it in the footer, as a `group`; `button` is the
 * compact form. When the system asks for less motion nothing moves, so there is nothing to pause and it is
 * disabled.
 */
export function MotionControl({
  locale,
  variant = 'button',
}: {
  locale: Locale;
  variant?: 'button' | 'group';
}) {
  const motion = useSyncExternalStore(subscribeMotion, currentMotion, () => 'on' as const);
  const disabled = motion === 'off';
  const noteId = useId();

  if (variant === 'group')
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
  const paused = motion === 'paused';
  return (
    <button
      className="ibtn motion-btn"
      type="button"
      disabled={disabled}
      title={disabled ? controlText.motionOff[locale] : undefined}
      aria-label={(paused ? controlText.motionPlay : controlText.motionPause)[locale]}
      onClick={() => chooseMotion(paused ? 'on' : 'paused')}
    >
      <ShellIcon name="pause" />
      <ShellIcon name="play" />
    </button>
  );
}
