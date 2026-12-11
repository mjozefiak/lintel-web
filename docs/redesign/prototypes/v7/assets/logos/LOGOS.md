# Logos used in the v7 models / integrations sections

All files are single-path, `viewBox="0 0 24 24"`, `fill="currentColor"`, no width/height, no style attributes, no scripts, no external refs. Source data is Simple Icons (CC0 for the data; the marks themselves remain trademarks of their owners). `brand-colors.json` holds official brand hex values for an optional hover color; they are logo-only and **not** Lintel tokens.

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
| apple-calendar | none | n/a | Apple supplies no downloadable SVG for app icons; Apple Trademark Guidelines forbid redrawn app icons | MISSING |
| apple-mail | none | n/a | As above | MISSING |
| llama-cpp | none | n/a | Upstream `ggml-org/llama.cpp` `media/` has only `matmul.svg/png` (not a logo); SI has no ggml/llama.cpp entry | MISSING |

## Gaps and cautions

1. **Apple Calendar, Apple Mail**: not obtainable officially as SVG. Nothing was drawn. Suggested fallback: text label, or the generic calendar/envelope glyph from Lintel's own icon set. Do not use SI's Apple logo for these, as it would misattribute.
2. **llama.cpp**: no official SVG exists in the repo or in Simple Icons. Use a text label.
3. **ChatGPT**: the file is the OpenAI mark, not the ChatGPT wordmark; label it "ChatGPT" in text.
4. **Slack, Outlook, Teams, OpenAI** were dropped from current Simple Icons; the SVGs come from v11.0.0 and may predate their current brand refreshes (notably Outlook and Teams, whose 2023+ marks are multi-color). Replace with the official kits if exact fidelity matters: Microsoft (Fluent/brand assets), Slack (slack.com/media-kit).
5. Monochrome (`currentColor`) renders are simplifications of multi-color marks (Google, Microsoft, Slack). Most brand guidelines prohibit recoloring; owners' rules should be reviewed before launch, or the trade-off recorded in an ADR.
6. Zoom, Microsoft Teams and Google Meet do not appear in v7 `index.html`/`src` today (the grep found Ollama, Claude, ChatGPT, OpenCode, Outlook, Apple Mail, Gmail, Google and Apple Calendar, Jira, Linear, Notion, Slack, and "llama.cpp"); they were fetched because they were requested.
7. Files carry `role="img"` with no title; for decorative use add `aria-hidden="true"` on the consumer side and keep the brand name in adjacent text.
