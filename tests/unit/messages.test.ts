import { describe, expect, it } from 'vitest';
import { en } from '@/content/en';
import { pl } from '@/content/pl';

function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (typeof value === 'string') return { [prefix]: value };
  const out: Record<string, string> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    Object.assign(out, flatten(child, prefix ? `${prefix}.${key}` : key));
  }
  return out;
}

describe('locale parity', () => {
  const english = flatten(en);
  const polish = flatten(pl);

  it('has the same keys in both locales', () => {
    expect(Object.keys(polish).sort()).toEqual(Object.keys(english).sort());
  });

  it('has no empty strings', () => {
    for (const [key, value] of [...Object.entries(english), ...Object.entries(polish)]) {
      expect(value.trim(), key).not.toBe('');
    }
  });

  it('keeps the privacy claim honest (decision D4)', () => {
    const all = [...Object.values(english), ...Object.values(polish)].join(' ').toLowerCase();
    expect(all).not.toContain('nothing is ever uploaded');
    expect(all).not.toContain('nic nigdy nie jest wysyłane');
  });
});
