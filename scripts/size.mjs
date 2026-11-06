// Prints gzip sizes of what the browser must load for /en/ (eager) and what is lazy.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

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

export async function measure(locale = 'en') {
  const html = await readFile(join(out, locale, 'index.html'));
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
  for (const file of allJs) totalJs += gz(await readFile(file));
  return {
    html: gz(html),
    eagerJs: eager.js,
    eagerCss: eager.css,
    lazyJs: totalJs - eager.js,
    totalJs,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const locale of ['en', 'pl']) {
    const m = await measure(locale);
    console.log(
      `/${locale}/  html ${kb(m.html)} gz | eager JS ${kb(m.eagerJs)} gz | eager CSS ${kb(m.eagerCss)} gz | lazy JS ${kb(m.lazyJs)} gz`,
    );
  }
}
