// The v7 sharing images (step 5.2): one per published v7 page and language. The text is the title that
// the page shows, on home the name of the tab (`homePictureTitle`), so the picture promises nothing that
// the page does not say. The drawings are the files
// of `docs/brand/hum/assets/`, the colours and the font stack are the tokens. `scripts/assets.mjs`
// renders them; tests/unit/assets.test.ts checks that the committed pictures match this.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homePictureTitle } from '../../lib/design-assets.ts';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const load = (path) =>
  import(/* @vite-ignore */ new URL(`../../content/${path}.ts`, import.meta.url).href);

/** The title of a page, from the module of its copy: `content/<locale>/<page id>.ts`, `vs/<name>.ts`. */
export async function pageTitle(locale, page) {
  // Both looks of the legal page take their title from the messages.
  if (page === 'legal') return (await load(locale))[locale].legal.title;
  const file = page === 'vs' ? 'vs/hub' : page.replace(/^vs-/, 'vs/');
  const exports = Object.values(await load(`${locale}/${file}`));
  const titled = exports.filter((value) => typeof value?.title === 'string');
  if (titled.length !== 1)
    throw new Error(`content/${locale}/${file}.ts: expected one export with a title`);
  return page === 'home' ? homePictureTitle(titled[0].meta.title) : titled[0].title;
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/**
 * A word with a hyphen, such as "follow-ups", stays on one line, and "vs" or a one-letter word (the
 * Polish "i", "w") does not end a line.
 */
const words = (text) =>
  escape(text)
    .replace(/(?<=^|\s)(vs|[aiouwz]) /gi, '$1\u00a0')
    .replace(/[^ ]*-[^ ]*/g, '<em>$&</em>');
/** A second sentence, or the app that Lintel is compared with, starts a line in the accent colour. */
const lines = (title) =>
  (title.match(/^(.+?\.)\s+(.+)$/) ?? title.match(/^(Lintel) (vs .+)$/))?.slice(1) ?? [title];

export function ogHtml(title) {
  const tokens = JSON.parse(read('docs/redesign/tokens.dtcg.json'));
  const colour = (name) => tokens.color.palette[name].$value.hex;
  const font = tokens.typography.fontFamily.sans.$value
    .map((name) => (name.includes(' ') ? `'${name}'` : name))
    .join(', ');
  // The Lintel logo, mark and wordmark, without the Hum of the lockup.
  const logo = read('docs/brand/hum/assets/lockups/hum-lockup-companion-dark.svg')
    .split('\n')
    .slice(1, 3)
    .join('');
  const hum = read('docs/brand/hum/assets/scenes/hum-band-dark.svg');
  const [first, second] = lines(title);
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;overflow:hidden;background:${colour('surface-dark')};color:${colour('ink-dark')};font-family:${font}}
.logo{position:absolute;left:72px;top:64px;height:64px}
.title{position:absolute;left:72px;top:150px;width:512px;height:360px;display:flex;flex-direction:column;justify-content:center}
h1{font-weight:700;line-height:1.06;letter-spacing:-.035em;text-wrap:balance}
h1 span{display:block}
h1 span+span{color:${colour('accent-dark')}}
em{font-style:normal;white-space:nowrap}
p{position:absolute;left:72px;bottom:56px;font-size:28px;color:${colour('secondary-dark')}}
.hum{position:absolute;right:24px;top:175px;width:560px;height:280px}
</style>
<svg class="logo" viewBox="0 0 700 256" fill="none">${logo}</svg>
<div class="title"><h1>${[first, second]
    .filter(Boolean)
    .map((line) => `<span>${words(line)}</span>`)
    .join(' ')}</h1></div>
<p>lintelapp.com</p>
<div class="hum">${hum}</div>
<script>
// The largest size at which the title fits its box.
const h1 = document.querySelector('h1');
let size = 104;
h1.style.fontSize = size + 'px';
while (size > 40 && (h1.scrollWidth > h1.clientWidth || h1.offsetHeight > 330))
  h1.style.fontSize = --size + 'px';
</script>`;
}

/**
 * Recorded per picture in tests/fixtures/og-v7.json: of its HTML, so a changed title asks for `pnpm assets`,
 * and of the file, so a picture of another page does not pass for it.
 */
export const digest = (input) => createHash('sha256').update(input).digest('hex').slice(0, 16);
