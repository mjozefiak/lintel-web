/**
 * The Lintel mark in its 256 x 256 design space (see the logo path in the brand prototype):
 * a ring (radius 66 to 112) with a 60 degree gap at the top left, and a core disc (radius 34).
 * Angles use screen coordinates (y points down), measured with atan2(dy, dx).
 */
export const MARK_SIZE = 256;
const CENTER = 128;
const OUTER = 112;
const INNER = 66;
const CORE = 34;
const GAP_FROM = 195;
const GAP_TO = 255;

export function insideMark(x: number, y: number): boolean {
  const dx = x - CENTER;
  const dy = y - CENTER;
  const radius = Math.hypot(dx, dy);
  if (radius <= CORE) return true;
  if (radius < INNER || radius > OUTER) return false;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI + (dy < 0 ? 360 : 0);
  return angle < GAP_FROM || angle > GAP_TO;
}
