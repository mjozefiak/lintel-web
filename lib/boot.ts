import { design, type Design } from '@/lib/design';
import { MOTION_KEY } from '@/lib/motion';
import { THEME_COLORS, THEME_KEY } from '@/lib/theme';

const RECOLOUR = `;var c=${JSON.stringify(THEME_COLORS)}[t];document.querySelectorAll('meta[name="theme-color"]').forEach(function(e){e.content=c})`;

/**
 * The only authored inline script. It runs in <head> before the first paint, so nothing flashes, and
 * sets on <html>:
 *
 * - `data-theme`: `light` or `dark`, from `?theme=` (for this page view only) or else from storage.
 *   Absent means the system theme, which the stylesheets follow on their own.
 * - v7 only: with such a theme, both `theme-color` tags get its colour, so they must come before this
 *   script. The legacy look leaves its one dark tag alone, as production does: its `ThemeToggle` never
 *   changes the tag, so a recoloured one would stay wrong after a click.
 * - `data-motion`: `off` when the system asks for less motion, `paused` when the visitor paused it, else
 *   `on`. Loops run only while `on`, so a page without JavaScript is still.
 * - `data-sb="calm"` while motion is on: the prerendered sound band shows its calm frame until the band
 *   starts and removes it (step 1.7).
 *
 * Without `matchMedia` the system setting cannot be read, so there is no `data-motion` and the page stays
 * still, as the stylesheets have it by default.
 *
 * Blocked storage means no stored choice. Kept as one constant string, because `scripts/postbuild.mjs`
 * hashes exactly this text into the CSP of each page.
 */
export const bootScript = (look: Design): string =>
  `(function(){var h=document.documentElement,q=new URLSearchParams(location.search).get('theme');function g(k){try{return localStorage.getItem(k)}catch(e){return null}}var t=q==='light'||q==='dark'?q:g('${THEME_KEY}');if(t==='light'||t==='dark'){h.dataset.theme=t${look === 'v7' ? RECOLOUR : ''}}if(typeof matchMedia==='function'){var m=matchMedia('(prefers-reduced-motion: reduce)').matches?'off':g('${MOTION_KEY}')==='paused'?'paused':'on';h.dataset.motion=m;if(m==='on')h.dataset.sb='calm'}})()`;

export const BOOT_SCRIPT = bootScript(design);
