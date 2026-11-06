import { describe, expect, it } from 'vitest';
import { getMessages, isLocale, locales, otherLocale } from '@/lib/i18n';

describe('i18n helpers', () => {
  it('knows exactly en and pl', () => {
    expect([...locales]).toEqual(['en', 'pl']);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('pl')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale('')).toBe(false);
  });

  it('switches to the other locale', () => {
    expect(otherLocale('en')).toBe('pl');
    expect(otherLocale('pl')).toBe('en');
  });

  it('returns catalogs whose language switch points at the other locale', () => {
    expect(getMessages('en').nav.switchTo).toBe('PL');
    expect(getMessages('pl').nav.switchTo).toBe('EN');
  });
});
