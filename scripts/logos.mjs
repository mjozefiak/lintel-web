// Port the v7 sprite without changing its paths. Run pnpm logos after editing the sources.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SOURCE = new URL('../docs/redesign/prototypes/v7/assets/logos/', import.meta.url);
export const OUTPUT = new URL('../components/ui/logo-sprite.generated.json', import.meta.url);
export const STYLES = new URL('../styles/logos.css', import.meta.url);
export const MARKS = new URL('../components/ui/marks/', import.meta.url);

// The largest colour marks. Inline, each one is in the page twice (markup and React data), and home, with
// both catalogue demos, would pass its HTML budget. They are files of this site instead, loaded near the
// viewport. A mark whose paints change with the theme cannot be here: an <img> does not see `light-dark`
// of the page.
export const FILE_MARKS = ['gemini', 'google-calendar', 'microsoft-outlook', 'microsoft-teams'];

// Marks of the prototype whose names left the catalogue (owner decision 2026-12-23).
const DROPPED = ['aws-bedrock', 'azure-openai', 'deepseek', 'opencode', 'perplexity'];

const PALETTE_START = '/* Generated SVG paint values. Run pnpm logos to update. */';
const PALETTE_END = '/* End generated SVG paint values. */';
const SVG_TAGS =
  /^(?:circle|defs|ellipse|feBlend|feFlood|feGaussianBlur|filter|g|linearGradient|mask|path|radialGradient|rect|stop)$/;
const PAINT = /\b(fill|stroke|stop-color)="(#[\da-f]{3,8}|white)"/gi;

function symbol(svg, id, crop) {
  const match = /^<svg\b([^>]*)>([\s\S]*)<\/svg>$/.exec(svg.trim());
  const viewBox = crop ?? /\bviewBox="([^"]+)"/.exec(match?.[1] ?? '')?.[1];
  if (!match || !viewBox) throw new Error(`${id}: missing SVG or viewBox`);
  if (/[\s/"'](?:style|on[\w:-]*)\s*=/i.test(svg)) {
    throw new Error(`${id}: inline style or event attribute`);
  }

  const inner = match[2].trim();
  // The checks below read double-quoted attributes only.
  if (/=\s*[^"\s]/.test(inner)) throw new Error(`${id}: attribute without double quotes`);
  const ids = new Set();
  for (const [, tag] of inner.matchAll(/<\/?([\w:-]+)/g)) {
    if (!SVG_TAGS.test(tag)) throw new Error(`${id}: unsupported <${tag}>`);
  }
  for (const [, name] of inner.matchAll(/\sid="([^"]+)"/g)) {
    if (!/^[\w.-]+$/.test(name) || ids.has(name))
      throw new Error(`${id}: invalid or duplicate id ${name}`);
    ids.add(name);
  }
  const local = (ref) => {
    if (!ref.startsWith('#') || !ids.has(ref.slice(1))) {
      throw new Error(`${id}: invalid SVG reference ${ref}`);
    }
    return `#${id}--${ref.slice(1)}`;
  };
  const namespaced = inner
    .replace(/(\sid=")([^"]+)"/g, (_, attr, name) => `${attr}${id}--${name}"`)
    .replace(/\burl\(([^)]*)\)/g, (_, ref) => `url(${local(ref)})`)
    .replace(/(\shref="|\sxlink:href=")([^"]+)"/g, (_, attr, ref) => `${attr}${local(ref)}"`);

  return `<symbol id="${id}" viewBox="${viewBox}">${namespaced}</symbol>`;
}

export function generate(source = SOURCE) {
  const read = (file) => readFileSync(new URL(file, source), 'utf8');
  const { logos } = JSON.parse(read('manifest.json'));
  const paints = new Map();
  const entries = {};
  const marks = {};

  for (const { slug, kind, files } of logos.toSorted((a, b) =>
    a.slug.localeCompare(b.slug, 'en'),
  )) {
    if (kind === 'text-only' || DROPPED.includes(slug)) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || Object.hasOwn(entries, slug)) {
      throw new Error(`Invalid or duplicate logo slug: ${slug}`);
    }

    // Same Zoom wordmark as v7, cropped to the letters without modifying its path.
    const mono =
      files.mono &&
      symbol(read(files.mono), `lg-${slug}`, slug === 'zoom' ? '0 8.85 24 6.3' : undefined);
    let brand = null;
    if (kind === 'multi-color') {
      const id = `lg-${slug}--brand`;
      const light = symbol(read(files.color ?? files.colorLight), id);
      const dark = files.colorDark ? symbol(read(files.colorDark), id) : light;
      if (light.replace(PAINT, '$1=""') !== dark.replace(PAINT, '$1=""')) {
        throw new Error(`${id}: themed variants differ in more than paint`);
      }
      if (FILE_MARKS.includes(slug)) {
        if (light !== dark) throw new Error(`${id}: a themed mark cannot be a file`);
        marks[slug] = `${read(files.color ?? files.colorLight).trim()}\n`;
        entries[slug] = { kind, mono, brand: null, file: true };
        continue;
      }
      const darkPaints = dark.matchAll(PAINT);
      brand = light.replace(PAINT, (_, attr, paint) => {
        const lightPaint = paint.toLowerCase();
        const darkPaint = darkPaints.next().value[2].toLowerCase();
        const value =
          lightPaint === darkPaint ? lightPaint : `light-dark(${lightPaint}, ${darkPaint})`;
        if (!paints.has(value)) paints.set(value, `--logo-paint-${paints.size + 1}`);
        return `${attr}="var(${paints.get(value)})"`;
      });
    }
    if (!mono && !brand) throw new Error(`No SVG for ${slug}`);
    entries[slug] = { kind, mono, brand };
  }

  const declarations = [...paints].map(([value, name]) => `  ${name}: ${value};`);
  // Forced colours take the dark side of light-dark() on a dark system, whatever `color-scheme` says, and
  // the chip of these marks stays white there. So a paint with two sides is set to its light one.
  const light = [...paints].flatMap(([value, name]) => {
    const side = /^light-dark\(([^,]+), /.exec(value);
    return side ? [`    ${name}: ${side[1]};`] : [];
  });
  const palette = [
    PALETTE_START,
    ':root {',
    ...declarations,
    '}',
    ...(light.length
      ? ['@media (forced-colors: active) {', '  .catalog-logo--multicolor {', ...light, '  }', '}']
      : []),
    PALETTE_END,
  ].join('\n');
  return { entries, marks, sprite: JSON.stringify(entries, null, 2) + '\n', palette };
}

export function withPalette(css, palette) {
  const start = css.indexOf(PALETTE_START);
  const end = css.indexOf(PALETTE_END);
  if (start < 0 || end < start) throw new Error('Missing generated logo palette markers');
  return css.slice(0, start) + palette + css.slice(end + PALETTE_END.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { entries, marks, sprite, palette } = generate();
  const css = withPalette(readFileSync(STYLES, 'utf8'), palette);
  writeFileSync(OUTPUT, sprite);
  mkdirSync(MARKS, { recursive: true });
  for (const [slug, svg] of Object.entries(marks))
    writeFileSync(new URL(`${slug}.svg`, MARKS), svg);
  writeFileSync(STYLES, css);
  console.log(`Generated ${Object.keys(entries).length} logos: ${Object.keys(entries).join(', ')}`);
}
