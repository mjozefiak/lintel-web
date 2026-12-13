import { currentMotion, subscribeMotion } from '@/lib/motion';
import { buildRows, type Row } from './rows';

type Pointer = { x: number; y: number; lastMove: number };
type Ripple = { x: number; y: number; start: number };

export type Field = { destroy: () => void; ripple: (x?: number, y?: number) => void };

const ASSEMBLE_MS = 1300;
const RIPPLE_MS = 900;
const LENS_MS = 1100;

/**
 * Draws the scan-line field into `canvas`, sized to `hero`; animates only while something moves, and not
 * at all unless motion is on (`lib/motion.ts`).
 */
export function startField(canvas: HTMLCanvasElement, hero: HTMLElement, mark: HTMLElement): Field {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { destroy: () => {}, ripple: () => {} };
  let still = currentMotion() !== 'on';

  let rows: Row[] = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let color = '#6bbdab';
  let centerX = 0;
  let centerY = 0;
  let progress = still ? 1 : 0;
  let startedAt = 0;
  let pointer: Pointer = { x: -999, y: -999, lastMove: -Infinity };
  let ripple: Ripple | null = null;
  let frame = 0;
  let visible = true;

  function build() {
    const rect = hero.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || color;
    const markRect = mark.getBoundingClientRect();
    const narrow = width < 900;
    centerX = narrow ? width / 2 : width * 0.78;
    centerY = markRect.top - rect.top + markRect.height * (narrow ? 0.38 : 0.5);
    const diameter = Math.round(narrow ? Math.min(width * 0.78, 300) : Math.min(width * 0.44, 620));
    rows = buildRows({
      width,
      height,
      step: width < 640 ? 5 : 6,
      seed: 11,
      centerX,
      centerY,
      diameter,
      markAlpha: narrow ? 0.24 : 0.62,
    });
    hero.classList.add('fx');
    draw(performance.now());
  }

  function draw(now: number) {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    const lineHeight = dpr > 1 ? 1.5 : 1.2;
    const lens = Math.max(0, 1 - (now - pointer.lastMove) / LENS_MS);
    let radius = -1;
    if (ripple) {
      const q = (now - ripple.start) / RIPPLE_MS;
      if (q >= 1) ripple = null;
      else radius = q * Math.max(width, height) * 0.75;
    }
    rows.forEach((row, index) => {
      const delay = (index / rows.length) * 0.45;
      const local = Math.max(0, Math.min(1, (progress - delay) / 0.55));
      if (local <= 0) return;
      const eased = 1 - Math.pow(1 - local, 3);
      const dy = row.y - pointer.y;
      const rowLens = lens > 0 ? lens * Math.exp(-(dy * dy) / (2 * 110 * 110)) : 0;
      for (const span of row.spans) {
        const middle = (span.x0 + span.x1) / 2;
        let x = span.x0;
        let w = (span.x1 - span.x0) * eased;
        let alpha = span.alpha;
        let h = lineHeight;
        if (rowLens > 0.01) {
          const dx = middle - pointer.x;
          const g = rowLens * Math.exp(-(dx * dx) / (2 * 300 * 300));
          if (g > 0.02) {
            x += (dx < 0 ? -1 : 1) * g * 26;
            alpha += g * (span.kind === 1 ? 0.35 : 0.6);
            h = lineHeight * (1 + g * 1.3);
            w += g * 30;
          }
        }
        if (radius >= 0 && ripple) {
          const ex = middle - ripple.x;
          const ey = row.y - ripple.y;
          const wave = Math.exp(-Math.pow((Math.hypot(ex, ey) - radius) / 70, 2));
          if (wave > 0.02) {
            alpha += wave * 0.7;
            x += (ex < 0 ? -1 : 1) * wave * 10;
            h = lineHeight * (1 + wave * 1.1);
          }
        }
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillRect(x, row.y - (h - lineHeight) / 2, w, h);
      }
    });
    ctx.globalAlpha = 1;
  }

  function tick(now: number) {
    frame = 0;
    let more = false;
    if (progress < 1) {
      progress = Math.min(1, (now - startedAt) / ASSEMBLE_MS);
      more = true;
    }
    if (ripple || now - pointer.lastMove < LENS_MS) more = true;
    draw(now);
    if (more && visible) frame = requestAnimationFrame(tick);
  }

  function kick() {
    if (!still && !frame && visible) frame = requestAnimationFrame(tick);
  }

  function position(event: PointerEvent) {
    const rect = hero.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  const onMove = (event: PointerEvent) => {
    if (still || event.pointerType === 'touch') return;
    const p = position(event);
    pointer = { ...p, lastMove: performance.now() };
    kick();
  };
  const onDown = (event: PointerEvent) => {
    if (still) return;
    const p = position(event);
    pointer = { ...p, lastMove: performance.now() };
    ripple = { ...p, start: performance.now() };
    kick();
  };
  let resizeTimer = 0;
  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 160);
  };

  // Paused, or less motion asked for: stop the loop and leave the finished field on screen.
  function settle() {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = 1;
    ripple = null;
    pointer = { x: -999, y: -999, lastMove: -Infinity };
    draw(performance.now());
  }

  build();
  const unsubscribe = subscribeMotion(() => {
    still = currentMotion() !== 'on';
    if (still) settle();
  });
  if (!still) {
    startedAt = performance.now();
    kick();
  }
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('resize', onResize);

  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? true;
          if (visible) kick();
        })
      : null;
  observer?.observe(hero);

  return {
    ripple: (x = centerX, y = centerY) => {
      if (still) return;
      ripple = { x, y, start: performance.now() };
      kick();
    },
    destroy: () => {
      unsubscribe();
      if (frame) cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
    },
  };
}
