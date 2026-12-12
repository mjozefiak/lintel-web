# Logos used in the v7 models / integrations sections

Root files `<slug>.svg` are the monochrome `currentColor` set. Brand-color and theme variants live in `color/`, described by `manifest.json`, styled by `logos.css`. Root files are single-path, `viewBox="0 0 24 24"`, `fill="currentColor"`, no width/height, no style attributes, no scripts, no external refs. Source data is Simple Icons (CC0 for the data; the marks themselves remain trademarks of their owners). `brand-colors.json` holds official brand hex values for an optional hover color; they are logo-only and **not** Lintel tokens.

Sources: "SI 16.40.0" = npm `simple-icons@16.40.0` (`icons/<name>.svg`). "SI 11.0.0" = npm `simple-icons@11.0.0`; Simple Icons removed these icons later (brand-owner takedown or policy), so the current package no longer ships them.

| slug | source | license | guideline note | status |
|---|---|---|---|---|
| ollama | SI 16.40.0 `ollama` | CC0 (SI data); mark is Ollama's trademark | Nominative use only; no official brand kit checked | OK |
| claude | SI 16.40.0 `claude` | CC0; Anthropic trademark | Anthropic brand/trademark rules apply; use as a plain reference, do not imply endorsement | OK |
| chatgpt | SI 11.0.0 `openai` | CC0; OpenAI trademark | This is the OpenAI blossom, the mark ChatGPT uses; SI has no separate ChatGPT icon. OpenAI brand guidelines forbid implying endorsement and altering the mark | OK, see gaps |
| opencode | SI 16.40.0 `opencode` | CC0; OpenCode trademark | Very simple mark; verify against opencode.ai brand if they publish one | OK |
| google-calendar | SI 16.40.0 `googlecalendar` | CC0; Google trademark | Google Brand Resource Center: do not alter or recolor, no endorsement implied; monochrome variant is a simplification, a reviewer should confirm acceptable | OK |
| gmail | SI 16.40.0 `gmail` | CC0; Google trademark | As above | OK |
| google-meet | SI 16.40.0 `googlemeet` | CC0; Google trademark | As above | OK |
| microsoft-outlook | SI 11.0.0 `microsoftoutlook` | CC0; Microsoft trademark | Microsoft trademark guidelines: no modification, no implied endorsement; use the full-color official asset if the final design shows brand colors | OK, see gaps |
| microsoft-teams | SI 11.0.0 `microsoftteams` | CC0; Microsoft trademark | As above | OK, see gaps |
| jira | SI 16.40.0 `jira` | CC0; Atlassian trademark | Atlassian trademark guidelines: no modification, no implied endorsement | OK |
| slack | SI 11.0.0 `slack` | CC0; Salesforce/Slack trademark | Slack brand guidelines restrict recoloring/altering the hash mark; mono variant is a deviation, confirm before shipping | OK, see gaps |
| linear | SI 16.40.0 `linear` | CC0; Linear trademark | Nominative use | OK |
| notion | SI 16.40.0 `notion` | CC0; Notion trademark | Nominative use | OK |
| zoom | SI 16.40.0 `zoom` | CC0; Zoom trademark | Zoom brand guidelines: no modification, no implied endorsement | OK |
| apple (= apple-calendar, apple-mail) | SI 16.40.0 `apple` | CC0; Apple trademark | Owner decision: both Apple apps use the Apple logo. Black/white brand, theme-aware. Apple's guidelines restrict the logo to referring to Apple products; keep the app name in text | OK |
| llama-cpp | `ggml-org/llama-brand` `logo/svg/icon/icon-{light,dark}.svg` | CC BY-NC 4.0 + BRAND-USAGE.md grant | Official, found (see below). Black/white, theme-aware | OK |

## Apple Calendar and Apple Mail

Both slugs map to `apple.svg` (Simple Icons `apple`, CC0). Consumers reference `apple` (inline: `<symbol id="lg-apple">`); `apple-calendar` and `apple-mail` are aliases listed in `manifest.json` under `apple.aliases`. The distinguishing app name stays in adjacent text.

