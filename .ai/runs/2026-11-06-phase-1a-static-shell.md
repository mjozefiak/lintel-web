# Phase 1A (spec steps 1.1 to 1.5): static shell, content model, release data

Source doc: docs/specs/2026-11-06-landing-page.md

## Goal

Turn the Phase 0 skeleton into the full static page (all sections, EN and PL, light and dark, desktop and mobile) that matches the accepted prototype 1:1, with the demos as reserved-size placeholders, a typed content model, claims and facts registries, and build-time release data. Lighthouse stays 100 in every category.

## Scope

- 1.1 Tokens and global styles from `docs/prototype/index-accepted-v5.1.html` (dark default, light via toggle and `?theme=`, no-flash bootstrap, system fonts, rounded shapes, v5.1 mobile pass); contrast test over every token pair of both themes.
- 1.2 Content: typed `Messages` with the full page copy in `content/en.ts` and `content/pl.ts` (generated from the prototype's strings so copy is 1:1), `content/facts.ts`, `content/claims.ts`, parity, source and claim-placement tests.
- 1.3 Layout primitives: pill Nav, Footer with wordmark, Button, LangSwitch (real link, label in accessible name), ThemeToggle (client), skip link, landmarks, one H1.
- 1.4 Server-rendered sections: hero (keeps `HeroField`), stats, manifesto (CSS scroll-lit words), features 01 to 03, "A few keystrokes faster" (launcher, files, clipboard tiles), privacy, install, FAQ (`<details>`), footer. Interactive demos are reserved-size placeholders.
- 1.5 `lib/release.ts` (build-time GitHub release, committed snapshot fallback, warning and hidden SHA line when the checksum is missing) and the install section reading `ReleaseInfo`.

## Non-goals

Phase 1B (metadata, JSON-LD, sitemap, robots, headers and CSP hashes, OG images, legal page), Phase 2 (the interactive demos), analytics, cookies, third-party requests. If a budget in ADR 0001 or the 0.98 Performance line is missed: stop and report, do not relax it.

## Risks

- Full content adds eager CSS and HTML weight and blocking time; the budgets leave little room for eager JS (132.6 KB of 150 KB is the framework).
- The theme bootstrap and any inline script need CSP hashes later (Phase 1B step 1.7); keep inline scripts to one tiny block.
- Manifesto word delays must not use `style=""` (no inline style attributes); generate classes in the stylesheet.
- 1:1 visual match is judged by screenshots against the prototype; small deviations are expected and must be fixed or listed.

## Implementation Plan

### Phase 1: Tokens and primitives (1.1, 1.3)

1. Global CSS from the prototype, theme bootstrap, contrast tests for both themes.
2. Layout primitives: Nav, Footer, Button, LangSwitch, ThemeToggle, skip link.

### Phase 2: Content model (1.2)

3. `Messages` type and EN copy (generated from the prototype).
4. PL copy with parity test.
5. `facts.ts`, `claims.ts` and their tests.

### Phase 3: Sections (1.4)

6. Hero, stats, manifesto.
7. Features 01 to 03 with reserved-size demo boxes.
8. "A few keystrokes faster" (launcher, files tile, clipboard tile).
9. Privacy, install, FAQ, footer.

### Phase 4: Release data (1.5)

10. `lib/release.ts`, snapshot and unit tests.
11. Install section reads `ReleaseInfo`.

### Phase 5: Verification

12. Playwright: reserved sizes, no horizontal overflow, axe, no third-party requests.
13. Lighthouse run, screenshots against the prototype, ADR 0001 update if numbers moved.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Tokens and primitives (1.1, 1.3)

- [x] 1.1 Global CSS from the prototype, theme bootstrap, contrast tests for both themes — cbc8f3c
- [x] 1.2 Layout primitives: Nav, Footer, Button, LangSwitch, ThemeToggle, skip link — 1c5321b

### Phase 2: Content model (1.2)

- [x] 2.1 Messages type and EN copy generated from the prototype — e319b2c
- [x] 2.2 PL copy with parity test — e319b2c
- [x] 2.3 facts.ts, claims.ts and their tests — e319b2c

### Phase 3: Sections (1.4)

- [x] 3.1 Hero, stats, manifesto — 1c5321b
- [x] 3.2 Features 01 to 03 with reserved-size demo boxes — 1c5321b
- [x] 3.3 A few keystrokes faster: launcher, files tile, clipboard tile — 1c5321b
- [x] 3.4 Privacy, install, FAQ, footer — 1c5321b

### Phase 4: Release data (1.5)

- [x] 4.1 lib/release.ts, snapshot and unit tests — 51e2b64
- [x] 4.2 Install section reads ReleaseInfo — 1c5321b

### Phase 5: Verification

- [x] 5.1 Playwright: reserved sizes, no horizontal overflow, axe, no third-party requests — 67fc8fd
- [x] 5.2 Lighthouse run, screenshots against the prototype, ADR update if numbers moved — 9ac6ed2
