// Builds one self-contained index.html from src/ (no network, no external files at runtime).
//  - CSS: src/style.css + mascot-v2 core/Hum CSS + band CSS (src/bands/), plus logo brand classes
//    from assets/logos/logos.css.
//  - JS: the ES modules (mascot-v2 core.js, a-hum/hum.js, src/bands/shared.js, band1..5.js) are
//    inlined as one classic script by a tiny module wrapper below (each module becomes a function
//    scope; `import {a as b}` becomes a destructure of the dependency's exports). Then src/app.js.
//  - HTML: src/body.html with the prerendered band (<!--BAND2S-->, band2s markup('en') run in Node),
//    the header and footer sitemap (<!--HEADER-->, <!--FOOTER-->, src/nav.mjs from src/sitemap.mjs),
//    Hum's SVG in the mascot slot (<!--HUM-->), the models, integrations and automations
//    (src/catalog.mjs, which also writes tools/launch-checklist.md) and the logo sprite (<!--LOGOS-->).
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
const catalog = await import(url.pathToFileURL(R('src/catalog.mjs')).href);
const hum = await import(url.pathToFileURL(R('../../mascot-v2/a-hum/hum.js')).href);
const humSlot = hum.markup.replace('data-state="idle"', 'data-state="done"').replace('width="128" height="128"', 'width="92" height="92"');

/* ---------------- logos: sprite + brand classes ---------------- */
const LOGOS = R('assets/logos');
// Zoom's mark is a wordmark: crop its symbol to the letters so it reads at tile size (same path, unaltered).
const VIEWBOX = { zoom: '0 8.85 24 6.3' };
// Multi-colour official marks (assets/logos/color/, kind "multi-color" in manifest.json): inlined as symbols with their ids
// namespaced (Outlook and Teams use short ids). `#lg-<slug>-mono` is the same brand's root file, for the marquee (Phase 3h).
const manifest = JSON.parse(read(path.join(LOGOS, 'manifest.json'))).logos;
const MULTI = manifest.filter((m) => m.kind === 'multi-color').map((m) => m.slug);
// AWS has one file per theme that differs only in the letters' fill: use one symbol, the letters follow `color` (.b-aws-bedrock).
const MULTI_FILE = { 'aws-bedrock': ['aws-bedrock-light', (svg) => svg.split('#252f3e').join('currentColor')] };
function multiSymbol(s) {
  const [file, fix] = MULTI_FILE[s] || [s, (x) => x];
  const svg = fix(read(path.join(LOGOS, 'color', file + '.svg')));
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
function symbol(id) {
  const mono = id.endsWith('-mono'), s = mono ? id.slice(0, -5) : id;
  if (MULTI.includes(s) && !mono) return multiSymbol(s);
  const svg = read(path.join(LOGOS, s + '.svg'));
  const vb = VIEWBOX[s] || /viewBox="([^"]+)"/.exec(svg)[1];
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`).join('');
  if (!paths) throw new Error('no path in ' + s);
  return `  <symbol id="lg-${id}" viewBox="${vb}">${paths}</symbol>`;
}
// logos.css: theme variables and .logo-themed / .logo-<brand>. Comments and the helpers this page does not use are dropped:
// .logo-mask (requests files), .logo-chip, .logo-hover, .logo-mono.
const logoCss = '/* assets/logos/logos.css (logo-only colours, not Lintel tokens) */\n' + read(path.join(LOGOS, 'logos.css'))
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/(?::focus-visible>)?\.logo-(?:mask|chip|hover|mono)\b[^{}]*\{[^{}]*\}/g, '').replace(/@media[^{}]*\{\s*\}/g, '').replace(/\n\s*\n+/g, '\n');

/* ---------------- assemble ---------------- */
const css = [
  read(R('src/style.css')).replace('/*LOGOCSS*/', () => logoCss),
  '/* ===== mascot-v2 runtime + Hum (docs/redesign/mascot-v2) ===== */', read(R('../../mascot-v2/core.css')), read(R('../../mascot-v2/a-hum/hum.css')),
  '/* ===== sound bands (src/bands) ===== */', ...['shared', 'band2', 'band2s'].map((f) => read(R(`src/bands/${f}.css`))),
].join('\n');
let body = read(R('src/body.html'))
  .replace('<!--MODELS-->', () => catalog.models())
  .replace('<!--MARQUEE-->', () => catalog.marquee())
  .replace('<!--CALLS-->', () => catalog.calls())
  .replace('<!--CARDS-->', () => catalog.cards())
  .replace('<!--AUTOMATIONS-->', () => catalog.automations())
  .replace('<!--ALSO-->', () => catalog.also())
  .replace('<!--ALLINT-->', () => nav.bodyLink('integrations', 'See all integrations'))
  .replaceAll('<!--AVAILABLE-->', () => catalog.AVAILABLE)
  .replace('<!--HUM-->', () => humSlot)
  .replace('<!--BAND2S-->', () => band2s.markup('en'))
  .replace('<!--HEADER-->', () => nav.header())
  .replace('<!--FOOTER-->', () => nav.footer());
// the sprite holds only the marks the page uses
const used = [...new Set([...body.matchAll(/href="#lg-([\w-]+)"/g)].map((m) => m[1]))].sort();
body = body.replace('<!--LOGOS-->', () => used.map(symbol).join('\n').trimStart());
const left = /<!--[A-Z0-9]+-->/.exec(body); if (left) throw new Error('placeholder left: ' + left[0]);
for (const a of catalog.AUTOMATIONS) if (a.fact && !new RegExp('`' + a.fact + '`\\s*\\|\\s*`' + a.value.replace('+', '\\+') + '`').test(read(R('../../FACTS-app.md')))) throw new Error('count is not the recorded Fact: ' + a.fact);
const out = read(R('src/shell.html'))
  .replace('/*STYLE*/', () => css)
  .replace('<!--BODY-->', () => body)
  .replace('/*MODULES*/', () => modules)
  .replace('/*APP*/', () => read(R('src/app.js')));
const sm = /<[^>]*\sstyle=/.exec(body); if (sm) console.error(body.slice(sm.index - 200, sm.index + 80)); if (sm) throw new Error('style="" attribute in output');
fs.writeFileSync(R('index.html'), out);
fs.writeFileSync(R('tools/sitemap-table.md'), nav.table() + '\n');
fs.writeFileSync(R('tools/launch-checklist.md'), catalog.checklist().join('\n') + '\n');
console.log('index.html', Buffer.byteLength(out), 'bytes;', used.length, 'logo symbols:', used.join(' '));
