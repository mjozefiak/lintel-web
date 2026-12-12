// Hum's drawing, as data. One function per asset; every function returns a standalone SVG string with baked
// presentation attributes (no classes, no <style>, no ids, no scripts). Source of truth for the full size:
// docs/redesign/mascot-v2/a-hum/hum.{svg,css}; tools/check.mjs compares the two. Colours: tokens.dtcg.json only.

export const THEMES = {
  dark: {
    body: '#6bbdab',
    on: '#161310',
    ink: '#f1eee9',
    quiet: '#a39b8f',
    err: '#ff6961',
    card: '#26221e',
    page: '#161310',
  },
  light: {
    body: '#267c6c',
    on: '#ffffff',
    ink: '#191610',
    quiet: '#6b645a',
    err: '#d70015',
    card: '#ffffff',
    page: '#f6f3ed',
  },
};
const CREAM = '#f1eee9';
const COAL = '#161310';

/* The Lintel mark and wordmark, copied verbatim from the app repo (Resources/Brand/lintel-logo.svg). Never edit. */
export const MARK = 'M99.01 19.82A112 112 0 1 1 19.82 99.01L64.25 110.92A66 66 0 1 0 110.92 64.25Z';
const WORD = (ink) =>
  `<g transform="translate(276 -30.4) scale(1.2)"><g fill="none" stroke="${ink}" stroke-width="16" stroke-linecap="butt" stroke-linejoin="round"><path d="M8 40V176"/><path d="M46 88V176"/><path d="M84 176V96H140V176"/><path d="M190 52V176"/><path d="M166 96H214"/><path d="M236 132H308A36 36 0 1 0 299.5 157.5"/><path d="M338 40V176"/></g><rect fill="${ink}" x="38" y="58" width="16" height="16" rx="8"/></g>`;

const n = (v) => String(+v.toFixed(2));
const svg = (w, h, body, size = [w, h]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size[0]}" height="${size[1]}" fill="none" stroke-linecap="round" stroke-linejoin="round">\n${body.filter(Boolean).join('\n')}\n</svg>\n`;

/* ---------- full size, 128 grid ---------- */
const shadow = (t) =>
  `<ellipse cx="64" cy="121" rx="30" ry="4" fill="${t.ink}" fill-opacity=".14"/>`;
const orb = (t) =>
  `<circle cx="64" cy="64" r="44" fill="${t.body}"/>
<circle cx="82" cy="50" r="20" fill="${CREAM}" fill-opacity=".13"/><circle cx="48" cy="84" r="13" fill="${CREAM}" fill-opacity=".08"/>
<path fill="${CREAM}" fill-opacity=".55" d="M32 54a34 34 0 0 1 21-23 4 4 0 0 1 3 7 27 27 0 0 0-16 18 4 4 0 0 1-8-2z"/>`;
/* capsule eyes centred on x 50 and 78; w/h/dx/dy are the state's offsets */
const eye = (t, cx, cy, w = 12, h = 22) =>
  `<rect x="${n(cx - w / 2)}" y="${n(cy - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(w / 2)}" ry="${n((w / 2) * Math.min(1, h / 22))}" fill="${t.on}"/>`;
const happy = (t) => `<path d="M43 65q7-9 14 0M71 65q7-9 14 0" stroke="${t.on}" stroke-width="5"/>`;
const smile = (t) => `<path d="M58 81q6 5 12 0" stroke="${t.on}" stroke-width="5"/>`;
/* 60 degree cut centred on 225 degrees (upper left), the same cut as the mark */
const ring = (t) =>
  `<g transform="rotate(-105 64 64)"><circle cx="64" cy="64" r="56" stroke="${t.quiet}" stroke-width="3" stroke-opacity=".4" pathLength="100" stroke-dasharray="83.3 16.7"/><circle cx="64" cy="64" r="56" stroke="${t.ink}" stroke-width="4.5" pathLength="100" stroke-dasharray="50 50"/></g>`;
const errRing = (t) =>
  `<circle transform="rotate(-75 64 64)" cx="64" cy="64" r="56" stroke="${t.err}" stroke-width="4.5" pathLength="100" stroke-dasharray="66.7 33.3"/>`;
const badge = (t) =>
  `<circle cx="101" cy="98" r="12" fill="${t.ink}"/><path d="M95.5 98l4 4 7.5-7.5" stroke="${t.page}" stroke-width="3.5"/>`;
const sparkles = (c) =>
  `<path fill="${c}" d="M18 18l2.2 5.8 5.8 2.2-5.8 2.2-2.2 5.8-2.2-5.8-5.8-2.2 5.8-2.2zM110 12.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5zM10 74.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/>`;
