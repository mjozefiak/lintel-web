import type { SVGProps } from 'react';

/** Path data of the 16px stroke icons used inside the Notes window replica (from the app). */
const PATHS = {
  gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"/>',
  back: '<path d="M10 3L5 8l5 5"/>',
  fwd: '<path d="M6 3l5 5-5 5"/>',
  mic: '<rect x="6" y="1.5" width="4" height="8" rx="2"/><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5"/>',
  people:
    '<circle cx="6" cy="5.5" r="2.2"/><path d="M2 13c0-2.3 1.8-4 4-4s4 1.7 4 4"/><circle cx="11.5" cy="6" r="1.6"/><path d="M11 9.2c2 0 3.5 1.3 3.5 3.3"/>',
  doc: '<path d="M4 1.5h5l3 3v10H4z"/><path d="M9 1.5v3h3"/>',
  search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>',
  trash: '<path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4"/>',
  copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>',
  check: '<path d="M3 8.5l3.2 3L13 4.5"/>',
  warn: '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5v3.2M8 11.6v.2"/>',
  eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
  eyeoff:
    '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><path d="M2 2l12 12"/>',
  down: '<path d="M8 2v8M4.5 7L8 10.5 11.5 7M3 13.5h10"/>',
  dots: '<circle cx="3.5" cy="8" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/><circle cx="12.5" cy="8" r=".9" fill="currentColor"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  x: '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/>',
  refresh: '<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3"/>',
  folder: '<path d="M1.5 4h4.5l1.5 1.5h7v7.5h-13z"/>',
  info: '<circle cx="8" cy="8" r="6"/><path d="M8 7.2v4M8 4.9v.2"/>',
  grid: '<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
  cube: '<path d="M8 1.5l6 3v7l-6 3-6-3v-7zM2 4.5l6 3 6-3M8 7.5v7"/>',
  sliders:
    '<path d="M2 4.5h12M2 11.5h12"/><circle cx="5.5" cy="4.5" r="1.6"/><circle cx="10.5" cy="11.5" r="1.6"/>',
  hand: '<path d="M5 8V3.5a1 1 0 0 1 2 0V7M7 7V2.5a1 1 0 0 1 2 0V7M9 7V3.5a1 1 0 0 1 2 0V9M11 7.5a1 1 0 0 1 2 0V10c0 2.5-1.5 4-4 4H8c-2 0-3-1-4-2.5L2.5 9a1 1 0 0 1 1.7-1L5 9"/>',
  bolt: '<path d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z"/>',
  pen: '<path d="M2.5 13.5l.7-3L11 2.7a1.4 1.4 0 0 1 2 2L5.2 12.5z"/>',
  comment: '<path d="M2.5 3h11v8h-6l-3 2.5V11h-2z"/>',
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
  diff: '<path d="M5 2v8M3 4l2-2 2 2M11 14V6M9 12l2 2 2-2"/>',
  outline: '<path d="M2 4h12M4 8h10M6 12h8"/>',
  sidebar: '<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M6 3v10"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  caret: '<path d="M4 6l4 4 4-4"/>',
  filter: '<path d="M2 4h12M4 8h8M6 12h4"/>',
  play: '<path d="M5 3l8 5-8 5z"/>',
  code: '<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5"/>',
  quote: '<path d="M3 5h4v4H4.5c0 1.2.8 2 2.5 2M9 5h4v4h-2.5c0 1.2.8 2 2.5 2"/>',
  link: '<path d="M6.5 9.5a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.8.8M9.5 6.5a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.8-.8"/>',
  ul: '<path d="M6 4h8M6 8h8M6 12h8"/><circle cx="2.8" cy="4" r=".8" fill="currentColor"/><circle cx="2.8" cy="8" r=".8" fill="currentColor"/><circle cx="2.8" cy="12" r=".8" fill="currentColor"/>',
  task: '<rect x="2" y="3" width="4" height="4" rx="1"/><path d="M8 5h6M8 11h6"/><path d="M2.5 11l1 1 2-2"/>',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  ...rest
}: { name: IconName } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg
      className="ic"
      viewBox="0 0 16 16"
      aria-hidden="true"
      {...rest}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}
