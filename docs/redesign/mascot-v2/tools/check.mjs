// Static checks + byte budget. node docs/redesign/mascot-v2/tools/check.mjs  (writes media/sizes.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(ROOT, p));
const gz = (b) => gzipSync(b, { level: 9 }).length;
const C = [['hum', 'a-hum'], ['mochi', 'b-mochi'], ['notch', 'c-notch'], ['porter', 'd-porter']];
const FORBID_EL = /<(linearGradient|radialGradient|pattern|filter|mask|image|foreignObject|script|style|text|animate|animateTransform|animateMotion|set|clipPath)\b/;
const FORBID_ATTR = /\s(style|id|href|xlink:href|role)=/;
const HEX = /#[0-9a-f]{3,8}\b/gi;
const PALETTE = new Set(['#161310','#f6f3ed','#f1eee9','#191610','#6bbdab','#267c6c','#036152','#fff','#ffffff','#1c1915','#f6f4f0','#141210','#e7e4de','#26221e','#a39b8f','#6b645a','#32d74b','#1e8e3e','#ff9f0a','#b25e00','#ff6961','#d70015']);
let fail = 0;
const out = { core: { js: gz(rd('core.js')), css: gz(rd('core.css')) }, concepts: {} };
for (const f of ['core.css', 'tokens.css', ...C.map(([k, d]) => `${d}/${k}.css`)]) {
  for (const h of String(rd(f)).match(HEX) || []) if (!PALETTE.has(h.toLowerCase())) { console.log('NOT IN PALETTE', f, h); fail++; }
  const props = String(rd(f)).match(/(?<![-\w])(top|left|right|bottom|width|height|margin|padding|box-shadow|filter)\s*:/g);
  if (props && f !== 'tokens.css') { console.log('layout/paint property animated or set in mascot CSS?', f, props); }
  const kf = String(rd(f)).match(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g) || [];
  for (const k of kf) { const bad = k.replace(/@keyframes\s+[\w-]+\s*\{/, '').match(/(?<![-\w])(?!transform|opacity)[a-z-]+\s*:/g); if (bad) { console.log('keyframe animates non-compositor property', f, bad); fail++; } }
}
for (const [k, d] of C) {
  const svg = String(rd(`${d}/${k}.svg`)), js = rd(`${d}/${k}.js`), css = rd(`${d}/${k}.css`);
  const shapes = (svg.match(/<(path|circle|ellipse|rect|use|polygon|polyline|line)\b/g) || []).length;
  const unclassed = (svg.match(/<(path|circle|ellipse|rect)\b(?![^>]*class=)[^>]*>/g) || []).length;
  if (FORBID_EL.test(svg)) { console.log(k, 'forbidden element', svg.match(FORBID_EL)[0]); fail++; }
  if (FORBID_ATTR.test(svg)) { console.log(k, 'forbidden attribute', svg.match(FORBID_ATTR)[0]); fail++; }
  if (!/aria-hidden="true" focusable="false"/.test(svg)) { console.log(k, 'missing aria-hidden/focusable'); fail++; }
  if (!/viewBox="0 0 128 128" width="128" height="128"/.test(svg)) { console.log(k, 'missing viewBox/size'); fail++; }
  if (unclassed) { console.log(k, unclassed, 'shapes without a colour class'); fail++; }
  for (const h of svg.match(HEX) || []) { console.log(k, 'hard-coded colour in SVG', h); fail++; }
  // module JS without the inlined markup (the markup is counted once, as SVG)
  const jsOnly = Buffer.from(String(js).replace(/`<svg[\s\S]*?<\/svg>`/, '``'));
  const all = Buffer.concat([rd('core.js'), rd('core.css'), js, css]); // everything a page ships for this concept
  const row = { shapes, svgRaw: Buffer.byteLength(svg), svg: gz(Buffer.from(svg)), css: gz(css), cssRaw: css.length, js: gz(jsOnly), totalSum: 0, totalBundled: gz(all), totalBundledRaw: all.length };
  row.totalSum = row.svg + row.css + row.js + out.core.js + out.core.css;
  out.concepts[k] = row;
}
console.table(Object.fromEntries(Object.entries(out.concepts).map(([k, r]) => [k, { shapes: r.shapes, 'svg gz': r.svg, 'css gz': r.css, 'js gz (no markup)': r.js, 'core js+css gz': out.core.js + out.core.css, 'sum of gz files': r.totalSum, 'one gz bundle': r.totalBundled }])));
writeFileSync(join(ROOT, 'media/sizes.json'), JSON.stringify(out, null, 2) + '\n');
console.log(fail ? `FAIL (${fail})` : 'all checks pass');
process.exit(fail ? 1 : 0);
