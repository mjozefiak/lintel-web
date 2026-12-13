# Review of Phase 3h (v7 prototype), 2026-12-12

## Verdict: FAIL

All six owner decisions are met. The build fails on three acceptance checks (390 px layout, logo contrast, PL strings). Each is a small fix, and only part of B2 (the Make mark) is new in 3h.

Method: own Playwright probes in Chrome at 1440 × 900 and 390 × 844 (touch emulated), served by `tools/serve.mjs`. `NOTES.md` and the builder's check results were not used as evidence. `index.html` is byte-identical to a fresh build of `src/` (built in a scratch copy).

## Blockers

### B1. Hero "Skip" is clipped at 390 px and disappears after use (older than 3h)

- **Repro:** 390 × 844, scroll to the controls under the hero demo. Skip spans x 330–403, its box ends at 370, so only the icon and "S" show. Tap that visible part: Skip moves to x 380–453 and is **entirely invisible**, and the hint reads "Final state. Press Replay to watch again." Replay is then clipped by 2 px. The clipped Skip is also there with reduced motion.
- **Cause:** class collision. `.grp{…overflow:hidden}` for the "Compare Lintel" list (`src/style.css:614`) also hits `.stage-ctl .grp` (`:257`), which also explains the card background behind the buttons. `overflow:hidden` means a user cannot swipe to the button. A keyboard Tab to Skip does scroll it into view, which pushes Pause out instead.
- **Fix idea:** rename one of the classes, or reset `overflow`, background and border on `.stage-ctl .grp` and let it wrap. The controls' behaviour does not change.
- `NOTES.md` lists it as a known older issue. The collision dates from `f0f28b9` (3b).

### B2. Three card logos are below 3:1 on the dark theme

| Mark | Dark | Light | Since |
| --- | --- | --- | --- |
| Zoom | 2.37 | 4.66 | 3g |
| Make | 2.50 | 7.37 | **3h** |
| Linear | 2.65 | 4.16 | 3g |

- **Repro:** dark theme, `#integrations`, compare each mark's fill with its tile background.
- `LOGOS.md` quotes 3.52 (Zoom) and 3.94 (Linear), measured against the page background, not the lighter tile.
- WCAG 1.4.11 exempts logos, and each name is printed beside its mark. This fails the review's own 3:1 bar, so the owner can waive it instead of tinting.
- Marquee marks pass (6.73 dark, 5.27 light).
- Multi-colour marks (Google, Microsoft, Slack, Gemini, Mistral, Groq, Azure, AWS) were not given a single ratio.

### B3. Header strings stay English in PL (older than 3h)

- **Repro:** press PL. The header has `lang="pl"`, but these accessible names are still English: "Pause motion" / "Play motion", "Theme: system. Change theme", "Lintel, home", nav "Main". A screen reader reads English with a Polish voice.
- **Source:** `src/app.js:16` and `:31` hard-code the text; `src/nav.mjs` gives these attributes no `data-aria-pl`.
- The new pause button ("Wstrzymaj animację"), the footer credits, the menu and the integrations link target (`/pl/integracje/`) are correct. The page body is EN only, as scoped.

## Nits

1. With reduced motion, the hidden "Pause animation" button is still in the tab order. Pressing it sets `aria-pressed="true"` although nothing moves.
2. During a global pause, pressing "Pause animation" (then `aria-pressed="true"`) turns motion back on for the **whole page** and stores that. A button named for the strip changes a site-wide setting.
3. The FAQ says "Use the pause button at the top of the page or in the footer". At 390 px the header icon is hidden and the top control is inside the menu.
4. The footer attribution "llama.cpp logo: github.com/ggml-org/llama-brand" meets decision 4 as written, but names no licence (CC BY-NC 4.0) and does not say the mark is recoloured. The legal page still has to carry it.
5. OpenCode and Things have a count of 0 in the H matrix, so no competitor evidence. OpenCode is there by owner decision.
6. The "Also" row has no "Available" label, unlike the three groups above it.
7. The Zoom wordmark is very small in its tile (older).
8. Before launch: Make's own page says both 3,500+ and 3,000+ apps; n8n's shows 2,000+ and 3182. The printed Zapier 10,000+ is a safe floor (`/apps` says 10716+).
9. The "Also" row shows 12 names; H §5b lists 16 for that place. Airtable (4 competitors), Attio (2), Zoho CRM (2) and Apple Notes (1) are left out, while Things (0), Discord (1) and Teams chat (1) stay.
10. Two different Outlook marks: the marquee has the older Simple Icons 11.0.0 glyph, the card the current multi-colour mark (noted in `LOGOS.md`).

