import { describe, expect, it } from 'vitest';
import { claims } from '@/content/claims';
import { en } from '@/content/en';
import { pl } from '@/content/pl';

const FIELD = /\[[^\]]+\]/g;

describe('legal draft', () => {
  it('has the same sections in both languages, with the same number of publisher fields', () => {
    expect(pl.legal.sections.length).toBe(en.legal.sections.length);
    const count = (m: typeof en | typeof pl) =>
      m.legal.sections.map((s) => (s.text.match(FIELD) ?? []).length);
    expect(count(pl)).toEqual(count(en));
  });

  it('keeps bracketed publisher fields only while the claim is not shipped', () => {
    const claim = claims.find((c) => c.id === 'legal-placeholder');
    expect(claim).toBeDefined();
    const fields = [en, pl].flatMap((m) =>
      m.legal.sections.flatMap((s) => s.text.match(FIELD) ?? []),
    );
    if (claim?.status === 'shipped') expect(fields).toEqual([]);
    else expect(fields.length).toBeGreaterThan(0);
  });

  it('asserts no telemetry statement and names the MIT license', () => {
    for (const m of [en, pl]) {
      const text = m.legal.sections.map((s) => s.text).join(' ');
      expect(text).not.toMatch(/telemetr|telemetri/i);
      expect(text).toContain('MIT');
    }
  });
});
