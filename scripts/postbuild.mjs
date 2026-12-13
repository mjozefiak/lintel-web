// Runs after `next build` (see the `build` script): turns `out/` into a deployable Cloudflare Pages
// bundle. Writes `_headers` (one CSP per page, with the hashes of that page's inline scripts),
// `_redirects` and `.well-known/security.txt`, and removes `sitemap.xml` unless the build is live
// (SITE_LIVE=1).
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAppcast } from './lib/appcast.mjs';
import { isValidRepo } from './lib/releases.mjs';
import { sitePaths } from '../content/pages.ts';
import {
  buildCsp,
  buildHeaders,
  buildRedirects,
  headerProblems,
  headerWarnings,
  inlineScriptHashes,
  parseHeaders,
  securityTxt,
  staticFolderOf,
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
// A missing page must not pass for one without scripts: without 404.html the `/*` policy would
// silently allow no script hash at all, and without the root index.html `/` would get that policy and
// no cache rule.
const exported = new Set(htmlFiles.map((file) => relative(out, file).split(sep).join('/')));
const missing = [
  '404.html',
  'index.html',
  ...sitePaths.map((path) => `${path.slice(1)}index.html`),
].filter((file) => !exported.has(file));
if (missing.length > 0) throw new Error(`missing from the export: ${missing.join(', ')}`);

const pages = [];
let notFoundHashes = [];
let scripts = 0;
for (const file of htmlFiles) {
  const hashes = inlineScriptHashes(await readFile(file, 'utf8'));
  scripts += hashes.length;
  const rel = relative(out, file).split(sep).join('/');
  // 404.html is served for unknown paths, so its policy is the `/*` one and it gets no path rule.
  if (rel === '404.html') {
    notFoundHashes = hashes;
    continue;
  }
  // Cloudflare serves `x.html` at `/x`, where no page rule would match and the browser would block
  // the page's scripts. The export only writes index.html files (`trailingSlash`).
  if (!/(^|\/)index\.html$/.test(rel))
    throw new Error(`${rel}: expected index.html files and one 404.html, so no CSP rule fits it.`);
  const path = `/${rel.replace(/index\.html$/, '')}`;
  // A page below a static folder would get that folder's cache rule as well as its own.
  const folder = staticFolderOf(path);
  if (folder)
    throw new Error(
      `${rel}: lies in ${folder}, which has its own Cache-Control rule, so it cannot be a page.`,
    );
  pages.push({ path, csp: buildCsp(hashes) });
}

// The update feed (a release asset of the app repository), copied byte for byte. Guarantees:
// without GITHUB_REPO (local and PR builds) no feed is written and a warning is printed; the deploy
// workflow refuses an empty repository variable and checks that a live feed is not dropped. With
// GITHUB_REPO set, a GitHub failure or a download that does not match its metadata fails the build.
// No release carrying an `appcast.xml` asset means no feed and a 404.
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
    console.log('postbuild: no published release has an appcast.xml asset, no feed written.');
  }
}

const headers = buildHeaders({ csp: buildCsp(notFoundHashes), live, pages, appcast });
const problems = headerProblems(headers);
if (problems.length > 0)
  throw new Error(`_headers is not valid for Cloudflare Pages: ${problems.join('; ')}`);
for (const warning of headerWarnings(headers)) console.warn(`postbuild: ${warning}`);
await writeFile(join(out, '_headers'), headers);
await writeFile(join(out, '_redirects'), buildRedirects());
await mkdir(join(out, '.well-known'), { recursive: true });
await writeFile(join(out, '.well-known', 'security.txt'), securityTxt({ site, repo }));
if (!live) await rm(join(out, 'sitemap.xml'), { force: true });
console.log(
  `postbuild: ${scripts} inline scripts hashed across ${htmlFiles.length} pages, ${parseHeaders(headers).length} header rules, live=${live}`,
);
