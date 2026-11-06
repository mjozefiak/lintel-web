export const THEME_KEY = 'lintel-theme';
export const themes = ['dark', 'light'] as const;
export type Theme = (typeof themes)[number];

export function isTheme(value: string | null | undefined): value is Theme {
  return value === 'dark' || value === 'light';
}

/**
 * Runs in <head> before first paint so a stored or requested light theme never flashes dark.
 * Kept as one small constant string: it is the only inline script the page needs, so its CSP hash
 * is computed from exactly this text (spec step 1.7).
 */
export const THEME_BOOTSTRAP = `(function(){try{var q=new URLSearchParams(location.search).get('theme');var s=localStorage.getItem('${THEME_KEY}');var t=q==='light'||q==='dark'?q:s;if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}})()`;
