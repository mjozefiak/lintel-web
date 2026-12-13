import { describe, expect, it } from 'vitest';
import {
  HEADERS_LIMITS,
  buildCsp,
  buildHeaders,
  buildRedirects,
  parseRedirects,
  redirectFor,
  headerProblems,
  headerWarnings,
  headersFor,
  inlineScriptHashes,
  inlineScripts,
  parseHeaders,
  scriptHash,
  securityTxt,
} from '../../scripts/lib/headers.mjs';

describe('inline script hashing', () => {
  it('hashes the exact script text (known SHA-256 of the empty string)', () => {
    expect(scriptHash('')).toBe("'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='");
  });

  it('finds executable inline scripts only', () => {
    const html = [
      '<script>a()</script>',
      '<script id="x" async>b()</script>',
      '<script src="/x.js" async></script>',
      '<script type="application/ld+json">{"a":1}</script>',
      '<script type="module">c()</script>',
    ].join('');
    expect(inlineScripts(html)).toEqual(['a()', 'b()', 'c()']);
    expect(inlineScriptHashes(html)).toHaveLength(3);
  });

  // The "JavaScript MIME type" essences of the MIME Sniffing standard, which HTML runs as scripts.
  it.each([
    'application/ecmascript',
    'application/javascript',
    'application/x-ecmascript',
    'application/x-javascript',
    'text/ecmascript',
    'text/javascript',
    'text/javascript1.0',
    'text/javascript1.1',
    'text/javascript1.2',
    'text/javascript1.3',
    'text/javascript1.4',
    'text/javascript1.5',
    'text/jscript',
    'text/livescript',
    'text/x-ecmascript',
    'text/x-javascript',
  ])('treats type="%s" as executable, in any letter case', (type) => {
    const html = `<script type="${type}">a()</script><script type="${type.toUpperCase()}">b()</script>`;
    expect(inlineScripts(html)).toEqual(['a()', 'b()']);
  });

  it('leaves data blocks out', () => {
    for (const type of ['application/ld+json', 'application/json', 'text/plain'])
      expect(inlineScripts(`<script type="${type}">{}</script>`), type).toEqual([]);
  });
});

