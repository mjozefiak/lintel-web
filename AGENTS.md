# AGENTS.md

Instructions for coding agents (and humans) working in this repository.

## Project overview

`lintel-web` is the marketing site for Lintel (`lintelapp.com`), English and Polish. It is a Next.js static export hosted on Cloudflare Pages, with Lighthouse 100 in every category, technically complete SEO and interactive demos that are prerendered in their final state and never shift the layout. The product is a native macOS app (separate repository); this site only describes it.

**Status: Phase 0 done (skeleton, spike, CI), Phase 1 next.** The spike verdict is GO (`docs/decisions/0001-stack-and-budgets.md`: measurements, budgets and findings). The accepted design and plan: `docs/specs/2026-11-06-landing-page.md` (phases 0 to 3, each step has a test). The accepted interactive prototype: `docs/prototype/index-accepted-v5.1.html` (portable HTML; open it in a browser). Everything marked **planned** below comes from the spec and does not exist yet; when you create it, follow the layout here or update this file in the same PR.

## Task routing

| When the task involves…                                 | Read first                                                                                          | Key rules                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any implementation step                                 | `docs/specs/2026-11-06-landing-page.md` (Implementation Plan), `SDLC.md`, `.ai/agentic.config.json` | One `feat/` branch and one PR per change, based on `main`. Cite the spec step in the PR body. Follow the label state machine and QA gate in `SDLC.md`.                                                                                                                                                                                                        |
| Visual design, tokens, layout                           | `docs/prototype/index-accepted-v5.1.html`, its `README.md` and `SHAPE.md`                           | The prototype is the accepted design: match it 1:1 (all screens, light and dark, EN and PL, desktop and mobile). Brand tokens (warm black `#161310`, ink `#F1EEE9`, teal `#6BBDAB`; light `#F6F3ED` / `#267C6C`) are approved; do not invent colors.                                                                                                          |
| Page copy, claims, numbers (**planned** `content/`)     | Spec: Data Model (`Fact`, `Claim`)                                                                  | Every sentence that promises product behavior is a `Claim` with a source and a status; `planned` and `assumption` claims may appear only in the FAQ and privacy sections. Every number is a `Fact` with a source path and `measuredOn`. Copy says "local first, your call", never "nothing is ever uploaded" (decision D4). Both locales must have every key. |
| Routing, i18n, metadata (`app/[locale]/`, `lib/seo.ts`) | Spec: Architecture, SEO                                                                             | `output: 'export'`, `trailingSlash: true`, no middleware, no API routes, no runtime image optimizer. Real `<a href>` language switch. Canonical self-referencing, reciprocal `hreflang` (`lib/seo.ts` builds both; new pages are added to `pagePaths`). Structured data lives in `lib/jsonld.ts` and respects the claims registry (`allowedInStructuredData`); crawl files in `lib/crawl.ts`, `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`.                                                                                                                                                                      |
| Demos (**planned** `components/demos/`)                 | Spec: Architecture (rendering rules, size reservation), UI/UX                                       | Server-render the final state; hydrate near the viewport; fixed box sizes in CSS; reveal with opacity or transform only; Skip and Replay controls on anything that autoplays; `prefers-reduced-motion` jumps to the final state; user-typed text is never rendered as HTML.                                                                                   |
| Headers, CSP, redirects (`scripts/postbuild.mjs`)       | Spec: Performance, security and accessibility budgets                                               | `_headers`, `_redirects` and `.well-known/security.txt` are generated by `scripts/postbuild.mjs` (helpers in `scripts/lib/headers.mjs`); never hand-edit them. One CSP `/*` rule (union of inline-script hashes); never set the same header in two matching rules (Cloudflare joins them). OG images and icons are committed output of `pnpm assets`. No inline `style` attributes anywhere. Inline scripts are covered by hashes computed post-build. No third-party requests, no cookies, no analytics.                                                                                                                                                                |
| Release data (**planned** `lib/release.ts`)             | Spec: Data Model and API Contracts                                                                  | Read the latest GitHub release at build time; the contract is one `*.dmg` and one `*.dmg.sha256`, matched by pattern. Never call GitHub from the browser. A missing checksum hides the SHA line.                                                                                                                                                              |
| Build flags                                             | Spec: Architecture (build flags table)                                                              | `SITE_LIVE` unset means `noindex` everywhere (meta, header, robots, no sitemap). Only the production build after launch sets it. `GITHUB_TOKEN` stays server-side.                                                                                                                                                                                            |
| Tests and CI                                            | `.github/workflows/` (**planned**, Phase 0.4)                                                       | Vitest for logic, Playwright for flows, layout and axe, Lighthouse CI for budgets. Lighthouse gate: Accessibility, Best Practices, SEO exactly 1.0; Performance at least 0.99 (median of 5). A failing contrast or layout-shift test must turn CI red.                                                                                                        |
| Decisions                                               | `docs/decisions/` (**planned**: ADR 0001 stack and budgets, ADR 0002 hosting)                       | Record architectural decisions as numbered ADRs. The Phase 0 spike writes ADR 0001 with measured numbers.                                                                                                                                                                                                                                                     |

## Validation

Validation gate, in order (also in `.ai/agentic.config.json`):

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm test`
4. `pnpm build`
5. `pnpm test:e2e`
6. `pnpm lhci`

Every PR that touches code or the build must pass the full gate; docs-only PRs say so in the PR body.

## Further reading

- `SDLC.md`: ticket flow, labels, QA gate, claim protocol.
- `CODE_REVIEW.md`: review checklist for this site (applied automatically by `om-code-review`).
- `BACKWARD_COMPATIBILITY.md`: protected surfaces (public URLs, release asset contract, build flags) and how to change them.
- `.ai/agentic.config.json`: agent pipeline configuration.
