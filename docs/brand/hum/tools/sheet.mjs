// Writes ../sheet.html from the asset files: one self-contained page, no script, no request, no style="".
// Usage: node docs/brand/hum/tools/sheet.mjs (after build.mjs and render.mjs), then format it with Prettier.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MARK, POSES, SMALL } from './geometry.mjs';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const V2 = '../../../redesign/mascot-v2/';
const css =
  (await readFile(at(`${V2}core.css`), 'utf8')) +
  (await readFile(at(`${V2}a-hum/hum.css`), 'utf8'));
const live = (await readFile(at(`${V2}a-hum/hum.svg`), 'utf8')).trim();

/* an asset inlined at w x h px */
const art = async (f, w, h = w, cls = '') =>
  (await readFile(at(`../assets/${f}.svg`), 'utf8'))
    .trim()
    .replace(
      / width="\d+" height="\d+"/,
      ` width="${w}" height="${h}" aria-hidden="true" focusable="false"${cls && ` class="${cls}"`}`,
    );
const img = async (f, alt, w, h) =>
  `<img src="data:image/png;base64,${(await readFile(at(`../assets/${f}`))).toString('base64')}" alt="${alt}" width="${w}" height="${h}">`;
const size = async (f) => {
  const b = await readFile(at(`../assets/${f}`));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const fig = (body, cap) => `<figure>${body}<figcaption>${cap}</figcaption></figure>`;
const both = async (fn, cls = '') =>
  `<div class="two">${(await Promise.all(['dark', 'light'].map(async (t) => `<div class="panel ${t} ${cls}">${await fn(t)}</div>`))).join('')}</div>`;
const all = async (xs, fn) => (await Promise.all(xs.map(fn))).join('');
const section = (h, p, body) => `<section><h2>${h}</h2><p>${p}</p>${body}</section>`;

const grid = Array.from({ length: 17 }, (_, i) => `M${i * 8} 0V128M0 ${i * 8}H128`).join('');
const idle = (await art('poses/hum-idle-dark', 128)).replace(/<svg[^>]*>|<\/svg>/g, '');
const wedge = 'M64 64L5.0 48.2M64 64L48.2 5.0'; // 195 and 255 degrees: the 60 degree cut
const construct = `<svg viewBox="0 0 128 128" width="320" height="320" fill="none" stroke-linecap="round" aria-hidden="true"><path d="${grid}" stroke="#f1eee9" stroke-opacity=".11" stroke-width=".4"/>${idle}<circle cx="64" cy="64" r="56" stroke="#a39b8f" stroke-width="3" stroke-opacity=".6" pathLength="360" stroke-dasharray="300 60" stroke-linecap="butt" transform="rotate(-105 64 64)"/><path d="${wedge}M64 0V128M0 62H128" stroke="#ff9f0a" stroke-width=".6"/></svg>`;
const markFig = `<svg viewBox="0 0 256 256" width="320" height="320" fill="none" aria-hidden="true"><path fill="#f1eee9" d="${MARK}"/><circle cx="128" cy="128" r="34" fill="#6bbdab"/><path d="M128 128L10.0 96.4M128 128L96.4 10.0" stroke="#ff9f0a" stroke-width="1.2"/></svg>`;

const states = ['idle', 'listening', 'thinking', 'acting', 'done', 'sleeping', 'error'];
const ramp = [16, 20, 24, 32, 48, 64, 96, 128];
const draw = (px) => (px < 48 ? 'small/hum-16-idle' : 'poses/hum-idle');
const review = async (f, alt, z = 1) => {
  const [w, h] = await size(`review/${f}`);
  return `<div class="scroll" tabindex="0" role="group" aria-label="${alt}">${await img(`review/${f}`, alt, Math.round(w * z), Math.round(h * z))}</div>`;
};
const OPTIONS = [
  ['a', 'A · Lintel mark (today)', 'The official mark, unchanged. Hum stays inside the page.'],
  ['b', 'B · Hum on coal', 'Same tile and teal as A. Recommended for the site icon and avatars.'],
  ['c', 'C · Hum in the cut ring', 'Reads as an altered logo, and the ring breaks up at 16 px.'],
  ['d', 'D · Hum up close', 'Clearest eyes at 16 px, but no orb, and a weak edge on white.'],
];
const siteIcon = (await readFile(at('../../../../app/icon.svg'), 'utf8')).trim();
const icon = (k, px) =>
  k === 'a'
    ? siteIcon.replace('<svg ', `<svg width="${px}" height="${px}" aria-hidden="true" `)
    : art(`icons/icon-${k}${px <= 48 ? '-small' : ''}`, px);

const body = [
  section(
    'Construction',
    'A 128 grid. The orb has radius 44, the halo radius 56. The halo’s 60° cut is centred at the upper left, exactly where the Lintel mark is cut. Hum’s body uses the colour of the mark’s core. The proportions differ on purpose, because Hum is not the logo.',
    `<div class="panel dark row">${fig(construct, 'Hum, 8-unit grid, halo and cut')}${fig(markFig, 'The Lintel mark, unchanged')}</div>`,
  ),
  section(
    'Poses',
    'Nine baked poses, one file per theme. These are the still frames for print, slides and reduced motion.',
    await both(
      (t) => all(Object.keys(POSES), async (p) => fig(await art(`poses/hum-${p}-${t}`, 96), p)),
      'row',
    ),
  ),
  section(
    'In motion',
    'The live character from mascot-v2, CSS only. It stands still when the system asks for reduced motion.',
    `<label class="pause"><input type="checkbox" id="pause"> Pause animation</label>${await both(async () => states.map((s) => fig(live.replace('data-state="idle"', `data-state="${s}"`).replace('width="128" height="128"', 'width="96" height="96"'), s)).join(''), 'row')}`,
  ),
  section(
    'Sizes',
    'True size. Below 48 px Hum uses the 16 grid, which fills its box. From 48 px up it uses the full drawing.',
    await both(
      (t) => all(ramp, async (px) => fig(await art(`${draw(px)}-${t}`, px), `${px}`)),
      'row end',
    ),
  ),
  section(
    'States at 32 px',
    'The 32 grid keeps the orb the same size in every state, so states can swap in place. True size, then enlarged pixel by pixel at 1x. The first column is the full drawing, for comparison.',
    (await both(
      (t) => all(Object.keys(SMALL), async (p) => fig(await art(`small/hum-32-${p}-${t}`, 32), p)),
      'row',
    )) + (await review('hum-32px.png', 'Hum at 32 pixels, enlarged')),
  ),
  section(
    '16 px',
    'The same test at 16 px. The full drawing loses its eyes; the 16 grid keeps them.',
    await review('hum-16px.png', 'Hum at 16 pixels, enlarged'),
  ),
  section(
    'Icon options',
    'The owner chooses. Nothing in app/ or public/ has changed.',
    `<div class="opts">${await all(OPTIONS, async ([k, name, why]) => `<div class="opt"><h3>${name}</h3><p>${why}</p>${(await Promise.all(['dark', 'light'].map(async (t) => `<div class="panel ${t} row end">${await all([128, 48, 32, 16], (px) => icon(k, px))}</div>`))).join('')}</div>`)}</div>
    <h3>16 px, enlarged</h3>${await review('icons-16px.png', 'Icon options at 16 pixels on dark, sidebar and white tab colours')}<h3>32 px, enlarged</h3>${await review('icons-32px.png', 'Icon options at 32 pixels on dark, sidebar and white tab colours')}`,
  ),
  section(
    'Lockups',
    'The wordmark is the official drawing. In the companion lockup the Lintel logo is complete and Hum stands beside it.',
    await both(
      async (t) =>
        `${await art(`lockups/hum-lockup-horizontal-${t}`, 350, 128)}${await art(`lockups/hum-lockup-stacked-${t}`, 180, 195)}${await art(`lockups/hum-lockup-companion-${t}`, 408, 102)}`,
      'stack',
    ),
  ),
  section(
    'Empty states and the 404',
    'Hum sits above one sentence. Meetings: 96 px, sleeping. Changelog: 96 px, idle. 404: 120 px, error.',
    await both(
      async (t) =>
        `<div class="empty">${await art(`poses/hum-sleeping-${t}`, 96)}<p>Meetings you record appear here.</p></div><div class="empty">${await art(`poses/hum-idle-${t}`, 96)}<p>Release notes appear here after the next release.</p></div><div class="empty">${await art(`poses/hum-error-${t}`, 120)}<p class="big">This page isn’t here.</p></div>`,
      'stack',
    ),
  ),
  section(
    'OG image candidate',
    '1200 × 630, English and Polish. English uses the v7 headline. Polish uses the SHAPE draft.',
    `<div class="two">${await img('png/og/og-hum-en.png', 'OG image candidate: The meeting ends. The follow-ups are ready.', 1200, 630)}${await img('png/og/og-hum-pl.png', 'OG image candidate in Polish: Spotkanie się kończy. Dalsze kroki są już gotowe.', 1200, 630)}</div>`,
  ),
  section(
    'Stickers and one colour',
    'Stickers keep the dark-theme colours and a coal die-cut border. The one-colour version has holes for eyes.',
    `<div class="panel side row">${await all(
      [
        ['hello', 128],
        ['done', 128],
        ['sleeping', 136],
        ['singing', 192],
      ],
      async ([s, w]) => fig(await art(`stickers/hum-sticker-${s}`, w, 128), s),
    )}</div>
    <div class="two"><div class="panel dark row">${fig(await art('mono/hum-mono-cream', 96), 'cream')}</div><div class="panel light row">${fig(await art('mono/hum-mono-ink', 96), 'ink')}</div></div>`,
  ),
  section(
    'Do and don’t',
    'Contrast is measured by tools/check.mjs.',
    `<div class="two"><div class="panel light row">${fig(await art('poses/hum-idle-light', 96), 'Do: light Hum on light, 4.5:1')}${fig(await art('poses/hum-idle-dark', 96), 'Don’t: dark Hum on light, 2.0:1')}</div><div class="panel dark row">${fig(await art('small/hum-16-idle-dark', 16), 'Do: 16 grid at 16 px')}${fig(await art('poses/hum-idle-dark', 16), 'Don’t: full drawing at 16 px')}</div></div>`,
  ),
].join('\n');

const D =
  '--surface-page:#161310;--surface-card:#26221e;--text-primary:#f1eee9;--text-secondary:#a39b8f;--accent-fill:#6bbdab;--accent-on:#161310;--status-error:#ff6961;--hair:rgba(255,255,255,.11)';
const L =
  '--surface-page:#f6f3ed;--surface-card:#fff;--text-primary:#191610;--text-secondary:#6b645a;--accent-fill:#267c6c;--accent-on:#fff;--status-error:#d70015;--hair:rgba(25,22,16,.11)';
await writeFile(
  at('../sheet.html'),
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hum brand sheet</title>
<link rel="icon" href="data:,">
<style>
${css}
:root,.dark{color-scheme:dark;${D}}
.light{color-scheme:light;${L}}
@media (prefers-color-scheme:light){:root{color-scheme:light;${L}}}
*{box-sizing:border-box;margin:0}
body{background:var(--surface-page);color:var(--text-primary);font:400 17px/1.5 -apple-system,BlinkMacSystemFont,system-ui,sans-serif}
main{max-width:1200px;margin:auto;padding:64px 24px 96px}
h1{font-size:48px;line-height:1.1;letter-spacing:-.03em}h2{font-size:28px;line-height:1.2;letter-spacing:-.02em}h3{font-size:17px;margin-top:24px}
section{margin-top:72px}section>p,header p{max-width:68ch;margin:8px 0 24px;color:var(--text-secondary)}
.two{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:16px}
.panel{background:var(--surface-page);color:var(--text-primary);border:1px solid var(--hair);border-radius:12px;padding:24px;min-width:0}
.side{background:#e7e4de;color:#191610;--text-secondary:#6b645a}
.row{display:flex;flex-wrap:wrap;gap:24px;align-items:center}.end{align-items:end}
.stack{display:grid;gap:32px;justify-items:center}
figure{display:grid;gap:8px;justify-items:center}figcaption{font-size:13px;color:var(--text-secondary)}
img,svg{max-width:100%}img{display:block;height:auto}
.two>img{border-radius:12px;border:1px solid var(--hair)}
.scroll{overflow-x:auto;margin-top:16px;border-radius:12px;border:1px solid var(--hair)}.scroll img{max-width:none;image-rendering:pixelated}
.opts{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}.opt p{color:var(--text-secondary);font-size:15px}.opt .panel{margin-top:12px}
.stack>svg{height:auto}
.empty{text-align:center;display:grid;gap:12px;justify-items:center;color:var(--text-secondary)}.empty .big{font-size:28px;font-weight:700;color:var(--text-primary);letter-spacing:-.02em}
.pause{display:inline-flex;gap:8px;align-items:center;min-height:44px;cursor:pointer}
body:has(#pause:checked) .mx *{animation-play-state:paused!important}
:focus-visible{outline:2px solid var(--accent-fill);outline-offset:3px}
@media (max-width:760px){.two,.opts{grid-template-columns:minmax(0,1fr)}h1{font-size:36px}}
</style></head><body><main><header><h1>Hum brand sheet</h1><p>Lintel’s mascot: construction, sizes, colours, lockups and icon options. The rules are in HUM.md. The Lintel logo is unchanged.</p></header>
${body}
</main></body></html>
`,
);
