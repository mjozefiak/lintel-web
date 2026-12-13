// Writes styles/tokens.css from docs/redesign/tokens.dtcg.json. Run `pnpm tokens` after a change.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { format, resolveConfig } from 'prettier';

export const SOURCE = fileURLToPath(new URL('../docs/redesign/tokens.dtcg.json', import.meta.url));
export const OUTPUT = fileURLToPath(new URL('../styles/tokens.css', import.meta.url));

const kebab = (text) => text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const round = (value) => Math.round(value * 1000) / 1000;

function collect(node, path, type, out) {
  const own = node.$type ?? type;
  if ('$value' in node) {
    out.set(path.join('.'), { path, type: own, value: node.$value, ext: node.$extensions });
    return out;
  }
  for (const [key, child] of Object.entries(node)) {
    if (!key.startsWith('$')) collect(child, [...path, key], own, out);
  }
  return out;
}

/** Replaces `{a.b.c}` references with the value of that token, at any depth. */
function resolve(value, tokens) {
  if (typeof value === 'string') {
    const target = value.match(/^\{(.+)\}$/)?.[1];
    if (!target) return value;
    const token = tokens.get(target);
    if (!token) throw new Error(`Unknown token reference: ${value}`);
    return resolve(token.value, tokens);
  }
  if (Array.isArray(value)) return value.map((item) => resolve(item, tokens));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, tokens)]));
  }
  return value;
}

function colour({ hex, alpha = 1 }) {
  if (alpha === 1) return hex.toLowerCase();
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${channels.join(', ')}, ${alpha})`;
}

const dimension = ({ value, unit }) => `${value}${unit}`;
const family = (names) => names.map((n) => (n.includes(' ') ? `'${n}'` : n)).join(', ');

/** A linear size between two viewport widths, clamped at both ends. */
function fluid(max, { min, minViewport, maxViewport }) {
  const px = ({ value, unit }) => (unit === 'rem' ? value * 16 : value);
  const slope = (px(max) - px(min)) / (px(maxViewport) - px(minViewport));
  const base = (px(min) - slope * px(minViewport)) / 16;
  return `clamp(${dimension(min)}, ${round(base)}rem + ${round(slope * 100)}vw, ${dimension(max)})`;
}

/** The CSS declarations of one token, as [name suffix, value] pairs. */
function declarations({ type, value, ext }) {
  switch (type) {
    case 'color':
      return [['', colour(value)]];
    case 'dimension':
    case 'duration':
      return [['', dimension(value)]];
    case 'number':
    case 'fontWeight':
      return [['', String(value)]];
    case 'fontFamily':
      return [['', family(value)]];
    case 'cubicBezier':
      return [['', `cubic-bezier(${value.join(', ')})`]];
    case 'border':
      return [['', `${dimension(value.width)} ${value.style} ${colour(value.color)}`]];
    case 'shadow': {
      const lengths = [value.offsetX, value.offsetY, value.blur, value.spread].map(dimension);
      return [['', `${lengths.join(' ')} ${colour(value.color)}`]];
    }
    case 'typography': {
      const range = ext?.['com.lintelapp.fluid'];
      const spacing = ext?.['com.lintelapp.css']?.letterSpacing ?? dimension(value.letterSpacing);
      return [
        ['-font-family', family(value.fontFamily)],
        ['-font-size', range ? fluid(value.fontSize, range) : dimension(value.fontSize)],
        ['-font-weight', String(value.fontWeight)],
        ['-letter-spacing', spacing],
        ['-line-height', String(value.lineHeight)],
      ];
    }
    default:
      throw new Error(`Unsupported token type: ${type}`);
  }
}

/**
 * The name follows the token path. A theme marker (a `dark` or `light` segment, or a `-dark` or
 * `-light` ending) picks the block instead of being part of the name, and the `color` group prefix
 * is dropped: `color.dark.text.primary` is `--text-primary` in the dark block.
 */
function place(path) {
  let theme = 'base';
  const parts = [];
  for (const [index, segment] of path.entries()) {
    const marker = segment.match(/^(?:(.+)-)?(dark|light)$/);
    if (marker) theme = marker[2];
    const rest = marker ? marker[1] : segment;
    if (rest && !(index === 0 && rest === 'color')) parts.push(kebab(rest));
  }
  return { theme, name: `--${parts.join('-')}` };
}

/** The whole stylesheet for a parsed token file. The palette is only reachable through aliases. */
export async function generate(source) {
  const tokens = collect(source, [], undefined, new Map());
  const blocks = { base: new Map(), dark: new Map(), light: new Map() };
  for (const token of tokens.values()) {
    if (token.path[0] === 'color' && token.path[1] === 'palette') continue;
    const { theme, name } = place(token.path);
    const resolved = { ...token, value: resolve(token.value, tokens) };
    for (const [suffix, value] of declarations(resolved)) {
      if (blocks[theme].has(name + suffix)) throw new Error(`Duplicate name: ${name + suffix}`);
      blocks[theme].set(name + suffix, value);
    }
  }

  const { base, dark, light } = blocks;
  const names = (block) => [...block.keys()].sort().join();
  if (names(dark) !== names(light)) throw new Error('Dark and light tokens differ in their names');
  // Dark and base share `:root`. The light blocks hold no base token, and have the names of dark.
  const clash = [...base.keys()].find((name) => dark.has(name));
  if (clash) throw new Error(`Duplicate name: ${clash}`);

  const lines = (block) => [...block].map(([name, value]) => `${name}: ${value};`).join('\n');
  const css = `/* Generated by scripts/tokens.mjs from docs/redesign/tokens.dtcg.json. Do not edit. */
:root {
${lines(dark)}
${lines(base)}
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme]) {
${lines(light)}
  }
}

:root[data-theme='light'] {
${lines(light)}
}
`;
  return format(css, { ...(await resolveConfig(OUTPUT)), parser: 'css' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const css = await generate(JSON.parse(await readFile(SOURCE, 'utf8')));
  await mkdir(new URL('../styles/', import.meta.url), { recursive: true });
  await writeFile(OUTPUT, css);
}
