'use client';

import { ThemeIcon } from '@/components/icons';
import { THEME_KEY } from '@/lib/theme';

/** Flips `data-theme` on <html> and remembers the choice; the bootstrap script restores it on load. */
export function ThemeToggle({ label }: { label: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage can be blocked; the choice then lasts for this page only
    }
  }
  return (
    <button className="ibtn" type="button" aria-label={label} onClick={toggle}>
      <ThemeIcon />
    </button>
  );
}