const ripples = (t, s = 1) =>
  `<circle cx="64" cy="64" r="${n(50.6 * s)}" stroke="${t.body}" stroke-width="${n(2.75 * s)}" stroke-opacity=".55"/><circle cx="64" cy="64" r="${n(56.12 * s)}" stroke="${t.body}" stroke-width="${n(2.44 * s)}" stroke-opacity=".25"/>`;

export const POSES = {
  idle: (t) => [shadow(t), orb(t), eye(t, 50, 62), eye(t, 78, 62)],
  listening: (t) => [
    shadow(t),
    ripples(t),
    orb(t),
    eye(t, 50, 60, 13.44, 25.52),
    eye(t, 78, 60, 13.44, 25.52),
  ],
  /* v7 band: voice level .7, the mouth opens with the voice */
  singing: (t) => [
    shadow(t),
    ripples(t, 1.056),
    `<g transform="translate(-3.58 -6.05) scale(1.056)">${orb(t)}</g>`,
    eye(t, 50, 60, 13.44, 25.52),
    eye(t, 78, 60, 13.44, 25.52),
    `<path d="M58 79q6 15.7 12 0z" fill="${t.on}"/>`,
  ],
  thinking: (t) => [shadow(t), ring(t), orb(t), eye(t, 56, 54), eye(t, 84, 54, 12, 12.1)],
  acting: (t) => [
    shadow(t),
    orb(t),
    eye(t, 59, 65),
    eye(t, 87, 65),
    `<rect x="94" y="64" width="28" height="21" rx="4" fill="${t.card}" stroke="${t.ink}" stroke-width="2.5"/><path d="M100 71h16M100 78h10" stroke="${t.quiet}" stroke-width="2.5"/>`,
  ],
  done: (t) => [shadow(t), orb(t), happy(t), smile(t), badge(t), sparkles(t.body)],
  /* v7 journey: in the air, no ground shadow */
  hop: (t) => [orb(t), happy(t)],
  sleeping: (t) => [
    shadow(t),
    `<g transform="translate(0 4)">${orb(t)}<path d="M43 68q7 6 14 0M71 68q7 6 14 0" stroke="${t.on}" stroke-width="5"/></g>`,
    `<path d="M100 30h7l-7 8h7" stroke="${t.quiet}" stroke-width="3"/><path d="M110 8h9l-9 11h9" stroke="${t.quiet}" stroke-width="3.5"/>`,
  ],
  error: (t) => [
    shadow(t),
    errRing(t),
    `<g transform="rotate(-10 64 108) translate(0 4)"><g transform="matrix(1.05 0 0 .92 -3.2 8.64)">${orb(t)}</g><circle cx="44" cy="70" r="4.5" fill="${t.on}"/><circle cx="72" cy="69.3" r="2.93" fill="${t.on}"/><path d="M47 90q2.75-3 5.5 0t5.5 0 5.5 0 5.5 0" stroke="${t.on}" stroke-width="3.5"/></g>`,
  ],
};
export const pose = (name, theme) => svg(128, 128, POSES[name](THEMES[theme]));

