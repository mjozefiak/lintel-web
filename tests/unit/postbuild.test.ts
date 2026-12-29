import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  existsSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MOVED_PAGES,
  buildCsp,
  buildMovedStub,
  buildRedirects,
  headersFor,
  inlineScriptHashes,
  parseHeaders,
} from '../../scripts/lib/headers.mjs';
import { locales, pagesOf, pathFor } from '@/content/pages';

const script = new URL('../../scripts/postbuild.mjs', import.meta.url).pathname;
/** The pages that a build with this look deploys. */
const pathsOf = (design?: string) =>
  pagesOf(design)
    .filter(({ published }) => published)
    .flatMap(({ id }) => locales.map((locale) => pathFor(locale, id)));
const sitePaths = pathsOf();
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture(paths = sitePaths) {
  // `out/` in a folder of its own: postbuild also writes `.next/fixtures/` next to it.
  const parent = mkdtempSync(join(tmpdir(), 'lintel-out-'));
  dirs.push(parent);
  const dir = join(parent, 'out');
  mkdirSync(dir);
  const page = (body: string) =>
    `<html><head><script>boot(1)</script></head><body>${body}<script type="application/ld+json">{}</script></body></html>`;
  for (const path of paths) {
    mkdirSync(join(dir, path), { recursive: true });
    writeFileSync(join(dir, path, 'index.html'), page(`<script>payload("${path}")</script>`));
  }
  writeFileSync(join(dir, 'index.html'), page('<script>payload("root")</script>'));
  writeFileSync(join(dir, '404.html'), page('<script>payload("404")</script>'));
  writeFileSync(join(dir, 'sitemap.xml'), '<urlset/>');
  return dir;
}

/**
 * `count` pages (the site's own first), each with its own payload script, plus `/` and the 404 page.
 * The extra ones are not in the registry, so `tryRun` names them to postbuild (`POSTBUILD_EXTRA_PAGES`,
 * which it honours only with an OUT_DIR).
 */
function manyPages(count: number) {
  const dir = fixture();
  const extra = Array.from(
    { length: count - sitePaths.length },
    (_, i) => `/${i % 2 ? 'pl' : 'en'}/section/page-${i >> 1}/`,
  );
  const paths = [...sitePaths, ...extra];
  for (const path of paths) {
    mkdirSync(join(dir, path), { recursive: true });
    writeFileSync(
      join(dir, path, 'index.html'),
      `<script>boot(1)</script><script>boot(2)</script><script>boot(3)</script><script>payload("${path}")</script>`,
    );
  }
  return { dir, paths, extra };
}

/**
 * What the caller's shell must not leak into postbuild: the origin of the site and everything that
 * makes it look a release up. With GITHUB_REPO and RELEASE_STRICT set, a fixture without a release
 * selection fails (BC §3: variable names and meanings). A test that wants one passes it itself. CI runs
 * these tests with the v7 flag set; here a build has the legacy look unless the test says otherwise.
 */
const clean = {
  NEXT_PUBLIC_SITE_DESIGN: '',
  SITE_LIVE: '',
  SITE_URL: '',
  GITHUB_REPO: '',
  GITHUB_TOKEN: '',
  RELEASE_STRICT: '',
  RELEASE_SELECTION_FILE: '',
  APPCAST_API_BASE: '',
};

/** Like `run`, but returns the exit status and the output instead of throwing. */
function tryRun(dir: string, extra: string[] = [], design = '') {
  const env = {
    ...process.env,
    ...clean,
    OUT_DIR: dir,
    NEXT_PUBLIC_SITE_DESIGN: design,
    POSTBUILD_EXTRA_PAGES: extra.join(','),
  };
  return spawnSync('node', [script], { env, encoding: 'utf8' });
}

function run(dir: string, env: Record<string, string>) {
  execFileSync('node', [script], {
    env: { ...process.env, ...clean, OUT_DIR: dir, ...env },
    stdio: 'pipe',
  });
}

