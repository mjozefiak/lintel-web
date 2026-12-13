# Prototype v6c: stacked product proof (EN homepage)

Date: 2026-12-11. File: `index.html`, a single self-contained file with inline CSS and JS, no external requests and system fonts only. Screens are in `screens/`. Source composition: `COMPOSITIONS.md` v6c. Tokens: `tokens.dtcg.json`. Copy: `BRIEF.md`, `SHAPE-v6.md` §3.1 and `FACTS-app.md`. Status: **ready for review**. It is not accepted, and it is not ready for implementation.

## Measurements

### Lighthouse 13.6, mobile preset

Setup: served over `http://127.0.0.1` with gzip by a local Node server, system Chrome headless, 5 sequential runs. Other agents were running Lighthouse on the same machine at the same time, so TBT is noisy.

| Run        | Perf    | A11y    | BP      | SEO     | LCP          | CLS   | TBT       | FCP      |
| ---------- | ------- | ------- | ------- | ------- | ------------ | ----- | --------- | -------- |
| 1          | 100     | 100     | 100     | 100     | 981 ms       | 0     | 49 ms     | 908 ms   |
| 2          | 99      | 100     | 100     | 100     | 1050 ms      | 0     | 140 ms    | 1050 ms  |
| 3          | 100     | 100     | 100     | 100     | 1086 ms      | 0     | 49 ms     | 1086 ms  |
| 4          | 100     | 100     | 100     | 100     | 1051 ms      | 0     | 0 ms      | 1051 ms  |
| 5          | 100     | 100     | 100     | 100     | 1026 ms      | 0     | 87 ms     | 932 ms   |
| **Median** | **100** | **100** | **100** | **100** | **1,050 ms** | **0** | **49 ms** | 1,050 ms |

The only scored audit below 1 is `max-potential-fid`, at 150 ms in run 1. It does not count toward the Performance score.

The last fixes (mobile menu, motion caps, pill heights, focus) came after these 5 runs, so I ran 1 confirmation run afterwards: **100 / 100 / 100 / 100, LCP 870 ms, CLS 0, TBT 0 ms**.

### Other measurements

- **Page weight:** HTML is 84.6 KB raw and 18.5 KB gzip, the whole page.
- **DOM:** 1,055 elements in total, including the hidden tab panels and the 4 inbox cards.
- **LCP element:** the `H1` at both 1440 and 390, read from a `PerformanceObserver` in Playwright (the "LCP" rows below).

### Checks in `orch3/v6c/shots.mjs` and `axe.mjs`, all passing

| Check                                   | Result                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Horizontal scroll                       | None at 1440 and 390, in both themes (`scrollWidth == innerWidth`)                                         |
| LCP                                     | `H1` in all four runs (desktop/mobile × light/dark)                                                        |
| Network                                 | 1 request, the document. The favicon is an inline `data:` SVG                                             |
| Console                                 | No errors                                                                                                  |
| Tab switch                              | Window bounding box unchanged after switching tabs (CLS 0)                                                 |
| Theme override                          | System light plus a stored `dark` renders dark after reload                                                |
| axe (wcag2a/aa, 2.1/2.2 aa, best-practice) | 0 violations in light and dark, at 1440 and 390, with the Actions, Notes and Transcript tabs each shown |
| Interaction pass (`interact.mjs`)       | Footer System/Light/Dark and the nav cycle button set `data-theme`, localStorage and the background, and the choice survives a reload. Replay hides the words and Skip restores the final frame and returns focus to Replay. Under reduced motion, Replay keeps the final frame. Inbox Approve/Dismiss by keyboard moves focus to the next card, then to “Show the Actions Again”, and reset restores the count. The mobile Menu opens and fits at 390 and 768 with no horizontal scroll |
| Grep                                    | No `style="`, no `<img`, no word "AI", no exclamation marks in copy, no "nothing leaves / sent anywhere"   |

## Screens

`desktop-{light,dark}-{fold,full}.png` (1440×900), `mobile-{light,dark}-{fold,full}.png` (390×844; the fold is @2x, the full page is @1x because Chrome breaks full-page captures above 16k px), and `desktop-light-inbox-empty.png` (the inbox after every card is handled, showing the mascot placeholder).

## Design rationale

- **Composition (v6c).** The page opens with a short centred hero: H1, sub-line, Download for Mac with a Beta label, the requirements line and the dictation line. Below it sits one 1120 px app window whose top edge is at about **607 px of the 900 px fold** (the target was about 630). The "Ready · 3 actions · Open" pill sits on the window's top edge, as it appears on screen after a meeting.
- **Bands.** Then come full-width bands, one app surface each:
  1. the Actions inbox
  2. Notes with the Transcript tab
  3. dictation into a compose window, with the HUD pill and the tidy-up card
  4. the launcher panel, in glass
