export const MOTION_KEY = 'lintel-motion';
/** `off` is the system's wish (reduced motion), `paused` the visitor's. Loops run only while `on`. */
export type Motion = 'on' | 'paused' | 'off';

const REDUCED = '(prefers-reduced-motion: reduce)';
const listeners = new Set<() => void>();
let system: MediaQueryList | undefined;
/** What the visitor pressed on this page, for when storage is blocked. */
let pressed: 'on' | 'paused' | undefined;

/** The state in force. `data-motion` on <html> holds it, set first by the head script (`lib/boot.ts`). */
export function currentMotion(): Motion {
  const value = document.documentElement.dataset.motion;
  // Without the attribute the stylesheets keep every loop still, so the store says the same.
  return value === 'on' || value === 'paused' ? value : 'off';
}

function apply(motion: Motion): void {
  document.documentElement.dataset.motion = motion;
  for (const listener of listeners) listener();
}

/** The system setting changed while the page is open: stop, or go back to what the visitor chose. */
function onSystemChange(event: Pick<MediaQueryList, 'matches'>): void {
  if (event.matches) return apply('off');
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(MOTION_KEY);
  } catch {
    // storage can be blocked; then only what was pressed on this page counts
  }
  apply(pressed ?? (stored === 'paused' ? 'paused' : 'on'));
}

/** Every control, demo and loop that depends on motion listens here. */
export function subscribeMotion(listener: () => void): () => void {
  const first = listeners.size === 0;
  if (first) {
    // Without `matchMedia` there is no system setting to follow; `data-motion` is then absent too.
    system = typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED) : undefined;
    system?.addEventListener('change', onSystemChange);
  }
  listeners.add(listener);
  // The setting may have changed since the head script ran, with nothing listening.
  const value = document.documentElement.dataset.motion;
  if (first && system && value && system.matches !== (value === 'off')) onSystemChange(system);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) system?.removeEventListener('change', onSystemChange);
  };
}

/** Pauses or resumes all motion and remembers it. Reduced motion wins: then nothing changes. */
export function chooseMotion(motion: 'on' | 'paused'): void {
  if (currentMotion() === 'off') return;
  pressed = motion;
  try {
    if (motion === 'paused') localStorage.setItem(MOTION_KEY, 'paused');
    else localStorage.removeItem(MOTION_KEY);
  } catch {
    // storage can be blocked; the choice then lasts for this page only
  }
  apply(motion);
}