## llama.cpp: official logo found

Earlier "MISSING" was wrong. Checked: `ggml-org` GitHub org metadata (the avatar is a raster, not used), `ggml-org/llama.cpp` `media/` (only `matmul.svg/png`, not a logo), llama.cpp README (its header image points to the brand repo) (its header image). `ggml.ai` and the Hugging Face org page were not inspected once the official repo was found. The README header leads to **`github.com/ggml-org/llama-brand`**, "Official brand assets for Llama.app and llama.cpp" (logo, lockups, covers as SVG/WebP/PNG, plus Llama Sans fonts).

- Used: `logo/svg/icon/icon-light.svg` (fill `#111111`) and `icon-dark.svg` (fill `#FAFAFA`). The two have identical paths; saved once as `llama-cpp.svg` (`currentColor`, `viewBox 0 0 600 600`, 305 bytes), plus `color/llama-cpp-light.svg` and `color/llama-cpp-dark.svg`.
- License: assets are **CC BY-NC 4.0**. `BRAND-USAGE.md` additionally grants everyone permission to reproduce and redistribute the marks, including commercially, to identify or refer to Llama.app and llama.cpp, and explicitly covers rescaling, monochrome or single-color rendering, format conversion and path flattening. It does not cover redrawing or altering the shape, combining with other marks, merchandise, or implying sponsorship or endorsement. Attribution is satisfied by naming the repository as the source. The upstream llama.cpp code license (MIT) does not apply to the logo.
- **Attribution (required):** credit "llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)" in the site's credits or legal page. Not yet added to any page; the orchestrator should add it before launch.
- Our use is nominative (a compatibility list), recolored only between the two official fills, shape untouched. No endorsement should be implied by surrounding copy.

## Brand colors, theme variants and compliance

**Compliance position.** Showing a mark in its original colors is the compliant default. The monochrome `currentColor` rendering used until now was a deviation for the multi-color marks (Google, Microsoft, Slack) and for the single-color brands (Claude, Linear, Jira, Zoom). Variants now:

- **Multi-color** (`color/<slug>.svg`): gmail, google-calendar, google-meet, microsoft-outlook, microsoft-teams, slack. Source: the svgl collection (github.com/pheralb/svgl, `static/library`), which carries the current official marks; they are not Simple Icons paths (SI is single-path only). They were cleaned only mechanically: fixed width/height removed, `style=` attributes converted to presentation attributes, `role="img"` added. Shapes and colors untouched. Fidelity is "faithful to the current public marks"; replace with the owners' own kits (Google Brand Resource Center, Microsoft brand assets, Slack media kit) before launch if exact provenance is needed. Some use `<mask>`/`<filter>` (calendar, meet), so use them as `<img>` or inline once per page (internal ids are namespaced `gcal-`, `gmeet-`, `gmail-`, but Outlook/Teams use short ids `a`, `b`...: use those as `<img>`, not inline).
- **Single-color brand** (`color/<slug>.svg` fixed hex; root file + `.logo-<slug>` for adaptive): claude `#D97757`, linear `#5E6AD2`, jira `#0052CC`, zoom `#0B5CFF`. Two need a tint for contrast and so deviate slightly, only where the brand hex fails 3:1: Claude on light uses `#C25F40` (2.82 -> 3.79), Jira on dark uses `#4D8DFF` (2.71 -> 5.79). The fixed `color/` files keep the exact brand hex.
- **Black/white brands** (chatgpt, notion, apple, ollama, opencode, llama-cpp): their brand colors are black and white, so the theme-aware variant is the original. Light `#111111`, dark `#FAFAFA` (the official llama.cpp pair). Inline: `.logo-themed`. As `<img>`/CSS: `.logo-mask.logo-mask--<slug>`. Fixed files `color/<slug>-light.svg` / `-dark.svg` for `<picture>` with `prefers-color-scheme`. Note: `brand-colors.json` still lists `#412991` for chatgpt (legacy purple); the current OpenAI mark is black/white, so do not use it for hover. `apple` and `llama-cpp` are not in `brand-colors.json` (black/white).

