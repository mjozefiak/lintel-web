/** A rectangle on screen: what `getBoundingClientRect()` gives, and what the pure code below needs. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** The room of a focus ring around an element, in px. */
export const RING = 4;

/**
 * Whether `focused`, with the room of its focus ring, and `other` share any area. The one rule for "covers the
 * focused element": the back-to-top button (`components/shell/Corner.tsx`) and Hum's journey
 * (`components/hum/journey.ts`, requirement R18) both use it, so they judge alike.
 */
export const overlaps = (focused: Box, other: Box, room = RING): boolean =>
  focused.left - room < other.right &&
  focused.right + room > other.left &&
  focused.top - room < other.bottom &&
  focused.bottom + room > other.top;
