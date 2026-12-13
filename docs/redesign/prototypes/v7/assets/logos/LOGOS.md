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
- **Attribution (required):** credit "llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)" in the site's credits or legal page. Since Phase 3h the v7 footer carries the short form; the legal page still needs it before launch.
- Our use is nominative (a compatibility list), recolored only between the two official fills, shape untouched. No endorsement should be implied by surrounding copy.

## Brand colors, theme variants and compliance

**Compliance position.** Showing a mark in its original colors is the compliant default. The monochrome `currentColor` rendering used until now was a deviation for the multi-color marks (Google, Microsoft, Slack) and for the single-color brands (Claude, Linear, Jira, Zoom). Variants now:

- **Multi-color** (`color/<slug>.svg`): gmail, google-calendar, google-meet, microsoft-outlook, microsoft-teams, slack. Source: the svgl collection (github.com/pheralb/svgl, `static/library`), which carries the current official marks; they are not Simple Icons paths (SI is single-path only). They were cleaned only mechanically: fixed width/height removed, `style=` attributes converted to presentation attributes, `role="img"` added. Shapes and colors untouched. Fidelity is "faithful to the current public marks"; replace with the owners' own kits (Google Brand Resource Center, Microsoft brand assets, Slack media kit) before launch if exact provenance is needed. Some use `<mask>`/`<filter>` (calendar, meet), so use them as `<img>` or inline once per page (internal ids are namespaced `gcal-`, `gmeet-`, `gmail-`, but Outlook/Teams use short ids `a`, `b`...: use those as `<img>`, not inline).
- **Single-color brand** (`color/<slug>.svg` fixed hex; root file + `.logo-<slug>` for adaptive): claude `#D97757`, linear `#5E6AD2`, jira `#0052CC`, zoom `#0B5CFF`. Four need a tint for contrast and so deviate slightly, only on the theme where the brand hex fails 3:1: Claude on light uses `#C25F40` (2.82 -> 3.79 on the page), Jira on dark uses `#4D8DFF` (2.71 -> 5.79 on the page), and Zoom and Linear on dark use `#548DFF` and `#7E88DB` (they pass on the page but not on the lighter card tile, see "Dark card tile" below). The fixed `color/` files keep the exact brand hex.
- **Black/white brands** (chatgpt, notion, apple, ollama, opencode, llama-cpp): their brand colors are black and white, so the theme-aware variant is the original. Light `#111111`, dark `#FAFAFA` (the official llama.cpp pair). Inline: `.logo-themed`. As `<img>`/CSS: `.logo-mask.logo-mask--<slug>`. Fixed files `color/<slug>-light.svg` / `-dark.svg` for `<picture>` with `prefers-color-scheme`. Note: `brand-colors.json` still lists `#412991` for chatgpt (legacy purple); the current OpenAI mark is black/white, so do not use it for hover. `apple` and `llama-cpp` are not in `brand-colors.json` (black/white).

**Contrast** (WCAG ratio vs the **page background**, dark `#161310` / light `#F6F3ED`, computed; logos are exempt from WCAG 1.4.11, but we hold the 3:1 bar where the mark is a single color):

| slug | on dark | on light | note |
|---|---|---|---|
| chatgpt, notion, apple, ollama, opencode, llama-cpp | 17.73 | 17.05 | themed `#FAFAFA` / `#111111` |
| claude | 5.93 | 2.82 -> 3.79 with `#C25F40` | tint on light |
| linear | 3.94 -> 5.67 with `#7E88DB` | 4.24 | tint on dark, for the card tile |
| jira | 2.71 -> 5.79 with `#4D8DFF` | 6.16 | tint on dark |
| zoom | 3.52 -> 5.84 with `#548DFF` | 4.75 | tint on dark, for the card tile |
| slack | 3.97 (darkest fill) | 1.73 (cyan/yellow); 4.21 best | pale parts on light: use `.logo-chip` |
| gmail | 5.25 | 1.23 (pale yellow); 3.18 best | `.logo-chip` on light |
| google-calendar | 5.27 | 1.23 (light blue); 3.17 best | `.logo-chip` on light |
| google-meet | 8.83 | 1.12 (yellow); 1.89 best | `.logo-chip` on light |
| microsoft-outlook | 1.25 (navy shades); 12.11 best | 1.38 (pale cyan); 13.38 best | gradient mark: the body is mid-blue, small parts fail; chip on light, accept on dark |
| microsoft-teams | 1.38 (deep indigo); 11.7 best | 1.43 (pale violet); 12.1 best | as Outlook |

**Dark card tile** (Phase 3h fix, REVIEW-3h B2). In the cards a mark sits on a tile, not on the page: `--fill` (white 8%) over `--card` `#26221E` gives `#373430`, which is lighter, so ratios are lower than in the table above. These three brand colors fail 3:1 there and get a dark-theme tint (the brand hex mixed with white, about as strong as the Jira tint). Light theme values are unchanged.

