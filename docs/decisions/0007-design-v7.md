# ADR 0007: Design v7 supersedes v5.1 and the old landing spec

Status: accepted (owner decisions of 2026-12-12). **Not implemented yet:** the site on `main` still has the old design. Phases 0 to 3 of the [redesign spec](../specs/2026-12-12-site-redesign.md) deliver v7.

## Context

The live site describes an older product: one long page plus a legal page, dark unless the visitor picks light (`app/[locale]/layout.tsx:50`, `lib/theme.ts:14`). The owner accepted the v7 prototype (`docs/redesign/prototypes/v7/index.html`, gate G4).

## Decision

- **v7 is the accepted design.** It supersedes the v5.1 prototype (`docs/prototype/index-accepted-v5.1.html`) and the design, sitemap, page structure, copy and phasing of `docs/specs/2026-11-06-landing-page.md`. The old spec's claims and release rules still apply where the redesign spec does not change them.
- **The theme control stays:** system, light and dark, with the system theme as the default (step 1.1). This overrides the removal of the toggle in `docs/redesign/SHAPE-v6.md:492`, `:503` (A6), `:515` and `:547`.
- **Hum is the brand mascot** and is used widely (steps 1.6 and 1.8). The Lintel logo does not change. Where v7 differs from the Hum rules of SHAPE §7, v7 wins.
- **Lighthouse:** target 100 in every category, at least 95 accepted, layout shift 0.

## CI thresholds

Planned in step 0.11, for mobile and desktop, on the median run. Today's values are in `lighthouserc.mobile.cjs`.

| Assertion                          | Today            | From step 0.11                             |
| ---------------------------------- | ---------------- | ------------------------------------------ |
| Performance                        | error below 0.99 | error below 0.95, warning below 0.99       |
| Accessibility, Best Practices, SEO | error below 1.0  | error below 1.0                            |
| Cumulative layout shift            | error above 0    | error above 0                              |
| Total blocking time                | error above 150  | error above 150 ms                         |
| Largest contentful paint           | error above 1200 | error above 1800 ms, warning above 1500 ms |

- Performance: 0.95 is the owner's floor. The score varies on shared runners, so 0.99 as an error fails without a real cause.
- Accessibility, Best Practices, SEO: stricter than the floor on purpose. They do not vary between runs, so a drop is a real defect. The spec allows 0.95 without a new decision if a Lighthouse update adds an audit that cannot be met.
- LCP: v7 measures 1.26 to 1.32 s, above today's limit. The number is a default (spec open question Q5).

## Consequences

- `CODE_REVIEW.md` still points to the old spec and to `docs/prototype/`. Steps 0.11 and 1.1 update it.
- Where Hum appears on comparison, privacy and legal pages (Q6) and whether the site icon becomes Hum (Q12) are open. Defaults: only the back-to-top button, and the Lintel mark stays.
- A page shows one Hum at a time. Pages that have Hum in their content give it a fourth seat there, beside v7's hero, band and corner; it is the same Hum, not a second one. This is a default the owner can change (spec open question Q16, needed by step 1.6).