describe('CSP', () => {
  // Written out by hand: the protected policy (BC §4) must not follow a change in `buildCsp`.
  const policy = (scripts: string) =>
    [
      "default-src 'self'",
      `script-src 'self'${scripts}`,
      "style-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; ');

  it('is exactly the spec policy, with the hashes sorted and deduped', () => {
    expect(buildCsp(["'sha256-b'", "'sha256-a'", "'sha256-a'"])).toBe(
      policy(" 'sha256-a' 'sha256-b'"),
    );
    expect(buildCsp([])).toBe(policy(''));
  });
});

describe('_headers', () => {
  const notFound = buildCsp(["'sha256-404'"]);
  const pages = ['/en/', '/pl/', '/', '/en/legal/'].map((path) => ({
    path,
    csp: buildCsp([`'sha256-${path}'`]),
  }));
  const text = buildHeaders({ csp: notFound, live: false, pages });
  const rules = parseHeaders(text);

  it('parses and stays inside the Cloudflare limits', () => {
    expect(headerProblems(text)).toEqual([]);
    expect(headerProblems(`/a\n  X: ${'v'.repeat(HEADERS_LIMITS.maxLineLength)}\n`)).toHaveLength(
      1,
    );
    expect(headerProblems('  Orphan: header\n')).toHaveLength(1);
    expect(headerProblems('nopath\n  X: y\n')).toHaveLength(1);
  });

  it('gives each page its own CSP and every other path the one of the 404 page', () => {
    for (const { path, csp } of pages)
      expect(headersFor(rules, path)['content-security-policy'], path).toBe(csp);
    for (const path of ['/nope/', '/en/nope/', '/en', '/_next/static/chunks/a.js', '/og/en.png'])
      expect(headersFor(rules, path)['content-security-policy'], path).toBe(notFound);
  });

  it('writes the page rules after /*, each removing the CSP before it sets its own', () => {
    expect(rules[0]?.pattern).toBe('/*');
    expect(rules[0]?.unset).toEqual([]);
    expect(text).toContain(
      [
        '/en/',
        '  ! Content-Security-Policy',
        `  Content-Security-Policy: ${buildCsp(["'sha256-/en/'"])}`,
        '  Cache-Control: public, max-age=0, must-revalidate',
        '',
      ].join('\n'),
    );
  });

  it('sends the security headers on every path and exactly one CSP and one Cache-Control', () => {
    for (const path of [
      '/',
      '/en/',
      '/pl/',
      '/en/legal/',
      '/nope/',
      '/_next/static/chunks/a.js',
      '/og/en.png',
    ]) {
      const headers = headersFor(rules, path);
      expect(headers['content-security-policy']?.match(/default-src/g), path).toHaveLength(1);
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
      expect(headers['strict-transport-security']).not.toContain('preload');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
      // Left out on purpose (ADR 0001, update 2026-11-23): it costs about 100 ms of mobile blocking time.
      expect(headers['cross-origin-opener-policy']).toBeUndefined();
      if (headers['cache-control']) expect(headers['cache-control']).not.toContain(', public');
    }
  });

  it('caches HTML with revalidation and fingerprinted assets for a year', () => {
    expect(headersFor(rules, '/en/')['cache-control']).toBe('public, max-age=0, must-revalidate');
    expect(headersFor(rules, '/_next/static/chunks/a.js')['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(headersFor(rules, '/nope/')['cache-control']).toBeUndefined();
  });

  it('adds X-Robots-Tag noindex until the build is live', () => {
    expect(headersFor(rules, '/en/')['x-robots-tag']).toBe('noindex, nofollow');
    const live = parseHeaders(buildHeaders({ csp: notFound, live: true, pages }));
    expect(headersFor(live, '/en/')['x-robots-tag']).toBeUndefined();
  });

  it('joins a header that several matching rules set (Cloudflare behavior the layout avoids)', () => {
    const joined = parseHeaders('/*\n  A: 1\n/x\n  A: 2\n');
    expect(headersFor(joined, '/x')).toEqual({ a: '1, 2' });
  });

  it('removes a header with "!" and sets it again, as Cloudflare does', () => {
    const at = (file: string) => headersFor(parseHeaders(file), '/x');
    expect(at('/*\n  A: 1\n  B: 1\n/x\n  ! A\n')).toEqual({ b: '1' });
    expect(at('/*\n  A: 1\n/x\n  ! a\n  A: 2\n')).toEqual({ a: '2' });
    // within one rule the removal runs first, wherever its line is
    expect(at('/*\n  A: 1\n/x\n  A: 2\n  ! A\n')).toEqual({ a: '2' });
    // it only removes what an earlier rule has set
    expect(at('/x\n  ! A\n  A: 2\n/*\n  A: 1\n')).toEqual({ a: '2, 1' });
    // a rule that does not match removes nothing
    expect(at('/*\n  A: 1\n/y\n  ! A\n')).toEqual({ a: '1' });
  });

  it('refuses a malformed "!" line', () => {
    for (const line of ['!A', '!', '! A: 1', '!A: 1', '! A B'])
      expect(headerProblems(`/x\n  ${line}\n`), line).toEqual(['line 2: expected "! Name"']);
    expect(headerProblems('  ! Orphan\n')).toHaveLength(1);
  });

  it('warns from 90 rules and fails above 100', () => {
    const file = (count: number) =>
      Array.from({ length: count }, (_, i) => `/p${i}\n  A: 1\n`).join('\n');
    expect(headerWarnings(file(89))).toEqual([]);
    expect(headerWarnings(file(90))).toHaveLength(1);
    expect(headerProblems(file(90))).toEqual([]);
    expect(headerProblems(file(100))).toEqual([]);
    expect(headerProblems(file(101))).toEqual(['101 rules exceed the limit of 100']);
  });
});

describe('redirects and security.txt', () => {
  it('redirects the root to English with a 302', () => {
    expect(buildRedirects(['/en/'])).toContain('\n/ /en/ 302\n');
  });

  describe('percent-encoded page URLs', () => {
    const rules = parseRedirects(buildRedirects(['/en/', '/pl/legal/']));

    it.each([
      ['/%65n/', '/%65n'],
      ['/e%6E/', '/e%6E'],
      ['/%65%6e/', '/%65%6e'],
      ['/p%6C/legal/', '/p%6C/legal'],
      ['/pl/%6Cegal/', '/pl/%6Cegal'],
      ['/pl/l%65gal/', '/pl/l%65gal'],
      ['/pl%2Flegal/', '/pl%2Flegal'],
      // an encoded trailing slash
      ['/en%2F', '/en/'],
      ['/pl/legal%2f', '/pl/legal/'],
    ])('%s loses its trailing slash, or decodes it', (from, to) => {
      expect(redirectFor(rules, from)).toEqual({ status: 302, location: to });
    });

    it.each(['/en/', '/pl/legal/', '/en', '/%65n', '/unknown/', '/_next/static/a%20b.js'])(
      '%s has no redirect rule',
      (path) => {
        expect(redirectFor(rules, path)).toBeNull();
      },
    );

    it.each(['//evil.com%65/', '//%65vil.com/', '//evil.com%2F', '///evil.com%65/a/'])(
      '%s never redirects to another host',
      (path) => {
        expect(redirectFor(rules, path)).toBeNull();
      },
    );

    it('covers the deepest page and stays far below the 100 dynamic rules of Cloudflare', () => {
      const deep = buildRedirects(['/en/a/b/']);
      expect(redirectFor(parseRedirects(deep), '/en/a/%62/')?.location).toBe('/en/a/%62');
      expect(deep.split('\n').filter((line) => line.startsWith('/')).length).toBeLessThan(25);
    });
  });

  it('writes an RFC 9116 file with Contact, an Expires under a year and a canonical URL', () => {
    const now = new Date('2026-11-06T00:00:00Z');
    const txt = securityTxt({ site: 'https://lintelapp.com', repo: 'acme/lintel', now });
    expect(txt).toContain('Contact: https://github.com/acme/lintel/security/advisories/new');
    const expires = new Date(txt.match(/^Expires: (.+)$/m)?.[1] ?? '');
    const days = (expires.getTime() - now.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(0);
    expect(days).toBeLessThan(365);
    expect(txt).toContain('Canonical: https://lintelapp.com/.well-known/security.txt');
  });
});