describe('scripts/postbuild.mjs', () => {
  it('gives each page a CSP with its own inline scripts only and skips JSON-LD', () => {
    const dir = fixture();
    run(dir, {});
    const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
    for (const [file, path] of [
      ['en/index.html', '/en/'],
      ['index.html', '/'],
      ['404.html', '/anything'],
    ] as const) {
      const hashes = inlineScriptHashes(readFileSync(join(dir, file), 'utf8'));
      expect(hashes, file).toHaveLength(2);
      expect(headersFor(rules, path)['content-security-policy'], path).toBe(buildCsp(hashes));
    }
    expect(headersFor(rules, '/en/')['cache-control']).toBe('public, max-age=0, must-revalidate');
    expect(readFileSync(join(dir, '_redirects'), 'utf8')).toBe(buildRedirects());
    expect(readFileSync(join(dir, '.well-known', 'security.txt'), 'utf8')).toMatch(/^Contact: /m);
  });

  it('fits 66 pages into the Cloudflare limits, one CSP each', () => {
    const { dir, paths, extra } = manyPages(66);
    const result = tryRun(dir, extra);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).not.toContain('header rules are used');
    const text = readFileSync(join(dir, '_headers'), 'utf8');
    const rules = parseHeaders(text);
    // 66 pages, `/`, `/*` and three static folders
    expect(rules).toHaveLength(71);
    expect(Math.max(...text.split('\n').map((line) => line.length))).toBeLessThan(1000);
    const policies = new Set<string | undefined>();
    for (const path of paths) {
      const own = inlineScriptHashes(readFileSync(join(dir, path, 'index.html'), 'utf8'));
      expect(own).toHaveLength(4);
      const csp = headersFor(rules, path)['content-security-policy'];
      expect(csp, path).toBe(buildCsp(own));
      policies.add(csp);
    }
    expect(policies.size).toBe(66);
    expect(headersFor(rules, '/unknown/')['content-security-policy']).toBe(
      buildCsp(inlineScriptHashes(readFileSync(join(dir, '404.html'), 'utf8'))),
    );
  });

  it('moves the test pages out of out/, with the header rules they need', () => {
    const dir = fixture();
    const moved = join(dir, '..', '.next', 'fixtures');
    mkdirSync(join(moved, 'en', 'stale'), { recursive: true });
    for (const locale of ['en', 'pl']) {
      mkdirSync(join(dir, locale, 'fixtures'), { recursive: true });
      writeFileSync(
        join(dir, locale, 'fixtures', 'index.html'),
        `<script>boot(1)</script><script>payload("${locale} test")</script>`,
      );
      writeFileSync(join(dir, locale, 'fixtures', 'index.txt'), 'payload');
    }
    // A test page of its own below the first has its own scripts, so its own policy.
    mkdirSync(join(dir, 'en', 'fixtures', 'journey'), { recursive: true });
    writeFileSync(
      join(dir, 'en', 'fixtures', 'journey', 'index.html'),
      '<script>boot(1)</script><script>payload("en journey")</script>',
    );
    // Also in a live build: no build can deploy a test page.
    run(dir, { SITE_LIVE: '1' });

    const left = readdirSync(dir, { recursive: true, encoding: 'utf8' });
    expect(left.filter((file) => file.includes('fixtures'))).toEqual([]);
    expect(readFileSync(join(dir, '_headers'), 'utf8')).not.toContain('fixtures');

    expect(existsSync(join(moved, 'en', 'stale'))).toBe(false);
    const rules = parseHeaders(readFileSync(join(moved, '_headers'), 'utf8'));
    for (const locale of ['en', 'pl']) {
      const html = readFileSync(join(moved, locale, 'fixtures', 'index.html'), 'utf8');
      expect(existsSync(join(moved, locale, 'fixtures', 'index.txt'))).toBe(true);
      expect(headersFor(rules, `/${locale}/fixtures/`)['content-security-policy']).toBe(
        buildCsp(inlineScriptHashes(html)),
      );
    }
    const journey = readFileSync(join(moved, 'en', 'fixtures', 'journey', 'index.html'), 'utf8');
    const own = headersFor(rules, '/en/fixtures/journey/')['content-security-policy'];
    expect(own).toBe(buildCsp(inlineScriptHashes(journey)));
    expect(own).not.toBe(headersFor(rules, '/en/fixtures/')['content-security-policy']);
  });

  describe('the pages that only v7 has (D1)', () => {
    const only = ['en/dictation', 'pl/dyktowanie'];
    const legacy = ['en', 'pl', 'en/legal', 'pl/informacje-prawne'];
    const built = (dir: string, page: string) => existsSync(join(dir, page, 'index.html'));
    /** Next exports every route, whatever the look. */
    const everything = () => {
      const dir = fixture(pathsOf('v7'));
      for (const page of only) writeFileSync(join(dir, page, 'index.txt'), 'payload');
      return dir;
    };

    it.each(['', 'legacy', 'V7'])('are not deployed by a build with the flag "%s"', (design) => {
      const dir = everything();
      const moved = join(dir, '..', '.next', 'v7-only');
      mkdirSync(join(moved, 'en', 'stale'), { recursive: true });
      run(dir, { NEXT_PUBLIC_SITE_DESIGN: design });
      for (const page of only) {
        expect(existsSync(join(dir, page)), page).toBe(false);
        expect(existsSync(join(moved, page, 'index.txt')), page).toBe(true);
      }
      expect(existsSync(join(moved, 'en', 'stale'))).toBe(false);
      for (const page of legacy) expect(built(dir, page), page).toBe(true);
      const headers = readFileSync(join(dir, '_headers'), 'utf8');
      for (const page of only) expect(headers).not.toContain(page);
      for (const page of legacy) expect(headers).toContain(`\n/${page}/\n`);
    });

    it('are deployed by a v7 build, each with its header rule, and must be there', () => {
      const dir = everything();
      run(dir, { NEXT_PUBLIC_SITE_DESIGN: 'v7' });
      const headers = readFileSync(join(dir, '_headers'), 'utf8');
      for (const page of [...only, ...legacy]) {
        expect(built(dir, page), page).toBe(true);
        expect(headers).toContain(`\n/${page}/\n`);
      }
      const missing = tryRun(fixture(), [], 'v7');
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toMatch(/missing from the export: .*en\/dictation\/index\.html/);
    });
  });

  it('warns from 90 header rules and fails above 100', () => {
    // five rules are not pages: `/`, `/*` and three static folders
    const eightyFive = manyPages(85);
    const ninety = tryRun(eightyFive.dir, eightyFive.extra);
    expect(ninety.status).toBe(0);
    expect(ninety.stderr).toContain('90 of 100 header rules are used');
    const ninetyFive = manyPages(95);
    expect(tryRun(ninetyFive.dir, ninetyFive.extra).status).toBe(0);

    const { dir, extra } = manyPages(96);
    const tooMany = tryRun(dir, extra);
    expect(tooMany.status).not.toBe(0);
    expect(tooMany.stderr).toContain('101 rules exceed the limit of 100');
    expect(existsSync(join(dir, '_headers'))).toBe(false);
  });

  it('fails on an HTML file that no page rule would cover', () => {
    const dir = fixture();
    writeFileSync(join(dir, 'en', 'about.html'), '<script>a()</script>');
    const result = tryRun(dir);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('en/about.html: expected index.html files');
  });

  it.each([
    'en/alternatives/otter/index.html',
    'pl/alternatywy/otter/index.html',
    'en/best/dictation-apps-mac/index.html',
  ])('fails on %s, a page of the registry that is not published', (file) => {
    const dir = fixture();
    mkdirSync(join(dir, dirname(file)), { recursive: true });
    writeFileSync(join(dir, file), '<script>payload()</script>');
    const result = tryRun(dir);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`must not be deployed: ${file}`);
    expect(existsSync(join(dir, '_headers'))).toBe(false);
  });

  it('fails on an HTML file of a path that is not in the registry at all', () => {
    const dir = fixture();
    mkdirSync(join(dir, 'en', 'no-such-page'), { recursive: true });
    writeFileSync(join(dir, 'en', 'no-such-page', 'index.html'), '<html></html>');
    const result = tryRun(dir);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('must not be deployed: en/no-such-page/index.html');
  });

  // LIN-117: the privacy policy marks its page while its publication date is empty.
  it.each(['en/privacy/index.html', 'pl/prywatnosc/index.html'])(
    'stops a production build whose %s has no publication date',
    (file) => {
      const dir = fixture();
      const strict = () =>
        spawnSync('node', [script], {
          env: { ...process.env, ...clean, OUT_DIR: dir, RELEASE_STRICT: '1' },
          encoding: 'utf8',
        });
      expect(strict().status).toBe(0);
      writeFileSync(join(dir, file), '<span class="ph" data-missing-date="">[DATE]</span>');
      const stopped = strict();
      expect(stopped.status).not.toBe(0);
      expect(stopped.stderr).toContain(
        `${file}: the publication date of the privacy policy is empty or not a real date`,
      );
      // As `templates/privacy-parts.tsx` renders it (tests/unit/privacy.test.ts).
      const dated = (day: string) => `<time data-publication-date="" dateTime="${day}">day</time>`;
      writeFileSync(join(dir, file), dated('2099-01-01'));
      expect(strict().stderr).toContain('privacy policy is in the future');
      writeFileSync(join(dir, file), dated('2026-12-28'));
      expect(strict().status).toBe(0);
      writeFileSync(join(dir, file), '<span class="ph" data-missing-date="">[DATE]</span>');
      // A preview or a local build, without RELEASE_STRICT, shows the placeholder.
      run(dir, { RELEASE_STRICT: '' });
    },
  );

  it('writes a stub at the old address of each moved page, with no rule of its own', () => {
    const dir = fixture();
    run(dir, {});
    for (const { from, to } of MOVED_PAGES) {
      const html = readFileSync(join(dir, from.slice(1), 'index.html'), 'utf8');
      expect(html).toBe(buildMovedStub({ to, site: 'https://lintelapp.com' }));
      expect(html).toContain(`<meta http-equiv="refresh" content="0; url=${to}">`);
      expect(html).toContain(`<link rel="canonical" href="https://lintelapp.com${to}">`);
      expect(html).not.toMatch(/<script|\sstyle=|\son\w+=/i);
      // No page rule: an encoded request for it gets the 404 page's policy, which the stub fits.
      const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
      expect(rules.map((rule) => rule.pattern)).not.toContain(from);
    }
  });

  it.each([
    ['https://preview.example.dev/path/', 'https://preview.example.dev'],
    ['ftp://x.test', 'https://lintelapp.com'],
    ['javascript:alert(1)', 'https://lintelapp.com'],
  ])('gives the stub the canonical origin of the pages for SITE_URL=%s', (siteUrlValue, origin) => {
    const dir = fixture();
    run(dir, { SITE_URL: siteUrlValue });
    for (const { from, to } of MOVED_PAGES) {
      const html = readFileSync(join(dir, from.slice(1), 'index.html'), 'utf8');
      expect(html).toBe(buildMovedStub({ to, site: origin }));
      expect(html).toContain(`<link rel="canonical" href="${origin}${to}">`);
    }
  });

  it.each([
    ['https://preview.example.dev/path/', 'https://preview.example.dev'],
    ['ftp://x.test', 'https://lintelapp.com'],
    ['javascript:alert(1)', 'https://lintelapp.com'],
    ['bad origin', 'https://lintelapp.com'],
  ])('gives security.txt the canonical origin of the pages for SITE_URL=%s', (value, origin) => {
    const dir = fixture();
    run(dir, { SITE_URL: value });
    const text = readFileSync(join(dir, '.well-known', 'security.txt'), 'utf8');
    expect(text).toContain(`Canonical: ${origin}/.well-known/security.txt\n`);
  });

  it('is the same on a second run over the same export', () => {
    const dir = fixture();
    run(dir, {});
    const first = ['_headers', '_redirects', 'pl/legal/index.html'].map((file) =>
      readFileSync(join(dir, file), 'utf8'),
    );
    run(dir, {});
    expect(
      ['_headers', '_redirects', 'pl/legal/index.html'].map((file) =>
        readFileSync(join(dir, file), 'utf8'),
      ),
    ).toEqual(first);
  });

  it.each(['404.html', 'index.html', ...sitePaths.map((path) => `${path.slice(1)}index.html`)])(
    'fails when the export has no %s',
    (file) => {
      const dir = fixture();
      rmSync(join(dir, file));
      const result = tryRun(dir);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(`missing from the export: ${file}`);
      expect(existsSync(join(dir, '_headers'))).toBe(false);
    },
  );

  it.each(['_next/static/chunks/page', 'icons/example', 'og/example'])(
    'fails on a page below the static folder of /%s',
    (folder) => {
      const dir = fixture();
      mkdirSync(join(dir, folder), { recursive: true });
      writeFileSync(join(dir, folder, 'index.html'), '<script>a()</script>');
      const result = tryRun(dir);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(`${folder}/index.html: lies in /`);
      expect(existsSync(join(dir, '_headers'))).toBe(false);
    },
  );

  it('accepts pages whose folder only starts like a static folder', () => {
    const dir = fixture();
    const folders = ['og-image', 'iconsets', 'en/og'];
    for (const folder of folders) {
      mkdirSync(join(dir, folder), { recursive: true });
      writeFileSync(join(dir, folder, 'index.html'), '<script>a()</script>');
    }
    // not pages of the registry, so the fixture names them (`POSTBUILD_EXTRA_PAGES`)
    const result = tryRun(
      dir,
      folders.map((folder) => `/${folder}/`),
    );
    expect(result.status, result.stderr).toBe(0);
  });

  it('accepts pages without scripts, the 404 page included', () => {
    const dir = fixture();
    for (const file of ['404.html', 'en/index.html'])
      writeFileSync(join(dir, file), '<html><body>No scripts</body></html>');
    const result = tryRun(dir);
    expect(result.status, result.stderr).toBe(0);
    const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
    for (const path of ['/unknown/', '/en/'])
      expect(headersFor(rules, path)['content-security-policy'], path).toBe(buildCsp([]));
  });

  it('pins the full set of headers for a page, / and an unknown URL', () => {
    const dir = fixture();
    run(dir, {});
    const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
    const cspOf = (file: string) =>
      buildCsp(inlineScriptHashes(readFileSync(join(dir, file), 'utf8')));
    const common = {
      'strict-transport-security': 'max-age=31536000; includeSubDomains',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'x-robots-tag': 'noindex, nofollow',
    };
    const html = { 'cache-control': 'public, max-age=0, must-revalidate' };
    expect(headersFor(rules, '/en/')).toEqual({
      ...common,
      ...html,
      'content-security-policy': cspOf('en/index.html'),
    });
    expect(headersFor(rules, '/')).toEqual({
      ...common,
      ...html,
      'content-security-policy': cspOf('index.html'),
    });
    expect(headersFor(rules, '/unknown/')).toEqual({
      ...common,
      'content-security-policy': cspOf('404.html'),
    });
  });

  it('is a noindex preview without a sitemap until SITE_LIVE=1', () => {
    const preview = fixture();
    run(preview, {});
    expect(existsSync(join(preview, 'sitemap.xml'))).toBe(false);
    const previewHeaders = parseHeaders(readFileSync(join(preview, '_headers'), 'utf8'));
    expect(headersFor(previewHeaders, '/en/')['x-robots-tag']).toBe('noindex, nofollow');

    const live = fixture();
    run(live, { SITE_LIVE: '1' });
    expect(existsSync(join(live, 'sitemap.xml'))).toBe(true);
    const liveHeaders = parseHeaders(readFileSync(join(live, '_headers'), 'utf8'));
    expect(headersFor(liveHeaders, '/en/')['x-robots-tag']).toBeUndefined();
  });
});
