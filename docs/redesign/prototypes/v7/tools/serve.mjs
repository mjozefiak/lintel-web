// Static gzip server for docs/redesign (so ../../mascot-v2/ resolves). Usage: node serve.mjs [port]
import http from 'http'; import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import url from 'url';
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../..');
const port = +process.argv[2] || 4317;
const STUB = process.argv.includes('--stub-mascot'); // serve tools/mascot-v2-example for /mascot-v2/index.js when the real one is absent
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webm': 'video/webm' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (STUB && p === '/mascot-v2/index.js' && !fs.existsSync(f)) f = path.join(ROOT, 'prototypes/v7/tools/mascot-v2-example/index.js');
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
  const ext = path.extname(f); const body = fs.readFileSync(f);
  const h = { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-cache' };
  if (/gzip/.test(req.headers['accept-encoding'] || '') && /html|js|css|svg|json/.test(ext)) { h['content-encoding'] = 'gzip'; res.writeHead(200, h); return res.end(zlib.gzipSync(body)); }
  res.writeHead(200, h); res.end(body);
}).listen(port, '127.0.0.1', () => console.log('serving', ROOT, 'on', port));
