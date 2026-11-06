# Phase 0 (steps 0.2, 0.3, 0.4): skeleton, spike, CI

Source doc: docs/specs/2026-11-06-landing-page.md

## Goal

Create the Next.js static-export skeleton, run the Lighthouse spike that decides go/no-go on the stack, and wire CI, in one PR. Step 0.5 (Cloudflare Pages project) is **not** part of this run: it needs owner account actions.

## Scope

- 0.2 Skeleton: `output: 'export'`, `trailingSlash: true`, App Router `[locale]` (`en`, `pl`), strict TypeScript, ESLint, Prettier, Vitest, Playwright, scripts `lint`, `typecheck`, `test`, `build`, `test:e2e`, `lhci`.
- 0.3 Spike: hero text with brand tokens, system font stack, one idle-hydrated client island drawing the scan-line canvas, no third-party requests, no inline style attributes. Measure Lighthouse mobile and desktop (5 runs, median), first-load JS, LCP, TBT, CLS. ADR 0001 with numbers, proposed budgets and an explicit go/no-go.
- 0.4 CI workflow: lint, typecheck, test, build, e2e (smoke and axe), lhci.
- Minimal `SITE_LIVE` flag (unset means `noindex` on every page) and locale-key parity test.

## Non-goals

Phase 1 content, SEO files (sitemap, JSON-LD, OG), headers generation, the real demos, Cloudflare project (0.5), analytics of any kind. If the spike misses 0.98 Performance, report to the owner; do not switch frameworks.

## Risks

- TypeScript 7, ESLint 10 and Vitest 5 are very new: compatibility with Next 16.4.5 and `typescript-eslint` may force older pins (record the reason in the PR).
- Lighthouse on a developer Mac and on GitHub runners differ; CI thresholds may need tuning (document it in the ADR).
- `lhci` needs Chrome (`CHROME_PATH` locally).

## Implementation Plan

### Phase 1: Skeleton (0.2)

1. Toolchain: `package.json` with `packageManager`, TypeScript strict, ESLint flat config, Prettier, ignores.
2. Next.js app: export config, root layout, `[locale]` layout and page, root page that points to `/en/`.
3. Content and flag: typed `en` and `pl` messages, `SITE_LIVE` robots helper.
4. Vitest with unit tests (locale parity, flag).
5. Playwright config and smoke test; scripts wired.

### Phase 2: Spike (0.3)

1. Brand tokens and hero markup with the system font stack.
2. `HeroField` island (idle hydration) with a pure, tested `lib/field` builder.
3. Lighthouse CI config (mobile and desktop, 5 runs, assertions).
4. Measure and write ADR 0001 with numbers, budgets and verdict.

### Phase 3: CI (0.4)

1. GitHub Actions workflow running the whole gate.
2. axe check in Playwright; note how to prove a failing contrast turns CI red.
3. README and AGENTS.md status update.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Skeleton (0.2)

- [x] 1.1 Toolchain: package.json, TypeScript strict, ESLint, Prettier — 2df73d8
- [x] 1.2 Next.js app with export config and [locale] routing — 1b23af1
- [x] 1.3 Typed en/pl content and SITE_LIVE robots helper — e8dfb00
- [x] 1.4 Vitest with locale parity and flag tests — 89e5c0a
- [x] 1.5 Playwright config, smoke test and scripts — 89e5c0a

### Phase 2: Spike (0.3)

- [x] 2.1 Brand tokens and hero markup (system fonts, no inline styles) — eca5193
- [x] 2.2 HeroField island with tested pure field builder — eca5193
- [x] 2.3 Lighthouse CI config (5 runs, mobile and desktop, assertions) — 7f544c3
- [x] 2.4 Measurements and ADR 0001 with go/no-go verdict — 7f544c3

### Phase 3: CI (0.4)

- [x] 3.1 GitHub Actions workflow running the full gate — 7f544c3
- [x] 3.2 axe check and the failing-contrast proof note — 7f544c3
- [x] 3.3 README and AGENTS.md status update — 7f544c3
