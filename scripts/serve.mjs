// Minimal static server for the exported site (`out/`). No dependencies.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { headersFor, parseHeaders } from './lib/headers.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out');
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

async function resolveFile(pathname) {
  let file;
  try {
    const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
    file = join(root, safe);
    const info = await stat(file);
    if (info.isDirectory()) file = join(file, 'index.html');
    await stat(file);
    return file;
  } catch {
    return null;
  }
}

// Applies the generated `_headers` the way Cloudflare Pages does, so end-to-end tests and Lighthouse
// see the real CSP and cache policy (a script the policy forbids fails them, not just production).
async function deployedHeaders(pathname) {
  try {
    return headersFor(parseHeaders(await readFile(join(root, '_headers'), 'utf8')), pathname);
  } catch {
    return {};
  }
}

createServer(async (req, res) => {
  let file = null;
  let pathname = '/';
  try {
    pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
    file = await resolveFile(pathname);
  } catch {
    // a malformed request must never take the server down
  }
  if (pathname === '/') {
    // `_redirects`: `/ /en/ 302`
    res.writeHead(302, { location: '/en/' });
    res.end();
    return;
  }
  if (!file) {
    const notFound = await readFile(join(root, '404.html')).catch(() => Buffer.from('Not found'));
    res.writeHead(404, {
      'content-type': 'text/html; charset=utf-8',
      ...(await deployedHeaders(pathname)),
    });
    res.end(notFound);
    return;
  }
  const headers = {
    'content-type': types[extname(file)] ?? 'application/octet-stream',
    ...(await deployedHeaders(pathname)),
  };
  res.writeHead(200, headers);
  res.end(await readFile(file));
}).listen(port, host, () => console.log(`serving out/ on http://${host}:${port}`));
