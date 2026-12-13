// Runs after `next build` (see the `build` script): turns `out/` into a deployable Cloudflare Pages
// bundle. Writes `_headers` (with CSP script hashes computed from the built HTML), `_redirects` and
// `.well-known/security.txt`, and removes `sitemap.xml` unless the build is live (SITE_LIVE=1).
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAppcast } from './lib/appcast.mjs';
import { isValidRepo } from './lib/releases.mjs';
import {
  buildCsp,
  buildHeaders,
  buildRedirects,
  headerProblems,
  inlineScriptHashes,
  securityTxt,
} from './lib/headers.mjs';

// OUT_DIR lets the unit tests run this against a small fixture instead of the real export.
const out = process.env.OUT_DIR
  ? resolve(process.env.OUT_DIR)
  : join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out');
const live = process.env.SITE_LIVE === '1';
const site = new URL(process.env.SITE_URL || 'https://lintelapp.com').origin;
// Same fallback as lib/release.ts: the repository named by the committed release snapshot.
const snapshot = JSON.parse(
  await readFile(
    join(fileURLToPath(new URL('.', import.meta.url)), '..', 'release.snapshot.json'),
    'utf8',
  ),
);
const repo = isValidRepo(process.env.GITHUB_REPO) ? process.env.GITHUB_REPO : snapshot.repo;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return nested.flat();
}

// Next also writes the 404 page to /404/ and /_not-found/, where it would answer 200 (a soft 404).
await rm(join(out, '404'), { recursive: true, force: true });
await rm(join(out, '_not-found', 'index.html'), { force: true });
await rm(join(out, '_not-found', 'index.txt'), { force: true });

const htmlFiles = (await walk(out)).filter((f) => f.endsWith('.html'));
const hashes = [];
const htmlPaths = [];
for (const file of htmlFiles) {
  hashes.push(...inlineScriptHashes(await readFile(file, 'utf8')));
  const rel = relative(out, file).split(sep).join('/');
  // 404 pages are served for unknown paths, so they get no path rule of their own.
  if (rel === '404.html') continue;
  htmlPaths.push(rel === 'index.html' ? '/' : `/${rel.replace(/index\.html$/, '')}`);
}

// The update feed (a release asset of the app repository), copied byte for byte. Guarantees:
// without GITHUB_REPO (local and PR builds) no feed is written and a warning is printed; the deploy
// workflow refuses an empty repository variable and checks that a live feed is not dropped. With
// GITHUB_REPO set, a GitHub failure or a download that does not match its metadata fails the build.
// The feed starts at the selected DMG release. With no eligible feed, the URL is a 404.
let appcast = false;
await rm(join(out, 'appcast.xml'), { force: true });
if (!process.env.GITHUB_REPO) {
  console.warn('postbuild: GITHUB_REPO is not set, /appcast.xml is not written.');
} else {
  if (!isValidRepo(process.env.GITHUB_REPO))
    throw new Error(
      'GITHUB_REPO is not in the form owner/name, so the update feed cannot be read.',
    );
  const found = await loadAppcast({
    repo: process.env.GITHUB_REPO,
    token: process.env.GITHUB_TOKEN,
    apiBase: process.env.APPCAST_API_BASE || undefined,
  });
  if (found) {
    await writeFile(join(out, 'appcast.xml'), found.bytes);
    appcast = true;
    console.log(`postbuild: /appcast.xml from ${found.tag} (${found.bytes.length} bytes)`);
  } else {
    console.log(
      'postbuild: no eligible release has an uploaded appcast.xml asset, no feed written.',
    );
  }
}

const headers = buildHeaders({ csp: buildCsp(hashes), live, htmlPaths, appcast });
const problems = headerProblems(headers);
if (problems.length > 0)
  throw new Error(`_headers is not valid for Cloudflare Pages: ${problems.join('; ')}`);
await writeFile(join(out, '_headers'), headers);
await writeFile(join(out, '_redirects'), buildRedirects());
await mkdir(join(out, '.well-known'), { recursive: true });
await writeFile(join(out, '.well-known', 'security.txt'), securityTxt({ site, repo }));
if (!live) await rm(join(out, 'sitemap.xml'), { force: true });
console.log(
  `postbuild: ${hashes.length} inline scripts hashed across ${htmlFiles.length} pages, live=${live}`,
);
