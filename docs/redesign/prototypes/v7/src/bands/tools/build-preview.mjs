// Prerenders every band's static final frame into v7/bands.html (proves the markup is
// server-renderable: the modules run in Node with no DOM). Usage: node src/bands/tools/build-preview.mjs [en|pl]
import fs from 'fs'; import path from 'path'; import url from 'url';
const BANDS = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const V7 = path.resolve(BANDS, '../..');
const lang = process.argv[2] === 'pl' ? 'pl' : 'en';
const META = [
  ['Voice to words to follow-ups', 'A live level waveform; each spoken word appears as a pulse of sound, then resolves into text; the promise is underlined and a chip flies to its prepared follow-up.'],
  ['Hum sings the spectrum', 'Mirrored level bars fan out from Hum like the app’s pill bars at band scale. They follow a synthetic voice, rise under the cursor and swell when you scroll. Hum listens and swells with the level.'],
  ['Two voices, one summary', 'Two speakers’ voice lines take turns, then merge into one teal line that writes the summary, one point per turn.'],
  ['Hum’s ring prepares the actions', 'An oscilloscope trace in the shape of the app ring pulses around Hum with the voice; at the end of each phrase a prepared action card leaves the ring and waits at the side.'],
  ['Hairlines that ring', 'Wildcard: the page’s own 1 px hairlines become strings. A short phrase plucks them three times per visit, and your cursor plucks them any time; the four steps ride on them as notes. At rest nothing runs.'],
];
let out = '';
for (let i = 1; i <= 5; i++) {
  const f = path.join(BANDS, `band${i}.js`);
  if (!fs.existsSync(f)) continue;
  const mod = await import(url.pathToFileURL(f).href);
  const [t, d] = META[i - 1];
  out += `<section class="pv-sec" id="b${i}" aria-labelledby="h-b${i}">
<div class="wrap pv-head"><div><h2 id="h-b${i}">${i} <span>·</span> ${t}</h2><p>${d}</p></div><p class="pv-hook" aria-hidden="true">band:level <meter min="0" max="1" value="0"></meter> band:state <output>–</output></p></div>
${mod.markup(lang)}
</section>
`;
}
const tpl = fs.readFileSync(path.join(BANDS, 'preview.html'), 'utf8');
const html = tpl.replace('<!--BANDS-->', () => out).replace('<html lang="en">', `<html lang="${lang}">`);
fs.writeFileSync(path.join(V7, 'bands.html'), html);
console.log('bands.html', html.length, 'bytes', lang);
