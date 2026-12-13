# Backlog: site redesign (v7) and the app work behind it

Date: 2026-12-12. **Drafts only: no GitHub issues were created.** Source of truth: [the redesign spec](../specs/2026-12-12-site-redesign.md) ("spec") and [APP-LAUNCH-SCOPE.md](APP-LAUNCH-SCOPE.md) ("app scope").

## Rules for every PR

- `feat/` branches based on `main`; commits and the PR body cite the step number. Step numbers never change; 0.2b and 2.7b were added after the independent review.
  - **Owner, 2026-12-13:** push and open a PR per stage (a group of steps), not per step. The stage grouping is not decided yet. 0.3 was merged as PR #9 on 2026-12-13; 0.2 stays as PR #8.
- **0.3 is merged; 0.2 is next and urgent**, then 0.1.
  - **Owner, 2026-12-13:** PR #9 (0.3) merges before PR #8 (0.2), because #8 fails only on the mobile blocking time that #9 removes.
- Full gate: `pnpm lint`, `typecheck`, `test`, `build`, `test:e2e`, `lhci`, plus `pnpm size`. Docs-only PRs say so. UI PRs carry `needs-qa`. No step sets `SITE_LIVE`.
- **Risk-high** (spec's set: 0.2, 0.2b, 0.3, 0.5, 0.6, 0.8, 2.7b, 5.5): opus plus independent review by someone else, no self-QA.
- **Shared page tests** (steps publishing a page): axe in both themes, five widths, no shift, reduced motion, no JavaScript, EN/PL key parity.
- "Depends on" is exactly what the spec says. The dependencies this backlog used to add (†) are in the spec now.

## Binding decisions this backlog follows

- **33 pages per language**, ids and slugs from `prototypes/v7/tools/sitemap-table.md` (source `src/sitemap.mjs`). Polish slugs override SHAPE `:7`, `:16`, `:524`, `:547` (English slugs) and SHAPE §2's 29 pages.
- **Theme toggle stays**, system default: overrides SHAPE `:492`, `:503`, `:515`, `:547` and BRIEF A6.
- **A beta counts as shipped**, which settles what BRIEF A2, SHAPE §6 and SHAPE Q10 left pending: `BACKWARD_COMPATIBILITY.md:13` ("non-prerelease") changes in step 0.2 (the rule) and 0.10 (the label, spec Q2). `no-bot`, `speakers` and the other shipped claims still need `verifiedIn`, checked on the release.
- **Every name ships natively** before `SITE_LIVE`: overrides SHAPE `:405`, `:408` and research H §5a–5c (Zapier, webhook and endpoint shortcuts). Claim status SHAPE calls `gated` is `shipped-at-launch`.
  - **Superseded by the owner on 2026-12-13:** staged launch, plus Zapier and an OpenAI-compatible endpoint. Which names go into which stage is not decided yet. Revise every step that relies on the bullet above before it starts.
- **No launch without actions:** the fallback mode of SHAPE §8 (`:479-483`) is moot. No second hero, no second copy.
- **Logo risk accepted**, with trademark note and llama.cpp credit on the legal page. **Hum** is used widely; the Lintel logo does not change.
- **Lighthouse CI thresholds** (step 0.11, mobile and desktop, median run). Against `AGENTS.md` they replace Performance 0.99 as an error and the LCP limit of 1200 ms. SHAPE `:491` already has the same category scores (Performance 0.95 error and 0.99 warning, the others 1.0); what they override there is "budgets unchanged", because LCP moves to an 1800 ms error with a 1500 ms warning:

| Assertion                          | Threshold                          | Why                                                                                 |
| ---------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------- |
| Performance                        | error < 0.95, warning < 0.99       | 0.95 is the owner's floor; the score varies on shared runners; 100 stays the target |
| Accessibility, Best Practices, SEO | error < 1.0                        | Stricter than the floor on purpose: they do not vary between runs                   |
| Cumulative layout shift            | error > 0                          | Owner decision 9                                                                    |
| Total blocking time                | error > 150 ms                     | Unchanged; step 0.3 removes the cause of the failures                               |
| Largest contentful paint           | error > 1800 ms, warning > 1500 ms | v7 measures 1.26–1.32 s; leaves runner headroom (default, spec Q5)                  |

## Part 1: lintel-web

### Order

Rows are in execution order: 0.3 is merged, 0.2 is next, and 0.2b waits until after 1.2 because it has time to spare (it can move up to any point after 0.1; the app needs it before its F5 is released). Every dependency points to an earlier row. "Wave" is the earliest slot under the strict shared-file rule.

| Step | PR title                                                     | Depends on                     | Agent (model / effort) | Wave |
| ---- | ------------------------------------------------------------ | ------------------------------ | ---------------------- | ---: |
| 0.3  | fix(web): drop COOP to fix mobile blocking time              | —                              | opus / medium          |    3 |
| 0.2  | feat(web): land the update feed and shared release rule      | 0.3                            | opus / medium          |    1 |
| 0.1  | docs(web): land the v7 redesign documents                    | 0.2, 0.3                       | sonnet / low           |    2 |
| 0.4  | ci(web): preview deploys for pull requests                   | 0.1, 0.2                       | sonnet / medium        |    4 |
| 0.5  | feat(web): one CSP rule per page                             | 0.3, 0.4                       | opus / high            |    5 |
| 0.6  | feat(web): page registry, Polish slugs and per-locale routes | 0.5                            | opus / high            |    6 |
| 0.7  | feat(web): product catalog and per-name claims               | 0.1                            | opus / high            |    4 |
| 0.8  | feat(web): launch gate in the deploy                         | 0.2, 0.6, 0.7                  | opus / high            |    7 |
| 0.9  | build(web): token pipeline from tokens.dtcg.json             | 0.1                            | sonnet / medium        |    3 |
| 0.10 | feat(web): beta label and changelog data                     | 0.2, 0.4                       | sonnet / high          |    8 |
| 0.11 | ci(web): quality gates for many pages                        | 0.3, 0.6                       | sonnet / medium        |    8 |
| 1.1  | feat(web): system theme and motion controls                  | 0.6, 0.9                       | opus / medium          |    7 |
| 1.2  | feat(web): base styles and UI building blocks                | 1.1                            | sonnet / high          |    8 |
| 0.2b | feat(web): OAuth client metadata document for the app        | 0.1, 0.2                       | opus / medium          |    9 |
| 1.3  | feat(web): header and menus                                  | 1.2                            | sonnet / high          |    9 |
| 1.4  | feat(web): footer and back-to-top button                     | 1.2                            | sonnet / medium        |   10 |
| 1.5  | feat(web): logo sprite and Logo component                    | 0.7, 1.2                       | sonnet / medium        |   11 |
| 1.6  | feat(web): Hum mascot component                              | 1.2                            | opus / high            |   12 |
| 1.7  | feat(web): sound band                                        | 1.2                            | opus / medium          |   13 |
| 1.8  | feat(web): Hum journey between its four seats                | 1.4, 1.6, 1.7                  | opus / high            |   14 |
| 2.1  | feat(web): feature template and Dictation page               | 0.7, 0.10, 0.11, 1.3, 1.4, 1.8 | opus / high            |   15 |
| 2.2  | feat(web): Meeting notes page                                | 2.1                            | sonnet / medium        |   16 |
| 2.3  | feat(web): Meeting actions page and hero story demo          | 2.1                            | opus / medium          |   17 |
| 2.4  | feat(web): Launcher page                                     | 2.1                            | sonnet / medium        |   18 |
| 2.5  | feat(web): Models page                                       | 1.5, 2.1                       | sonnet / medium        |   19 |
| 2.6  | feat(web): Integrations page                                 | 1.5, 2.1                       | sonnet / medium        |   20 |
| 2.7  | feat(web): v7 home page                                      | 2.2, 2.3, 2.4, 2.5, 2.6        | opus / high            |   21 |
| 2.7b | refactor(web): remove the old home page's code               | 2.7                            | opus / medium          |   22 |
| 3.1  | feat(web): Privacy page                                      | 2.1                            | sonnet / high          |   23 |
| 3.2  | feat(web): Download page                                     | 0.10, 2.1                      | sonnet / medium        |   24 |
| 3.3  | feat(web): Changelog page                                    | 0.10, 2.1                      | sonnet / low           |   25 |
| 3.4  | feat(web): bilingual 404 in the v7 design                    | 2.1                            | sonnet / low           |   16 |
| 3.5  | feat(web): About page                                        | 2.1                            | sonnet / low           |   26 |
| 3.6  | feat(web): Docs page                                         | 2.1                            | sonnet / medium        |   27 |
| 3.7  | feat(web): FAQ page with shared answers                      | 2.1                            | sonnet / medium        |   28 |
| 3.8  | feat(web): Legal page and removal of the old design          | 2.1, 2.7b, 3.4                 | sonnet / high          |   29 |
| 4.1  | feat(web): comparison hub, template and Granola              | 2.1                            | opus / high            |   30 |
| 4.2  | feat(web): Otter, Fireflies and Circleback comparisons       | 4.1                            | sonnet / high          |   31 |
| 4.3  | feat(web): dictation app comparisons                         | 4.1                            | sonnet / high          |   32 |
| 4.4  | feat(web): Raycast comparison                                | 4.1                            | sonnet / high          |   33 |
| 4.5  | feat(web): alternatives template and five pages              | 4.1                            | sonnet / high          |   34 |
| 4.6  | feat(web): best-apps template and three pages                | 4.1                            | sonnet / high          |   35 |
| 5.1  | feat(web): structured data check and llms.txt                | 2.1–4.6 (all)                  | sonnet / high          |   36 |
| 5.2  | feat(web): sharing images and icons                          | 2.1–4.6 (all)                  | sonnet / medium        |   37 |
| 5.3  | test(web): cross-browser and assistive technology pass       | 2.1–4.6 (all)                  | opus / high            |   38 |
| 5.4  | chore(web): launch audit                                     | 0.2b, 0.8, 5.1, 5.2, 5.3       | opus / high            |   39 |
| 5.5  | feat(web): mark remaining claims shipped for launch          | 5.4                            | opus / medium          |   40 |
| 5.6  | docs(web): archive the redesign delta as capability specs    | 5.5                            | sonnet / low           |   41 |

Waves and the critical path predate the owner's 2026-12-13 decisions (0.3 merged first; one PR per stage) and will be recomputed with the stage grouping.

### PR drafts

"Parallel with" lists steps with no dependency either way **and no shared file**, docs included.

#### Phase 0: foundations

**0.1 · `docs(web): land the v7 redesign documents`** (spec step 0.1)

- Files: `docs/`, `AGENTS.md`, BC, `.ai/agentic.config.json`, `eslint.config.mjs`, `.prettierignore`
- Tests: Full gate; **`pnpm lint` green** (red on this branch today: ignore `docs/redesign/prototypes`, `docs/redesign/mascot*` and, for Prettier, `docs/research/2026-12-redesign`; then run `prettier --write` on every file that `prettier --check .` still lists (12 on 2026-12-13, all in `docs/`)); `out/` unchanged.
- Rebase on `main` after 0.2. `AGENTS.md`, BC and `docs/specs/2026-11-06-landing-page.md` are changed on both sides.
- Agent: sonnet / low.
- Depends on: 0.2, 0.3
- Parallel with: nothing

**0.2 · `feat(web): land the update feed and shared release rule`** (spec step 0.2)

- Files: `scripts/lib/{appcast,releases,feed-probe,headers}.mjs`, `scripts/{postbuild,check-feed}.mjs`, `lib/release.ts`, `deploy.yml`, BC §1–3, `AGENTS.md`, ADR 0002, cloudflare-setup (15 files on `origin/feat/appcast-feed`)
- Tests: `appcast`, `release`, `workflows` unit tests; SHA-256 of the live `/appcast.xml` against the release asset.
- Same PR, two text corrections: no "no beta label" wording in BC §2; secret name `LINTEL_WEB_DISPATCH_TOKEN` in BC §3.
- **Urgent:** the published beta asks for this feed and gets a 404. Based on `main`, not on `feat/redesign-prep`. 0.3, merged first, removes the mobile blocking-time failure.
- Agent: opus / medium. Risk-high: public feed compiled into every app build. Independent review.
- Depends on: 0.3 (merged)
- Parallel with: nothing

**0.2b · `feat(web): OAuth client metadata document for the app`** (spec step 0.2b)

- Files: `public/client-metadata.json`, `scripts/postbuild.mjs`, `scripts/lib/headers.mjs`, BC §1
- Tests: `postbuild`, `headers` unit: missing file, invalid JSON or wrong `client_id` fails the build; content type; live address returns the committed bytes.
- Agent: opus / medium. Risk-high: an address that can never move once an app release uses it. Independent review. Needs the redirect addresses from the app side.
- Depends on: 0.1, 0.2
- Parallel with: 0.4, 0.9, 0.11, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.2

**0.3 · `fix(web): drop COOP to fix mobile blocking time`** (spec step 0.3)

- Files: `scripts/lib/headers.mjs`, `tests/unit/headers.test.ts`, BC §4, ADR 0001 and 0002, cloudflare-setup
- Tests: Branch tests; mobile TBT under 150 ms on the runner.
- Agent: opus / medium. Risk-high: protected header surface. Independent review.
- Depends on: — (merged 2026-12-13, PR #9)
- Parallel with: 0.9

**0.4 · `ci(web): preview deploys for pull requests`** (spec step 0.4)

- Files: `.github/workflows/preview.yml`, `tests/unit/workflows.test.ts`, ADR 0002, cloudflare-setup
- Tests: `GITHUB_REPO` set from `RELEASE_REPO`; no `SITE_LIVE`, forks skipped, never `main`; preview answers `noindex`.
- Agent: sonnet / medium. Recommend independent review: new workflow with deploy secrets.
- Depends on: 0.1, 0.2
- Parallel with: 0.2b, 0.7, 0.9

**0.5 · `feat(web): one CSP rule per page`** (spec step 0.5)

- Files: `scripts/postbuild.mjs`, `scripts/lib/headers.mjs`, `scripts/serve.mjs`, `docs/decisions/0003-csp-per-page.md`, BC §4
- Tests: `headers`, `postbuild` (66-page fixture), `seo.spec.ts`; `curl` on the deployed preview shows one CSP.
- Agent: opus / high. Risk-high: CSP; Cloudflare behaviour untested. Independent review.
- Depends on: 0.3, 0.4
- Parallel with: 0.9

**0.6 · `feat(web): page registry, Polish slugs and per-locale routes`** (spec step 0.6)

- Files: `app/**`, `templates/{home,legal}-v5.tsx`, `content/{pages,nav}.ts`, `lib/{seo,crawl,jsonld,i18n}.ts`, `headers.mjs`, `components/{Nav,Footer}.tsx`, `scripts/{size,serve}.mjs`, `headers.test.ts`, `a11y.spec.ts`, `lighthouserc.mobile.cjs`, ADR 0004, BC §1, cloudflare-setup
- Tests: `pages`, `seo`, `crawl`, `jsonld` unit; `seo.spec.ts`: alternates, redirect (the local server reads `out/_redirects`), `/pl/vs/` 404; the accessibility test checks the `h1` first.
- Agent: opus / high. Risk-high: public URLs. Independent review.
- Depends on: 0.5
- Parallel with: 0.9

**0.7 · `feat(web): product catalog and per-name claims`** (spec step 0.7)

- Files: `content/{catalog,claims,facts,en,pl}.ts`, `app/globals.css`, `docs/redesign/copy/home.{en,pl}.md`, `lib/jsonld.ts`, claims-audit, BC §5
- Tests: `content`, `demos-content`, `jsonld`, `catalog` unit; 47 unshipped names listed. The old home shows three numbers.
- Settles the Gemini text (API key), the group title (default of spec Q4) and the deck's claim tags.
- Agent: opus / high. 49 claims with exact starting statuses; drives the launch gate. Recommend independent review (BC §5).
- Depends on: 0.1
- Parallel with: 0.4, 0.9, 0.11, 1.2, 1.3, 1.4, 1.6, 1.7, 1.8

**0.8 · `feat(web): launch gate in the deploy`** (spec step 0.8)

- Files: `scripts/launch-gate.mjs`, `.github/workflows/{deploy,ci,freshness}.yml`, claims-audit, BC §3
- Tests: `launch-gate`, `workflows` unit; `SITE_LIVE=1 node scripts/launch-gate.mjs` fails with the list. **Never switch on the repository variable to test this.**
- Agent: opus / high. Risk-high: can stop every deploy, and the update feed with it. Independent review.
- Depends on: 0.2, 0.6, 0.7
- Parallel with: 0.9, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2

**0.9 · `build(web): token pipeline from tokens.dtcg.json`** (spec step 0.9)

- Files: `scripts/tokens.mjs`, `styles/tokens.css`, `package.json`
- Tests: `tokens`, `contrast` unit; site CSS unchanged; the contrast test reads the light block and fails when a theme has no values of its own.
- Agent: sonnet / medium.
- Depends on: 0.1
- Parallel with: 0.2b, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.10, 0.11

**0.10 · `feat(web): beta label and changelog data`** (spec step 0.10)

- Files: `lib/{release,changelog}.ts`, `scripts/lib/releases.mjs`, `release.snapshot.json`, ADR 0005, BC §2, old download section and its strings
- Tests: `release`, `changelog` unit: beta/stable, no checksum, hostile text, strict mode; the preview reads the newest beta from GitHub.
- Agent: sonnet / high. Parses untrusted release text. Recommend independent review (BC §2).
- Depends on: 0.2, 0.4
- Parallel with: 0.9, 0.11, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8

**0.11 · `ci(web): quality gates for many pages`** (spec step 0.11)

- Files: `lighthouserc.{mobile,desktop}.cjs`, `scripts/{lhci,size}.mjs`, `ci.yml`, `AGENTS.md`, `CODE_REVIEW.md`, ADR 0001
- Tests: `size.test.ts`; every published template has a Lighthouse URL; CI jobs under 20 min.
- Agent: sonnet / medium.
- Depends on: 0.3, 0.6
- Parallel with: 0.2b, 0.7, 0.9, 0.10, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8

#### Phase 1: shell

**1.1 · `feat(web): system theme and motion controls`** (spec step 1.1)

- Files: `lib/{boot,theme,motion,seo}.ts`, `app/{en,pl}/layout.tsx`, `components/shell/`, `components/{Nav,ThemeToggle}.tsx`, `app/globals.css`, `app/demos.css`, `app/global-not-found.tsx`, `tests/unit/contrast.test.ts`, `CODE_REVIEW.md`, `AGENTS.md`, test pages `app/{en,pl}/fixtures/`, `scripts/{postbuild,serve}.mjs`, `playwright.config.ts`
- Tests: `theme`, `postbuild` unit (no test page in `out/`), `layout.spec.ts`: three themes with and without JS, blocked storage, `color-scheme` and `theme-color` tags, also after a reload.
- Agent: opus / medium. Inline head script, stored choices, no flash.
- Depends on: 0.6, 0.9
- Parallel with: 0.8, 0.10

**1.2 · `feat(web): base styles and UI building blocks`** (spec step 1.2)

- Files: `styles/base.css`, `components/ui/`, `components/islands/Boot.tsx`, `lib/{sequence,visible}.ts`
- Tests: Axe both themes, forced colours, 320 px.
- Agent: sonnet / high. Sets the patterns every later step copies.
- Depends on: 1.1
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

**1.3 · `feat(web): header and menus`** (spec step 1.3)

- Files: `components/shell/{Header,MegaMenu,MobileMenu,LanguageLink}.tsx`, `styles/shell.css`
- Tests: Keyboard, Escape, focus return, menu without JS, both languages at 320 px.
- Agent: sonnet / high. Keyboard and focus behaviour.
- Depends on: 1.2
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

**1.4 · `feat(web): footer and back-to-top button`** (spec step 1.4)

- Files: `components/shell/Footer.tsx`, `styles/shell.css`
- Tests: Every published page linked; llama.cpp credit and trademark line in both languages; no `llms.txt` link yet; button never covers focus.
- Agent: sonnet / medium.
- Depends on: 1.2
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

**1.5 · `feat(web): logo sprite and Logo component`** (spec step 1.5)

- Files: `scripts/logos.mjs`, `public/logos/`, `components/ui/Logo.tsx`, `styles/logos.css`
- Tests: All logos exist, unique ids, no `style`, contrast; page size recorded, inline or sprite decided.
- Agent: sonnet / medium.
- Depends on: 0.7, 1.2
- Parallel with: 0.2b, 0.8, 0.10, 0.11, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

**1.6 · `feat(web): Hum mascot component`** (spec step 1.6)

- Files: `components/hum/`, `styles/hum.css`, `tests/e2e/smoke.spec.ts`, BC §4
- Tests: Geometry against `docs/brand/hum/assets/poses/`; no `style` in HTML; reduced motion; live DOM `style` only on Hum, the four properties of ADR 0008.
- Agent: opus / high. SVG states and engine under the CSP (ADR 0008).
- Depends on: 1.2
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

**1.7 · `feat(web): sound band`** (spec step 1.7)

- Files: `components/band/`, `styles/band.css`
- Tests: Stops off screen, hidden, paused; CLS 0; task time at 4x CPU throttle.
- Agent: opus / medium. Main-thread cost on slow phones.
- Depends on: 1.2
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

**1.8 · `feat(web): Hum journey between its four seats`** (spec step 1.8)

- Files: `components/hum/{journey.ts,Seat.tsx}`
- Tests: `hum.spec.ts`: one Hum at any scroll; four seats (spec Q16); pages with only a page seat or only the corner; fast scroll; pause mid-hop.
- Agent: opus / high. Scroll, hop and pause interactions.
- Depends on: 1.4, 1.6, 1.7
- Parallel with: 0.2b, 0.7, 0.8, 0.10, 0.11

#### Phase 2: product pages, then home

**2.1 · `feat(web): feature template and Dictation page`** (spec step 2.1)

- Files: `templates/feature.tsx`, `components/ui/StepRail.tsx`, `components/demos/dictation/`, `content/{en,pl}/{dictation,answers}.ts`, `lib/seo.ts`, `playwright.config.ts`, routes, `content/pages.ts`
- Tests: Shared page tests (below) and demo test, in WebKit and Firefox too; sharing title and text with fallback.
- Agent: opus / high. First template; every page step follows it.
- Depends on: 0.7, 0.10, 0.11, 1.3, 1.4, 1.8
- Parallel with: 0.2b, 0.8, 1.5

**2.2 · `feat(web): Meeting notes page`** (spec step 2.2)

- Files: `components/demos/notes/`, `content/{en,pl}/meeting-notes.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; demo with two tabs, Notes and Transcript.
- Agent: sonnet / medium.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**2.3 · `feat(web): Meeting actions page and hero story demo`** (spec step 2.3)

- Files: `components/demos/hero/`, `content/{en,pl}/meeting-actions.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; approve and undo.
- Agent: opus / medium. Hero moves must stay within the ADR 0008 style rule.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**2.4 · `feat(web): Launcher page`** (spec step 2.4)

- Files: `components/demos/launcher/`, `content/{en,pl}/launcher.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; facts and add-on note.
- Agent: sonnet / medium.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**2.5 · `feat(web): Models page`** (spec step 2.5)

- Files: `templates/models.tsx`, `components/demos/models/`, `content/{en,pl}/models.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; exactly the 17 catalog names.
- Agent: sonnet / medium.
- Depends on: 1.5, 2.1
- Parallel with: 0.2b, 0.8, 3.4

**2.6 · `feat(web): Integrations page`** (spec step 2.6)

- Files: `templates/integrations.tsx`, `components/demos/integrations/`, `content/{en,pl}/integrations.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; all 32 names; strip stops by keyboard.
- Agent: sonnet / medium.
- Depends on: 1.5, 2.1
- Parallel with: 0.2b, 0.8, 3.4

**2.7 · `feat(web): v7 home page`** (spec step 2.7)

- Files: `templates/home.tsx`, `content/{en,pl}/home.ts`, routes, `components/Nav.tsx` (section links of the old header), `playwright.config.ts`, `layout`, `seo` and `smoke` browser tests, removal of `demos.spec.ts` and `field.spec.ts`
- Tests: Shared page tests; section order; H1 is LCP; Hum in hero, band and corner; budgets; owner QA.
- Agent: opus / high. Largest page step: 12 sections and the remaining copy notes. Deletions are in 2.7b.
- Depends on: 2.2, 2.3, 2.4, 2.5, 2.6
- Parallel with: 0.2b, 0.8, 3.4

**2.7b · `refactor(web): remove the old home page's code`** (spec step 2.7b)

- Files: removal of `home-v5`, `components/sections/`, old demos, `content/demos.ts`, `app/demos.css`, unused `lib/` modules and their tests; `content/{claims,facts,messages,en,pl}.ts`, `deploy.yml`, claims-audit, cloudflare-setup, BC §3, `components/islands/LazyIsland.tsx`
- Tests: Full gate; no import of a deleted file; the text of every page is unchanged.
- Agent: opus / medium. Risk-high: BC §3 and the deploy workflow. Independent review.
- Depends on: 2.7
- Parallel with: 3.4

#### Phase 3: trust and help

**3.1 · `feat(web): Privacy page`** (spec step 3.1)

- Files: `templates/privacy.tsx`, `content/{en,pl}/privacy.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; each table row has a claim; banned phrases absent.
- Agent: sonnet / high. Privacy wording is binding.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.2 · `feat(web): Download page`** (spec step 3.2)

- Files: `templates/download.tsx`, `content/{en,pl}/download.ts`, `content/facts.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; beta, stable, no checksum, snapshot.
- Agent: sonnet / medium.
- Depends on: 0.10, 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.3 · `feat(web): Changelog page`** (spec step 3.3)

- Files: `templates/changelog.tsx`, `content/{en,pl}/changelog.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; `lang="en"` on PL; no raw HTML; empty state.
- Agent: sonnet / low.
- Depends on: 0.10, 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.4 · `feat(web): bilingual 404 in the v7 design`** (spec step 3.4)

- Files: `app/global-not-found.tsx`, `styles/not-found.css`
- Tests: Status 404, own CSP, system theme, only published links.
- Agent: sonnet / low.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.7b, 3.1, 3.2, 3.3, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6

**3.5 · `feat(web): About page`** (spec step 3.5)

- Files: `templates/about.tsx`, `content/{en,pl}/about.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; `#source` and `#kod` reachable.
- Agent: sonnet / low.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.6 · `feat(web): Docs page`** (spec step 3.6)

- Files: `templates/docs.tsx`, `content/{en,pl}/docs.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; same unique anchors in both languages.
- Agent: sonnet / medium.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.7 · `feat(web): FAQ page with shared answers`** (spec step 3.7)

- Files: `templates/faq.tsx`, `content/{en,pl}/{answers,faq}.ts`, routes, `content/pages.ts`. Builds the page only; the shared answers exist since 2.1
- Tests: Shared page tests; visible questions match `FAQPage`; unshipped answers not in JSON-LD.
- Agent: sonnet / medium.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**3.8 · `feat(web): Legal page and removal of the old design`** (spec step 3.8)

- Files: `templates/legal.tsx`, `content/{en,pl}/legal.ts`, routes, `components/{Nav,Footer}.tsx`, `app/globals.css`, `app/(root)/layout.tsx` (drops the import), `seo.spec.ts`, `legal`/`content`/`contrast` tests
- Tests: Shared page tests; trademark note and llama.cpp credit in both languages.
- Agent: sonnet / high. Deletes the old styles, header and footer.
- Depends on: 2.1, 2.7b, 3.4
- Parallel with: 0.2b, 0.8

#### Phase 4: comparisons

**4.1 · `feat(web): comparison hub, template and Granola`** (spec step 4.1)

- Files: `content/competitors.ts`, `components/ui/FactTable.tsx`, `templates/{vs,vs-hub}.tsx`, `content/{en,pl}/vs/granola.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; `competitors` unit: source per cell, strength required; competitor names only on comparison pages, in menus, the footer and Compare sections.
- Agent: opus / high. Sets the sourced-fact model; legal risk of comparative claims.
- Depends on: 2.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**4.2 · `feat(web): Otter, Fireflies and Circleback comparisons`** (spec step 4.2)

- Files: `content/competitors.ts`, `content/{en,pl}/vs/*.ts`, `content/pages.ts`
- Tests: Shared page tests; `competitors` unit (three pages); owner tone read.
- Agent: sonnet / high. Competitor facts must come from source pages, never memory.
- Depends on: 4.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**4.3 · `feat(web): dictation app comparisons`** (spec step 4.3)

- Files: `content/competitors.ts`, `content/{en,pl}/vs/*.ts`, `content/pages.ts`
- Tests: Shared page tests; `competitors` unit (five pages); owner tone read.
- Agent: sonnet / high. Competitor facts must come from source pages, never memory.
- Depends on: 4.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**4.4 · `feat(web): Raycast comparison`** (spec step 4.4)

- Files: `content/competitors.ts`, `content/{en,pl}/vs/raycast.ts`, `content/pages.ts`
- Tests: Shared page tests; `competitors` unit (one page); owner tone read.
- Agent: sonnet / high. Competitor facts must come from source pages, never memory.
- Depends on: 4.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**4.5 · `feat(web): alternatives template and five pages`** (spec step 4.5)

- Files: `templates/alternatives.tsx`, `content/{en,pl}/alternatives/*.ts`, `content/competitors.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; `competitors` unit; owner tone read.
- Agent: sonnet / high. As 4.2.
- Depends on: 4.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

**4.6 · `feat(web): best-apps template and three pages`** (spec step 4.6)

- Files: `templates/best.tsx`, `content/{en,pl}/best/*.ts`, `content/competitors.ts`, routes, `content/pages.ts`
- Tests: Shared page tests; disclosure before list; `ItemList` matches; owner tone read.
- Agent: sonnet / high. As 4.2.
- Depends on: 4.1
- Parallel with: 0.2b, 0.8, 1.5, 3.4

#### Phase 5: launch

**5.1 · `feat(web): structured data check and llms.txt`** (spec step 5.1)

- Files: `lib/jsonld.ts`, `scripts/postbuild.mjs`, `components/shell/Footer.tsx` (`llms.txt` link), `docs/decisions/0006-crawlers.md`
- Tests: Types per template; no unshipped claim; 66 links; file and link absent on previews.
- Agent: sonnet / high.
- Depends on: 2.1–4.6 (all)
- Parallel with: 0.8

**5.2 · `feat(web): sharing images and icons`** (spec step 5.2)

- Files: `scripts/assets.mjs`, `public/og/`, `lib/{seo,jsonld}.ts`, `app/icon.svg`, `app/apple-icon.png`, `public/icons/`, `app/manifest.ts`, `tests/unit/assets.test.ts`
- Tests: `assets.test.ts`: size and existence per page.
- Agent: sonnet / medium.
- Depends on: 2.1–4.6 (all)
- Parallel with: 0.2b, 0.8

**5.3 · `test(web): cross-browser and assistive technology pass`** (spec step 5.3)

- Files: As found; `docs/launch/manual-qa.md`
- Tests: One regression test per fix; WebKit and Firefox on every template.
- Agent: opus / high. Open-ended fixes on any file. A person must do the device and VoiceOver runs.
- Depends on: 2.1–4.6 (all)
- Parallel with: nothing

**5.4 · `chore(web): launch audit`** (spec step 5.4)

- Files: `content/`, claims-audit, cloudflare-setup
- Tests: Gate lists only what the app still has to ship.
- Agent: opus / high. Every claim against the release candidate; needs a person for device checks and Polish review.
- Depends on: 0.2b, 0.8, 5.1, 5.2, 5.3; plus the app release (candidate for 5.4, published for 5.5)
- Parallel with: nothing

**5.5 · `feat(web): mark remaining claims shipped for launch`** (spec step 5.5)

- Files: `content/`
- Tests: Launch gate passes with no blockers.
- Agent: opus / medium. Risk-high: opens the way to indexing. Independent review.
- Depends on: 5.4; plus the app release (candidate for 5.4, published for 5.5)
- Parallel with: nothing

**5.6 · `docs(web): archive the redesign delta as capability specs`** (spec step 5.6)

- Files: `docs/specs/capabilities/*.md` (seven), the spec, `AGENTS.md`
- Tests: Docs only; say so in the PR body.
- Agent: sonnet / low.
- Depends on: 5.5
- Parallel with: nothing

### Lanes: strict rule (no shared file)

41 waves. Widest wave: 3 agents. A wave's merges land before the next wave starts.

| Wave | Steps (one agent each) |
| ---: | ---------------------- |
|    1 | 0.2                    |
|    2 | 0.1                    |
|    3 | 0.3, 0.9               |
|    4 | 0.4, 0.7               |
|    5 | 0.5                    |
|    6 | 0.6                    |
|    7 | 0.8, 1.1               |
|    8 | 0.10, 0.11, 1.2        |
|    9 | 0.2b, 1.3              |
|   10 | 1.4                    |
|   11 | 1.5                    |
|   12 | 1.6                    |
|   13 | 1.7                    |
|   14 | 1.8                    |
|   15 | 2.1                    |
|   16 | 2.2, 3.4               |
|   17 | 2.3                    |
|   18 | 2.4                    |
|   19 | 2.5                    |
|   20 | 2.6                    |
|   21 | 2.7                    |
|   22 | 2.7b                   |
|   23 | 3.1                    |
|   24 | 3.2                    |
|   25 | 3.3                    |
|   26 | 3.5                    |
|   27 | 3.6                    |
|   28 | 3.7                    |
|   29 | 3.8                    |
|   30 | 4.1                    |
|   31 | 4.2                    |
|   32 | 4.3                    |
|   33 | 4.4                    |
|   34 | 4.5                    |
|   35 | 4.6                    |
|   36 | 5.1                    |
|   37 | 5.2                    |
|   38 | 5.3                    |
|   39 | 5.4                    |
|   40 | 5.5                    |
|   41 | 5.6                    |

### Lanes: if the orchestrator relaxes the rule (not applied above)

Some overlaps are small and mechanical: the one-line `published` flip in `content/pages.ts`, separate entries in `content/claims.ts`, additions to `content/{en,pl}/answers.ts`, edits to separate sections of `BACKWARD_COMPATIBILITY.md`, and additions to the two test pages. Accepting them, with one-at-a-time rebased merges, gives 24 waves (widest 13). `content/competitors.ts`, workflows, styles and `AGENTS.md` stay serial.

| Wave | Steps (one agent each)                                          |
| ---: | --------------------------------------------------------------- |
|    1 | 0.2                                                             |
|    2 | 0.1                                                             |
|    3 | 0.3, 0.7, 0.9                                                   |
|    4 | 0.2b, 0.4                                                       |
|    5 | 0.5, 0.10                                                       |
|    6 | 0.6                                                             |
|    7 | 0.8, 1.1                                                        |
|    8 | 0.11, 1.2                                                       |
|    9 | 1.3, 1.5, 1.6, 1.7                                              |
|   10 | 1.4                                                             |
|   11 | 1.8                                                             |
|   12 | 2.1                                                             |
|   13 | 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1 |
|   14 | 2.7, 4.2                                                        |
|   15 | 2.7b, 4.3                                                       |
|   16 | 3.8, 4.4                                                        |
|   17 | 4.5                                                             |
|   18 | 4.6                                                             |
|   19 | 5.1                                                             |
|   20 | 5.2                                                             |
|   21 | 5.3                                                             |
|   22 | 5.4                                                             |
|   23 | 5.5                                                             |
|   24 | 5.6                                                             |

### Critical path

Counted in steps (PRs); the spec gives no durations for web steps.

- **Dependencies only:** 18 steps: 0.2 → 0.1 → 0.4 → 0.5 → 0.6 → 1.1 → 1.2 → 1.4 → 1.8 → 2.1 → 2.2 → 2.7 → 2.7b → 3.8 → 5.1 → 5.4 → 5.5 → 5.6. The spec's "Longest chain" has the same length.
- **With shared files serialised:** see the wave counts above; they are the schedule limit under each rule, caused by file contention and not by logic.

The calendar critical path is outside this repository: 5.4 needs the app's release candidate and 5.5 its release (Part 2). The web work up to 5.3 does not wait for the app.

## Owner actions and open questions

### Actions

| Action                                                                                                                                                                                                                                                                                                     | Blocks                                   | If missing                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URGENT.** Set `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and variable `RELEASE_REPO=mjozefiak/lintel` (not checked whether already set), then have 0.2 reviewed and merged next (0.3 is already merged, PR #9)                                                                                      | 0.2, and with it every other step        | The published beta keeps getting a 404 from `/appcast.xml`, so its users cannot update to the next beta in the app. Without secrets the deploy is green but uploads nothing; with secrets and no variable every production deploy fails |
| Check the token may create preview deploys                                                                                                                                                                                                                                                                 | 0.4 (and the exit tests of 0.5 and 0.10) | 0.5 and 0.10 cannot merge                                                                                                                                                                                                               |
| Set `NOTARIZED=1` now: the live page wrongly says the app is not notarized                                                                                                                                                                                                                                 | Nothing; do it now                       | Wrong sentence stays until 2.7                                                                                                                                                                                                          |
| App repository: add `LINTEL_WEB_DISPATCH_TOKEN` (`docs/launch/cloudflare-setup.md:10`; the older deploy-hook path at `:46` is for a Git-integrated project only)                                                                                                                                           | No step; release-triggered rebuilds      | A release does not rebuild the site                                                                                                                                                                                                     |
| Compare the new home with v7                                                                                                                                                                                                                                                                               | 2.7                                      | Does not merge                                                                                                                                                                                                                          |
| Read the tone of comparison pages                                                                                                                                                                                                                                                                          | 4.1–4.6                                  | Do not merge                                                                                                                                                                                                                            |
| Run or delegate the device and VoiceOver checks; native read of Polish pages                                                                                                                                                                                                                               | 5.3, 5.4                                 | Launch audit stays open                                                                                                                                                                                                                 |
| Set `SITE_LIVE=1` after 5.5 merges, deploy, run the spec's "Launch gate checklist". Never set it to test the gate                                                                                                                                                                                          | Launch                                   | Site stays `noindex`                                                                                                                                                                                                                    |
| App side: vendor registrations and questions (app scope §9, app wave 0). Submit to Google only when the home and privacy addresses are final                                                                                                                                                               | 5.5, through the app                     | Names cannot ship                                                                                                                                                                                                                       |
| App side: give the redirect addresses for the client metadata document                                                                                                                                                                                                                                     | 0.2b                                     | The app's F5 has no document to point to                                                                                                                                                                                                |

### Questions

Numbers collide across documents, so each is prefixed. Every one has a safe default; none is answered here.

| Question                                                                                                                                                                                                    | Blocks                              | Safe default                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| **Beta vs "official"** (spec Q1 = app Q9 = copy Q1): decision 4 counts a beta as shipped, decision 5 keeps `noindex` until the _official_ release. Must that release be a non-prerelease? **Not resolved.** | 5.5                                 | `SITE_LIVE` is a manual owner switch; a beta counts for claim status              |
| Spec Q2: show "Beta"? Which release once a stable one exists? "Newest stable" (the app's D17) also means changing the protected rule in BC §2, or letting the button and the feed differ. **Not resolved.** | 0.10                                | Show "Beta"; newest of any kind                                                   |
| Spec Q9: is "no telemetry" true?                                                                                                                                                                            | 5.4                                 | FAQ only, blocks launch                                                           |
| Spec Q10: publisher details for the legal page                                                                                                                                                              | 5.4 (3.8 ships brackets)            | Brackets, which block launch                                                      |
| Spec Q11: who reviews the Polish copy?                                                                                                                                                                      | 5.4                                 | One native review in 5.4                                                          |
| Spec Q3 (closed by decision 6): a name that cannot ship (= app Q10)                                                                                                                                         | 5.5                                 | It holds the launch                                                               |
| Spec Q4 ≈ app Q2: group title "Your account or API key"                                                                                                                                                     | 0.7                                 | Yes, from 0.7                                                                     |
| Spec Q5: LCP limit 1.8 s                                                                                                                                                                                    | 0.11                                | Yes, warning at 1.5 s                                                             |
| Spec Q6 = HUM 3: Hum on comparison, privacy, legal pages                                                                                                                                                    | 3.1                                 | Back-to-top button only                                                           |
| Spec Q7: ten competitors and a required "Where X is stronger"                                                                                                                                               | 4.1                                 | Yes                                                                               |
| Spec Q8: may training crawlers read the site                                                                                                                                                                | 5.1                                 | Yes                                                                               |
| Spec Q12 = HUM 1: Hum as site icon                                                                                                                                                                          | 5.2                                 | No **Owner answered 2026-12-13: option B, Hum on a dark tile.** |
| Spec Q17 = HUM 2: show Hum on the OG image                                                                                                                                                                  | 5.2                                 | Yes, 5.2 replaces today's images                                                  |
| Spec Q13: public `noindex` preview addresses                                                                                                                                                                | 0.4                                 | Yes, this repository's branches only                                              |
| Spec Q14: English release notes on the Polish page                                                                                                                                                          | 3.3                                 | Yes, marked English                                                               |
| Spec Q15: launch before all 33 pages exist                                                                                                                                                                  | 5.5                                 | No                                                                                |
| Spec Q16: on pages with Hum in the content, one Hum or two?                                                                                                                                                 | 1.6                                 | One: the content is a fourth seat for the same Hum                                |
| Spec Q18: address of the app's client metadata document                                                                                                                                                     | 0.2b                                | `/client-metadata.json`                                                           |
| ADR 0009: Claude is also tinted on the light theme                                                                                                                                                          | 1.5 (confirm before launch)         | Keep v7                                                                           |
| ADR 0008: widen the style allow-list to `.fly`/`.ptr`                                                                                                                                                       | 2.3                                 | No                                                                                |
| Copy Q2: "Summary" or topics in the notes mock                                                                                                                                                              | 2.2, 2.7                            | Topics                                                                            |
| Copy Q3: „Ja” or „Ty” in Polish                                                                                                                                                                             | 2.3, 2.7                            | „Ty”                                                                              |
| Copy Q4: separate `og` title and description                                                                                                                                                                | 2.1                                 | Yes, 2.1 adds the fields; a page without them uses its meta title and description |
| Copy Q5: „Lintel vs Granola” wording                                                                                                                                                                        | 4.1                                 | Keep „vs”                                                                         |
| Copy Q6: "Standard level" or "Standard and Full"                                                                                                                                                            | 2.1, 2.7                            | Standard until Full ships                                                         |
| App Q1: decision 6 overrides D18, D22, D2, Z1, curated MCP                                                                                                                                                  | App F1                              | Yes, amend the app spec first                                                     |
| App Q3: say local follow-ups need 32 GB                                                                                                                                                                     | 2.5                                 | Yes                                                                               |
| App Q4: token-exchange server allowed?                                                                                                                                                                      | App HubSpot, Asana, Pipedrive, Jira | No, pasted tokens                                                                 |
| App Q5: fix copy or app for summary, Full, fn                                                                                                                                                               | 2.2, 2.1                            | Copy for all three; Full is not needed for launch                                 |
| App Q6: suggest recording for Google Meet in a browser                                                                                                                                                      | App Google Meet                     | Yes                                                                               |
| App Q7: Slack and Salesforce listed before launch?                                                                                                                                                          | 5.5                                 | Working and unlisted is enough                                                    |
| App Q8: registered company for Microsoft's partner account                                                                                                                                                  | App Outlook, Teams chat             | Unknown; top external risk                                                        |
| App Q11: do vendor MCP servers and Discord's webhook count as native                                                                                                                                        | App lane C, Discord                 | Yes                                                                               |

## Problems found

The first version of this backlog listed 13 problems. The independent review confirmed most of them, and the spec now settles these: 2 (shared answers start in 2.1), 3 (5.4 depends on 0.8), 4 (file lists, except the one below), 5 (sharing fields in 2.1), 10 (five owner questions), 11 (sharing images, spec Q17), 12 (step 0.2b) and 13 (stale checks in `cloudflare-setup.md`, steps 0.3 and 2.7b).

**Still true, and to be handled while building.** The original numbers are kept, because the review cites them:

- **Problem 1.** **Steps without a dependency can still share files:** 0.1/0.3 (BC, the old landing spec), 0.3/0.4 (ADR 0002, cloudflare-setup), 0.6/0.7 (`lib/jsonld.ts`, its test, BC), 0.7/1.1 (`app/globals.css`), 0.7/0.10 with the main chain (BC), 0.2b with 0.3, 0.5, 0.6 and 1.1 (header and build scripts), 0.8/0.11 (`ci.yml`), 0.11/1.1 (`AGENTS.md`, `CODE_REVIEW.md`), 1.3/1.4 (`styles/shell.css`), page steps (`content/pages.ts`, `content/claims.ts`, `answers.ts`), 4.2–4.6 (`content/competitors.ts`, real conflicts, not one-liners). 1.5, 1.6 and 1.7 share only the two test pages; one test route per component would remove that.
- **Problem 4, the rest.** **4.2 to 4.4** also edit `content/pages.ts`, which their file lists in the spec leave out (the spec says so for all page steps in "Phasing").
- **Problem 6.** **Some surface changes are not marked risk-high:** 0.4 (new deploy workflow), 0.7 (BC §5), 0.10 (BC §2). Extra review is recommended above.
- **Problem 7.** **0.6 and 0.7 are very large** for one PR; 4.3 (five pages, two languages) and 4.5 are large too; 5.3 and 5.4 are open-ended. Only 2.7 was split.
- **Problem 8.** **0.1 is a very large diff** (research, prototypes, assets, installed skills), so review it by directory.
- **Problem 9.** **Docs (3.6) must name settings "exactly as in the app"**, but connecting apps and most models are not built. Recheck in 5.4.

## Part 2: app work (repository `lintel`)

Separate repository, separate PRs. This is only the order; items, effort and risks are in the app scope. Item ids (app F1, app P1, names) are the app's; "step 0.3" in the app scope is the app's actions spec, not web step 0.3.

### Order of waves ([app scope §12](APP-LAUNCH-SCOPE.md#12-build-order))

|   # | Wave                  | Items                                                                                                                                                                                                                                                              | Exit test                                                 |
| --: | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
|   0 | Unblock (no app code) | [F1](APP-LAUNCH-SCOPE.md#f1-spec-amendments-and-prototype-iteration-6); owner answers ([§10](APP-LAUNCH-SCOPE.md#10-open-questions-for-the-owner)); [registrations and vendor questions](APP-LAUNCH-SCOPE.md#9-vendor-gates-and-lead-times); actions-spec step 0.3 | Spec amended, prototype accepted                          |
|   1 | Core                  | P1, P2, F2, P3, P4; in parallel F8, F9; small fixes P5–P7, P9                                                                                                                                                                                                      | Cards work with a fake hub; one API provider writes notes |
|   2 | Connection layer      | F3, F4, F5, F6, F7; Apple Mail, Apple Calendar, Apple Reminders, Things, Obsidian                                                                                                                                                                                  | One real OAuth and one real MCP call pass                 |
|   3 | Gated vendors first   | Gmail, Google Calendar, Outlook, Slack, Salesforce, HubSpot                                                                                                                                                                                                        | Reviews submitted                                         |
|   4 | Breadth               | All other connectors, automations and models; F10                                                                                                                                                                                                                  | Every name passes its own test                            |
|   5 | Launch evidence       | F11, P10, Zoom, Google Meet, Microsoft Teams; waiting for reviews                                                                                                                                                                                                  | 49 of 49 ticked; owner turns on `SITE_LIVE`               |

Waves overlap; a lane starts as soon as its own dependencies merge.

### Lanes

A and D start in wave 1, B and C once F2 is merged, E at any time.

| Lane                   | Order                                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Core and cards      | P1 and F2 → P2 and P3 → P4 → F7 (one owner: contracts and database)                                                                                                    |
| B. OAuth and REST      | F3 → F4 → Outlook → Teams chat; Gmail → Google Calendar → Google Drive and Docs; Slack, Jira, Asana, HubSpot, Salesforce, Pipedrive, Trello, GitHub, Discord, Webhooks |
| C. MCP                 | F5 → F6 → Linear → MCP, Notion, ClickUp, Monday, Todoist, Zapier, Make, n8n                                                                                            |
| D. Models              | F8 → F9 → Ollama → LM Studio, endpoint, API-key providers, ChatGPT, OpenCode, MLX → F10                                                                                |
| E. Mac-local and fixes | Apple items, Things, Obsidian, Google Meet, P5–P7, P9                                                                                                                  |

Sections: [foundations](APP-LAUNCH-SCOPE.md#3-shared-foundations), [models](APP-LAUNCH-SCOPE.md#4-ai-models), [call capture](APP-LAUNCH-SCOPE.md#5-call-capture-not-integrations), [integrations](APP-LAUNCH-SCOPE.md#6-integrations), [automations](APP-LAUNCH-SCOPE.md#7-automations), [product claims](APP-LAUNCH-SCOPE.md#8-product-claims).

### Totals ([app scope §13](APP-LAUNCH-SCOPE.md#13-total-effort), without P8, which launch does not need)

| Group                              |      S |      M |      L |  Items | Days (low–high) |
| ---------------------------------- | -----: | -----: | -----: | -----: | --------------: |
| Shared foundations (F1–F11)        |      1 |      5 |      5 |     11 |          66–118 |
| Catalog names (49)                 |     19 |     25 |      5 |     49 |         164–332 |
| Product claims (P1–P10 without P8) |      5 |      1 |      3 |      9 |           36–68 |
| **Total**                          | **25** | **31** | **13** | **69** |     **266–518** |

These are the app scope's planning estimates in focused engineer-days (S = 1–3, M = 4–8, L = 9–15), midpoint 392, no contingency. One lane: 266–518 working days, about 53–104 weeks. Four equal lanes: at least 67–130 working days, about 13–26 weeks (a floor). Longest chain: F2 → F3 → F5 → F6 → Zapier → F11, 49–83 working days. External lead times run beside this ([§13](APP-LAUNCH-SCOPE.md#13-total-effort)): Google about 4 weeks, Microsoft unknown, about 12 weeks if a Slack listing is required.

### Links between the two repositories

| Web                                                   | App                                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Home, privacy and legal (2.7, 3.1, 3.8) live and true | Before Google verification is submitted (app scope §9). From then on the home and privacy addresses are fixed |
| 0.2 update feed                                       | Already needed: the published beta points to it                                                               |
| 0.2b client metadata document                         | Live before the app's F5 is released; F5 supplies the redirect addresses                                      |
| 3.1 privacy wording                                   | App P7 matches it                                                                                             |
| 2.2, 2.1 copy choices                                 | App P5, P9 (app Q5)                                                                                           |
| 0.7 claims, one per name                              | Each app item flips its claim only after a recorded release check (app F11, P10)                              |
| Web 5.4                                               | Needs the app release candidate                                                                               |
| Web 5.5                                               | Needs app wave 5 exit: 49 of 49                                                                               |

## Check

Run on this file after prettier:

```text
spec steps: 48; backlog rows: 48; unique: 48
dependencies checked: 140, equal to the spec's "Depends on" lines; PR drafts: 48
waves: 41 (strict rule); longest chain: 18; requirements with a step and a test: 25
PASS: every spec step appears exactly once, every dependency points to an earlier row and wave,
"Parallel with" is symmetric and names no ancestor, steps in one wave are parallel,
and no parallel pair shares a file named in the spec's file lists.
```