| slug | brand hex on the dark tile | before | tint now | tint on the dark tile |
|---|---|---|---|---|
| zoom | `#0B5CFF` 2.35 | 2.35 (brand hex) | `#548DFF` | **3.91** |
| make | `#6D00CC` 1.49 | 2.48 (`#9647DA`) | `#B075E3` | **3.83** |
| linear | `#5E6AD2` 2.63 | 2.63 (brand hex) | `#7E88DB` | **3.79** |

For comparison, on the same tile: Jira `#4D8DFF` 3.87, Claude `#D97757` 3.97. The tints live in `logos.css` and `manifest.json` (`themeValues.dark`); `brand-colors.json` and the fixed `color/` files keep the brand hex. Like the Jira tint, they are a recolor, so the owners' "no modification" rules (Zoom) apply to the pre-launch logo review.

Multi-color rows are min/max over every solid fill and gradient stop (white excluded), so they overstate failure for gradients; the mark as a whole is legible on dark. On the light theme wrap the multi-color marks in `.logo-chip` (white `#FFFFFF`, only under light; logo-only, not a Lintel token). Per-brand rules to respect: no recoloring beyond the official variants (Google, Microsoft, Slack, Atlassian, Zoom), no distortion, clear space, no implied endorsement. Per-slug detail is in `manifest.json`.

**Hover.** `logos.css` `.logo-hover`: `translateY(-1px)`, opacity and a `drop-shadow` glow; transform/opacity/filter only, applied on `:hover` (hover-capable devices) and `:focus-visible`, disabled under `prefers-reduced-motion`. No layout properties change, so CLS stays 0.

**Files added.** `apple.svg`, `llama-cpp.svg`, `color/*.svg` (22 files), `logos.css`, `manifest.json`. Source files in `src/`, `index.html` and `tools/build.mjs` were not touched, so the sprite and `brand-colors.json` hover logic still use the monochrome set until wired up.

## Gaps and cautions

1. **Apple Calendar, Apple Mail**: resolved, use the Apple logo (owner decision), see above.
2. **llama.cpp**: resolved, official icon found in `ggml-org/llama-brand`; attribution is in the v7 footer (Phase 3h), still to be added to the legal page.
3. **ChatGPT**: the file is the OpenAI mark, not the ChatGPT wordmark; label it "ChatGPT" in text.
4. **Slack, Outlook, Teams, OpenAI** were dropped from current Simple Icons; the SVGs come from v11.0.0 and may predate their current brand refreshes (notably Outlook and Teams, whose 2023+ marks are multi-color). Replace with the official kits if exact fidelity matters: Microsoft (Fluent/brand assets), Slack (slack.com/media-kit).
5. Monochrome (`currentColor`) renders are simplifications of multi-color marks (Google, Microsoft, Slack). Most brand guidelines prohibit recoloring; owners' rules should be reviewed before launch, or the trade-off recorded in an ADR.
6. Zoom, Microsoft Teams and Google Meet do not appear in v7 `index.html`/`src` today (the grep found Ollama, Claude, ChatGPT, OpenCode, Outlook, Apple Mail, Gmail, Google and Apple Calendar, Jira, Linear, Notion, Slack, and "llama.cpp"); they were fetched because they were requested.
7. Files carry `role="img"` with no title; for decorative use add `aria-hidden="true"` on the consumer side and keep the brand name in adjacent text.

## Phase 3h additions (2026-12-12)

Monochrome marquee: every mark with a root file renders in `currentColor` (`.logo-mono` on the list, or `.logo-themed`). The six multi-color brands (gmail, google-calendar, google-meet, microsoft-outlook, microsoft-teams, slack) already had root mono files (Simple Icons, unchanged); `manifest.json` now lists them. Outlook and Teams mono are the SI 11.0.0 marks, which **predate the current designs** shown in `color/`, so mono and color differ.

**Compliance: the monochrome marquee deviates from brand rules** for Google, Microsoft, Slack, Asana, Discord, GitHub, Obsidian, AWS and others (see table and `monochrome` in `manifest.json`). This supersedes the "compliance position" above for the marquee. It needs an owner decision (accept the risk, ask permission, or use text for those brands) before `SITE_LIVE`.

**Attribution:** llama.cpp (see above); Google Drive asks for attribution to Google in the title or description; OpenAI asks to acknowledge the mark is OpenAI's. A trademark line in the site footer or legal page would cover these.

**Sources:** Simple Icons npm tarballs (CC0 data) and svgl (github.com/pheralb/svgl `static/library`, `main`, repo MIT, marks not licensed). Official brand kits were **not** downloaded for the marks these two libraries carry; the upstream URL is the one Simple Icons records. Official pages for Groq, monday.com and Pipedrive returned 404 and no MLX logo asset was found. Guideline quotes come from an automated page reader and were not re-checked by hand.