## Gate G3c open questions

| # | Question | State now |
| --- | --- | --- |
| 1 | llama.cpp licence and attribution | Footer done (decision 4). The legal page is still open, listed in SHAPE §6.1 as a launch item |
| 2 | Back-to-top covers cards on mobile | Closed (decision 5) |
| 3 | `viewport-fit=cover` not set | Still open, unchanged; harmless today |
| 4 | Multi-colour marks come from svgl, not owners' kits; Apple's logo rules | Still open, before launch |
| 5 | Safari, Firefox, real devices, VoiceOver | Still open |

None of these blocks 3h.

## Owner decisions

| # | Check | Result |
| --- | --- | --- |
| 1 | Marquee monochrome | PASS. One text colour in both themes, no fills of its own; hover goes to `--ink` |
| 1 | No visible Pause button | PASS |
| 1 | Pauses on hover, offscreen, focus, global toggle | PASS. Measured from `playState`, `currentTime` and x position |
| 1 | Reduced motion static | PASS. No animation on the strip, 0 running animations |
| 1 | Hidden button, WCAG 2.2.2 | PASS. Reached by Tab (22nd press at 1440, 15th at 390, from the top), visible with a 2 px ring and on top when focused, Enter and Space toggle, stays paused after blur |
| 1 | Hero Pause / Replay / Skip unchanged | PASS in behaviour (see B1 for layout) |
| 2 | LM Studio, three groups, providers | PASS. 17 options, one radio group, arrows reach all 17 |
| 3 | Native cards, Automations, counts, link | PASS. 12 cards, 5 automations, counts match `FACTS-app.md` (f) |
| 4 | llama.cpp logo and footer line | PASS (nit 4) |
| 5 | Back-to-top on mobile | Not a finding |
| 6 | SHAPE §6.1 lists every name | PASS. 49 listed, 49 shown, **none missing in either direction** |
| 6 | H coverage table | PASS. 60 matrix rows recounted, 0 count mismatches |

## Build choices

| Choice | Judgment |
| --- | --- |
| Zoom, Meet, Teams out of the marquee | Fine. They are call capture (H §5b), still shown as cards and listed in SHAPE |
| LM Studio and MLX as full cards | Fine. Uncluttered at both widths; MLX is a text tile because no logo exists |
| One Outlook card | Fine. H §5b lists a single "Outlook" card |
| "Available" once per group | Fine |
| Body EN only | As before; see B3 for the strings that do need PL |
| Touch pauses only through the global control | **Passes WCAG 2.2.2.** At 390 px the menu has a 36 × 36 "Pause motion" button and the footer has "Motion on / Paused"; the menu one was tested and stops the strip. Tapping the strip does nothing. See nit 3 |

## Measurements

- **Lighthouse 13.6 mobile, 3 runs:** Performance, Accessibility, Best Practices, SEO all 100 in every run. LCP 1.27–1.29 s, TBT 0, CLS 0.
- **CLS:** 0 on load, full scroll down and up, idle, marquee running, and a real tap on Skip. One 0.0014 entry appears when Skip is clicked from script (not counted as user input); the 3g build does the same.
- **Faded cards in full-section captures** are a capture artifact: at 1440 px, with the Automations row or the endpoint card centred, effective opacity is 1 in both themes.
- **Console and network:** 0 errors, 0 warnings, 0 requests outside the local server.
- **Text contrast:** models, integrations, privacy, FAQ and footer pass 4.5:1 in both themes (the only hit is the decorative `|` between EN and PL).
- **390 px:** no document overflow and no clipped text in models, integrations or footer. Hero controls: B1.
- **Logos:** every path in every SVG under `assets/logos/` matches Simple Icons (11.0.0, 14.0.0, 15.22.0, 16.40.0), svgl `main` or `ggml-org/llama-brand`. `grok.svg` is the two svgl paths joined, as documented. No invented or hand-drawn path. Fills, transforms and non-path shapes were not compared.

## Source spot-check (12 pages)

Read through an automated fetch tool, not by hand.

| Page | Result |
| --- | --- |
| manual.raycast.com/ai/bring-your-own-key | Supported |
| superwhisper.com/blog/byok | Supported (Azure, Bedrock are Enterprise only) |
| macwhisper.com | Supported, providers and integrations |
| docs.msty.ai/studio/v3/managing-models/external-servers | Supported |
| docs.jan.ai/desktop/local-engine/mlx | Supported (marked experimental) |
| raycast.com/core-features/ai/models | Mostly. Groq appears only as a hosting label, so its `Y` is weak |
| granola.ai/integrations | Supported |
| circleback.ai/integrations | Supported except Pipedrive, which H sources to the `/zapier` page (not fetched) |
| fireflies.ai/integrations/project-management/asana | Supported |
| zapier.com and /apps | "10,000+" and "10716+" |
| make.com/en | "3,500+" and "3,000+" |
| n8n.io/integrations | "2,000+" and "3182" |

