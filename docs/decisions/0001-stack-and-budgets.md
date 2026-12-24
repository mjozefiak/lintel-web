# ADR 0001: Stack and budgets (Phase 0 spike)

- Status: **accepted for Phase 1** (verdict GO), 2026-11-06
- Spec: `docs/specs/2026-11-06-landing-page.md`, steps 0.2 to 0.4
- Decides: whether Next.js static export with one idle-loaded client island can hold Lighthouse 100, and what budgets Phase 1 and 2 are held to.

## Context

The spec chose Next.js (decision D2) but made the choice conditional on a spike: a page with the real hero (headline, lead, CTA, scan-line canvas) and the real toolchain must reach Lighthouse 100 on mobile and desktop. A median below 0.98 Performance would mean the owner chooses between trimming islands and moving to Astro; nothing would be switched silently.

## What the spike built

Next.js 16.4.5 (App Router, `output: 'export'`, `trailingSlash: true`), React 19.3.1, `[locale]` segment for `en` and `pl`, system font stack, no third-party requests, no inline `style` attributes in page content, one client component (`HeroField`) that imports the canvas drawing code with `requestIdleCallback` after first paint. The drawing code (`lib/field/`) is pure geometry plus a thin DOM layer: assemble animation, pointer lens, click ripple, pause when the hero is off screen, one static frame under `prefers-reduced-motion`.

## Measurements

Lab, 5 runs per URL, median, `pnpm lhci` (Lighthouse CI 0.16, Lighthouse default simulated slow 4G and 4x CPU slowdown for mobile, desktop preset for desktop), Chrome on a developer Mac, `SITE_LIVE=1` build served by `scripts/serve.mjs` without compression headers. The spike page is small; Phase 1 adds content, so these are a best case, not a forecast.

| Profile | URL    | Perf | A11y | Best practices | SEO | LCP    | TBT  | CLS |
| ------- | ------ | ---- | ---- | -------------- | --- | ------ | ---- | --- |
| mobile  | `/en/` | 100  | 100  | 100            | 100 | 753 ms | 3 ms | 0   |
| mobile  | `/pl/` | 100  | 100  | 100            | 100 | 752 ms | 4 ms | 0   |
| desktop | `/en/` | 100  | 100  | 100            | 100 | 202 ms | 0 ms | 0   |
| desktop | `/pl/` | 100  | 100  | 100            | 100 | 202 ms | 0 ms | 0   |

Transfer (gzip, `/en/`): HTML 2.7 KB; eager CSS 1.2 KB; **eager JavaScript 132.6 KB** (React and Next runtime, loaded `async`); the canvas island is a separate **1.9 KB** chunk loaded when idle; a 38.6 KB `nomodule` polyfill chunk is referenced but never downloaded by modern browsers (it is excluded from the eager figure by `scripts/size.mjs`).

The first run scored Best Practices 96: `/favicon.ico` returned 404, which logs a console error. `app/icon.svg` fixes it; Phase 1.6 replaces it with the full icon set.

## Findings that change the plan

1. **The baseline is the framework.** About 130 KB gzip of eager JavaScript is React and Next themselves; the spike's own code is under 5 KB. Phase 1 and 2 have roughly 15 to 20 KB of headroom before the budget below, so every new client component needs a size justification, and demos stay lazy.
2. **axe and Lighthouse cannot check contrast over the hero canvas.** For text that sits over the canvas axe returns `color-contrast` as _incomplete_ ("element's background color could not be determined because element contains an image node"), not as a violation, so a deliberately broken `--muted` did **not** fail the axe test. Mitigation now: `tests/unit/contrast.test.ts` computes the WCAG ratio for every token pair from `app/globals.css` and fails CI on a regression (verified by breaking `--muted`). Phase 1.1 extends it to every token pair of both themes. Keep large text off bright mark lines (mark alpha is already lowered on narrow screens); the thin lines average to the background, but this is a judgement, not a measurement, and it needs a manual check at launch.
3. **Next injects one inline style attribute at runtime:** `<next-route-announcer style="position: absolute">`. With the policy `style-src 'self'` served by `scripts/serve.mjs` (`STRICT_CSP=1`) there were **no CSP violations**, so it is allowed (it is set through the CSSOM). The e2e check "no inline style attributes" therefore excludes that one element and says why.
4. **Inline scripts exist.** `out/en/index.html` has 3 inline `<script>` blocks (243, 43 and 6,657 characters; the large one is the React Server Components payload). A strict `script-src` therefore needs a hash per inline script per page, generated after the build (spec step 1.7). The `_headers` line and rule limits on Cloudflare Pages are still to be confirmed in step 0.5.
5. **`/` is a static page with `<meta http-equiv="refresh">`** to `/en/` because a static export cannot redirect by itself; step 1.7 replaces it with `_redirects` (302, spec assumption A2).
6. **Tool versions.** TypeScript is pinned to **6.0.3**, not 7.0.2: `typescript-eslint` 8.72 requires `typescript < 6.1.0`. ESLint 10.14, Vitest 5.1, Playwright 1.65, `@axe-core/playwright` 4.14, `@lhci/cli` 0.16, pnpm 12.18 (via `corepack`) worked together without overrides. Revisit the TypeScript pin when `typescript-eslint` supports 7.

