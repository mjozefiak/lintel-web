import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  buildCsp,
  headersFor,
  inlineScriptHashes,
  parseHeaders,
} from '../../scripts/lib/headers.mjs';

const script = new URL('../../scripts/postbuild.mjs', import.meta.url).pathname;
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'lintel-out-'));
  dirs.push(dir);
  const page = (body: string) =>
    `<html><head><script>boot(1)</script></head><body>${body}<script type="application/ld+json">{}</script></body></html>`;
  mkdirSync(join(dir, 'en'), { recursive: true });
  writeFileSync(join(dir, 'en', 'index.html'), page('<script>payload("en")</script>'));
  writeFileSync(join(dir, 'index.html'), page('<script>payload("root")</script>'));
  writeFileSync(join(dir, '404.html'), page('<script>payload("404")</script>'));
  writeFileSync(join(dir, 'sitemap.xml'), '<urlset/>');
  return dir;
}

function run(dir: string, env: Record<string, string>) {
  execFileSync('node', [script], {
    env: { ...process.env, SITE_LIVE: '', OUT_DIR: dir, ...env },
    stdio: 'pipe',
  });
}

describe('scripts/postbuild.mjs', () => {
  it('hashes every inline script of every page into one CSP and skips JSON-LD', () => {
    const dir = fixture();
    run(dir, {});
    const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
    const csp = headersFor(rules, '/en/')['content-security-policy'] ?? '';
    for (const file of ['en/index.html', '404.html'])
      for (const hash of inlineScriptHashes(readFileSync(join(dir, file), 'utf8')))
        expect(csp, `${file} ${hash}`).toContain(hash);
    expect(headersFor(rules, '/anything')['content-security-policy']).toBe(csp);
    expect(headersFor(rules, '/en/')['cache-control']).toBe('public, max-age=0, must-revalidate');
    expect(readFileSync(join(dir, '_redirects'), 'utf8')).toContain('/ /en/ 302');
    expect(readFileSync(join(dir, '.well-known', 'security.txt'), 'utf8')).toMatch(/^Contact: /m);
  });

  it('pins the full set of headers for a page, / and an unknown URL', () => {
    const dir = fixture();
    run(dir, {});
    const rules = parseHeaders(readFileSync(join(dir, '_headers'), 'utf8'));
    const hashes = (...files: string[]) =>
      files.flatMap((f) => inlineScriptHashes(readFileSync(join(dir, f), 'utf8')));
    const common = {
      'strict-transport-security': 'max-age=31536000; includeSubDomains',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'x-robots-tag': 'noindex, nofollow',
    };
    const html = { 'cache-control': 'public, max-age=0, must-revalidate' };
    const csp = buildCsp(hashes('index.html', '404.html', 'en/index.html'));
    expect(headersFor(rules, '/en/')).toEqual({
      ...common,
      ...html,
      'content-security-policy': csp,
    });
    expect(headersFor(rules, '/')).toEqual({ ...common, ...html, 'content-security-policy': csp });
    expect(headersFor(rules, '/unknown/')).toEqual({ ...common, 'content-security-policy': csp });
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