**Aliases / no logo:** apple-reminders = `apple` (like apple-calendar, apple-mail); teams-chat = `microsoft-teams`; openai-compatible and webhook use a generic UI icon. Airtable, Attio, Zoho CRM and Apple Notes were not requested: text only.

**Text-only in the marquee:** mlx, monday, pipedrive, groq.

| slug | source | license | guideline note | status |
|---|---|---|---|---|
| lm-studio | Simple Icons 16.40.0 `lmstudio` (upstream: https://files.lmstudio.ai/lmstudio_icon2.svg) | CC0 (Simple Icons data); mark is the owner's trademark | No guideline checked; nominative use only. | OK |
| mlx | none found in Simple Icons (16.40.0 and older releases checked) or svgl | n/a | Official kit: no usable SVG found. | **text-only tile** |
| gemini | Simple Icons 16.40.0 `googlegemini`; color: svgl `gemini.svg` (upstream: https://gemini.google.com) | CC0 (Simple Icons data); mark is the owner's trademark | Google rules as for Drive (Gemini page itself not checked) Color file is svgl (uses mask and filter): use as <img>. | OK |
| mistral | Simple Icons 16.40.0 `mistralai`; color: svgl `mistral-ai_logo.svg` (upstream: https://chat.mistral.ai) | CC0 (Simple Icons data); mark is the owner's trademark | No guideline checked; nominative use only. | OK |
| grok | svgl `grok-light.svg` (two same-colour paths joined into one); color: svgl `grok-light.svg` / `grok-dark.svg` | svgl repo MIT; mark is the owner's trademark | x.ai guideline not checked Naming decision: Grok mark, not the xAI mark. Root file joins the two same-color svgl paths. | OK |
| deepseek | Simple Icons 16.40.0 `deepseek` (upstream: https://www.deepseek.com) | CC0 (Simple Icons data); mark is the owner's trademark | No guideline checked; nominative use only. | OK |
| groq | svgl `groq.svg` | svgl repo MIT; mark is the owner's trademark | groq.com/brand and /press: 404 Color only. svgl art is a glyph on a square; making a mono version would mean removing the background, so no mono. | **text-only tile** (color only) |
| openrouter | Simple Icons 16.40.0 `openrouter` (upstream: https://openrouter.ai) | CC0 (Simple Icons data); mark is the owner's trademark | Treated as black/white (SI lists #94A3B8). | OK |
| perplexity | Simple Icons 16.40.0 `perplexity` (upstream: https://www.perplexity.ai) | CC0 (Simple Icons data); mark is the owner's trademark | No guideline checked; nominative use only. | OK |
| azure-openai | Simple Icons 11.0.0 `microsoftazure`; color: svgl `azure.svg` (upstream: https://github.com/microsoft/vscode-azureresourcegroups/blob/0a06362e82170fd7f8dc2496286825b1a69cc42b/resources/azure.svg) | CC0 (Simple Icons data); mark is the owner's trademark | Microsoft trademark page: do not alter; logos and product icons need an express license Naming decision: Microsoft Azure mark (the service is Azure), not the OpenAI blossom. SI 11.0.0 (removed later); color is svgl `azure.svg`. | OK |
| aws-bedrock | Simple Icons 14.0.0 `amazonwebservices`; color: svgl `aws_light.svg` / `aws_dark.svg` (upstream: https://commons.wikimedia.org/wiki/File:Amazon_Web_Services_Logo.svg) | CC0 (Simple Icons data); mark is the owner's trademark | aws.amazon.com/trademark-guidelines: no change of color or proportion; written permission outside the licensed scope Naming decision: AWS logo (SI 14.0.0, removed later; color svgl), not the Bedrock architecture icon. Label it "AWS Bedrock" in text. | OK |
| asana | Simple Icons 16.40.0 `asana` (upstream: https://asana.com/brand) | CC0 (Simple Icons data); mark is the owner's trademark | asana.com/brand: "Don't recolor the logo", "Don't use the symbol by itself" | OK |
| hubspot | Simple Icons 16.40.0 `hubspot` (upstream: https://www.hubspot.com/style-guide) | CC0 (Simple Icons data); mark is the owner's trademark | hubspot.com/style-guide says its resources are for internal HubSpot use | OK |
| salesforce | Simple Icons 15.22.0 `salesforce` (upstream: https://brand.salesforce.com/content/logo-guidelines) | CC0 (Simple Icons data); mark is the owner's trademark | brand.salesforce.com guideline page returned 404; Simple Icons removed the icon after 15.22.0 | OK |
| zapier | Simple Icons 16.40.0 `zapier` (upstream: https://www.figma.com/file/NQFxTCE5pGR3dHZt0DkOyy/Zapier-Brand-Guidelines-%5BExternal%5D?type=design&node-id=101-9701&mode=design) | CC0 (Simple Icons data); mark is the owner's trademark | brand.zapier.com: no rule in the text returned | OK |
| make | Simple Icons 16.40.0 `make` (upstream: https://www.make.com/en/press) | CC0 (Simple Icons data); mark is the owner's trademark | make.com press page states no rule; brand PDF mostly unreadable | OK |
| n8n | Simple Icons 16.40.0 `n8n` (upstream: https://guidelines.n8n.design/logo) | CC0 (Simple Icons data); mark is the owner's trademark | guidelines.n8n.design/logo states no recolor rule SI 16.40.0 shows a newer mark (source guidelines.n8n.design); svgl still has the node-graph mark with #EA4B71. Owner/reviewer should confirm which is current. | OK |
| mcp | Simple Icons 16.40.0 `modelcontextprotocol` (upstream: https://github.com/modelcontextprotocol/docs/blob/573dc60c2e7aab2605b29d0bf27194aa7b02e4fb/logo/light.svg) | CC0 (Simple Icons data); mark is the owner's trademark | No guideline checked; nominative use only. | OK |
| clickup | Simple Icons 16.40.0 `clickup`; color: svgl `clickup.svg` (upstream: https://clickup.com/brand) | CC0 (Simple Icons data); mark is the owner's trademark | clickup.com/brand: "Don't change the color", but black or white allowed "when necessary" | OK |
| google-drive | Simple Icons 16.40.0 `googledrive`; color: svgl `drive.svg` (upstream: https://developers.google.com/drive/web/branding) | CC0 (Simple Icons data); mark is the owner's trademark | developers.google.com/drive/web/branding: resize only, no other changes; attribution to Google in title or description; no pre-approval needed | OK |
| google-docs | Simple Icons 16.40.0 `googledocs` (upstream: https://www.google.com/docs/about) | CC0 (Simple Icons data); mark is the owner's trademark | Google rules as for Drive (Docs page itself not checked) | OK |
| trello | Simple Icons 16.40.0 `trello` (upstream: https://atlassian.design/resources/logo-library) | CC0 (Simple Icons data); mark is the owner's trademark | Atlassian logo page (truncated): do not deconstruct official assets; recolor rule not seen | OK |
| monday | none found in Simple Icons (16.40.0 and older releases checked) or svgl | n/a | Official kit: no usable SVG found. | **text-only tile** |
| todoist | Simple Icons 16.40.0 `todoist` (upstream: https://doist.com/press) | CC0 (Simple Icons data); mark is the owner's trademark | doist.com/press: no rule stated | OK |
| obsidian | Simple Icons 16.40.0 `obsidian`; color: svgl `obsidian.svg` (upstream: https://obsidian.md) | CC0 (Simple Icons data); mark is the owner's trademark | obsidian.md/brand: no recoloring; contact them for commercial use | OK |
| discord | Simple Icons 16.40.0 `discord` (upstream: https://discord.com/branding) | CC0 (Simple Icons data); mark is the owner's trademark | discord.com/branding: no recoloring; permission needed beyond the page's allowances | OK |
| things | Simple Icons 16.40.0 `things` (upstream: https://culturedcode.com/things/) | CC0 (Simple Icons data); mark is the owner's trademark | culturedcode.com/terms: grants no right to use trademarks or logos | OK |
| pipedrive | none found in Simple Icons (16.40.0 and older releases checked) or svgl | n/a | Official kit: no usable SVG found. | **text-only tile** |
| github | Simple Icons 16.40.0 `github` (upstream: https://github.com/logos) | CC0 (Simple Icons data); mark is the owner's trademark | brand.github.com: no color changes to permitted logos; prior written permission for use | OK |

**Removals and pinning.**

- azure-openai: Removed from Simple Icons (PR #10019): Microsoft trademark terms prohibit use of the icons without explicit permission.
- aws-bedrock: Removed from Simple Icons (PR #13056): no permission from Amazon/AWS to include the icons.
- salesforce: Removed from Simple Icons (PR #13503): Salesforce trademark guidelines prevent inclusion (strict legal team).
- chatgpt (existing, SI 11.0.0 `openai`): OpenAI was also removed in 16.0.0 (PR #13944; reason not read).
- The "Microsoft Outlook/Teams/Azure" SI 11.0.0 paths are covered by the same Microsoft removal; Slack was not checked.
- svgl files were fetched from `https://raw.githubusercontent.com/pheralb/svgl/main/static/library/<name>.svg`; `main` was at commit `69f2cee92685f6e933ac7b1d9c9ba81c56568ca2` when checked (same session).
- `grok.svg` and `color/grok-*.svg` use svgl's `viewBox 0 0 1024 1024`, not 24x24.