## Not verified

- Safari, Firefox, real devices, VoiceOver.
- Pause when the browser tab is hidden.
- Brand-guideline compliance of the marks, and the `BRAND-USAGE.md` permission for llama.cpp.
- The other H source URLs, and any claim about what the app itself does.
- Text contrast in sections not listed above relies on the Lighthouse run.

## Re-review

2026-12-12, after the fix pass (NOTES.md §8).

### Verdict: PASS

B1, B2, B3 and nit 3 are fixed, and I found no regression. One new small point is listed below (nit 11).

Method: own Playwright probe in Chrome (touch emulated below 960 px), served from a scratch copy of `docs/redesign/`. The builder's `phase3h.mjs` results were not used. No source file was changed.

| Item | Result | Evidence |
| --- | --- | --- |
| B1 hero controls | PASS | At 320, 360, 390, 480, 639, 640, 768, 959, 960, 1024, 1200 and 1440 px, all three buttons are inside the control row and the viewport and hit-testable at both ends and the centre. Checked on load, after Skip, Replay, Pause and card approvals, after keyboard Tab, and with reduced motion. The row has no clipping, border or background, and there is no horizontal overflow |
| B1 side effect check | PASS | "Compare Lintel" and FAQ `.grp` boxes keep border, card background and `overflow:hidden`. Below 640 px the buttons keep their vertical position when the hint changes (1 px differences only) |
| B2 dark-tile marks | PASS | Dark: Zoom 3.95, Make 3.88, Linear 3.84 (measured on the computed tile `#37332F`; `LOGOS.md` uses `#373430`, hence 3.91 / 3.83 / 3.79 there). Light unchanged: 4.66 / 7.37 / 4.16. Same with system theme and with either theme forced against the OS, at rest and on hover. Marquee unchanged: 6.73 dark, 5.27 light |
| B3 PL header names | PASS | Switched with a real click or tap on EN/PL. Home link, both header navs, burger (open and closed), motion and theme buttons in every state, and footer names are Polish. Also on a fresh `?lang=pl` load with stored paused and light settings, and with reduced motion. Switching back restores the English names exactly |
| Nit 3 FAQ wording | PASS | At 390, 768 and 959 px the top pause button is only in the menu; at 960 and 1440 px it is in the header. The footer setting is at all of them |
| Marquee pause | PASS | Hover (1440) and leave; keyboard focus; Space and Enter with `aria-pressed`; stays paused after blur; footer setting; off screen (`playState` paused). Measured by x position |
| Hidden pause button | PASS | Clipped away, not clickable, in the tab order; visible 148 × 32 and on top when focused; page height unchanged |
| Reduced motion | PASS | Strip static, 0 marquee animations, 0 running animations |
| Hero behaviour | PASS | Pause freezes the story and reads "Play" (`aria-pressed=true`); Play resumes; Skip goes to the final state and stays; Replay restarts |
| CLS | PASS | 0 on load, full scroll down and up (1440, 390, 320 px), and marquee and hero use |
| Console and network | PASS | 0 errors, 0 warnings, 0 requests outside the local server, over all probe pages |
| Lighthouse 13.6 mobile, 3 runs | PASS | Performance, Accessibility, Best Practices, SEO 100 in every run (median 100). LCP 1.28 / 1.29 / 1.32 s, TBT 0, CLS 0 |
| Build identity | PASS | `node tools/build.mjs` in the scratch copy gives a byte-identical `index.html` and the same `tools/launch-checklist.md` |

### New nit

11. New with the B1 fix (its left alignment below 640 px). Pressing Pause changes the label to "Play", which is 11 px narrower. Below 640 px Replay and Skip move 11 px left, then back. It follows a user action, so it does not count as CLS, and nothing is clipped. A fixed `min-width` on the Pause button would stop it.

Nits 1, 2 and 4–10 were not re-checked; NOTES.md reports them unchanged.

### Not verified

- Safari, Firefox, real devices, VoiceOver.
- Pause when the browser tab is hidden.
- The wording of the new PL strings (NOTES.md says the owner has not reviewed them).
- The captures in `screens/g3h/` predate the fixes and were not regenerated.
- Logo provenance, brand guidelines and source URLs from the first review were not rechecked.
