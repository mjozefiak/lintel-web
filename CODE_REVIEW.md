# CODE_REVIEW.md

Review rules for `lintel-web`, applied automatically by `om-code-review` and `om-auto-review-pr`. Source of the rules: `docs/specs/2026-11-06-landing-page.md`.

## Priorities

1. **Correctness of claims.** The page must not promise behavior the product does not ship. Check every new or changed sentence against `content/claims.ts`: a promise needs a `Claim` with a source and `status: 'shipped'`; `planned` and `assumption` may live only in the FAQ and privacy sections. Numbers need a `Fact` with a source and `measuredOn`.
2. **Privacy and trust.** No analytics, no cookies, no third-party requests, no new external origin in the CSP. Copy follows decision D4 ("local first, your call"; never "nothing is ever uploaded"). User-typed demo text is rendered as text nodes only and never leaves the page.
3. **Layout stability.** Demos have fixed heights per breakpoint in CSS; content is pre-rendered and revealed with opacity or transform only. Anything that changes a box size between states is a blocker (CLS must stay 0).
4. **Public surfaces** (`BACKWARD_COMPATIBILITY.md`): URLs, canonical and hreflang, sitemap entries, release asset contract, build flag names.

## Repo-specific checks

- **No inline `style` attributes** anywhere; classes and CSS custom properties instead. Inline scripts must be covered by the generated CSP hashes.
- `"use client"` only inside `components/demos/`, `components/islands/`, `components/shell/` (theme and motion controls, menus), `components/hum/` and `components/band/`; templates and everything else are server components. Anything interactive below the first screen loads through `LazyIsland`. New client code must justify its JavaScript cost against the budget in the spec (first-load JS, island size).
- **i18n:** a key added to one locale without the other fails CI; no hard-coded user-visible strings in components; Polish strings are checked at 320 px.
- **Accessibility (WCAG 2.2 AA):** keyboard reach for every control, visible focus, contrast on every token pair, `prefers-reduced-motion` and `forced-colors` handled, Skip and Replay on anything that autoplays for more than five seconds, results announced through a live region. Page-wide shortcuts must be scoped to focus inside the demo that owns them.
- **SEO:** one H1, self-referencing canonical, reciprocal `hreflang` with `x-default` to `/en/`, JSON-LD parses against `schema-dts`, sitemap entries exist in `out/`. With `SITE_LIVE` unset the output must be `noindex` everywhere.
- **Build output:** `output: 'export'`, no middleware, no API routes, no runtime image optimizer, no `next/image` loader that needs a server.
- **Release data:** read at build time with a snapshot fallback; the build must warn and degrade (hide the SHA line) rather than print stale or invented values. `GITHUB_TOKEN` never reaches client code.
- **Replica fidelity:** demo UI mirrors the accepted v7 prototype (`docs/redesign/prototypes/v7/`, [ADR 0007](docs/decisions/0007-design-v7.md)) and the app's design; the old pages keep the v5.1 look until their step replaces them; the launcher ranking replica is visual only and must be described as such.
- **Quality gates (redesign step 0.11):** `pnpm size` checks gzip budgets for every published page in both locales. Separate mobile and desktop Lighthouse lanes use the median run and cover both homes, one English URL per other published template, and Polish Granola once published. Check threshold changes against the redesign spec’s Performance budgets table.
- **Dependencies:** a new dependency needs a reason in the PR body, an MIT/BSD/Apache-compatible license, and its effect on first-load JavaScript.

## Severity

- **Blocker:** a claim the product does not support; a privacy regression (cookie, tracker, third-party request); layout shift in a demo; a broken canonical or hreflang; `noindex` missing when `SITE_LIVE` is unset (or present when it is set); a leaked token; a CSP regression.
- **Major:** missing locale key; accessibility failure found by axe or keyboard test; Lighthouse category below the gate; budget exceeded; untested behavior in a demo state machine.
- **Minor:** naming, comments, small visual deviations from the prototype that do not change meaning.
- **Nit:** style preferences already covered by the formatter.

Findings use the severity labels above and cite the file, the rule and the fix. Evidence beats opinion: run the gate before reporting.
