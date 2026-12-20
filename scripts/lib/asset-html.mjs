import { ogCopy } from '../../content/og.ts';

const MARK_PATH = 'M99.01 19.82A112 112 0 1 1 19.82 99.01L64.25 110.92A66 66 0 1 0 110.92 64.25Z';
const FONT = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Helvetica, Arial, sans-serif`;

const mark = (size, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256" ${extra}><path fill="#F1EEE9" transform="translate(28 28) scale(.78)" d="${MARK_PATH}"/><circle cx="128" cy="128" r="27" fill="#6BBDAB"/></svg>`;

export function renderOg(locale) {
  const { brand, line1, line2, sub } = ogCopy[locale];
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#161310;color:#F1EEE9;font-family:${FONT};position:relative;overflow:hidden}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(107,189,171,.10) 0 1px,transparent 1px 7px)}
.mark{position:absolute;right:-50px;top:50px;opacity:.95}
.brand{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:600;letter-spacing:-.02em}
h1{position:absolute;left:72px;top:210px;font-size:124px;line-height:1.02;font-weight:300;letter-spacing:-.05em}
h1 span{display:block;color:#6BBDAB}
p{position:absolute;left:72px;bottom:64px;font-size:31px;color:#C2BAAE;letter-spacing:-.01em}
</style><div class="scan"></div><div class="mark">${mark(520)}</div>
<div class="brand">${mark(56)}<span>${brand}</span></div>
<h1>${line1}<span>${line2}</span></h1><p>${sub}</p>`;
}

export const iconHtml = (size) =>
  `<!doctype html><style>*{margin:0}body{width:${size}px;height:${size}px;background:#161310}</style>${mark(size)}`;
