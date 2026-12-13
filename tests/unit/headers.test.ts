import { describe, expect, it } from 'vitest';
import {
  HEADERS_LIMITS,
  buildCsp,
  buildHeaders,
  buildRedirects,
  headerProblems,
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
});

describe('CSP', () => {
  const csp = buildCsp(["'sha256-b'", "'sha256-a'", "'sha256-a'"]);

  it('follows the spec policy and sorts and dedupes the hashes', () => {
    expect(csp).toContain("script-src 'self' 'sha256-a' 'sha256-b';");
    for (const part of [
      "default-src 'self'",
      "style-src 'self'",
      "img-src 'self' data:",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ])
      expect(csp, part).toContain(part);
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
  });
});

describe('_headers', () => {
  const text = buildHeaders({ csp: buildCsp([]), live: false, htmlPaths: ['/en/', '/pl/'] });
  const rules = parseHeaders(text);

  it('parses and stays inside the Cloudflare limits', () => {
    expect(headerProblems(text)).toEqual([]);
    expect(headerProblems(`/a\n  X: ${'v'.repeat(HEADERS_LIMITS.maxLineLength)}\n`)).toHaveLength(
      1,
    );
    expect(headerProblems('  Orphan: header\n')).toHaveLength(1);
    expect(headerProblems('nopath\n  X: y\n')).toHaveLength(1);
  });

  it('sends the security headers on every path and exactly one CSP and one Cache-Control', () => {
    for (const path of [
      '/en/',
      '/pl/',
      '/en/legal/',
      '/nope/',
      '/_next/static/chunks/a.js',
      '/og/en.png',
    ]) {
      const headers = headersFor(rules, path);
      expect(headers['content-security-policy'], path).toBe(buildCsp([]));
      expect(headers['content-security-policy']).not.toContain(', default-src');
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
    const live = parseHeaders(buildHeaders({ csp: buildCsp([]), live: true, htmlPaths: ['/en/'] }));
    expect(headersFor(live, '/en/')['x-robots-tag']).toBeUndefined();
  });

  it('joins a header that several matching rules set (Cloudflare behavior the layout avoids)', () => {
    const joined = parseHeaders('/*\n  A: 1\n/x\n  A: 2\n');
    expect(headersFor(joined, '/x')).toEqual({ a: '1, 2' });
  });
});

describe('redirects and security.txt', () => {
  it('redirects the root to English with a 302', () => {
    expect(buildRedirects()).toContain('/ /en/ 302');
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
