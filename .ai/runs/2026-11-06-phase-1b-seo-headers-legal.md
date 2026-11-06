# Phase 1B: SEO, headers, OG images, legal page (spec 1.6-1.9)

Source doc: docs/specs/2026-11-06-landing-page.md

## Goal

Make the static shell discoverable and hardened: metadata, JSON-LD, crawl files, localized 404, generated `_headers`/`_redirects` with CSP hashes, OG images per locale and a placeholder legal page, all verified by tests, with Lighthouse still at the budget.

## Scope

1.6 SEO (metadata API: canonical, hreflang, OG, Twitter; JSON-LD typed with `schema-dts`; `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, icons, `/.well-known/security.txt`; bilingual 404; `SITE_LIVE` gating). 1.7 `scripts/headers` post-build (`_headers`, `_redirects`, CSP hashes, cache rules) plus a CI byte-size budget assertion. 1.8 OG images 1200x630 per locale. 1.9 Legal page (placeholder text) in both locales, linked from the footer, with the third-party notices link.

## Non-goals

Phase 2 demos; real legal text, notarization, telemetry claim (Phase 3.1); Cloudflare project and `_headers` limit confirmation (step 0.5, owner account).

## Decisions

- Only data from the shipped claims goes into structured data. FAQ items covered by a `planned`/`assumption` claim are left out of `FAQPage`; `SoftwareApplication` carries `softwareVersion`/`downloadUrl` only when release data came from GitHub (never from the placeholder snapshot).
- Cloudflare merges duplicate headers across matching rules, so the CSP lives only in per-page rules (hashes computed per page), never in `/*`.
- Cloudflare serves one root `404.html` for every unknown path and cannot know the locale, so the 404 is one bilingual page with links to both locales.
- OG images are rendered once from an HTML template by `scripts/og.mjs` (Playwright) and committed under `public/og/`, so builds stay deterministic and font-independent.

## Risks

Next's inline script set can change on upgrade (the post-build step recomputes hashes; a test fails on an uncovered script). `_headers` limits (100 rules, 2000 chars per line) are checked in a test against the documented values until step 0.5 confirms them. Eager JS/HTML budgets: legal page adds a route, not eager JS.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: SEO and crawl files (1.6)

- [x] 1.1 Site URL helper, metadata (canonical, hreflang, OG, Twitter, theme-color per scheme) for home and legal — 35bfc83
- [x] 1.2 JSON-LD builders with schema-dts and tests — 35bfc83
- [x] 1.3 sitemap, robots, manifest, icons, security.txt, bilingual 404, SITE_LIVE gating tests — 35bfc83

### Phase 2: Headers and budgets (1.7)

- [x] 2.1 scripts/headers post-build: `_headers`, `_redirects`, CSP hashes, cache rules — ad1f4fb
- [x] 2.2 Tests: every inline script covered, no inline style attributes, limits; STRICT_CSP e2e probe — ad1f4fb
- [ ] 2.3 CI byte-size budget assertion

### Phase 3: OG images and legal page (1.8, 1.9)

- [x] 3.1 OG images per locale (script, committed PNGs, tests, references) — b4cbeb8
- [x] 3.2 Legal page in both locales, footer link, notices link, tests — 5b00abc

### Phase 4: Gate

- [ ] 4.1 Full gate, ADR addendum, README/AGENTS updates
