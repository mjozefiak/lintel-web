// Writes assets/**/*.svg from geometry.mjs. Usage: node docs/brand/hum/tools/build.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from './geometry.mjs';

const OUT = fileURLToPath(new URL('../assets/', import.meta.url));
const files = {};
for (const th of ['dark', 'light']) {
  for (const p of Object.keys(G.POSES)) files[`poses/hum-${p}-${th}.svg`] = G.pose(p, th);
  for (const p of Object.keys(G.SMALL)) files[`small/hum-32-${p}-${th}.svg`] = G.small(p, th);
  for (const p of Object.keys(G.MICRO)) files[`small/hum-16-${p}-${th}.svg`] = G.micro(p, th);
  for (const l of Object.keys(G.LOCKUPS))
    files[`lockups/hum-lockup-${l}-${th}.svg`] = G.LOCKUPS[l](G.THEMES[th]);
}
files['mono/hum-mono-ink.svg'] = G.mono(G.THEMES.light.ink);
files['mono/hum-mono-cream.svg'] = G.mono(G.CREAM);
for (const k of ['b', 'c', 'd']) {
  files[`icons/icon-${k}.svg`] = G.ICONS[k].large();
  files[`icons/icon-${k}-square.svg`] = G.ICONS[k].large('square');
  files[`icons/icon-${k}-small.svg`] = G.ICONS[k].small();
}
for (const th of ['dark', 'light']) files[`scenes/hum-band-${th}.svg`] = G.band(th);
for (const s of Object.keys(G.STICKERS)) files[`stickers/hum-sticker-${s}.svg`] = G.STICKERS[s]();
for (const [f, body] of Object.entries(files)) {
  await mkdir(dirname(join(OUT, f)), { recursive: true });
  await writeFile(join(OUT, f), body);
}
console.log(`${Object.keys(files).length} SVG files written`);
