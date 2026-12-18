// Checks gzip sizes of eager assets and late JavaScript chunks for every published page.
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { publishedPages } from '../content/pages.ts';

const out = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out');
const gz = (buffer) => gzipSync(buffer, { level: 9 }).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return files.flat();
}

/** `page` is a directory below `out/` such as `en` or `pl/informacje-prawne`. */
export async function measure(page = 'en') {
  const html = await readFile(join(out, page, 'index.html'));
  const text = html.toString();
  // Scripts marked noModule are legacy polyfills that modern browsers never download.
  const referenced = new Set();
  for (const tag of text.matchAll(/<script\b([^>]*)>/g)) {
    const attrs = tag[1] ?? '';
    const src = attrs.match(/src="(\/_next\/static\/[^"]+\.js)"/);
    if (src?.[1] && !/noModule/i.test(attrs)) referenced.add(src[1]);
  }
  for (const link of text.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)) {
    const href = link[0].match(/href="(\/_next\/static\/[^"]+\.css)"/);
    if (href?.[1]) referenced.add(href[1]);
  }
  const eager = { js: 0, css: 0 };
  for (const url of referenced) {
    const size = gz(await readFile(join(out, url)));
    if (url.endsWith('.js')) eager.js += size;
    else eager.css += size;
  }
  const allJs = (await walk(join(out, '_next', 'static'))).filter((f) => f.endsWith('.js'));
  let totalJs = 0;
  let largestLazyChunk = 0;
  for (const file of allJs) {
    const size = gz(await readFile(file));
    totalJs += size;
    const url = `/${relative(out, file).split(sep).join('/')}`;
    if (!referenced.has(url)) largestLazyChunk = Math.max(largestLazyChunk, size);
  }
  return {
    largestLazyChunk,
    html: gz(html),
    eagerJs: eager.js,
    eagerCss: eager.css,
    lazyJs: totalJs - eager.js,
    totalJs,
  };
}

/** Export directories for every published page in both locales. */
export const SIZE_PAGES = publishedPages.flatMap(({ path }) =>
  Object.entries(path).map(([locale, slug]) => (slug ? `${locale}/${slug}` : locale)),
);

/** Byte budgets (spec step 0.11, ADR 0001): gzip sizes of what the browser must load for one page. */
export const BUDGETS = {
  html: 80 * 1024,
  eagerJs: 150 * 1024,
  eagerCss: 20 * 1024,
  largestLazyChunk: 45 * 1024,
};

/** Returns one message per exceeded budget (empty when the page is within all of them). */
export function budgetProblems(measured, budgets = BUDGETS) {
  return Object.entries(budgets)
    .filter(([key, limit]) => measured[key] > limit)
    .map(([key, limit]) => `${key} ${kb(measured[key])} exceeds ${kb(limit)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  let failed = false;
  for (const page of SIZE_PAGES) {
    const m = await measure(page);
    console.log(
      `/${page}/  html ${kb(m.html)} gz | eager JS ${kb(m.eagerJs)} gz | eager CSS ${kb(m.eagerCss)} gz | lazy JS ${kb(m.lazyJs)} gz (largest chunk ${kb(m.largestLazyChunk)})`,
    );
    if (!check) continue;
    for (const problem of budgetProblems(m)) {
      failed = true;
      console.error(`  budget: /${page}/ ${problem}`);
    }
  }
  if (failed) process.exit(1);
}
