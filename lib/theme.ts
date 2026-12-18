export const THEME_KEY = 'lintel-theme';
export const themes = ['dark', 'light'] as const;
export type Theme = (typeof themes)[number];
/** What the visitor picked. `system` means no choice: the page follows `prefers-color-scheme`. */
export type ThemeChoice = 'system' | Theme;

/** The browser's own colour around the page, one per theme (the page background of both token sets). */
export const THEME_COLORS: Record<Theme, string> = { dark: '#161310', light: '#F6F3ED' };

export function isTheme(value: string | null | undefined): value is Theme {
  return value === 'dark' || value === 'light';
}

const listeners = new Set<() => void>();

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The choice in force. `data-theme` on <html> holds it, set first by the head script (`lib/boot.ts`). */
export function currentTheme(): ThemeChoice {
  const value = document.documentElement.dataset.theme;
  return isTheme(value) ? value : 'system';
}

/** Applies the visitor's choice and remembers it. Only a control calls this, so `?theme=` is never stored. */
export function chooseTheme(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === 'system') delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    if (choice === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // storage can be blocked; the choice then lasts for this page only
  }
  for (const listener of listeners) listener();
}

/**
 * Sets both `theme-color` tags to the colour of an explicit choice, because the browser picks between
 * them by the system theme. Without a choice each tag gets the colour of its own media query back.
 */
export function syncThemeColor(choice: ThemeChoice): void {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own: Theme = meta.media.includes('light') ? 'light' : 'dark';
    meta.content = THEME_COLORS[choice === 'system' ? own : choice];
  }
}