/* ---------- small, 32 grid: states that swap in place at 32 to 47 px. Same orb (r 11) and ring radius (14) as the full drawing at 32 px ---------- */
const s32orb = (t) => `<circle cx="16" cy="16" r="11" fill="${t.body}"/>`;
const r = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="${c}"/>`;
export const SMALL = {
  idle: (t) => [s32orb(t), r(10, 12, 3, 6, t.on), r(19, 12, 3, 6, t.on)],
  listening: (t) => [
    `<circle cx="16" cy="16" r="14" stroke="${t.body}" stroke-width="2" stroke-opacity=".55"/>`,
    s32orb(t),
    r(9, 12, 4, 6, t.on),
    r(19, 12, 4, 6, t.on),
  ],
  thinking: (t) => [
    `<g transform="rotate(-105 16 16)"><circle cx="16" cy="16" r="14" stroke="${t.ink}" stroke-width="2" pathLength="100" stroke-dasharray="50 50"/></g>`,
    s32orb(t),
    r(12, 9, 3, 6, t.on),
    r(21, 11, 3, 3, t.on),
  ],
  acting: (t) => [
    s32orb(t),
    r(12, 12, 3, 6, t.on),
    r(21, 12, 3, 6, t.on),
    `<rect x="21" y="20" width="10" height="8" rx="2" fill="${t.ink}"/><path d="M23 22h6v1h-6zM23 25h4v1h-4z" fill="${t.page}"/>`,
  ],
  done: (t) => [
    s32orb(t),
    `<path d="M10 17v-1a2 2 0 0 1 4 0v1M18 17v-1a2 2 0 0 1 4 0v1" stroke="${t.on}" stroke-width="2"/>`,
    `<circle cx="26" cy="25" r="5" fill="${t.ink}"/><path d="M23.75 25l1.75 1.75 3-3.5" stroke="${t.page}" stroke-width="1.75"/>`,
  ],
  sleeping: (t) => [
    s32orb(t),
    `<path d="M10 16a2 2 0 0 0 4 0M18 16a2 2 0 0 0 4 0" stroke="${t.on}" stroke-width="2"/><path d="M25 3h5l-5 6h5" stroke="${t.quiet}" stroke-width="2"/>`,
  ],
  error: (t) => [
    `<circle transform="rotate(-75 16 16)" cx="16" cy="16" r="14" stroke="${t.err}" stroke-width="2" pathLength="100" stroke-dasharray="66.7 33.3"/>`,
    `<g transform="rotate(-10 16 16)">${s32orb(t)}<circle cx="12" cy="15" r="1.75" fill="${t.on}"/><circle cx="20" cy="15" r="1.25" fill="${t.on}"/><path d="M12 21q2-2 4 0t4 0" stroke="${t.on}" stroke-width="1.75"/></g>`,
  ],
};
export const small = (name, theme) => svg(32, 32, SMALL[name](THEMES[theme]));

/* ---------- micro, 16 grid: standalone Hum from 16 to 47 px. The orb fills the box; eyes are whole pixels ---------- */
export const MICRO = {
  idle: (t) => [
    `<circle cx="8" cy="8" r="8" fill="${t.body}"/>`,
    `<rect x="4" y="5" width="2" height="4" rx="1" fill="${t.on}"/><rect x="10" y="5" width="2" height="4" rx="1" fill="${t.on}"/>`,
  ],
  done: (t) => [
    `<circle cx="8" cy="8" r="8" fill="${t.body}"/>`,
    `<path d="M4 6h2v1h1v2h-1v-2h-2v2h-1v-2h1zM10 6h2v1h1v2h-1v-2h-2v2h-1v-2h1z" fill="${t.on}"/>`,
  ],
};
export const micro = (name, theme) => svg(16, 16, MICRO[name](THEMES[theme]));

/* ---------- one colour (stamps, engraving, template images): the eyes are holes ---------- */
export const mono = (c) =>
  svg(128, 128, [
    `<path fill="${c}" fill-rule="evenodd" d="M64 20a44 44 0 1 1 0 88 44 44 0 1 1 0-88zM44 57v10a6 6 0 0 0 12 0v-10a6 6 0 0 0-12 0zM72 57v10a6 6 0 0 0 12 0v-10a6 6 0 0 0-12 0z"/>`,
  ]);

/* ---------- lockups: Hum's orb takes the mark's 224 box; the wordmark is the official one ---------- */
const bigOrb = (t, x, y, d) =>
  `<g transform="translate(${n(x - (64 * d) / 88)} ${n(y - (64 * d) / 88)}) scale(${(d / 88).toFixed(4)})">${orb(t)}${eye(t, 50, 62)}${eye(t, 78, 62)}</g>`;
export const LOCKUPS = {
  horizontal: (t) => svg(700, 256, [bigOrb(t, 128, 128, 224), WORD(t.ink)]),
  stacked: (t) =>
    svg(480, 520, [
      bigOrb(t, 240, 144, 256),
      `<g transform="translate(-243.5 291)">${WORD(t.ink)}</g>`,
    ]),
  /* the official logo, untouched, with Hum beside it across a hairline */
  companion: (t) =>
    svg(1020, 256, [
      `<path fill="${t.ink}" d="${MARK}"/><circle cx="128" cy="128" r="34" fill="${t.body}"/>`,
      WORD(t.ink),
      `<path d="M760 40V216" stroke="${t.quiet}" stroke-width="4" stroke-opacity=".4"/>`,
      bigOrb(t, 908, 128, 176),
    ]),
};

/* ---------- icon options. Tiles: 256 box, radius 56 (the site icon's tile, app/icon.svg) ---------- */
const D = THEMES.dark;
const tile = (c, shape) =>
  shape === 'square'
    ? `<rect width="256" height="256" fill="${c}"/>`
    : `<rect width="256" height="256" rx="56" fill="${c}"/>`;
const tile32 = (c) => `<rect width="32" height="32" rx="7" fill="${c}"/>`;
const markOnTile = `<path fill="${CREAM}" transform="translate(28 28) scale(.78)" d="${MARK}"/><circle cx="128" cy="128" r="27" fill="${D.body}"/>`;
export const ICONS = {
  /* A: the current site icon, for comparison only */
  a: {
    large: (s) => svg(256, 256, [tile(COAL, s), markOnTile]),
    small: () => svg(256, 256, [tile(COAL), markOnTile]),
  },
  /* B: Hum on the coal tile */
  b: {
    large: (s) => svg(256, 256, [tile(COAL, s), bigOrb(D, 128, 128, 184)]),
    small: () =>
      svg(32, 32, [
        tile32(COAL),
        `<circle cx="16" cy="16" r="13" fill="${D.body}"/>`,
        `<rect x="8" y="10" width="4" height="8" rx="2" fill="${COAL}"/><rect x="20" y="10" width="4" height="8" rx="2" fill="${COAL}"/>`,
      ]),
  },
  /* C: Hum inside its halo, cut where the mark is cut */
  c: {
    large: (s) =>
      svg(256, 256, [
        tile(COAL, s),
        `<circle transform="rotate(-105 128 128)" cx="128" cy="128" r="88" stroke="${CREAM}" stroke-width="16" stroke-linecap="butt" pathLength="360" stroke-dasharray="300 60"/>`,
        bigOrb(D, 128, 128, 130),
      ]),
    small: () =>
      svg(32, 32, [
        tile32(COAL),
        `<circle transform="rotate(-105 16 16)" cx="16" cy="16" r="13" stroke="${CREAM}" stroke-width="2" stroke-linecap="butt" pathLength="360" stroke-dasharray="300 60"/>`,
        `<circle cx="16" cy="16" r="10" fill="${D.body}"/>`,
        `<rect x="10" y="12" width="4" height="6" rx="1.5" fill="${COAL}"/><rect x="18" y="12" width="4" height="6" rx="1.5" fill="${COAL}"/>`,
      ]),
  },
  /* D: close-up, the tile is Hum */
  d: {
    large: (s) =>
      svg(256, 256, [
        tile(D.body, s),
        `<rect x="52" y="78" width="42" height="78" rx="21" fill="${COAL}"/><rect x="162" y="78" width="42" height="78" rx="21" fill="${COAL}"/>`,
      ]),
    small: () =>
      svg(32, 32, [
        tile32(D.body),
        `<rect x="6" y="10" width="6" height="10" rx="3" fill="${COAL}"/><rect x="20" y="10" width="6" height="10" rx="3" fill="${COAL}"/>`,
      ]),
  },
};

/* ---------- stickers: dark-theme Hum in fixed colours, a coal die-cut border (8.4:1 against the orb; cream would be 1.9:1) ---------- */
const S = THEMES.dark;
const cut = (shapes) => `<g fill="${COAL}" stroke="${COAL}" stroke-width="12">${shapes}</g>`;
const CUT_ORB = '<circle cx="64" cy="64" r="44"/>';
const BARS = [
  [4, 12],
  [-8, 22],
  [-20, 14],
]
  .flatMap(([x, h]) => [`M${x} ${64 - h}V${64 + h}`, `M${128 - x} ${64 - h}V${64 + h}`])
  .join('');
const sticker = (w, body) => {
  const x = (128 - w) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} 128" width="${w * 4}" height="512" fill="none" stroke-linecap="round" stroke-linejoin="round">\n${body.join('\n')}\n</svg>\n`;
};
export const STICKERS = {
  hello: () => sticker(128, [cut(CUT_ORB), ...POSES.idle(S).slice(1)]),
  done: () =>
    sticker(128, [
      cut(`${CUT_ORB}<circle cx="101" cy="98" r="12"/>`),
      orb(S),
      happy(S),
      smile(S),
      badge(S),
    ]),
  sleeping: () =>
    sticker(136, [
      cut(`${CUT_ORB}<path d="M96 26h13l-9 12h9M108 10h11l-11 12h11z"/>`),
      orb(S),
      `<path d="M43 66q7 6 14 0M71 66q7 6 14 0" stroke="${COAL}" stroke-width="5"/><path d="M98 28h7l-7 8h7M109 11h9l-9 10h9" stroke="${CREAM}" stroke-width="3.5"/>`,
    ]),
  singing: () =>
    sticker(192, [
      `<rect x="-32" y="12" width="192" height="104" rx="52" fill="${COAL}"/>`,
      `<path d="${BARS}" stroke="${S.body}" stroke-width="5"/>`,
      orb(S),
      eye(S, 50, 60, 13.44, 25.52),
      eye(S, 78, 60, 13.44, 25.52),
      `<path d="M58 79q6 15.7 12 0z" fill="${COAL}"/>`,
    ]),
};
export { COAL, CREAM };

/* ---------- scene: Hum singing inside its spectrum (the v7 band, simplified). 560 x 280 ---------- */
export const band = (theme) => {
  const t = THEMES[theme];
  const heights = [78, 104, 62, 92, 44, 66, 30, 40, 18, 12];
  const d = heights
    .map((h, i) => [140 + 14 * i, h])
    .filter(([x]) => x <= 272)
    .flatMap(([x, h]) => [280 - x, 280 + x].map((cx) => `M${cx} ${140 - h}V${140 + h}`))
    .join('');
  return svg(560, 280, [
    `<path d="${d}" stroke="${t.body}" stroke-width="5"/>`,
    `<g transform="translate(152 12) scale(2)">${POSES.singing(t).slice(1).join('')}</g>`,
  ]);
};
