// Minimal static server for the exported site (`out/`). No dependencies.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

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

createServer(async (req, res) => {
  let file = null;
  try {
    file = await resolveFile(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    // a malformed request must never take the server down
  }
  if (!file) {
    const notFound = await readFile(join(root, '404.html')).catch(() => Buffer.from('Not found'));
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(notFound);
    return;
  }
  const headers = { 'content-type': types[extname(file)] ?? 'application/octet-stream' };
  // STRICT_CSP=1 serves a style-strict policy so a probe can see violations (script policy is Phase 1.7).
  if (process.env.STRICT_CSP === '1')
    headers['content-security-policy'] =
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'";
  res.writeHead(200, headers);
  res.end(await readFile(file));
}).listen(port, host, () => console.log(`serving out/ on http://${host}:${port}`));
