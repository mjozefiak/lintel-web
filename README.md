# lintel-web

Marketing site for Lintel (`lintelapp.com`), English and Polish. Next.js static export, deployed on Cloudflare Pages.

Status: **Phase 0 (bootstrap and spike) done, verdict GO** (`docs/decisions/0001-stack-and-budgets.md`). The accepted design and plan are in `docs/`:

- `docs/specs/2026-11-06-landing-page.md`: the specification (accepted 2026-11-06). Implementation plan: phases 0 to 3.
- `docs/prototype/index-accepted-v5.1.html`: the accepted interactive prototype (portable HTML; open it in a browser).
- `docs/decisions/`: architecture decision records.

The site is private and `noindex` until launch (build flag `SITE_LIVE`, see the spec).

## Develop

Requires Node 22.19 or newer. pnpm is pinned through `packageManager`; run `corepack enable` once.

```bash
pnpm install
pnpm dev            # http://localhost:3000/en/
pnpm lint           # ESLint + Prettier check
pnpm typecheck
pnpm test           # Vitest unit tests
pnpm build          # static export into out/ (noindex unless SITE_LIVE=1)
pnpm exec playwright install chromium   # once
pnpm test:e2e       # Playwright smoke + axe, serves out/ with scripts/serve.mjs
pnpm size           # byte budgets (eager JS/CSS, HTML, lazy chunks) on the built export
pnpm assets         # re-render the committed OG images and icons (needs Playwright's Chromium)
pnpm lhci           # live build + Lighthouse CI, mobile and desktop; homes 5 runs, other pages 3
```

`pnpm lhci` uses Chrome: set `CHROME_PATH` if it is not found (on macOS the default install is used automatically).

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test, build and the byte budgets in the `verify` job, the browser tests in the parallel `e2e` and `engines` jobs, the build without the design flag in `legacy`, and Lighthouse CI in `lighthouse`; a final job requires all of them to pass.
