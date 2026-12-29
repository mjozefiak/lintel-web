// Runs after `next build` (see the `build` script): turns `out/` into a deployable Cloudflare Pages
// bundle. Writes `_headers` (one CSP per page, with the hashes of that page's inline scripts),
// `_redirects` and `.well-known/security.txt`, and removes `sitemap.xml` unless the build is live
// (SITE_LIVE=1). Moves the test pages to `.next/fixtures/`, so no build can deploy them, and in a build
// with the legacy look the pages, sharing images and icons that only v7 has to `.next/v7-only/`.
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readAppcast } from './lib/appcast.mjs';
import { appRepo, configuredAppRepo } from './lib/app-repo.mjs';
import { isValidRepo } from './lib/releases.mjs';
import { sitePaths, v7OnlyPaths } from '../content/pages.ts';
import { publicationDateProblem } from '../content/privacy.ts';
import { V7_ASSET_FOLDERS } from '../lib/design-assets.ts';
import { siteUrl } from '../lib/site.ts';
import {
  MOVED_PAGES,
  buildCsp,
  buildHeaders,
  buildMovedStub,
  buildRedirects,
  headerProblems,
  headerWarnings,
  inlineScriptHashes,
  movedStubFile,
  parseHeaders,
  securityTxt,
  staticFolderOf,
} from './lib/headers.mjs';

// OUT_DIR lets the unit tests run this against a small fixture instead of the real export.
const out = process.env.OUT_DIR
  ? resolve(process.env.OUT_DIR)
  : join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out');
const live = process.env.SITE_LIVE === '1';
// The canonical origin of the pages: a SITE_URL that is no http(s) origin means the default, here
// as in every page (lib/site.ts). It feeds security.txt and the stub of the moved page.
const site = siteUrl(process.env);
const configuredRepo = configuredAppRepo(process.env);
const repo = appRepo(process.env);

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

// The stubs of moved pages are written below, after the export is checked; clear last build's.
for (const moved of MOVED_PAGES) await rm(join(out, movedStubFile(moved)), { force: true });

// The test pages (`app/<locale>/fixtures/`) go next to `out/`, where only the test server reads them.
const fixtures = join(out, '..', '.next', 'fixtures');
await rm(fixtures, { recursive: true, force: true });
const fixturePages = [];
for (const locale of ['en', 'pl']) {
  const built = join(out, locale, 'fixtures');
  let html;
  try {
    html = await readFile(join(built, 'index.html'), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    continue;
  }
  // Test pages can have pages of their own below (`fixtures/journey/`), each with its own script hashes.
  const found = [{ path: `/${locale}/fixtures/`, html }];
  for (const file of await walk(built)) {
    const below = relative(built, dirname(file)).split(sep).join('/');
    if (below && file.endsWith(`${sep}index.html`))
      found.push({ path: `/${locale}/fixtures/${below}/`, html: await readFile(file, 'utf8') });
  }
  await mkdir(join(fixtures, locale), { recursive: true });
  await rename(built, join(fixtures, locale, 'fixtures'));
  for (const page of found)
    fixturePages.push({ path: page.path, csp: buildCsp(inlineScriptHashes(page.html)) });
}

// D1: Next exports every route, also those of pages that only the new look has. Without the v7 flag they
// go next to `out/`, so production cannot serve them. The registry decides which they are.
const v7Only = join(out, '..', '.next', 'v7-only');
await rm(v7Only, { recursive: true, force: true });
// The same goes for the v7 pictures and icons (step 5.2), which `public/` puts into every export.
const v7OnlyFiles = process.env.NEXT_PUBLIC_SITE_DESIGN === 'v7' ? [] : V7_ASSET_FOLDERS;
// Sorted, so a folder moves before the pages below it.
for (const path of [...v7OnlyPaths, ...v7OnlyFiles].sort()) {
  const target = join(v7Only, path);
  await mkdir(dirname(target), { recursive: true });
  try {
    await rename(join(out, path), target);
  } catch (error) {
    // Not in the export, or it went with the page above it.
    if (error.code !== 'ENOENT') throw error;
  }
}

const htmlFiles = (await walk(out)).filter((f) => f.endsWith('.html'));
const exported = new Set(htmlFiles.map((file) => relative(out, file).split(sep).join('/')));
// Exactly these HTML files may exist: `/`, the 404 page and the published pages of the registry. A
// page that is not published yet must not reach production by an accident of the export, and a
// missing one must not pass for a page without scripts (without 404.html the `/*` policy would
// silently allow no script hash at all, and without the root index.html `/` would get that policy
// and no cache rule). The unit tests of the header limits name more pages, which is only possible
// against a fixture (OUT_DIR).
const extra = process.env.OUT_DIR ? (process.env.POSTBUILD_EXTRA_PAGES ?? '').split(',') : [];
const required = [
  '404.html',
  'index.html',
  ...[...sitePaths, ...extra].filter(Boolean).map((path) => `${path.slice(1)}index.html`),
];
const expected = new Set(required);
const missing = required.filter((file) => !exported.has(file));
if (missing.length > 0) throw new Error(`missing from the export: ${missing.join(', ')}`);
// Cloudflare serves `x.html` at `/x`, where no page rule would match and the browser would block
// the page's scripts. The export only writes index.html files (`trailingSlash`).
for (const rel of exported)
  if (rel !== '404.html' && !/(^|\/)index\.html$/.test(rel))
    throw new Error(`${rel}: expected index.html files and one 404.html, so no CSP rule fits it.`);
// A page below a static folder would get that folder's cache rule as well as its own.
for (const rel of exported) {
  const folder =
    rel === '404.html' ? undefined : staticFolderOf(`/${rel.replace(/index\.html$/, '')}`);
  if (folder)
    throw new Error(
      `${rel}: lies in ${folder}, which has its own Cache-Control rule, so it cannot be a page.`,
    );
}
const unexpected = [...exported].filter((file) => !expected.has(file));
if (unexpected.length > 0)
  throw new Error(
    `not a published page of content/pages.ts, so it must not be deployed: ${unexpected.join(', ')}`,
  );

const pages = [];
let notFoundHashes = [];
let scripts = 0;
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const hashes = inlineScriptHashes(html);
  scripts += hashes.length;
  const rel = relative(out, file).split(sep).join('/');
  // LIN-117: the privacy policy may not go out without its date, or with a day that cannot be right. Only
  // the production deploy sets RELEASE_STRICT (deploy.yml), so previews and local builds show what they have.
  if (process.env.RELEASE_STRICT === '1') {
    const date = html.includes('data-missing-date')
      ? ''
      : html.match(/<time data-publication-date="" dateTime="([^"]*)"/i)?.[1];
    const problem = date !== undefined && publicationDateProblem(date);
    if (problem)
      throw new Error(
        `${rel}: the publication date of the privacy policy ${problem} (privacyUpdatedOn in content/privacy.ts), so this production build stops.`,
      );
  }
  // 404.html is served for unknown paths, so its policy is the `/*` one and it gets no path rule.
  if (rel === '404.html') {
    notFoundHashes = hashes;
    continue;
  }
  pages.push({ path: `/${rel.replace(/index\.html$/, '')}`, csp: buildCsp(hashes) });
}