- **Closing sections.** Local first, Compare and the FAQ follow, then the closing CTA and the footer.
- **Interactions.** The big window is interactive:
  - Its tabs (Notes / Actions 3 / My notes / Transcript) are real `role=tab` buttons with arrow-key support.
  - The panels are stacked in one grid cell and switch with a 200 ms opacity fade plus `visibility`, so the box never changes size.
  - The Notes band has the same tabs.
  - In the inbox band you can approve or dismiss each card. Once all four are handled, the "Nothing to review" empty state shows. That is where v6c puts the mascot ("guide inside the product").
- **Material is the app's own.** Everything comes from the token file:
  - warm surfaces: page, window, sidebar and card
  - 1 px hairlines and the radius ladder 6/8/10/12/16 plus capsule
  - the `fill` and `tint` alphas and one verdigris accent
  - system type, with app sizes inside the mocks (14/13/12 px, 12 px floor) and marketing sizes outside them, using the `clamp()` values from DIRECTION §5
  - no gradients and no coloured shadows
  - window chrome drawn with three `fill` dots, no traffic-light colours
- **Motion.**
  - **Hero:** nothing autoplays.
  - **Ambient motion** starts only when an element nears the viewport (IntersectionObserver) and stops within 5 s (`sequence-max`):
    - the pill's level bars: 8 iterations of 0.40–0.56 s, at most 4.5 s
    - the dictation ring: one 5 s run at the `ring-live` speed (8 s per turn), so 225°
    - the carets: 4 × 1.1 s
  - **Dictation story:** it plays only on **Replay** (words fade in, under 3 s), and **Skip** jumps to the final frame.
  - **Reduced motion:** `prefers-reduced-motion` turns off every animation and transition, and Replay shows the final frame at once.
  - **Properties:** only `opacity` and `transform` are animated.
- **Theme.** Dark is the base `:root`. Light comes from `@media (prefers-color-scheme: light)` on `:root:not([data-theme="dark"])`, and the light and dark overrides are explicit `[data-theme]` blocks.
  - A 1-line inline head script reads `localStorage['lintel-theme']` and sets `data-theme` before first paint, so there is no flash. In production this needs one CSP hash.
  - Two controls: the nav icon button (cycles System → Light → Dark) and a footer segmented control (System / Light / Dark, `aria-pressed`). Both persist the choice, and "System" clears it.
  - `theme-color` follows the override.
- **No inline `style` attributes.** The dictation Replay toggles a class (`.off`) instead of setting `element.style`.
- **Claims.**
  - Privacy is "Local first, your call".
  - Audio is described as deleted after transcription, with an optional 30-day encrypted keep (per FACTS-app §a), not as "saved".
  - Claude is named only in Local first and the FAQ, as optional, through your own Claude account.
  - OpenCode and ChatGPT appear only in the FAQ, as "next; not available yet".
  - The actions copy is "prepares / waits for your click", with the app string "Nothing is sent, booked or created until you click."
  - Launcher numbers are the existing `facts.ts` values with "Measured 2 Nov 2026 on one developer Mac".

## Deviations from the goldens and the app prototypes

- **No goldens exist for the action cards or the launcher.** The cards follow `lintel-actions` iterations 4 and 5:
  - card, evidence block, fields grid, "Sends from…" line, buttons, kbd hints and trust line
  - the inbox layout from `screen=inbox`

  The launcher follows `lintel-brand` §1: 56 px field, 26 px section headers, 40 px rows, 3 px selection bar and 36 px footer.
- **The fixture is Harbor/Orchard, not Nordlys.** This follows DIRECTION §8.4 and COMPOSITIONS:
  - "Harbor sprint planning" with its three action items from `notes.preview/meeting-notes`
  - the Orchard transcript copied from `notes.preview/meeting-transcript`
  - The "Anna" signature and all `*.example` addresses are invented.
- **Window anatomy.** It is sidebar + list + detail, as in the app prototypes.
  - The traffic lights sit in the sidebar and are `fill` dots, not red, yellow and green.
  - The app toolbar (Search notes, Record Meeting) is dropped, so the page keeps one primary button per view. The list column uses the `notes.explorer` anatomy instead (title, search, date headers, ring glyphs).
- **Selected rows (contrast).** Secondary text in selected list rows uses ink, not secondary: secondary on the tint fails 4.5:1 (4.06–4.31). In the inbox the selected row has a 3 px accent bar, as in the actions prototype. The `notes.explorer` golden shows a tint fill only, and that is what the meetings lists use.
- **Status colours.** Status text such as "Needs you" or "Writing notes…" stays secondary or ink. Only the dot carries amber, per DIRECTION §3, rather than the golden's amber text.
- **Launcher icon tiles.** They use `fill` with an ink glyph instead of the prototype's ad-hoc coloured tiles, which would be new colours.
- **Mobile.**
  - **Hero:** the window drops its sidebar and list and keeps the tab strip plus the open mail card. The two collapsed rows and the "On this Mac" chip are hidden, and the field labels stack.
  - **Inbox:** the list becomes a horizontal chip row above the card.
  - **Notes and launcher:** the Notes band shows only the preview, and the launcher is opaque (no `backdrop-filter`).
  - **Nothing is scaled with `transform`,** so no mock text falls under 12 px.
