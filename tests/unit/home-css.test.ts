import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate, OUTPUT, SHEETS } from '../../scripts/home-css.mjs';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('the one sheet of the home page', () => {
  it('styles/home.bundle.css is current (run `pnpm home-css`)', async () => {
    expect(readFileSync(OUTPUT, 'utf8')).toBe(await generate());
  });

  // A sheet that the home page also took on its own would arrive twice.
  it('is the only way the home page takes these sheets', () => {
    const sources = ['templates/home.tsx'].concat(
      ['dictation', 'hero', 'integrations', 'launcher', 'models', 'notes', 'pill'].map(
        (demo) => `components/demos/${demo}/index.tsx`,
      ),
    );
    for (const path of sources)
      for (const name of SHEETS) expect(read(path), path).not.toContain(`/${name}.css'`);
  });
});
