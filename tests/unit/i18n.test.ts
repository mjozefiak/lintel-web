import { describe, expect, it } from 'vitest';
import { getMessages, locales, otherLocale } from '@/lib/i18n';

describe('i18n helpers', () => {
  it('knows exactly en and pl', () => {
    expect([...locales]).toEqual(['en', 'pl']);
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
