// Builds the static artefacts from the source modules (run from anywhere):
//   node docs/redesign/mascot-v2/tools/build.mjs
// Writes: <concept>/<key>.svg, sheet.html (self-contained, works from file://), embed/<key>.html.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');
export const CONCEPTS = [
  { key: 'hum', dir: 'a-hum', letter: 'A', name: 'Hum', kind: 'Living orb',
    who: 'The listener. Calm, attentive, a little shy. It speaks with light, not words: the orb swells with your voice, squints when it thinks, beams and hops when it is done. A voice orb that got eyes.' },
  { key: 'mochi', dir: 'b-mochi', letter: 'B', name: 'Mochi', kind: 'Squashy blob',
    who: 'The eager helper. Soft, squashy, expressive, a bit cheeky. Brows and mouth do the talking: it stretches to listen, chews on a thought, launches cards with a little hup, and naps with a bubble.' },
  { key: 'notch', dir: 'c-notch', letter: 'C', name: 'Notch', kind: 'Robot companion',
    who: 'The companion. A small, tidy robot with the app ring as its antenna. It tilts its head to listen and shows your voice as level bars on its visor, rubs its chin, hands over the finished card and cheers.' },
  { key: 'porter', dir: 'd-porter', letter: 'D', name: 'Porter', kind: 'Living doorway',
    who: 'The doorkeeper. A living lintel: the beam is its brow, the doorway its face. Shy eyes peek out of the dark; it holds the door, lets follow-ups out one by one, and closes the door to sleep.' },
].filter((c) => existsSync(join(ROOT, c.dir, c.key + '.js')));

export const STATES = ['idle', 'listening', 'thinking', 'acting', 'done', 'sleeping', 'error'];
const LABEL = { idle: 'Idle', listening: 'Listening', thinking: 'Thinking', acting: 'Acting', done: 'Done', sleeping: 'Sleeping', error: 'Error' };
const STEP = { listening: 'Records the meeting', thinking: 'Writes the notes', acting: 'Prepares follow-ups', done: 'Ready to review' };

const strip = (src) => src.replace(/^import .*$/gm, '').replace(/^export (const|function|let) /gm, '$1 ');
const inst = (c, markup, state, size, extra = '') =>
  markup
    .replace('data-state="idle"', `data-state="${state}" data-c="${c.key}"${extra}`)
    .replace('width="128" height="128"', `width="${size}" height="${size}"`)
    .replace(/\n/g, '');