7. **The CI runner is slower than a developer Mac.** The first CI run failed only the 50 ms TBT assertion: the same page measured TBT 77 ms (`/en/`) and 87 ms (`/pl/`) on mobile on GitHub's runner, with Performance 100 and LCP 761 ms. The TBT gate is now 150 ms on CI (Lighthouse's own "good" range goes up to 200 ms); 50 ms stays the target for local runs. Phase 1 and 2 will add blocking time, so watch this number first.

## Decision

**GO.** The trigger for escalation (median Performance below 0.98) did not occur: the median is 100 on both profiles with LCP 753 ms against a 1.2 s budget. The stack stays Next.js static export. Re-check at the Phase 1 exit criterion (Lighthouse 100 with full content, no demo JavaScript) and again at the Phase 2 exit; if either misses, the options are trimming islands or the Astro fallback, decided by the owner.

## Current CI budgets (redesign step 0.11)

| Budget                                                              | Value                                                                                                                                        | Spike result                                       |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Lighthouse Accessibility, Best Practices, SEO                       | 1.0 (CI gate)                                                                                                                                | 1.0                                                |
| Lighthouse Performance                                              | error below 0.95, warning below 0.99                                                                                                         | 1.0                                                |
| LCP                                                                 | error above 1800 ms, warning above 1500 ms                                                                                                   | 0.75 s                                             |
| TBT                                                                 | at most **150 ms** (CI gate, calibrated on GitHub's runner, finding 7); target on a fast machine: at most 50 ms                              | at most 4 ms locally, 77 to 87 ms on the CI runner |
| CLS                                                                 | 0 (CI gate)                                                                                                                                  | 0                                                  |
| Eager JavaScript, gzip                                              | at most **150 KB** (raised from the spec's provisional 110 KB, which the framework baseline alone exceeds); largest lazy chunk at most 45 KB | 132.6 KB eager; island 1.9 KB                      |
| HTML per published URL, gzip                                        | at most 80 KB                                                                                                                                | 2.7 KB                                             |
| Eager CSS, gzip                                                     | at most 20 KB                                                                                                                                | 1.2 KB                                             |
| Third-party requests, cookies, inline `style` attributes in content | 0                                                                                                                                            | 0                                                  |

The verify job runs `pnpm size` on all published URLs in both locales. The Chromium tests run in the `e2e` jobs and the WebKit and Firefox pass in the `engines` jobs, each Playwright project in two parts. Lighthouse runs in separate mobile and desktop lanes on an indexable export. Each uses the median run from five runs on both homes, three on one English URL per other published template, and three on Polish Granola once published. Both URL lists come from `content/pages.ts`.

## How to reproduce and verify

- Measurements: `pnpm lhci` (builds with `SITE_LIVE=1`, runs mobile and desktop, prints medians; set `CHROME_PATH` if Chrome is not found).
- Sizes only: `pnpm build && node scripts/size.mjs`.
- A failing contrast turns CI red: set `--muted` in `app/globals.css` to `#3a342d` and run `pnpm test` (the contrast unit test fails, 1.5:1). The axe test would not catch this over the canvas, see finding 2.
- CSP probe: since Phase 1B `scripts/serve.mjs` applies the generated `out/_headers` (the real CSP), and `tests/e2e/seo.spec.ts` fails on any `securitypolicyviolation` (the earlier `STRICT_CSP=1` probe is gone).

## Update 2026-11-06 (Phase 1A: full static content)

The same measurement, `pnpm lhci` (5 runs, median), on the full page with all sections, both locales, both themes, demos as reserved-size placeholders:

| Profile | URL    | Perf | A11y | Best practices | SEO | LCP     | TBT  | CLS |
| ------- | ------ | ---- | ---- | -------------- | --- | ------- | ---- | --- |
| mobile  | `/en/` | 100  | 100  | 100            | 100 | 1051 ms | 2 ms | 0   |
| mobile  | `/pl/` | 100  | 100  | 100            | 100 | 1051 ms | 3 ms | 0   |
| desktop | `/en/` | 100  | 100  | 100            | 100 | 281 ms  | 0 ms | 0   |
| desktop | `/pl/` | 100  | 100  | 100            | 100 | 281 ms  | 0 ms | 0   |

Transfer (gzip, `/en/`): HTML 9.0 KB (budget 80), eager CSS 6.4 KB (budget 20), eager JavaScript 132.9 KB (budget 150; +0.3 KB over the spike, all of it the theme toggle and the `fx` class), island unchanged.

What changed and what to watch:

1. **Mobile LCP rose from 753 ms to 1051 ms** against a 1.2 s budget. Content grew only by static HTML and 5 KB of CSS, so the cause is the hero block (larger CSS, the demo placeholder inside the hero) rather than JavaScript. The headroom is now about 150 ms: Phase 2 must not add anything to the first screen, and the Notes window must mount inside the already-reserved box. The CI runner measured the spike about 10 ms slower than a Mac for LCP (761 against 752 ms), so expect it to sit near 1.06 s there.
2. **Copy parity with the accepted prototype is mechanical.** `content/en.ts` and `content/pl.ts` were generated from the prototype's strings. Rendered sections compared pixel by pixel against the prototype at 1440 px: nav, stats and manifesto 0.0%, FAQ 0.1%, privacy 2.6%, install 2.4%, footer 1.3% (the remainder is a 1 px offset from the section border, and the SHA line, which is hidden while the release data is a placeholder). At 390 px the same sections differ 3 to 8% for the same reasons.
3. **The 320 px viewport broke the nav bar** (logo, wordmark, language, theme and Download overflowed by 45 px). The prototype was only checked from 390 px. Fixed by hiding the wordmark at 360 px and below (the link keeps its accessible name); an e2e test now checks no horizontal overflow at 320, 390, 768 and 1440 px in both locales.
4. **`content-visibility: auto` was removed.** The prototype used it with `contain-intrinsic-size: auto 800px`. The first CI run failed axe `color-contrast` on `/pl/` at mobile width: the runner has no SF Pro, so a wider fallback font made the privacy section taller than its 800 px guess, and the teal install bar overlapped it while sections were rendered on demand (axe saw the accent colour behind the text, 1.15:1). The same guess makes the page jump when a section first scrolls into view and leaves full-page screenshots blank. The page is 9 KB of HTML, so the optimisation bought nothing. Regression tests: the CSS must not contain `content-visibility: auto`, and the document height must stay constant while scrolling with a wide font.
5. **The FAQ has nine questions, not eight** as the spec says: the "Can I choose the models?" question was added after the spec text (decision D4).
6. **Claims block the launch.** Five claims are registered as `unreleased` (Notes editing, the meeting recorder, the correction flow), one as `planned` (other models) and one as `assumption` (no telemetry). `launchBlockers()` returns them; the Phase 3.1 audit must make it return an empty list. It is a function and a test, not a build step, because the Lighthouse run needs a `SITE_LIVE=1` build.

## Update 2026-11-06 (Phase 1B: SEO, headers, OG images, legal)

Decisions made while implementing spec steps 1.6 to 1.9:

1. **One CSP rule for the whole site, not one per page.** _Superseded by [ADR 0003](0003-csp-per-page.md) (step 0.5)._ Cloudflare Pages sums the values of the same header from every matching `_headers` rule (two CSP headers would both be enforced) and serves one root `404.html` for every unknown path, so a per-page policy cannot also cover the 404. `scripts/postbuild.mjs` hashes every inline script of every built page and writes a single `/*` rule with the union (about 28 scripts, 10 distinct hashes, well under the 2000 characters per line limit). `Cache-Control` is never set in `/*` for the same reason; each cache policy lives in a rule whose paths no other rule matches (HTML paths, `/_next/static/*`, `/icons/*`, `/og/*`). A unit test models the merge behavior, and the e2e suite serves the generated file and fails on any CSP violation. **Not yet confirmed on Cloudflare** (the limits and the merge behavior come from the documentation; step 0.5 verifies them on a preview).
2. **The 404 is one bilingual page.** The host cannot know the locale of an unknown path, so `app/global-not-found.tsx` (experimental `globalNotFound` flag in Next 16) renders English and Polish together with links to both homes, noindex.
3. **Theme color is one value.** The spec asks for a `theme-color` per color scheme, but the site is dark unless the visitor picks light (there is no `prefers-color-scheme` switch), so a light OS would get a light browser bar over a dark page. One dark value is declared.
4. **Structured data follows the claims registry.** `FAQPage` leaves out entries covered by a `planned` or `assumption` claim (`claims.items` marks the indexes), and `SoftwareApplication` carries `softwareVersion` and `downloadUrl` (and `Organization` its `sameAs`) only when the release data came from GitHub, never from the placeholder snapshot. Syntactic validity is tested; Rich Results eligibility is checked before launch (Phase 3.2).
5. **OG images and icons are rendered once and committed** (`pnpm assets`, Playwright from an HTML template) so a build never depends on fonts or a browser. Tests assert the 1200x630 and icon sizes.
6. **`security.txt` contact** is the GitHub private advisory form of the release repository; `Expires` is set to 300 days after each build (RFC 9116 asks for under a year), so a release deploy refreshes it. The owner may prefer an email address.
7. **Byte budgets are now a CI step** (`pnpm size`): HTML 80 KB, eager JS 150 KB, eager CSS 20 KB, largest lazy chunk 45 KB, on all four pages. Eager JS is unchanged at 132.9 KB gzip; the legal page and the 404 add routes, not eager JavaScript.
8. **The legal text is a placeholder** (publisher line in brackets) and is registered as an `unreleased` claim (`legal-placeholder`), so `launchBlockers()` keeps it on the Phase 3.1 list.

## Update 2026-11-06 (Phase 2: interactive demos)

Lab: `pnpm lhci`, 5 runs per URL, median, Chrome on a developer Mac, `SITE_LIVE=1` build.

| Profile | Page         | Perf | A11y | BP  | SEO | LCP     | TBT  | CLS |
| ------- | ------------ | ---- | ---- | --- | --- | ------- | ---- | --- |
| mobile  | `/en/`       | 100  | 100  | 100 | 100 | 1053 ms | 4 ms | 0   |
| mobile  | `/pl/`       | 100  | 100  | 100 | 100 | 1051 ms | 4 ms | 0   |
| mobile  | `/en/legal/` | 100  | 100  | 100 | 100 | 752 ms  | 4 ms | 0   |
| desktop | `/en/`       | 100  | 100  | 100 | 100 | 282 ms  | 0 ms | 0   |
| desktop | `/pl/`       | 100  | 100  | 100 | 100 | 281 ms  | 0 ms | 0   |

Transfer (gzip, `/en/`): HTML 22.0 KB (budget 80), eager CSS 13.4 KB (budget 20), eager JavaScript 133.6 KB (budget 150; +0.7 KB, all of it `LazyIsland`), largest lazy chunk 38.6 KB (budget 45), six lazy chunks.

Decisions and findings:

1. **Islands.** Each demo is a server-rendered final state (SEO, no JS) and a lazy client chunk that replaces it inside the same fixed-size box: `idle` for the hero window, `view` (300 px before it scrolls in) for the rest. Hydration cannot move anything; `demos.spec.ts` compares every box size before and after, and a layout-shift observer stays under 0.001 over the whole tour (about 1e-5 per sub-pixel text node; Lighthouse still asserts exactly 0).
2. **Lab server compresses now.** `scripts/serve.mjs` serves Brotli or gzip like Cloudflare Pages (`COMPRESS=0` restores raw bytes). Phases 0 and 1 measured raw bytes, which Lighthouse's simulated slow 4G charges in full: with the static demo markup (122 KB raw HTML, 61 KB raw CSS) the same build gives **1802 ms** mobile LCP uncompressed and **1053 ms** compressed. The budget is for visitors, who always get compressed bytes; the measurement setup now says so. This is a change of the lab, not of the budget, and is flagged in the PR for the owner.
3. **Page-scoped CSS.** The window styles (`app/demos.css`) are imported by the home page only, so the legal page and the 404 keep the Phase 1B CSS (legal LCP 752 ms).
4. **Shortcuts are scoped.** `⌘⇧M`, `⌘⇧H`, `⌘Space`, `⌘⇧V`, `⌃X` and `Esc` work only while focus is inside the demo that shows them; nothing is bound to `document`. Chips next to the launcher run the same actions for touch and pointer users.
5. **Layout shifts found by the observer, not by eye.** Rows of a typing demo were moved when the ranking changed (the same keyed element moved 40 px): rows are now re-created when their place, key or highlight changes. The recording status line was right-aligned and moved its neighbours: it is left-aligned in a fixed slot.
6. **Heading outline.** Windows contain notes with their own headings, so the replica uses `div`s styled as headings; the page keeps one `h1` and the `h2`s of its sections.
7. **Motion controls (WCAG 2.2.2).** Record and Dictate show Skip while they play and Replay afterwards; reduced motion runs every step at once. Files and clipboard tiles run for under five seconds and stop; the hero field draws one frame under reduced motion, stops scheduling frames when idle and stays under 150 ms of blocking time on a 4x throttled CPU (`field.spec.ts`).
8. **Cross-engine.** WebKit (desktop and iPhone profile) passes the layout and demo specs locally; one real WebKit difference was fixed (Safari does not focus a button on click, so the popover remembers what was clicked instead of reading `document.activeElement`). Firefox cannot launch under this Mac's sandbox, so it runs in CI only (`pnpm test:e2e:engines`).

## Update 2026-11-23 (mobile TBT on CI: Cross-Origin-Opener-Policy removed)

CI had been red since Phase 1B (#4) on one assertion: mobile TBT above the 150 ms gate and mobile Performance 0.96 to 0.98, on every page including `/legal/`, while a developer Mac measured 4 ms. Eager JavaScript did not change (132.9 to 133.6 KB gzip), so the cause was not the bundle.

Bisected on the GitHub runner itself (2 vCPU Xeon, Chrome 157, a temporary diagnostic workflow, 3 Lighthouse mobile runs per variant, TBT in ms):

| Build and headers served by `scripts/serve.mjs` | `/en/`        | `/en/legal/`   |
| ----------------------------------------------- | ------------- | -------------- |
| Phase 1A (#3), before `_headers` were served    | 58, 50, 64    | (no page)      |
| Phase 1B (#4), full `_headers`                  | 139, 136, 160 | (not measured) |
| Phase 1B (#4), no `_headers`                    | 50, 51, 54    | (not measured) |
| `main`, full `_headers`                         | 175, 44, 55   | 336, 153, 87   |
| `main`, without the CSP                         | 34, 38, 101   | 108, 81, 137   |
| `main`, without the cache rules                 | 71, 34, 83    | 69, 152, 105   |
| `main`, without COOP                            | 26, 29, 29    | 47, 62, 43     |
| `main`, without CSP and COOP                    | 34, 33, 69    | 55, 56, 60     |

1. **`Cross-Origin-Opener-Policy: same-origin` was the cause.** Lighthouse (and PageSpeed Insights) load the page in a tab that starts at `about:blank`; a COOP page forces a browsing context group switch, so Chrome starts a new renderer process for it. On a slow CPU that start shows up as an early "Unattributable" long task of 100 to 200 ms, which the 4x mobile CPU multiplier turns into blocking time. The task disappears when COOP is not sent. On a fast Mac it is too short to count, which is why local runs never saw it. Phase 1B started serving the real `_headers` in the lab (so the CSP is tested), and that is when the number jumped.
2. **Decision (owner, 2026-11-23): drop COOP** rather than strip it from the lab only (production PageSpeed Insights would still show 96 to 98) or loosen the gate. What COOP would protect here is small: the site is static, has no login, cookies or user data, opens no windows of its own, every external link already has `rel="noopener"`, and `frame-ancestors 'none'` in the CSP still blocks framing. Lighthouse's `origin-isolation` audit has weight 0, so Best Practices stays 100. The CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy` stay unchanged.
3. **Gates unchanged:** Performance at least 0.99 and TBT at most 150 ms on CI. Adding COOP back needs a new measurement on the runner first (`tests/unit/headers.test.ts` asserts that the header is absent).
