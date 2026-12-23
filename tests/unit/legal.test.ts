import { describe, expect, it } from 'vitest';
import { en } from '@/content/en';
import { pl } from '@/content/pl';

const FIELD = /\[[^\]]+\]/g;

describe('legal text', () => {
  it('has the same sections in both languages', () => {
    expect(pl.legal.sections.length).toBe(en.legal.sections.length);
  });

  it('leaves no field to be completed, whatever the status of the claim', () => {
    // The page is public before the owner accepts the text, so an empty field would be public too.
    for (const m of [en, pl]) {
      const text = [m.legal.intro, ...m.legal.sections.map((s) => s.text)].join(' ');
      expect(text.match(FIELD)).toBeNull();
      expect(text).not.toMatch(/to be completed|do uzupełnienia|draft|wersja robocza/i);
    }
  });

  it('asserts no telemetry statement and names the MIT license', () => {
    for (const m of [en, pl]) {
      const text = m.legal.sections.map((s) => s.text).join(' ');
      expect(text).not.toMatch(/telemetr|telemetri/i);
      expect(text).toContain('MIT');
    }
  });
});