async function main() {
  const mods = {};
  for (const c of CONCEPTS) {
    const mod = await import(pathToFileURL(join(ROOT, c.dir, c.key + '.js')).href + '?t=' + Date.now());
    mods[c.key] = mod;
    const svg = mod.markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    writeFileSync(join(ROOT, c.dir, c.key + '.svg'), svg + '\n');
  }

  // ---------- sheet.html ----------
  const css = [rd('tokens.css'), rd('core.css'), ...CONCEPTS.map((c) => rd(`${c.dir}/${c.key}.css`)), rd('tools/sheet.css')].join('\n');
  const js =
    '(()=>{' + strip(rd('core.js')) + '\nconst C={};\n' +
    CONCEPTS.map((c) => `C.${c.key}=(()=>{${strip(rd(`${c.dir}/${c.key}.js`))}\nreturn {markup,mount};})();`).join('\n') +
    '\nwindow.MX={C,setMotion,STATES};})();\n' + rd('tools/sheet-ui.js');

  const overview = CONCEPTS.map((c) => `<tr><th scope="row"><b>${c.letter} · ${c.name}</b><span>${c.kind}</span></th>${STATES.map((s) => `<td>${inst(c, mods[c.key].markup, s, 88)}</td>`).join('')}</tr>`).join('');

  const sections = CONCEPTS.map((c) => {
    const mk = mods[c.key].markup;
    return `<section class="concept" id="${c.key}" aria-labelledby="h-${c.key}">
<div class="intro"><p class="eyebrow">Concept ${c.letter} · ${c.kind}</p><h2 id="h-${c.key}">${c.name}</h2><p>${c.who}</p></div>
<div class="stage" data-stage>
<div class="stage-box">${inst(c, mk, 'idle', 240, ' data-sleep')}</div>
<div class="ctrl" role="group" aria-label="${c.name} state">${STATES.map((s) => `<button type="button" data-set="${s}" aria-pressed="${s === 'idle'}">${LABEL[s]}</button>`).join('')}</div>
<label class="lvl">Voice level <input type="range" min="0" max="100" value="0" data-level aria-describedby="lvl-${c.key}"> <span id="lvl-${c.key}">0 = synthetic voice</span></label>
<p class="hint">Move the cursor around, click the character to poke it. Idle for 8 s and it falls asleep; move to wake it.</p>
</div>
<div class="rows">
<div class="row"><h3>All states, 96 px</h3><ul class="strip s96">${STATES.map((s) => `<li>${inst(c, mk, s, 96)}<span>${LABEL[s]}</span></li>`).join('')}</ul></div>
<div class="row"><h3>Legibility, 56 px and 32 px</h3><ul class="strip s56">${STATES.map((s) => `<li>${inst(c, mk, s, 56)}${inst(c, mk, s, 32)}<span>${LABEL[s]}</span></li>`).join('')}</ul></div>
<div class="row"><h3>Scenes</h3><div class="scenes">
<div class="scene steps"><ol>${['listening', 'thinking', 'acting', 'done'].map((s, i) => `<li>${inst(c, mk, s, 56)}<b>${i + 1}</b><span>${STEP[s]}</span></li>`).join('')}</ol></div>
<div class="scene peek"><div class="peek-m">${inst(c, mk, 'idle', 96)}</div><div class="peek-card"><p class="eyebrow">Peeking over the edge</p><p>The character sits on a card edge and watches the cursor.</p></div></div>
<div class="scene nf"><p class="nf-h">This page isn’t here.</p><div class="nf-m">${inst(c, mk, 'error', 96)}</div><p class="nf-p">404 composition: the H1 comes first in the DOM, the character is lifted above it with CSS order.</p></div>
<div class="scene empty"><div class="empty-m">${inst(c, mk, 'sleeping', 80)}</div><p>Empty state: nothing here yet.</p></div>
</div></div>
</div>
</section>`;
  }).join('\n');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lintel mascot v2 · four living concepts</title>
<meta name="description" content="Lintel mascot exploration v2: four animated characters, seven states each, pointer-follow, light and dark, reduced motion.">
<link rel="icon" href="data:,">
<style>${css}</style></head>
<body>
<header class="top"><div class="wrap">
<div><p class="eyebrow">Lintel · redesign v6 · mascot v2</p><h1>Four living concepts</h1><p class="lede">Hum, Mochi, Notch and Porter. Seven states each, live animation, pointer-follow, light and dark, reduced motion. Generated by <code>tools/build.mjs</code> from the modules next to this file.</p></div>
<div class="tools" role="group" aria-label="Sheet controls">
<fieldset class="seg"><legend>Theme</legend><label><input type="radio" name="theme" value="" checked> System</label><label><input type="radio" name="theme" value="light"> Light</label><label><input type="radio" name="theme" value="dark"> Dark</label></fieldset>
<fieldset class="seg"><legend>Motion</legend><label><input type="checkbox" id="rm"> Reduced motion</label><label><input type="checkbox" id="fo" checked> Follow cursor</label></fieldset>
<button type="button" id="pause" aria-pressed="false">Pause all animation</button>
</div></div></header>
<main class="wrap">
<section aria-labelledby="h-all"><h2 id="h-all" class="h-all">All concepts × all states</h2>
<div class="scroll"><table class="all"><thead><tr><th scope="col"><span class="sr">Concept</span></th>${STATES.map((s) => `<th scope="col">${LABEL[s]}</th>`).join('')}</tr></thead><tbody>${overview}</tbody></table></div></section>
${sections}
</main>
<footer class="wrap foot"><p>No network requests, no fonts, no images: inline SVG, CSS and about 2 KB of script per concept. See README.md (API) and CONCEPTS.md (comparison).</p></footer>
<script>${js}</script>
</body></html>
`;
  writeFileSync(join(ROOT, 'sheet.html'), html);

  // ---------- embed pages (served over http with a strict CSP; Lighthouse + CSP check) ----------
  mkdirSync(join(ROOT, 'embed'), { recursive: true });
  for (const c of CONCEPTS) {
    const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${c.name} · Lintel mascot embed test</title>
<meta name="description" content="Embed test for the ${c.name} mascot concept: server-rendered SVG, CSS motion, a small script after idle.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../tokens.css"><link rel="stylesheet" href="../core.css"><link rel="stylesheet" href="../${c.dir}/${c.key}.css"><link rel="stylesheet" href="embed.css">
</head><body data-c="${c.key}" data-dir="${c.dir}">
<main class="hero"><div class="copy"><p class="eyebrow">Mascot embed test · concept ${c.letter}</p><h1>Meet ${c.name}, the ${c.kind.toLowerCase()}.</h1>
<p>${c.who}</p>
<div class="btns" role="group" aria-label="Pick a state">${STATES.map((s) => `<button type="button" data-set="${s}" aria-pressed="${s === 'idle'}">${LABEL[s]}</button>`).join('')}</div></div>
<div class="m">${inst(c, mods[c.key].markup, 'idle', 120)}</div></main>
<script type="module" src="boot.js"></script>
</body></html>
`;
    writeFileSync(join(ROOT, 'embed', c.key + '.html'), page);
  }
  console.log('built', CONCEPTS.map((c) => c.key).join(', '));
}
main();
