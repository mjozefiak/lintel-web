import { createRng } from './rng';
import { insideMark, MARK_SIZE } from './mark';

/** kind 0 = terrain (bottom skyline), 1 = the mark, 2 = faint base lines across the hero */
export type SpanKind = 0 | 1 | 2;
export type Span = { x0: number; x1: number; alpha: number; kind: SpanKind };
export type Row = { y: number; spans: Span[] };

export type FieldOptions = {
  width: number;
  height: number;
  step: number;
  seed: number;
  /** centre and diameter of the mark in hero coordinates */
  centerX: number;
  centerY: number;
  diameter: number;
  markAlpha: number;
};

const BLOCK = 44;

function terrainHeights(blocks: number, rng: () => number): number[] {
  const heights: number[] = [];
  let value = 0.3;
  for (let b = 0; b < blocks; b++) {
    value += (rng() - 0.5) * 0.22;
    value = Math.max(0.05, Math.min(0.62, value));
    heights.push(value * (0.5 + (0.5 * b) / blocks) * 0.55 + 0.04);
  }
  return heights;
}

function markSpans(row: number, o: FieldOptions): Span[] {
  const top = o.centerY - o.diameter / 2;
  const ry = Math.floor(row - top);
  if (ry < 0 || ry >= o.diameter) return [];
  const left = o.centerX - o.diameter / 2;
  const spans: Span[] = [];
  let run = -1;
  for (let px = 0; px <= o.diameter; px++) {
    const on =
      px < o.diameter &&
      insideMark(((px + 0.5) / o.diameter) * MARK_SIZE, ((ry + 0.5) / o.diameter) * MARK_SIZE);
    if (on && run < 0) run = px;
    if (!on && run >= 0) {
      spans.push({ x0: left + run, x1: left + px, alpha: o.markAlpha, kind: 1 });
      run = -1;
    }
  }
  return spans;
}

export function buildRows(o: FieldOptions): Row[] {
  const rng = createRng(o.seed);
  const count = Math.floor(o.height / o.step);
  const blocks = Math.ceil(o.width / BLOCK);
  const heights = terrainHeights(blocks, rng);
  const rows: Row[] = [];
  for (let i = 0; i < count; i++) {
    const y = i * o.step + o.step / 2;
    const fromBottom = (o.height - y) / o.height;
    const spans: Span[] = [];
    for (let x = 0; x < o.width;) {
      const length = 80 + rng() * 340;
      const gap = 10 + rng() * 150;
      if (rng() < 0.6) {
        spans.push({
          x0: x,
          x1: Math.min(o.width, x + length),
          alpha: 0.045 + 0.05 * rng(),
          kind: 2,
        });
      }
      x += length + gap;
    }
    for (let k = 0; k < blocks; k++) {
      if ((heights[k] ?? 0) < fromBottom) continue;
      const start = k * BLOCK;
      let end = Math.min(o.width, start + BLOCK);
      while (k + 1 < blocks && (heights[k + 1] ?? 0) >= fromBottom) {
        k++;
        end = Math.min(o.width, (k + 1) * BLOCK);
      }
      for (let a = start; a < end;) {
        const length = 30 + rng() * 160;
        const gap = rng() < 0.5 ? 2 + rng() * 10 : 0;
        spans.push({ x0: a, x1: Math.min(end, a + length), alpha: 0.14 + 0.16 * rng(), kind: 0 });
        a += length + gap;
      }
    }
    spans.push(...markSpans(y, o));
    rows.push({ y, spans });
  }
  return rows;
}