// The update feed (a release asset of the app repository), copied byte for byte. Guarantees:
// without GITHUB_REPO (local and PR builds) no feed is written and a warning is printed; the deploy
// workflow refuses an empty repository variable and checks that a live feed is not dropped. With
// GITHUB_REPO set, a GitHub failure or a download that does not match its metadata fails the build.
// The feed starts at the selected DMG release. With no eligible feed, the URL is a 404. Nothing is
// fetched here: `lookup-release.mjs` did that before `next build`.
let appcast = false;
await rm(join(out, 'appcast.xml'), { force: true });
if (!configuredRepo) {
  console.warn('postbuild: GITHUB_REPO is not set, /appcast.xml is not written.');
} else {
  if (!isValidRepo(configuredRepo))
    throw new Error(
      'GITHUB_REPO is not in the form owner/name, so the update feed cannot be read.',
    );
  const found = readAppcast(process.env);
  if (found) {
    await writeFile(join(out, 'appcast.xml'), found.bytes);
    appcast = true;
    console.log(`postbuild: /appcast.xml from ${found.tag} (${found.bytes.length} bytes)`);
  } else if (found === null) {
    console.log(
      'postbuild: no eligible release has an uploaded appcast.xml asset, no feed written.',
    );
  }
}

const headers = buildHeaders({ csp: buildCsp(notFoundHashes), live, pages, appcast });
const problems = headerProblems(headers);
if (problems.length > 0)
  throw new Error(`_headers is not valid for Cloudflare Pages: ${problems.join('; ')}`);
for (const warning of headerWarnings(headers)) console.warn(`postbuild: ${warning}`);
await writeFile(join(out, '_headers'), headers);
// The same rules a deployed page would get, in a file of their own that is not deployed either.
if (fixturePages.length > 0)
  await writeFile(
    join(fixtures, '_headers'),
    buildHeaders({ csp: buildCsp(notFoundHashes), live, pages: fixturePages }),
  );
await writeFile(join(out, '_redirects'), buildRedirects());
// The file behind each moved page's old address, for the encoded forms no redirect rule matches. It
// has no page rule, so it is served under the `/*` policy of the 404 page, which its markup needs.
for (const moved of MOVED_PAGES) {
  await mkdir(dirname(join(out, movedStubFile(moved))), { recursive: true });
  await writeFile(join(out, movedStubFile(moved)), buildMovedStub({ to: moved.to, site }));
}
await mkdir(join(out, '.well-known'), { recursive: true });
await writeFile(join(out, '.well-known', 'security.txt'), securityTxt({ site, repo }));
if (!live) await rm(join(out, 'sitemap.xml'), { force: true });
console.log(
  `postbuild: ${scripts} inline scripts hashed across ${htmlFiles.length} pages, ${parseHeaders(headers).length} header rules, live=${live}`,
);
