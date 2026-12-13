// Minimal static server for the exported site (`out/`). No dependencies. With `E2E_FIXTURES=1` it also
// serves the test pages that `scripts/postbuild.mjs` moved to `.next/fixtures/`.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, normalize, relative, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { headersFor, parseHeaders, parseRedirects } from './lib/headers.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out');
const fixtures = join(root, '..', '.next', 'fixtures');
// Only the test pages themselves come from the second folder, never its `_headers`.
const rootFor = (pathname) =>
  process.env.E2E_FIXTURES === '1' && /^\/(en|pl)\/fixtures(\/|$)/.test(pathname) ? fixtures : root;
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? '127.0.0.1';
// Cloudflare Pages serves Brotli or gzip; so does this server, so Lighthouse measures the bytes a
// visitor downloads. `COMPRESS=0` serves raw bytes (the Phase 0 and 1 lab setup) for comparison.
const compress = process.env.COMPRESS !== '0';
const compressible = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg)/;
const encoded = new Map();

function encode(file, body, type, accept) {
  if (!compress || !compressible.test(type)) return { body };
  const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!encoding) return { body };
  const key = `${encoding}:${file}`;
  let out = encoded.get(key);
  if (!out) {
    out =
      encoding === 'br'
        ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
        : gzipSync(body, { level: 9 });
    encoded.set(key, out);
  }
  return { body: out, encoding };
}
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
    file = join(rootFor(safe), safe);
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
    return headersFor(
      parseHeaders(await readFile(join(rootFor(pathname), '_headers'), 'utf8')),
      pathname,
    );
  } catch {
    return {};
  }
}

// The generated `_redirects`. Like on Cloudflare Pages, a redirect wins over a file at the same path.
async function redirectFor(pathname) {
  try {
    const rules = parseRedirects(await readFile(join(root, '_redirects'), 'utf8'));
    return rules.find((rule) => rule.from === pathname);
  } catch {
    return undefined;
  }
}

// Cloudflare Pages serves a page at one URL only, so `/en` and `/en/index.html` redirect to `/en/`
// (ADR 0003), also when they are percent-encoded, so the target comes from the file. It serves any
// URL that ends in a slash, encoded or not, as it is. Null when already there.
function canonicalPath(pathname, file) {
  if (basename(file) !== 'index.html' || decodeURIComponent(pathname).endsWith('/')) return null;
  const directory = relative(root, dirname(file)).split(sep).join('/');
  return directory ? `/${directory}/` : '/';
}

// Cloudflare joins repeated slashes before it looks up the file and the header rules (checked on a
// preview and on production, ADR 0003), so `/pl//informacje-prawne/` is the page with its own
// policy, not a redirect. The origin is prepended, not passed as a base, because `//en/` would name
// a host.
function requestUrl(target) {
  const { pathname, search } = new URL(`http://localhost${target}`);
  return { pathname: pathname.replace(/\/{2,}/g, '/'), search };
}

createServer(async (req, res) => {
  let file = null;
  let pathname = '/';
  let search = '';
  try {
    ({ pathname, search } = requestUrl(req.url ?? '/'));
    file = await resolveFile(pathname);
  } catch {
    // a malformed request must never take the server down
  }
  const redirect = await redirectFor(pathname);
  if (redirect) {
    // Cloudflare's asset server adds the matching `_headers` rules to a redirect as well (ADR 0003),
    // so this one does too.
    res.writeHead(redirect.status, {
      ...(await deployedHeaders(pathname)),
      location: `${redirect.to}${search}`,
    });
    res.end();
    return;
  }
  if (!file) {
    const notFound = await readFile(join(root, '404.html')).catch(() => Buffer.from('Not found'));
    res.writeHead(404, {
      'content-type': 'text/html; charset=utf-8',
      ...(await deployedHeaders(pathname)),
      // Cloudflare overrides whatever a matching rule says on a 404 (ADR 0003).
      'cache-control': 'no-store',
    });
    res.end(notFound);
    return;
  }
  const canonical = canonicalPath(pathname, file);
  if (canonical) {
    res.writeHead(308, { ...(await deployedHeaders(pathname)), location: canonical + search });
    res.end();
    return;
  }
  const type = types[extname(file)] ?? 'application/octet-stream';
  const { body, encoding } = encode(
    file,
    await readFile(file),
    type,
    String(req.headers['accept-encoding'] ?? ''),
  );
  res.writeHead(200, {
    'content-type': type,
    vary: 'accept-encoding',
    ...(encoding ? { 'content-encoding': encoding } : {}),
    ...(await deployedHeaders(pathname)),
  });
  res.end(body);
}).listen(port, host, () => console.log(`serving out/ on http://${host}:${port}`));
