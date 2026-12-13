import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OUTPUT, SOURCE, generate } from '../../scripts/tokens.mjs';

const source = () => JSON.parse(readFileSync(SOURCE, 'utf8'));

describe('design tokens', () => {
  it('styles/tokens.css is current (run `pnpm tokens`)', async () => {
    expect(readFileSync(OUTPUT, 'utf8')).toBe(await generate(source()));
  });

  it('a changed token changes the output', async () => {
    const changed = source();
    changed.radius.sm.$value.value = 7;
    expect(await generate(changed)).toContain('--radius-sm: 7px;');
  });

  it('puts dark in :root and light behind the system setting and the explicit choice', async () => {
    const css = await generate(source());
    const [root = '', system = '', chosen = ''] = css.split(
      /(?=@media \(prefers-color-scheme: light\)|:root\[data-theme='light'\])/,
    );
    expect(root).toContain('--text-primary: #f1eee9;');
    expect(system).toContain(':root:not([data-theme])');
    expect(system).toContain('--text-primary: #191610;');
    expect(chosen).toContain('--text-primary: #191610;');
  });

  // Dark and theme-independent tokens share `:root`, where the later one would win silently.
  it('rejects a theme-independent token that has the name of a themed one', async () => {
    const changed = source();
    changed.border.hairline = { $type: 'border', ...changed.border.dark.hairline };
    await expect(generate(changed)).rejects.toThrow('Duplicate name: --border-hairline');
  });

  it('rejects a theme that lacks a token of the other one', async () => {
    const changed = source();
    delete changed.color.light.text.primary;
    delete changed.color.mascot.light.ink;
    await expect(generate(changed)).rejects.toThrow('differ in their names');
  });
});
