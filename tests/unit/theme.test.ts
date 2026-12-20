import { afterEach, describe, expect, it, vi } from 'vitest';
import { bootScript } from '@/lib/boot';
import type { Design } from '@/lib/design';
import { currentMotion, MOTION_KEY, subscribeMotion } from '@/lib/motion';
import { THEME_COLORS, THEME_KEY, themes } from '@/lib/theme';

type Options = {
  search?: string;
  stored?: Record<string, string>;
  reduced?: boolean;
  blocked?: boolean;
  noMatchMedia?: boolean;
  look?: Design;
};

/** Runs the head script against a fake page and returns the attributes it set on <html>. */
function run({
  search = '',
  stored = {},
  reduced = false,
  blocked = false,
  noMatchMedia = false,
  look = 'v7',
}: Options) {
  const dataset: Record<string, string> = {};
  const tags = [{ content: THEME_COLORS.dark }, { content: THEME_COLORS.light }];
  const storage = {
    getItem(key: string) {
      if (blocked) throw new Error('blocked');
      return stored[key] ?? null;
    },
  };
  new Function('location', 'localStorage', 'document', 'matchMedia', bootScript(look))(
    { search },
    storage,
    { documentElement: { dataset }, querySelectorAll: () => tags },
    noMatchMedia
      ? undefined
      : (query: string) => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)' }),
  );
  return { dataset, tags: tags.map((tag) => tag.content) };
}
const theme = (search: string, stored: string | null, blocked = false) =>
  run({ search, stored: stored === null ? {} : { [THEME_KEY]: stored }, blocked }).dataset.theme;

describe('head script: theme', () => {
  it('reads the key and the values that visitors of the old site already have stored', () => {
    // Written out on purpose: renaming either one would silently drop a choice made before.
    expect(THEME_KEY).toBe('lintel-theme');
    expect(themes).toEqual(['dark', 'light']);
  });

  it('follows the system (no attribute) when nothing is requested or stored', () => {
    expect(theme('', null)).toBeUndefined();
  });

  it('uses the stored theme', () => {
    expect(theme('', 'light')).toBe('light');
    expect(theme('', 'dark')).toBe('dark');
  });

  it('lets ?theme override the stored theme', () => {
    expect(theme('?theme=dark', 'light')).toBe('dark');
    expect(theme('?theme=light', 'dark')).toBe('light');
  });

  it('ignores an invalid ?theme and keeps the stored theme', () => {
    expect(theme('?theme=bogus', 'light')).toBe('light');
    expect(theme('?theme=', 'light')).toBe('light');
  });

  it('ignores an invalid stored value', () => {
    expect(theme('', 'neon')).toBeUndefined();
  });

  it('follows the system when storage is blocked, and still obeys ?theme', () => {
    expect(theme('', 'light', true)).toBeUndefined();
    expect(theme('?theme=light', null, true)).toBe('light');
  });
});

describe('head script: theme-color', () => {
  const both = (theme: 'dark' | 'light') => [THEME_COLORS[theme], THEME_COLORS[theme]];

  it('gives both tags the colour of a stored or requested theme', () => {
    expect(run({ stored: { [THEME_KEY]: 'light' } }).tags).toEqual(both('light'));
    expect(run({ search: '?theme=dark', stored: { [THEME_KEY]: 'light' } }).tags).toEqual(
      both('dark'),
    );
  });

  it('leaves the tag of the legacy look alone, as production does', () => {
    const { dataset, tags } = run({ look: 'legacy', stored: { [THEME_KEY]: 'light' } });
    expect(dataset.theme).toBe('light');
    expect(tags).toEqual([THEME_COLORS.dark, THEME_COLORS.light]);
  });

  it('leaves each tag its own colour when nothing is chosen', () => {
    expect(run({}).tags).toEqual([THEME_COLORS.dark, THEME_COLORS.light]);
  });
});

describe('head script: motion', () => {
  const paused = { [MOTION_KEY]: 'paused' };

  it('is on by default, with the calm sound band', () => {
    expect(run({}).dataset).toEqual({ motion: 'on', sb: 'calm' });
    expect(run({ stored: { [MOTION_KEY]: 'neon' } }).dataset.motion).toBe('on');
  });

  it('keeps a stored pause', () => {
    expect(MOTION_KEY).toBe('lintel-motion');
    expect(run({ stored: paused }).dataset).toEqual({ motion: 'paused' });
  });

  it('is off when the system asks for less motion, whatever is stored', () => {
    expect(run({ reduced: true }).dataset).toEqual({ motion: 'off' });
    expect(run({ reduced: true, stored: paused }).dataset).toEqual({ motion: 'off' });
  });

  it('is on when storage is blocked', () => {
    expect(run({ blocked: true }).dataset.motion).toBe('on');
  });
});

describe('without matchMedia', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('the head script does not throw, applies the theme and leaves motion to the CSS default', () => {
    expect(run({ noMatchMedia: true, stored: { [THEME_KEY]: 'light' } }).dataset).toEqual({
      theme: 'light',
    });
  });

  it('the motion store can be subscribed to and says nothing moves', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', { documentElement: { dataset: {} } });
    const unsubscribe = subscribeMotion(() => {});
    expect(currentMotion()).toBe('off');
    unsubscribe();
  });
});
