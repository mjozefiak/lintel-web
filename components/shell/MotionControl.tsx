'use client';

import { useSyncExternalStore } from 'react';
import { controlText } from '@/content/controls';
import type { Locale } from '@/lib/i18n';
import { chooseMotion, currentMotion, subscribeMotion } from '@/lib/motion';
import { ShellIcon } from './ShellIcon';

/**
 * Pauses and resumes all motion (WCAG 2.2.2). `button` is the header form, `group` the footer form. When
 * the system asks for less motion nothing moves, so there is nothing to pause and it is disabled.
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

  if (variant === 'group')
    return (
      <div className="pick" role="group" aria-label={controlText.motion[locale]}>
        {(['on', 'paused'] as const).map((value) => (
          <button
            key={value}
            type="button"
            disabled={disabled}
            aria-pressed={motion === value}
            onClick={() => chooseMotion(value)}
          >
            {(value === 'on' ? controlText.mOn : controlText.mPaused)[locale]}
          </button>
        ))}
      </div>
    );
  const paused = motion === 'paused';
  return (
    <button
      className="ibtn motion-btn"
      type="button"
      disabled={disabled}
      aria-label={(paused ? controlText.motionPlay : controlText.motionPause)[locale]}
      onClick={() => chooseMotion(paused ? 'on' : 'paused')}
    >
      <ShellIcon name="pause" />
      <ShellIcon name="play" />
    </button>
  );
}
