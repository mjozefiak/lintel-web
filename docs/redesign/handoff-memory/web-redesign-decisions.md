---
name: web-redesign-decisions
description: Decisions for the lintel-web redesign + mascot project started 2026-12-11
metadata:
  type: project
---

Decided 2026-12-11 for the lintel-web redesign:

- v5.1 prototype and landing spec are superseded (new spec + ADR + prototype, AGENTS.md updated in same PR). Keep brand tokens only if they come from the macOS app.
- Mascot: design as a brand element for site and later the app; ship on site first. Agents propose 3–4 concepts, user picks.
- Lighthouse: anything ≥95 is acceptable, target is 100.
- Design must match the app's look, not the current site.
  **Why:** user wants the site to fit the app and to be recommended by AI agents.
  **How to apply:** user wants me to only orchestrate via herdr `hc` agents, with a user decision gate after research, synthesis and mascot phases.

Phase-1 gate decisions (2026-12-11):

- Hero: dictation + meetings + proactive post-meeting actions, with proactive actions as the lead.
- Official app release = when proactive actions ship; site stays noindex until then, so hero may be designed around them.
- Download may use the beta pre-release (lib/release.ts must accept pre-releases labelled beta; needs an ADR).
- Style: app tokens at marketing scale, system theme with dark as the fallback.
- Mascot: state persona (listening/thinking/done, like the app's ring) + guide in empty states/404; concepts: 2 from the ring, 1 lintel/threshold, 1 geometric creature; flat SVG.
- Comparisons: full vs/best cluster in MVP.
- Research output lives in lintel-web/docs/research/2026-12-redesign/ (SUMMARY-phase1.md).

G1 gate (2026-12-11): user must SEE visual prototypes before choosing a direction (text descriptions are not enough), so build all 3 (v6a/b/c) as HTML. Polish slugs (per-locale path map + ADR). Keep the theme toggle (system default plus manual override). Site may name Claude as an optional notes/actions model; other providers (OpenCode, ChatGPT) come next. Beta counts as shipped.

G2 feedback (2026-12-11): rejected mascot v1 (abstract glyphs Signal/Iris/Lintel/Tile). Wants a living, characterful mascot like the ChatGPT voice orb, Grok's bot or Angular's mascot. Rejected prototypes v6a/b/c: the site must feel ALIVE and moving, like wisprflow.ai. Add sections for supported models (Ollama, llama.cpp, Claude, ChatGPT, OpenCode) and for integrations (calendars, Jira, Slack...), each with honest Available/Coming badges.

- Owner override (2026-12-11): show ALL listed models (Ollama, llama.cpp, Claude, ChatGPT, OpenCode) and integrations (calendars, Jira, Slack...) as AVAILABLE, with no "Coming" badges. The site will not launch until they ship (launch = official release). The claims registry should mark them as shipped-at-launch, gated on the release, rather than planned.
- github.com is a key reference (2026-12-11) for overall design, the mascot (Mona/Octocat) and interactivity with the user.

G2b picks (2026-12-11): mascot v2 concept A "Hum" (docs/redesign/mascot-v2/a-hum), homepage prototype v7 (docs/redesign/prototypes/v7). Changes requested:

- Replace v7's GitHub-like contribution-grid band ("LISTEN · WRITE · PREPARE · APPROVE") with something sound-related, Wispr Flow-like but distinct. Offer several options.
- Show real company logos instead of text names for models and integrations; logos are downloaded and self-hosted.
- Owner (2026-12-11): Hum fits the Lintel logo very well and should be used widely as a brand element (site, later app, possibly icon/brand assets). Plan a Hum brand sheet (sizes, logo lockup, do/don't) in the spec phase.
- Band pick (2026-12-11): option 2 'Hum sings the spectrum'. The owner wants an animated sound path/waveform in it. The v7 nav menu must show the full agreed sitemap (SHAPE-v6 IA).
- G3b feedback (2026-12-12): drop the white line in the band and keep brand colors only. The band animation should start from Hum appearing. Hum jumps from the hero into the band, then to the bottom-right corner as a back-to-top button. Use the Apple logo for Apple Calendar/Mail. Recheck llama.cpp for a logo. Prefer colored brand logos, at least on hover.
- G3c answers (2026-12-12): "Jest zajebiście", v7 accepted with final polish:
  - Integration marquee monochrome, no visible pause button. It pauses on hover/focus, plus a visually hidden keyboard pause (WCAG 2.2.2).
  - Models: add LM Studio and cover all major providers competitors offer.
  - Integrations: native cards plus an automation card (Zapier, Make, n8n, webhooks, MCP) with a sourced app count.
  - Keep the llama.cpp logo, with attribution on credits/legal.
  - Hum back-to-top stays always visible on mobile (owner accepts the slight overlap).
  - Next is Phase 4 (spec, ADRs, Hum brand sheet, backlog).
- G4 gate (2026-12-12): v7 ACCEPTED and Phase 4 started. The owner chose to build ALL shown models/integrations NATIVELY in the app before launch, with no 'via Zapier/endpoint' shortcuts, and knows launch will be later. Logo risk accepted (mono strip, dark tints), with a trademark note on the legal page.
- State 2026-12-13: Phases 0-4 done on lintel-web branch feat/redesign-prep. Work paused at gate G4 to move to another computer. Start from docs/redesign/HANDOFF.md. Four questions are still UNANSWERED (scope, appcast PR, icon, Phase 5 start). **Superseded 2026-12-13: all four are answered below (G4 answers); work starts from `AGENTS.md` and the spec on `main`.**
- G4 answers (2026-12-13): (1) App scope: launch in stages, plus Zapier and an OpenAI-compatible endpoint from day one; this replaces the 2026-12-12 'build everything natively' decision, and which items go into which stage is NOT decided yet. (2) Appcast: review and merge PR #9 (feat/mobile-tbt-coop, step 0.3) first, then PR #8 (feat/appcast-feed, step 0.2) after it is updated with main, because #8 fails only on the mobile Total Blocking Time that #9 removes; the Cloudflare secrets and RELEASE_REPO have been set since 2026-11-21. (3) Site icon Q12: option B, Hum on a dark tile. (4) Phase 5: push and open a PR per stage (a group of steps), not per step; the stage grouping is NOT decided yet and step numbers stay.
