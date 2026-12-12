// Builds one self-contained index.html from src/ (no network, no external files at runtime).
//  - CSS: src/style.css + mascot-v2 core/Hum CSS + band CSS (src/bands/), plus logo brand classes
//    generated from assets/logos/brand-colors.json.
//  - JS: the ES modules (mascot-v2 core.js, a-hum/hum.js, src/bands/shared.js, band1..5.js) are
//    inlined as one classic script by a tiny module wrapper below (each module becomes a function
//    scope; `import {a as b}` becomes a destructure of the dependency's exports). Then src/app.js.
//  - HTML: src/body.html with the prerendered band (<!--BAND2S-->, band2s markup('en') run in Node),
//    the header and footer sitemap (<!--HEADER-->, <!--FOOTER-->, src/nav.mjs from src/sitemap.mjs),
//    Hum's SVG in the mascot slot (<!--HUM-->) and the logo sprite (<!--LOGOS-->).
import fs from 'fs'; import path from 'path'; import url from 'url';
const dir = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const R = (...p) => path.join(dir, ...p);
const read = (f) => fs.readFileSync(f, 'utf8');

/* ---------------- modules -> one classic script ---------------- */
const MODS = [
  ['core', R('../../mascot-v2/core.js')],
  ['hum', R('../../mascot-v2/a-hum/hum.js')],
  ['shared', R('src/bands/shared.js')],
  ['band2s', R('src/bands/band2s.js')], // Phase 3f: the one band (band 2 + sound path); bands 1-5 stay in bands.html
];
const keyOf = (spec) => { const b = path.basename(spec, '.js'); return MODS.find(([k]) => k === b) ? b : null; };
function wrapModule(key, src) {
  const names = [];
  src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, list, spec) => {
    const dep = keyOf(spec); if (!dep) throw new Error(`${key}: unknown import ${spec}`);
    return `const {${list.replace(/\s+as\s+/g, ': ')}} = __M.${dep};`;
  });
  if (/^\s*import\s/m.test(src)) throw new Error(`${key}: unsupported import form`);
  src = src.replace(/^export\s+(async\s+function|function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
  if (/^\s*export\s/m.test(src)) throw new Error(`${key}: unsupported export form`);
  return `__M.${key} = (() => { "use strict";\n${src}\nreturn { ${names.join(', ')} };\n})();\n`;
}
const modules = `/* inlined ES modules: mascot-v2 (core, a-hum) and the sound bands (src/bands) */\nconst LintelMods = (() => { const __M = {};\n${MODS.map(([k, f]) => wrapModule(k, read(f))).join('')}return __M; })();\n`;

/* ---------------- prerender: bands and Hum (the modules are Node-safe) ---------------- */
const band2s = await import(url.pathToFileURL(R('src/bands/band2s.js')).href);
const nav = await import(url.pathToFileURL(R('src/nav.mjs')).href);
const hum = await import(url.pathToFileURL(R('../../mascot-v2/a-hum/hum.js')).href);
const humSlot = hum.markup.replace('data-state="idle"', 'data-state="done"').replace('width="128" height="128"', 'width="92" height="92"');

/* ---------------- logos: sprite + brand classes ---------------- */
const LOGOS = R('assets/logos');
const brand = JSON.parse(read(path.join(LOGOS, 'brand-colors.json')));
const slugs = fs.readdirSync(LOGOS).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort();
// Zoom's mark is a wordmark: crop its symbol to the letters so it reads at tile size (same path, unaltered).
const VIEWBOX = { zoom: '0 8.85 24 6.3' };
// Multi-colour official marks (assets/logos/color/): inlined as symbols with their ids namespaced (Outlook and Teams use short ids).
const MULTI = ['gmail', 'google-calendar', 'google-meet', 'microsoft-outlook', 'microsoft-teams', 'slack'];
function multiSymbol(s) {
  let svg = read(path.join(LOGOS, 'color', s + '.svg'));
  const vb = /viewBox="([^"]+)"/.exec(svg)[1];
  let inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  if (/<(style|script)\b|style=/.test(inner)) throw new Error('style/script in ' + s);
  const ids = [...inner.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of ids) {
    const n = `lg-${s}-${id}`;
    inner = inner.split(`id="${id}"`).join(`id="${n}"`).split(`url(#${id})`).join(`url(#${n})`).split(`href="#${id}"`).join(`href="#${n}"`);
  }
  return `  <symbol id="lg-${s}" viewBox="${vb}">${inner.trim()}</symbol>`;
}
const sprite = slugs.map((s) => {
  if (MULTI.includes(s)) return multiSymbol(s);
  const svg = read(path.join(LOGOS, s + '.svg'));
  const vb = VIEWBOX[s] || /viewBox="([^"]+)"/.exec(svg)[1];
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`).join('');
  if (!paths) throw new Error('no path in ' + s);
  return `  <symbol id="lg-${s}" viewBox="${vb}">${paths}</symbol>`;
}).join('\n');
// WCAG 1.4.11 (non-text, 3:1): a brand colour that is too dark/light on the theme's card falls back to --ink.
const lum = (hex) => { const c = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const CARD = { dark: '#26221E', light: '#FFFFFF' };
const brandReport = [];
// logos.css: theme variables and .logo-themed / .logo-<brand>; the file-based .logo-mask rules are not used (inline sprite only).
const logoCss = '/* assets/logos/logos.css (logo-only colours, not Lintel tokens) */\n' + read(path.join(LOGOS, 'logos.css')).split('\n').filter((l) => !/^\.logo-mask/.test(l)).join('\n');

/* ---------------- assemble ---------------- */
const css = [
  read(R('src/style.css')).replace('/*LOGOCSS*/', () => logoCss),
  '/* ===== mascot-v2 runtime + Hum (docs/redesign/mascot-v2) ===== */', read(R('../../mascot-v2/core.css')), read(R('../../mascot-v2/a-hum/hum.css')),
  '/* ===== sound bands (src/bands) ===== */', ...['shared', 'band2', 'band2s'].map((f) => read(R(`src/bands/${f}.css`))),
].join('\n');
let body = read(R('src/body.html'))
  .replace('<!--LOGOS-->', () => sprite.trimStart())
  .replace('<!--HUM-->', () => humSlot)
  .replace('<!--BAND2S-->', () => band2s.markup('en'))
  .replace('<!--HEADER-->', () => nav.header())
  .replace('<!--FOOTER-->', () => nav.footer());
for (const m of ['<!--BAND', '<!--HUM-->', '<!--LOGOS-->', '<!--HEADER-->', '<!--FOOTER-->']) if (body.includes(m)) throw new Error('placeholder left: ' + m);
const out = read(R('src/shell.html'))
  .replace('/*STYLE*/', () => css)
  .replace('<!--BODY-->', () => body)
  .replace('/*MODULES*/', () => modules)
  .replace('/*APP*/', () => read(R('src/app.js')));
const sm = /<[^>]*\sstyle=/.exec(body); if (sm) console.error(body.slice(sm.index - 200, sm.index + 80)); if (sm) throw new Error('style="" attribute in output');
fs.writeFileSync(R('index.html'), out);
fs.writeFileSync(R('tools/sitemap-table.md'), nav.table() + '\n');
console.log('index.html', out.length, 'bytes;', slugs.length, 'logos;', 'multi-colour:', MULTI.length);
