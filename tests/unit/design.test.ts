import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { designOf } from '@/lib/design';
import { legacyViewport, siteViewport, viewportFor } from '@/lib/seo';

describe('designOf (lib/design.ts)', () => {
  it('turns v7 on for exactly "v7"', () => {
    expect(designOf('v7')).toBe('v7');
  });

  it("is legacy for everything else, so a build that forgets the flag keeps today's look", () => {
    for (const value of [undefined, '', 'V7', 'v7 ', ' v7', 'v8', 'legacy', '1', 'true'])
      expect(designOf(value), String(value)).toBe('legacy');
  });
});

describe('the viewport of each look', () => {
  it('is dark only for legacy and both schemes for v7', () => {
    expect(viewportFor('legacy')).toBe(legacyViewport);
    expect(viewportFor('v7')).toBe(siteViewport);
    expect(legacyViewport.colorScheme).toBe('dark');
    expect(siteViewport.colorScheme).toBe('dark light');
    // The theme-color tags are not in the viewport, in either look (components/shell/ThemeColorTags.tsx).
    expect(legacyViewport).not.toHaveProperty('themeColor');
    expect(siteViewport).not.toHaveProperty('themeColor');
  });
});

/** The modules read the flag when they load, so each look gets fresh ones. */
async function withDesign(value: string | undefined) {
  vi.resetModules();
  if (value === undefined) vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', '');
  else vi.stubEnv('NEXT_PUBLIC_SITE_DESIGN', value);
  const [{ ThemeColorTags }, { localeLayout }, { Nav }, { en }] = await Promise.all([
    import('@/components/shell/ThemeColorTags'),
    import('@/app/locale-layout'),
    import('@/components/Nav'),
    import('@/content/en'),
  ]);
  return { ThemeColorTags, localeLayout, Nav, en };
}

describe('what each look renders', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('legacy: one dark theme-color tag, a dark <html>, the old two-state button', async () => {
    const { ThemeColorTags, localeLayout, Nav, en } = await withDesign(undefined);
    const tags = renderToStaticMarkup(h(ThemeColorTags));
    expect(tags.match(/<meta /g)).toHaveLength(1);
    expect(tags).toContain('name="theme-color"');
    expect(tags).toContain('content="#161310"');
    expect(tags).not.toContain('media=');

    const page = renderToStaticMarkup(h(localeLayout('en'), null, 'x'));
    expect(page).toMatch(/^<html lang="en" data-theme="dark">/);

    const nav = renderToStaticMarkup(h(Nav, { locale: 'en', messages: en, repoUrl: '/repo' }));
    expect(nav).toContain('aria-label="Toggle theme"');
    expect(nav).not.toContain('Change theme');
  });

  it('v7: two theme-color tags, an <html> that follows the system, the three-state control', async () => {
    const { ThemeColorTags, localeLayout, Nav, en } = await withDesign('v7');
    const tags = renderToStaticMarkup(h(ThemeColorTags));
    expect(tags.match(/<meta /g)).toHaveLength(2);
    expect(tags).toContain('media="(prefers-color-scheme: dark)"');
    expect(tags).toContain('media="(prefers-color-scheme: light)"');

    const page = renderToStaticMarkup(h(localeLayout('en'), null, 'x'));
    expect(page).toMatch(/^<html lang="en">/);
    expect(page).not.toContain('data-theme');

    const nav = renderToStaticMarkup(h(Nav, { locale: 'en', messages: en, repoUrl: '/repo' }));
    expect(nav).toContain('Theme: system. Change theme');
    expect(nav).not.toContain('Toggle theme');
  });

  it('treats any value but v7 as legacy', async () => {
    const { localeLayout } = await withDesign('V7');
    expect(renderToStaticMarkup(h(localeLayout('pl'), null, 'x'))).toMatch(
      /^<html lang="pl" data-theme="dark">/,
    );
  });
});
