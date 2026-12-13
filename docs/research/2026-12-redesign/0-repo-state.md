# lintel-web repo state (2026-12-11)

## Git

- Branch `main`, up to date with `origin/main`. Working tree clean except the untracked `docs/research/2026-12-redesign/screens/` (five PNGs that were already there; not created by this run).
- Last commit: `ac80e5c feat(web): deploy workflow, hosting ADR and input names (#7)`.
- Merged PRs after bootstrap: #2 skeleton/spike/CI (0.2–0.4), #3 shell and content (1.1–1.5), #4 SEO, headers, OG, legal (1.6–1.9), #5 demos (2.1–2.7), #6 launch prep and legal draft (3.x prep), #7 deploy workflow and hosting ADR (0.5).
- Other remote branches: `origin/feat/appcast-feed`, `origin/feat/mobile-tbt-coop`. Not inspected.

## AGENTS.md is stale

AGENTS.md says "Phase 0 done, Phase 1 next". The code is past Phase 2 and has launch-prep work. Phase 0 and Phase 1 are done, and Phase 2 is merged. Phase 3 is partly prepared, with the claims audit and Cloudflare setup docs in place. The gate items (3.1 owner sign-off, 3.2 domain cutover) are not verifiable from the repo.

## What exists

- **app/**: `(root)/` (root layout and page), `[locale]/` (layout, page, `legal/page`), `global-not-found.tsx`, `globals.css`, `demos.css`, `manifest.ts`, `robots.ts`, `sitemap.ts`, `icon.svg`, `apple-icon.png`.
- **components/sections/**: Hero, Features, Manifesto, Around, Stats, Privacy, Install, Faq.
- **components/demos/**: Record, Dictate, Launcher, Notes, FilesTile, ClipboardTile, plus `*View` and `PanelParts`, `TileViews`, `icons`. Shared: `DemoBox`, `HeroField`, `islands/LazyIsland`.
- **Shell**: `Nav`, `Footer`, `ThemeToggle`, `JsonLd`, `icons`.
- **content/**: `en.ts`, `pl.ts`, `messages.ts`, `facts.ts`, `claims.ts`, `demos.ts`.
- **lib/**: `seo`, `jsonld`, `crawl`, `i18n`, `site`, `theme`, `contrast`, `release`, `launcher`, `ranker`, `notes/reducer`, `field/` (rng, rows, mark, draw), `demos/` (timeline, useTimeline, useInView, useReducedMotion).
- **Docs**: `docs/decisions/` (0001 stack and budgets, 0002 hosting), `docs/specs/`, `docs/prototype/`, `docs/launch/` (claims-audit, cloudflare-setup), `docs/evidence/` (phase-1a and phase-2 screenshots).
- **scripts/**: `postbuild.mjs`, `lib/headers.mjs`, `assets.mjs`, `lhci.mjs`, `size.mjs`, `serve.mjs`.
- **Tests**: 26 Vitest unit files in `tests/unit/` (assets, content, contrast, crawl, demos-content, field, headers, i18n, jsonld, legal, messages, notes-reducer, postbuild, ranker, release, seo, site, size, theme, timeline, workflows). Playwright specs in `tests/e2e/`: a11y, demos, field, layout, seo, smoke. Not run in this pass.
- **CI**: `.github/workflows/ci.yml` (install, lint, typecheck, test, build, byte budgets, Playwright, cross-engine WebKit/Firefox, Lighthouse CI). `.github/workflows/deploy.yml` (checks Cloudflare secrets, then deploys).

## Build

- Toolchain: Node v24.12.0. `pnpm` is not on PATH, so I used `corepack pnpm` (pinned to 12.18.0 by `packageManager`).
- `corepack pnpm install --frozen-lockfile`: succeeded.
- `corepack pnpm build`: **exit 0.** Next.js 16.4.5 compiled, TypeScript passed, 12 static pages were generated, and postbuild hashed 22 inline scripts across 6 pages with `live=false`.
- Routes: `/`, `/en`, `/pl`, `/en/legal`, `/pl/legal`, `/apple-icon.png`, `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, `/_not-found`.
- Build log: `/tmp/lintel-build.log`. The build printed a release notice: `GITHUB_REPO is not set: using release.snapshot.json (placeholder data)`. Production release data is still a placeholder unless that env var is set at build time.

## Not run

- `pnpm lint`, `typecheck`, `test`, `test:e2e`, `lhci`. These were outside the requested scope (build only). They can be run on request.

## Source changes

None. The only file written is this report. `pnpm install` may have created `node_modules/`, which is gitignored.