**Contrast** (WCAG ratio vs dark `#161310` / light `#F6F3ED`, computed; logos are exempt from WCAG 1.4.11, but we hold the 3:1 bar where the mark is a single color):

| slug | on dark | on light | note |
|---|---|---|---|
| chatgpt, notion, apple, ollama, opencode, llama-cpp | 17.73 | 17.05 | themed `#FAFAFA` / `#111111` |
| claude | 5.93 | 2.82 -> 3.79 with `#C25F40` | tint on light |
| linear | 3.94 | 4.24 | OK |
| jira | 2.71 -> 5.79 with `#4D8DFF` | 6.16 | tint on dark |
| zoom | 3.52 | 4.75 | OK |
| slack | 3.97 (darkest fill) | 1.73 (cyan/yellow); 4.21 best | pale parts on light: use `.logo-chip` |
| gmail | 5.25 | 1.23 (pale yellow); 3.18 best | `.logo-chip` on light |
| google-calendar | 5.27 | 1.23 (light blue); 3.17 best | `.logo-chip` on light |
| google-meet | 8.83 | 1.12 (yellow); 1.89 best | `.logo-chip` on light |
| microsoft-outlook | 1.25 (navy shades); 12.11 best | 1.38 (pale cyan); 13.38 best | gradient mark: the body is mid-blue, small parts fail; chip on light, accept on dark |
| microsoft-teams | 1.38 (deep indigo); 11.7 best | 1.43 (pale violet); 12.1 best | as Outlook |

Multi-color rows are min/max over every solid fill and gradient stop (white excluded), so they overstate failure for gradients; the mark as a whole is legible on dark. On the light theme wrap the multi-color marks in `.logo-chip` (white `#FFFFFF`, only under light; logo-only, not a Lintel token). Per-brand rules to respect: no recoloring beyond the official variants (Google, Microsoft, Slack, Atlassian, Zoom), no distortion, clear space, no implied endorsement. Per-slug detail is in `manifest.json`.

**Hover.** `logos.css` `.logo-hover`: `translateY(-1px)`, opacity and a `drop-shadow` glow; transform/opacity/filter only, applied on `:hover` (hover-capable devices) and `:focus-visible`, disabled under `prefers-reduced-motion`. No layout properties change, so CLS stays 0.

**Files added.** `apple.svg`, `llama-cpp.svg`, `color/*.svg` (22 files), `logos.css`, `manifest.json`. Source files in `src/`, `index.html` and `tools/build.mjs` were not touched, so the sprite and `brand-colors.json` hover logic still use the monochrome set until wired up.

## Gaps and cautions

1. **Apple Calendar, Apple Mail**: resolved, use the Apple logo (owner decision), see above.
2. **llama.cpp**: resolved, official icon found in `ggml-org/llama-brand`; attribution still to be added to a credits page.
3. **ChatGPT**: the file is the OpenAI mark, not the ChatGPT wordmark; label it "ChatGPT" in text.
4. **Slack, Outlook, Teams, OpenAI** were dropped from current Simple Icons; the SVGs come from v11.0.0 and may predate their current brand refreshes (notably Outlook and Teams, whose 2023+ marks are multi-color). Replace with the official kits if exact fidelity matters: Microsoft (Fluent/brand assets), Slack (slack.com/media-kit).
5. Monochrome (`currentColor`) renders are simplifications of multi-color marks (Google, Microsoft, Slack). Most brand guidelines prohibit recoloring; owners' rules should be reviewed before launch, or the trade-off recorded in an ADR.
6. Zoom, Microsoft Teams and Google Meet do not appear in v7 `index.html`/`src` today (the grep found Ollama, Claude, ChatGPT, OpenCode, Outlook, Apple Mail, Gmail, Google and Apple Calendar, Jira, Linear, Notion, Slack, and "llama.cpp"); they were fetched because they were requested.
7. Files carry `role="img"` with no title; for decorative use add `aria-hidden="true"` on the consumer side and keep the brand name in adjacent text.
