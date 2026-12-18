# ADR 0009: Accepted logo guideline risk, trademark note and llama.cpp credit

Status: accepted (owner decision of 2026-12-12). The footer credit is built (step 1.4). **Not implemented yet:** steps 1.5 (logos), 2.6 (marquee) and 3.8 (legal page) of the [redesign spec](../specs/2026-12-12-site-redesign.md) deliver it.

## Context

v7 shows other companies' logos to say what Lintel works with. Some uses deviate from their brand guidelines (`docs/redesign/prototypes/v7/assets/logos/LOGOS.md`): the integrations marquee shows them in one colour, and some marks are tinted for contrast. Several owners, for example Zoom, forbid any recolouring.

## Decision

- **The owner accepts the guideline risk** of the one-colour marquee strip and the dark-theme tints.
- **The legal page carries a trademark note** in both languages: the names and logos belong to their owners, they show what Lintel works with, and none of those companies endorses Lintel.
- **The legal page credits llama.cpp** in both languages: "llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)". The footer also carries it (step 1.4).
- Every page with logos links to the legal page.
- Logo colours live only in the logo styles (planned `styles/logos.css`), never in the design tokens. No shape is redrawn or distorted.

## Consequences

- A brand owner may object. Each logo can then be replaced by its name in text.
- The llama.cpp logo licence is non-commercial; the use relies on the extra permission in `BRAND-USAGE.md`, which covers referring to llama.cpp, not merchandise or implying endorsement (`LOGOS.md:35`).

## Open questions

- v7 also tints Claude on the **light** theme (`#C25F40`, `LOGOS.md:52`). Owner decision 7 names the dark-theme tints only. Default: keep v7 as accepted, and ask the owner to confirm before launch.
