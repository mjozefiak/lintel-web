'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { controlText } from '@/content/controls';
import type { Locale } from '@/lib/i18n';
import {
  chooseTheme,
  currentTheme,
  subscribeTheme,
  syncThemeColor,
  type ThemeChoice,
} from '@/lib/theme';
import { ShellIcon } from './ShellIcon';

const CHOICES: readonly ThemeChoice[] = ['system', 'light', 'dark'];
const SHORT = { system: controlText.tSys, light: controlText.tLight, dark: controlText.tDark };
const LONG = {
  system: controlText.themeSys,
  light: controlText.themeLight,
  dark: controlText.themeDark,
};

/**
 * System, light or dark. `button` is the header form, one icon that steps through the three; `group` is
 * the footer form, one button per choice. All controls on a page show the same choice.
 */
export function ThemeControl({
  locale,
  variant = 'button',
}: {
  locale: Locale;
  variant?: 'button' | 'group';
}) {
  const choice = useSyncExternalStore(subscribeTheme, currentTheme, () => 'system' as const);
  // Reads the document, not `choice`: while hydrating `choice` is still `system`, which would undo what
  // the head script set.
  useEffect(() => syncThemeColor(currentTheme()), [choice]);

  if (variant === 'group')
    return (
      <div className="pick" role="group" aria-label={controlText.theme[locale]}>
        {CHOICES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={choice === value}
            data-label={SHORT[value][locale]}
            onClick={() => chooseTheme(value)}
          >
            {SHORT[value][locale]}
          </button>
        ))}
      </div>
    );
  const next = CHOICES[(CHOICES.indexOf(choice) + 1) % CHOICES.length] ?? 'system';
  return (
    <button
      className="ibtn theme-btn"
      type="button"
      aria-label={LONG[choice][locale]}
      onClick={() => chooseTheme(next)}
    >
      {CHOICES.map((value) => (
        <ShellIcon key={value} name={value} />
      ))}
    </button>
  );
}
