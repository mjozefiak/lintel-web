# ADR 0009: Accepted logo guideline risk, trademark note and llama.cpp credit

Status: accepted (owner decision of 2026-12-12). The footer credit (step 1.4) and the logos (step 1.5) are built. Step 2.6 (marquee) and step 3.8 (legal page, in a v7 build) of the [redesign spec](../specs/2026-12-12-site-redesign.md) deliver it. The note on the legal page says that the names show what Lintel works with **or is planned to work with**, because the catalogue shows names that no release has yet.

**Since 2026-12-23 the catalogue has 43 names, not 49:** DeepSeek, MLX, OpenCode, Perplexity, Azure OpenAI and AWS Bedrock left it (owner decision). The numbers below are from before that.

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

- None. L0 resolved the Claude light-theme tint question on 2026-12-20: the mark keeps its official brand hex and the light theme shows the mono mark in the text colour (see Implementation).

## Implementation

Step 1.5 uses one inline SVG sprite per page, with only the symbols that the page references. The `Logo` and `CatalogItem` server components reference these symbols. Apple Calendar and Apple Mail share a symbol. Catalogue entries without a mark show the localized name. `pnpm logos` generates the symbol catalogue and the palette in `styles/logos.css` from the v7 sources.

**Claude colour (L0 decision 2026-12-20).** The mark uses its official brand hex `#D97757` from `docs/redesign/prototypes/v7/assets/logos/color/claude.svg` (fill `#D97757`). `manifest.json` puts the file under `claude` with `source` Simple Icons 16.40.0 `claude` and `brandColor` `#D97757`, and lists v7's `#C25F40` only as the light `themeValues` tint. `styles/logos.css` declares the hex once, `--logo-claude: #d97757`, with that source in the comment. On the light page the hex is 2.82:1 (3.12:1 on the card), below 3:1, so the light theme shows the monochrome mark in the text colour `--text-primary` (`#191610`, 16.30:1 on the page) instead of a tint; dark keeps `#D97757` (5.93:1 on the page, 5.06:1 on the card). `tests/unit/logos.test.ts` pins the hex, the light-theme fallback and both contrast results.

Measured on both v7 static fixtures with all 49 catalogue names and badges, including 34 assigned marks and one standalone monochrome example. Gzip uses level 9 on the complete Next.js HTML, including the React payload.

| KiB gzip, unless noted                             |    EN |    PL |
| -------------------------------------------------- | ----: | ----: |
| Names and badges alone                             |  7.08 |  7.29 |
| HTML referencing a shared SVG file                 |  8.13 |  8.34 |
| HTML with the inline sprite                        | 45.27 | 45.71 |
| Increment from inline logos                        | 38.19 | 38.41 |
| Of the 80 KiB home budget, left for all other HTML | 41.81 | 41.59 |

A separate file would add 17.42 KiB gzip on a cold load with the fixture's symbols, or 27.33 KiB with all generated variants. Inline fits the 60 KiB logo allowance and leaves over 41 KiB for the rest of the home HTML without an extra request. The redesigned home still needs its own size check in step 2.7.

**The largest colour marks are files (step 2.8).** Home shows both catalogue demos, and with every mark inline its HTML was 83.0 KB (EN) and 85.2 KB (PL) of the 80 KB budget: each symbol is in the page twice, as markup and as React data. The four heaviest marks in use (`FILE_MARKS` in `scripts/logos.mjs`: Gemini, Google Calendar, Outlook, Teams) are now `<img loading="lazy">` files of this site, copied unchanged from the v7 sources. None of them changes with the theme; the generator refuses one that does. Their one-colour versions stay in the sprite.
