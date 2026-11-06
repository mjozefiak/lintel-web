import { describe, expect, it } from 'vitest';
import { insideMark } from '@/lib/field/mark';
import { buildRows, type FieldOptions } from '@/lib/field/rows';

const options: FieldOptions = {
  width: 1200,
  height: 600,
  step: 6,
  seed: 11,
  centerX: 900,
  centerY: 250,
  diameter: 400,
  markAlpha: 0.6,
};

describe('mark geometry', () => {
  const at = (radius: number, degrees: number) => {
    const rad = (degrees * Math.PI) / 180;
    return insideMark(128 + radius * Math.cos(rad), 128 + radius * Math.sin(rad));
  };

  it('contains the ring and the core', () => {
    expect(at(90, 45)).toBe(true);
    expect(at(90, 150)).toBe(true);
    expect(at(10, 0)).toBe(true);
  });

  it('is empty between the core and the ring and outside the ring', () => {
    expect(at(50, 45)).toBe(false);
    expect(at(120, 45)).toBe(false);
  });

  it('has the gap at the top left', () => {
    expect(at(90, 225)).toBe(false);
    expect(at(90, 200)).toBe(false);
    expect(at(90, 250)).toBe(false);
    expect(at(90, 190)).toBe(true);
    expect(at(90, 260)).toBe(true);
  });
});

describe('buildRows', () => {
  it('is deterministic for a seed', () => {
    expect(buildRows(options)).toEqual(buildRows(options));
  });

  it('differs for another seed', () => {
    expect(buildRows({ ...options, seed: 12 })).not.toEqual(buildRows(options));
  });

  it('makes one row per step', () => {
    expect(buildRows(options)).toHaveLength(Math.floor(options.height / options.step));
  });

  it('keeps base and terrain spans inside the hero', () => {
    for (const row of buildRows(options)) {
      for (const span of row.spans.filter((s) => s.kind !== 1)) {
        expect(span.x0).toBeGreaterThanOrEqual(0);
        expect(span.x1).toBeLessThanOrEqual(options.width + 0.001);
        expect(span.x1).toBeGreaterThan(span.x0);
      }
    }
  });

  it('puts mark spans only in rows the mark covers', () => {
    const top = options.centerY - options.diameter / 2;
    const bottom = options.centerY + options.diameter / 2;
    const rows = buildRows(options);
    const withMark = rows.filter((r) => r.spans.some((s) => s.kind === 1));
    expect(withMark.length).toBeGreaterThan(20);
    for (const row of withMark) {
      expect(row.y).toBeGreaterThanOrEqual(top);
      expect(row.y).toBeLessThanOrEqual(bottom);
    }
    const left = options.centerX - options.diameter / 2;
    for (const span of withMark.flatMap((r) => r.spans).filter((s) => s.kind === 1)) {
      expect(span.x0).toBeGreaterThanOrEqual(left);
      expect(span.x1).toBeLessThanOrEqual(left + options.diameter);
      expect(span.alpha).toBe(options.markAlpha);
    }
  });
});