- **Counts and tab order.**
  - The sidebar shows **Actions 4**, not 3 as in the COMPOSITIONS wireframe: the inbox holds Harbor's 3 actions plus 1 from Orchard, and the hero tab shows "Actions 3" for the meeting.
  - The tab order is Notes / Actions / My notes / Transcript, from the owner-accepted actions prototype, not the wireframe order.
- **Sizes.** The Ready pill and the dictation HUD are 32 px high (`size.pill-height`), and the launcher footer is 32 px.
- **Hidden-panel markup.** Each panel is rendered once (no `display:none` duplicates). Inactive tab panels use `visibility:hidden`. Collapsed columns use `display:none`; they are layout reductions, not duplicates.

## Known gaps

- **Mascot.** It is a labelled PLACEHOLDER box (120×96, pose "done"), visible only after every inbox card is handled; the screenshot shows it. The final concept comes from `docs/redesign/mascot/`.
- **Release line and SHA-256.** "Version 0.3.0 beta · 14 January 2027" and the hash are **illustrative**: the version and date are the BRIEF example values and the hash is invented. The real values come from `lib/release.ts`. The latest real tag is `v0.1.0-beta.2`.
- **Claim gates.**
  - **Actions:** everything about them is **gated (not built)**, per FACTS-app §b: the hero proof, the inbox band, "Sends from … (Google)", Jira, Linear and "Create in …". A live page would need the SHAPE §8 fallback, with the Notes window in the hero.
  - **Connector names in the mocks:** Google, Jira and Linear are fixtures for preview only.
- **Unverified items.**
  - "Polish and English" (claim `languages`) is marked "verify" in SHAPE §6.
  - The FAQ line "downloads its models and checks for updates" follows FACTS-app §e.
- **Static-page rules.** There is no `noindex` (SEO 100), no canonical, no hreflang and no JSON-LD. Those belong to the production layout (`lib/seo.ts`). The links point at planned paths and return 404 in this prototype.
- **Unchecked.** The PL locale, Safari/WebKit rendering of `backdrop-filter` and the theme script, and long-content stress (very long titles, XL text size) were not checked.
- **Weight.** Weight is the main v6c cost: 84 KB raw and 1,055 DOM nodes for one page, against v6a's estimated +8 KB. The four inbox cards and the duplicate meeting lists are the largest parts. In production, the hidden tab panels and inbox cards could hydrate from data instead of shipping as HTML.

## Copy differences across variants (for the orchestrator)

The hero copy, CTA, requirements line, trust line, H2s for notes, dictation, launcher and Local first, and the tidy-up example match v6a and v6b. The following lines are v6c-only or differ from them:

- **Section headings and leads.**
  - The inbox band: H2 "Every follow-up waits in one inbox" and its lead.
  - The closing H2 "Try it after your next meeting".
  - The Local first lead "Speech recognition and notes run on your Mac by default. Anything that leaves it happens because you chose it." This is the FACTS-app §e wording.
- **Privacy lines.**
  - v6a and v6b reuse the onboarding string "Recordings, notes and dictations are saved on this Mac, encrypted" and "Lintel asks first" before Claude. **FACTS-app §a and §e show that both are inaccurate:** recordings are deleted after transcription by default, and choosing Claude in Settings is the consent, with no prompt.
  - v6c uses the FACTS-app wording instead. The three variants should converge on that wording.
- **FAQ.** The FAQ answers on audio, writers and what leaves the Mac follow FACTS-app.
- **Not checked.** I did not apply `om-ux-design` `references/prototype-format.md` (stable screen IDs, the comment layer): this is a single-page marketing prototype, not a connected flow.

## Open questions

1. **Hero proof.** Is the big window worth the weight and the weaker mobile story, compared with v6a's 560 × 420 box? This prototype shows that v6c fits the budget (LCP about 1.05 s, TBT under 150 ms, CLS 0) even with the extra markup.
2. **Window top.** Should the window top sit higher? At 607/900 only the window header and the first card head are in the desktop fold, as with Circleback. Moving it up means a smaller H1 or no dictation line in the hero.
3. **Inbox selection bar.** In the inbox, the selected row has a 3 px bar (actions prototype); in `notes.explorer` it is tint only. Which pattern should the site standardise on?
4. **Inbox demo.** Is the inbox demo the right home for the mascot (seen only after 4 clicks)? Or should the empty state also appear statically, for example on `/meeting-actions/`?
5. **Interactive tabs.** Should the tabs on the home page stay interactive, or be static, with interactivity kept for the feature pages as COMPOSITIONS suggests?

**Review fixes (phase 3).** Item 5: `white-space: nowrap` on the "See Dictation" links (`.also a`, `.more`), so they no longer wrap on mobile; mobile screenshots retaken. "Nothing is sent, booked or created until you click." appears only inside action cards (the actions pane and the approval card), so it is scoped to actions and is not a global privacy claim.
