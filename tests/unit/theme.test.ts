import { describe, expect, it } from 'vitest';
import { THEME_BOOTSTRAP, THEME_KEY, themes } from '@/lib/theme';

function run(search: string, stored: string | null): string | undefined {
  const root = { dataset: {} as Record<string, string> };
  const storage = { getItem: (key: string) => (key === THEME_KEY ? stored : null) };
  new Function('location', 'localStorage', 'document', THEME_BOOTSTRAP)({ search }, storage, {
    documentElement: root,
  });
  return root.dataset.theme;
}

describe('theme bootstrap (the only authored inline script)', () => {
  it('reads the key and the values that visitors of the old site already have stored', () => {
    // Written out on purpose: renaming either one would silently drop a choice made before.
    expect(THEME_KEY).toBe('lintel-theme');
    expect(themes).toEqual(['dark', 'light']);
  });

  it('keeps the default when nothing is requested or stored', () => {
    expect(run('', null)).toBeUndefined();
  });

  it('uses the stored theme', () => {
    expect(run('', 'light')).toBe('light');
    expect(run('', 'dark')).toBe('dark');
  });

  it('lets ?theme override the stored theme', () => {
    expect(run('?theme=dark', 'light')).toBe('dark');
    expect(run('?theme=light', 'dark')).toBe('light');
  });

  it('ignores an invalid ?theme and keeps the stored theme', () => {
    expect(run('?theme=bogus', 'light')).toBe('light');
    expect(run('?theme=', 'light')).toBe('light');
  });

  it('ignores an invalid stored value', () => {
    expect(run('', 'neon')).toBeUndefined();
  });

  it('never throws when storage is blocked', () => {
    const root = { dataset: {} as Record<string, string> };
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() =>
      new Function('location', 'localStorage', 'document', THEME_BOOTSTRAP)(
        { search: '?theme=light' },
        blocked,
        { documentElement: root },
      ),
    ).not.toThrow();
  });
});
