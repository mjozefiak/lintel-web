# Prototype v7: the alive homepage (EN)

Date: 2026-12-11. Branch `feat/redesign-prep`, not committed by this agent. File: `index.html`, one self-contained file: inline CSS and JS, system fonts, no external requests, no `style=""` attributes, no `<img>`. Built from `src/` (`style.css`, `body.html`, `app.js`, `shell.html`) by `node tools/build.mjs`.
Status: **ready for review**. It is not accepted, and it is not ready for implementation.

Inputs: owner feedback at G2, `docs/research/2026-12-redesign/F-mascots-motion.md` (the recipe), `tokens.dtcg.json`, `FACTS-app.md`, `REVIEW-phase3.md`, and v6c, whose app mocks and safe copy are reused.

**Copy is English only. Polish is deferred**: no PL strings were written, and the PL switch links to `/pl/` as in v6c. Polish has to be written, not translated (BRIEF §5 rule 6), once the owner accepts the structure.

## 1. What changed from v6, and why

At G2 the owner rejected the glyph mascots and the static prototypes. v7 answers each point:

| Owner asked for | v7 |
| --- | --- |
| A living mascot with personality and expressions (ChatGPT orb, Grok, Angular, Mona) | An orb with eyes, brows, a teal mouth and the app ring orbiting it. 7 states: `idle`, `listening`, `thinking`, `acting`, `done`, `sleeping`, `error`. It also blinks, squints when poked, looks at your cursor, narrates the hero, docks in the corner and follows the section you read, and falls asleep after 20 s without input. Sheet: `screens/mascot-states-{light,dark}.png` (120, 64 and 32 px) |
| Alive like wisprflow.ai | The product's own artefact moves: transcript lines stream in, a chip travels from the sentence to its card, cards drop in, a demo pointer approves them; the dictation demo types what you said and strikes the false starts |
| Interactive and polished like github.com | Pixel-grid bands that light up under your cursor with a trail run on entry, blinking mono cursors on the section labels, hover lifts, kbd presses, a sticky "how it works" scene whose pill and step rail follow your scroll, a wordmark marquee with Pause |
| Lighthouse ≥ 95 (target 100), CLS 0, reduced motion | Mobile median 100 / 100 / 100 / 100 with motion on, CLS 0 measured across a full scroll with every demo playing, reduced motion shows final states (§5) |
| All models and all integrations shown as available, no "Coming/Soon" | New sections "Works with your models" (llama.cpp built in, Ollama, Claude, ChatGPT, OpenCode) and "Integrations" (Apple, Google and Outlook calendars, Apple Mail, Gmail, Outlook Mail, Jira, Linear, Slack, Notion), every tile "Available". Third-party brands are text wordmarks and neutral two-letter monogram tiles; no official logos |

## 2. Owner overrides: conflicts with earlier documents

These are deliberate, on the owner's instruction for this round. They are listed so a reviewer does not read them as mistakes, and because each one must be settled before a `SITE_LIVE` build:

1. **Availability of providers and connectors.** `FACTS-app.md` (b) says no connector exists in the app code, and (c) says only the built-in models and Claude Code ship, with OpenCode and ChatGPT "a direction, not a commitment". `REVIEW-phase3.md` blocking items 3 and 4 forbid presenting them as working. v7 shows all of them as "Available", as instructed. Before launch, each one needs a `shipped` claim in the registry, or the owner must accept the risk in writing. Ollama is not in FACTS at all, and the Claude description says "your own Claude account" where the app actually uses the user's Claude Code CLI.
2. **Theme toggle.** DIRECTION §10 removes the toggle. v7 has System / Light / Dark (nav cycle button plus a footer segment) and the pre-paint `localStorage` script from v6c. That script needs a CSP hash in production.
3. **Autoplay and scroll reveals.** DIRECTION §9 says story sequences start only from Replay and that there is no reveal-on-scroll. v7 autoplays the hero story about 0.9 s after `load` and idle. It reveals sections with CSS scroll timelines, falling back to the final state, and uses an IntersectionObserver fallback only where scroll timelines are missing. Content is server-rendered in its final state, so with JS off or reduced motion on, everything is visible.
4. **The mascot in the hero.** SHAPE §7 kept the mascot out of the hero, and its technical constraints assumed CSS-only, run-once motion. v7 puts it in the hero as the narrator and docks it afterwards. Its loops have a visible Pause (§4).
5. **Invented UI strings** (verify against the app or drop): the hero pill "Done · 3 approved"; the HUD label "Typed in Mail"; the `fn` key as the example dictation shortcut; the settings rows "Notes are written by / Tidy up dictation with" applied to Ollama, ChatGPT and OpenCode; the integration descriptions ("Tickets, created as you", "Notes as a page", and the rest). "Connect" on the tiles is a demo toggle only.
6. **Copy that is unchanged from v6c because it is still correct:** audio retention (deleted after the transcript unless you keep it), no bot in the call, the consent reminder, and "Nothing is sent, booked or created until you click." (only on actions surfaces). The privacy line now names the providers: "a model on this Mac, or Claude, ChatGPT or OpenCode through your own account".

## 3. Page structure

| # | Section | Alive moment | Mascot (once docked) |
| --- | --- | --- | --- |
| 0 | Hero: H1 "The meeting ends. The follow-ups are ready." (LCP), CTA, requirements | The meeting story (below); visitors can approve cards themselves; Pause, Replay, Skip | Narrator, perched on the window edge: listening → thinking → acting → done, gaze on each line, card and button |
| – | Pixel band 1 | Cells twinkle; a trail runs across when it enters; cells light around the cursor | – |
| 1 | How it works (4 steps) | Sticky panel with the app pill morphing Recording → Writing notes… → Finding actions… → Ready · 3 actions; step rail filled by a scroll timeline | listening / thinking / acting / done per step |
| 2 | Dictation | Live typing loop: "You said" types raw speech, the false starts are struck, the clean text types into Mail. "Hold to talk" works with pointer or Space/Enter | listening → thinking → acting → done |
| 3 | Meeting notes | v6c Notes window with speakers and working tabs, scroll reveal | thinking |
| 4 | **Works with your models** (new) | A radio group of 5 provider tiles drives a Settings mock ("Notes are written by …") and the "where your transcript goes" line | thinking, then done on each pick; looks at the hovered tile |
| 5 | **Integrations** (new) | Wordmark marquee (40 s loop, Pause), 10 tiles with hover lift and a Connect toggle | acting; looks at the hovered tile, done and a hop on Connect |
| 6 | Privacy | Rows nudge on hover, reveals | idle |
| 7 | Launcher | The query types itself, the selection walks the rows with ↓ presses, ↩ press | idle |
| 8 | Compare teaser | Arrow nudge on hover | idle |
| 9 | FAQ (8 items, incl. models, apps and "Can I stop the motion?") | Chevron spring | thinking |
| – | Pixel band 2 | as band 1 | – |
| 10 | Download | Reveal | done, looking at the Download button |

### The hero story (about 17 s, then it loops while in view)

1. **Recording.** Pill "Recording · 30 min". The five transcript lines stream in, 0.95 s apart. The mascot is in `listening` with ripples and looks at each line.
2. **Writing notes.** Pill "Writing notes…", sweep ring, mascot `thinking`.
3. **Finding actions.** For each promise, the sentence is underlined and a teal chip ("Email", "Invite", "Ticket") travels from it to its card, which drops in. The mascot is in `acting` and looks at each card.
4. **Ready · 3 actions.** A demo pointer moves to Send, Add and Create and presses each one. Each card turns into Sent / Added / Created, and the mascot does a happy hop.
5. **Done · 3 approved.** The mascot is `done`. After 4 s, it loops.

All of it is opacity and transform on boxes of fixed size (the stage is 484 px high on desktop and 560 px on mobile), so nothing shifts. The server-rendered and reduced-motion state is the same "ready" frame: all lines, all cards, the email already sent, two waiting. If the visitor clicks an Approve, autoplay stops and they take over. Skip returns to the final frame.

## 4. Motion inventory, and how it stays cheap

| What | Trigger | Technique | Composited | Reduced motion / Pause |
| --- | --- | --- | --- | --- |
| Hero story | after `load` + idle + 0.9 s, only while in view and the tab is visible | JS `Seq` (pausable timeouts) toggling classes; chip and pointer positions via CSS custom properties set through CSSOM | yes (opacity, transform) | final frame; Pause / Replay / Skip, plus the global pause |
| Mascot loops (breathe, ring turn, ripples, nod, sleep Z's) | state | CSS keyframes on **HTML wrappers** around the SVG | yes | none run; pose changes instantly |
| Mascot face (gaze, blink, lids, brows, mouth) | pointer (rAF-throttled, fine pointer only), demo gaze, random blink 2.4–6 s | CSS transitions inside the SVG, driven by `--lx`/`--ly` and `data-state` | no (SVG children), but short transitions only, never loops | no tracking, no blink |
| Pixel bands | twinkle loop; trail on entry; cursor spotlight | CSS opacity on `::after` cells; JS adds classes | yes | static cells |
| Section reveals, step rail | scroll | `animation-timeline: view()` inside `@supports` and `prefers-reduced-motion: no-preference`; IntersectionObserver fallback only without scroll timelines | yes | final layout |
| Eyebrow cursor blink | entering view, 4 blinks (< 5 s) | CSS `steps(1)` opacity | yes | static |
| Dictation, launcher loops | in view only | JS `Seq` revealing pre-rendered character spans (text stays in the DOM) | yes | final text |
| Marquee | in view only | CSS `translateX` 40 s loop | yes | static; own Pause |
| Hover lifts, kbd presses, arrows | hover / press / demo | CSS transitions | yes | none |

- **Pause.** The nav button and the footer "Motion on / Paused" segment set `html[data-motion=paused]`. That pauses the CSS loops and every JS sequence, and the choice persists in `localStorage`. Scroll-driven reveals are deliberately not paused, because a paused view timeline would leave sections invisible. The hero, dictation and marquee also have their own Pause. This covers WCAG 2.2.2.
- **Reduced motion** (`prefers-reduced-motion: reduce`) and the measurement flag `?motion=off` set `data-motion=off`. A global rule removes all animations and transitions; JS schedules nothing and shows final states.
- **Never:** third-party code, WebGL, canvas, video, Lottie or Rive, layout-affecting reveals, or JS-typed text in the LCP node.

## 5. Measurements

### Lighthouse 13.6, mobile preset, local gzip server on 127.0.0.1, system Chrome headless, 3 sequential runs each

LH_TABLE

Transfer is about 30 KB: the one HTML document, gzip. The LCP element is the `H1` (§5.2).

### What the motion costs

COST_TABLE

### Checks (`tools/capture.mjs checks`, results in `tools/checks.json`)

CHECKS_TABLE

## 6. Mascot slot contract (for the mascot-v2 integration)

> Superseded by "Phase 3g": one Hum with three seats, no docked mode and no section moods.

- **One element**, `<div id="mascot-slot" data-state="…" aria-hidden="true">`, in the hero `.stage-col`. Its box is fixed (92 px desktop, 80 px mobile; docked 64 and 52 px), so a replacement can never shift layout.
- **The host owns the state.** The page writes:
  - `data-state` ∈ `idle | listening | thinking | acting | done | sleeping | error`;
  - `--lx` and `--ly` (−1..1, gaze relative to the slot centre) on the slot;
  - classes `docked`, `blink` (140 ms), `poke` (≈ 360 ms) and `ext` (set when a module mounted).

  A replacement can be pure CSS that reads these, without any JS hooks.
- **Module.** With `#mascot=a|b|c|d` in the URL, and only then, the adapter does `import('../../mascot-v2/index.js')`, resolved from the page, i.e. `docs/redesign/mascot-v2/index.js`. The module must export `mount(slot, { variant, state, motion })`, which renders inside the slot and returns (or resolves to) an object with any of:
  - `setState(state)`;
  - `lookAt(x, y)`;
  - `poke()`;
  - `destroy()`.

  On success the host adds `.ext`, which hides the fallback orb, and sets `data-variant`.
- **Failure.** If the module is missing or fails, the import is caught and the orb stays. A missing file costs one 404 request, and Chrome logs "Failed to load resource" for it, but only when the hash is present. The default load makes one request and logs nothing.
- **Hash handling.** Anchors such as `#faq` do not trigger the import. `hashchange` remounts or unmounts the module.
- **Global handle.** `window.LintelMascot` exposes `{ setState, look, poke, state }` for testing.
- **Over `file://`,** dynamic import is blocked, so the module path is used only when served: `node tools/serve.mjs 4317` serves `docs/redesign/` at `http://127.0.0.1:4317/prototypes/v7/`. `--stub-mascot` serves `tools/mascot-v2-example/index.js` as `/mascot-v2/index.js` when the real one does not exist yet. It is a tiny module that proves the contract (`screens/slot-contract-example-module.png`).
- **Production rules from SHAPE §7 that this stand-in breaks:**
  - the HTML wrappers are not inside one SVG;
  - there are about 30 shapes instead of ≤ 20;
  - the loops exceed 5 s, which is why there is a Pause;
  - it appears in the hero.

  Cost: markup 0.65 KB, CSS 1.9 KB and adapter plus behaviour JS 2.2 KB, all gzip.

## 7. Screens and videos (`screens/`)

SCREENS_LIST

## 8. Known gaps and next steps

- **Claims gate.** Everything in §2.1 and §2.5 has to be resolved before any live build.
- **CSP.** The inline theme script and the inline `<script>`/`<style>` need hashes (`scripts/postbuild.mjs`). Custom properties are set through CSSOM (`style.setProperty`), which `style-src 'self'` allows. Verify that in the headers spike (F §5 open item).
- **The mascot docked bottom-right on mobile overlaps the right edge of content as it scrolls past.** It is `aria-hidden`, is 52 px, and only the orb itself takes taps. Consider hiding it below 390 px, or docking it into the nav.
- **Mascot shapes.** The non-composited mascot parts (the SVG face transitions) are the remaining main-thread cost. A production mascot should keep its loops on wrappers, as here.
- **Polish copy** is not started.
- **Not tested:** Safari and Firefox (no runs; the scroll-timeline fallback path was not exercised in a browser without support), a real touch device, and VoiceOver.

## G3 integration (2026-12-11): sound bands, real logos, Hum

> **Superseded in part by Phase 3f (below):** the page now ships only band 2 with a sound path (band2s); `#pix2`, the dev switcher and `?band=N` are gone, and the header/footer are the full sitemap. The G3 numbers below describe the G3 build.

Owner decisions applied: mascot = **Hum** (`mascot-v2/a-hum`), homepage = v7, strict CSP (no `style=""`, no third-party requests), tokens only. Sources edited: `src/body.html`, `src/style.css`, `src/app.js`, `src/shell.html`, `tools/build.mjs`; `index.html` is regenerated by `node tools/build.mjs`. The band modules (`src/bands/`), `bands.html` and `mascot-v2/` were not changed.

### Delivery: still one self-contained file

`index.html` stays **one file with no runtime requests**. Opened from `file://` (`?band=3`), both bands and Hum mount and there are 0 console errors. `tools/build.mjs` now:

- inlines the ES modules (`mascot-v2/core.js`, `a-hum/hum.js`, `src/bands/shared.js`, `band1..5.js`) into the one inline script with a small module wrapper. There is no bundler in the repo: each module becomes a function scope, and `import {a as b}` becomes a destructure of the dependency's exports. `core.js` is included once, so every Hum shares one pointer listener;
- prerenders in Node: every band's `markup('en')`, Hum's SVG in `#mascot-slot` (`data-state="done"`), and a logo sprite (`<symbol id="lg-<slug>">`) from `assets/logos/*.svg`;
- generates the logo hover classes from `assets/logos/brand-colors.json` and writes `tools/brand-contrast.json`;
- fails the build on any `style=` attribute in the markup.

Size: 256 KB raw, **66 KB gzip** (was about 30 KB): modules 16.6 KB, CSS 15.5 KB, logo sprite 7.0 KB, and the prerendered bands about 8 KB. The page ships **all five bands** for the switcher, so every number below is an upper bound for a production page that ships one or two.

### 1. Sound bands in `#pix1` / `#pix2`

The pixel grid, its "Listen · Write · Prepare · Approve" label, the `Pix()` code and its CSS are removed.

| URL | `#pix1` (after the hero) | `#pix2` (before Download) |
| --- | --- | --- |
| no `?band` (default) | band 2, Hum sings the spectrum | band 5, Hairlines that ring |
| `?band=1` to `?band=4` | band N | band 5 |
| `?band=5` | band 5 | band 2 (so the same band never appears twice) |

- **Why this rule.** It follows the bands README recommendation (2 as the default, 5 as the calm closing band). `?band=N` lets a reviewer judge any band in the slot that matters, the one right after the hero.
- **No CLS by construction.** Band heights differ (desktop 168 or 184 px, mobile 168, 236 or 272 px). The pre-paint head script (the existing theme script, extended) validates `?band` against `^[1-5]$` and sets `html[data-sb=N]`. Every variant is in the HTML, and CSS shows one per slot, so the right box is there at first paint.
- **Only the visible band is mounted**, from `boot()` (after `load` plus idle). The runner itself also waits for `load` plus idle, ticks only in view, with the tab visible and motion `on`, and pauses offscreen (measured below).
- The slots lost `aria-hidden`: each band is `role="img"` with its own label.
- The settings mock's `.sb2` class collided with band 2's root class, so it was renamed `.sset`.

**Dev switcher (dev only, remove before production).** It is a `<nav class="devsw" aria-label="Dev only: sound band switcher">` fixed at bottom left, labelled "Dev only · Band" with a dashed border. It holds real links (`2+5`, `1`…`5`) that reload the page with `?band=N`, keep any other query parameters (`motion`, `theme` and the rest), and carry `aria-current` and `aria-label`s that name each band.

- It is keyboard accessible (links with a visible focus ring) and the targets are 28 px.
- It is fixed, so it cannot shift layout. `@media print` hides it, and so does `?dev=0` (used for all band captures).
- Screens: `screens/bands/dev-switcher-{dark,light}.png`.

### 2. Real logos (models and integrations)

- **Mark.** Each tile's monogram is replaced by `<svg class="lg"><use href="#lg-<slug>"/></svg>` in the same fixed box (40 px for models, 36 px for integrations, 32 px on mobile; the logo is 22 or 20 px). It is `aria-hidden`, and the name stays in the tile text and in the Connect `aria-label`. The marquee shows the logo plus the name.
- **Colour.** At rest the logo is `currentColor` (`--ink`), so it follows light and dark. On hover (only under `(hover:hover)`), on `.mt:focus-visible` and on `.it:focus-within` it takes the brand colour, including on the selected model tile (verified: arrowing to Claude makes its logo `#D97757`; `models-focus-desktop-dark.png`), through generated classes `.b-<slug>{--brand-d;--brand-l}`. These are CSS classes, never inline styles.
- **Contrast fallback (WCAG 1.4.11, 3:1 against the theme's card).** The brand colour falls back to `--ink` in dark mode for ChatGPT (#412991, 1.47:1), Jira (2.31), Microsoft Teams (2.93), Notion, Ollama and OpenCode (#000000, 1.33) and Slack (1.13). All 14 pass in light mode. Ratios are in `tools/brand-contrast.json`.
- **Zoom.** The Simple Icons mark is the "zoom" wordmark, so its symbol `viewBox` is cropped to the letters (`0 8.85 24 6.3`, the path unchanged) and drawn 30 × 8 px in tiles and 66 × 18 px in the marquee.
- **Integrations, now in two groups.**
  - "Your calls" (new): Zoom, Google Meet, Microsoft Teams.
  - "Your follow-ups": Apple Calendar, Google Calendar, Outlook Calendar, Apple Mail, Gmail, Outlook Mail, Jira, Linear, Slack, Notion.
  - All 13 are shown as "Available", as instructed.
- **Models:** llama.cpp, Ollama, Claude, ChatGPT and OpenCode, all shown as "Available".

**Logo gaps (flagged):**

| Name | Status | What the page shows |
| --- | --- | --- |
| Apple Calendar | MISSING (no official SVG; Apple forbids redrawn app icons) | neutral tile with the text "AC", dashed hairline, `.mono.nologo`; text only in the marquee |
| Apple Mail | MISSING (same reason) | neutral "AM" text tile; text only in the marquee |
| llama.cpp | MISSING (no logo upstream or in Simple Icons) | neutral "Lc" text tile |
| ChatGPT | the OpenAI blossom (Simple Icons 11), not a ChatGPT mark | logo, labelled "ChatGPT" in text |
| Outlook, Teams, Slack | Simple Icons 11, pre-refresh marks; shown in monochrome | logo; brand kits must be checked before launch |

Brand guidelines (Google, Microsoft, Slack) restrict recolouring, so the monochrome rendering needs owner sign-off or an ADR (LOGOS.md gaps 4 and 5). The brand hexes are logo-only colours, not Lintel tokens.

**New copy, not verified against the app (add to §2.5):**

- the lead "It records the calls you already have, then sends the follow-ups to your calendars, mail, tickets and chat.";
- the group titles "Your calls" and "Your follow-ups";
- "Calls in the Zoom app. No bot joins", "Calls in your browser. No bot joins" and "Calls in the Teams app. No bot joins";
- the Connect toggle on the meeting apps.

Showing Zoom, Meet and Teams as integrations needs `shipped` claims, the same as §2.1.

### 3. Hum in the mascot slot

**The slot.** The v7 orb (markup, about 6 KB of CSS, the blink scheduler) and the `#mascot=a|b|c|d` dynamic-import path are removed. Hum is the only mascot.

- **Layer 0.** `#mascot-slot` holds Hum's prerendered SVG; its state is `done`, and its box is 92/80 px, or 64/52 px when docked.
- **Layer 1.** `boot()` mounts the mascot-v2 runtime on that SVG: `follow: true`, `poke: false`, because the page handles pokes.
- **Interface.** The host still owns `data-state` on `#mascot-slot`, and the box sizes are unchanged. `window.LintelMascot` now exposes `{ setState, lookEl, setLevel, poke, pause, mount, state, api }`.
- **Superseded by G3:**
  - in §1, the "text wordmarks and monogram tiles" (replaced by logos);
  - in §3, pixel bands 1 and 2;
  - in §4, the "Pixel bands" row, and the mascot rows that describe the orb's HTML wrappers and the JS blink;
  - in §6, `--lx`/`--ly` on the slot, the `blink` and `poke` classes, `look(x, y)`, the `#mascot=a|b|c|d` module loader with its `index.js` fallback, and `serve.mjs --stub-mascot` with `screens/slot-contract-example-module.png`. Gaze is now `lookEl(element | null)`, and core's own pointer follow does the rest.
- **Cursor and scroll.** Hum follows the pointer with core's own follow. The demo gaze (`gazeAt` the transcript line, card, Approve or Download) applies only if the pointer has been still for 2.5 s. Section moods while docked, sleep after 20 s and pokes on hover or click are unchanged.
- **Pause and reduced motion.** Global Pause, a hidden tab and reduced motion pause Hum. Reduced motion and `?motion=off` call `core.setMotion('reduce')`. The Paused rule now covers `.mx *`.

**Band hooks.** Bands 1, 3 and 5 have no Hum of their own. While one of them is at least 50 % in view and the slot Hum is docked, it drives that Hum:

- `band:state` sets the state;
- `band:level` sets the voice level, and a final `0` calls `setLevel(null)` so Hum's own voice returns;
- when the band leaves, the section mood returns.

Measured with band 5 in `#pix2`: the state went listening with `--amp` up to 1.00, then idle; after scrolling away it was `done` again with no driver. While the hero Hum is still in the hero, the hero story keeps ownership.

**Two Hums never share a viewport.** This is a handover, not just hiding the docked one. At 1440 × 900, band 2's own Hum is already on the first screen, 720–820 px from the top, so "sit out while a band Hum is visible" would remove the hero narrator on load. Instead (`app.js` `syncSit`):

- while a band's Hum (bands 2 and 4) is in the upper 60 % of the viewport, the slot Hum sits out (`.sitout`: fades, scales down, is paused);
- otherwise a band Hum fades out (`.hum-out`), and its bars keep playing. It fades only while the slot Hum is itself on screen (below the 64 px nav, or docked). If the slot has scrolled under the nav, the band Hum stays.

Checked with a sweep: `?band=2`, `4` and `5`, desktop and mobile, every 60 px from top to bottom, counting Hums that are on screen with opacity above 0.05 after the fade.
- **Never two Hums** at any position (160 to 224 samples per run).
- **Zero Hums at a single 60 px sample** in bands 2 and 4 (desktop 780, mobile 1320 or 1380), at the dock transition.
- **Zero Hums with `?band=5`** (no Hum in `#pix1`) from about 120 to 660 px on desktop and 600 to 1200 px on mobile. The hero Hum is under the nav there, but the hero column has not left the viewport yet, so it has not docked. This is the existing v7 docking rule (dock only when `.stage-col` is fully out); it could dock earlier if the owner wants Hum always present. Screens: `default-fold-desktop-*.png` and `default-handover-desktop-*.png`.

**Not present in v7:** the brief names "states, empty/404 demo" slots, but v7 has no empty-state or 404 demo (they exist only in `mascot-v2/sheet.html`), so nothing was invented. "States" are covered by the per-section `data-mstate` moods of the docked Hum.

### 4. Verification (`tools/capture-bands.mjs`, Playwright 1.65 with system Chrome; raw numbers in `screens/bands/results.json`)

**Checks** (`checks`). Each band (`?band=N&dev=0`), desktop 1440 × 900 and mobile 390 × 844, with `index.html` served under a production-shape hash CSP: `default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src 'self' data:`.

| | Band 1 | Band 2 | Band 3 | Band 4 | Band 5 |
| --- | --- | --- | --- | --- | --- |
| CLS over a full slow scroll down and back (desktop / mobile) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| CSP violations, console errors or warnings, non-local requests | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| Band frames before `load` | 0 | 0 | 0 | 0 | 0 |
| `#pix2` band frames per s while offscreen | 0 | 0 | 0 | 0 | 0 |
| `#pix1` band frames per s in view | 60 | 60 | 60 | 60 / 61 | 0 desktop (between phrases: band 5 sleeps at rest) / 60 mobile |
| Reduced motion (OS) and `?motion=off`: page-wide rAF calls in 1.5 s, running animations, band `is-live` | 0, 0, no | 0, 0, no | 0, 0, no | 0, 0, no | 0, 0, no |
| Paused (stored): band frames, page rAF | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 |

In Paused, 43 animations still report "running". All of them are the scroll-driven reveals (`ViewTimeline`), which §4 deliberately leaves unpaused.

**Main-thread cost** (`cost`): `#pix1` centred, desktop dark, CDP `TaskDuration`, median of three 3 s windows. Headless Chrome paints in software, so these are higher than on a GPU.

| Band | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Task ms per s (script ms per s) | 90 (5) | **136 (10)** | 91 (6) | 114 (8) | 50 (2); it varies 21 to 108 because it idles between phrases |

The **heaviest band is band 2**, which is also the default, so the Lighthouse "default" run is also the "heaviest" run. Band 4, the next heaviest and the other band with a Hum, was run as a second page.

**Lighthouse 13.6, mobile preset, 3 sequential runs** (`tools/lh.mjs`, local gzip server, nothing else running):

| Page | Perf / A11y / BP / SEO (median) | FCP = LCP | TBT | CLS | Main thread | Transfer |
| --- | --- | --- | --- | --- | --- | --- |
| default (`index.html`, bands 2 + 5, dev switcher visible) | **100 / 100 / 100 / 100** (every run 100) | 1128 ms | 0 | 0 | 1.69 s | 66 KB |
| `?band=4` | **100 / 100 / 100 / 100** (every run 100) | 1113 ms | 0 | 0 | 1.66 s | 66 KB |
| for reference, v7 before G3 (`lh-motion-on.json`) | 100 / 100 / 100 / 100 | 946 ms | 0 | 0 | 0.93 s | 30 KB |

Results are in `tools/lh-g3-default.json` and `tools/lh-g3-band4.json`. On the mobile preset `#pix1` is below the fold, so no band ticks during a Lighthouse run. The band choice barely moves these scores, and the cost table above is the real per-band comparison. "Non-composited animations" lists 2 items (3 with band 4): the existing Approve button, and Hum's SVG face paths (`h-smile` opacity). This is informational and does not affect the score.

**Screens and videos** in `screens/bands/`:

- `band<N>-{desktop,mobile}-{dark,light}.png`: 1440 × 900 at DPR 1 and 390 × 844 at DPR 2, with `#pix1` centred about 3.6 s into the band;
- `band<N>-{desktop,mobile}-{dark,light}.webm`: 20 clips, 5.6 to 7.2 s each, 9.0 MB in total. Each scrolls to the band, then the pointer crosses it (desktop) or taps it (mobile). They are recorded by the CDP screencast (`tools/rec.mjs`), because `recordVideo` is broken here;
- `band<N>-desktop-dark-reduced.png`: the reduced-motion final frames;
- `default-fold-*`, `default-handover-*`, `dev-switcher-*`, `models-hover-*` (Claude in its brand colour), `models-focus-desktop-dark.png` (keyboard focus on the selected tile) and `integrations-hover-*` (Slack).

The existing `tools/capture.mjs` was **not** re-run: its mascot-state sheet clones the removed `.orb`, and it would overwrite the tracked screens and `checks.json`. The root `screens/*.png` therefore still show the pre-G3 page.

Re-run:

1. `node tools/build.mjs`
2. `node tools/serve.mjs 4317`
3. `node tools/capture-bands.mjs checks|cost|shots|videos|all [1,2,…]`
4. `node tools/lh.mjs 'http://127.0.0.1:4317/prototypes/v7/index.html' g3-default 3`

### Open items

- **Remove the dev switcher** and the four unused band variants before production. Production renders one band per slot, so it saves about 25 KB raw.
- **The inline head and app scripts and the inline `<style>` need CSP hashes** in `scripts/postbuild.mjs`. They passed the hash CSP above, and CSSOM `setProperty` is not blocked.
- **Band 2's centre is empty while the hero Hum is on screen** (the handover). If the owner dislikes it, the alternative is to let band 2 own Hum and remove the hero perch on viewports where both fit.
- **Hum's ambient CSS loops run from first paint** (layer 0). They are cheap and passed Lighthouse, but they are SVG-child animations, not composited.
- **Untested:** Safari, Firefox, real touch devices, VoiceOver.

## Phase 3f (2026-12-11): the chosen band with a sound path, and the full sitemap nav and footer

Owner decisions applied: band option 2, "Hum sings the spectrum", is the **default and only band**. The owner's feedback was "looks awesome, but it lacks an animation of the sound path/track". The header and footer now carry the **full sitemap**, with an EN/PL toggle. Sources edited: `src/body.html`, `src/style.css`, `src/app.js`, `src/shell.html`, `tools/build.mjs`. New files: `src/bands/band2s.js`, `src/bands/band2s.css`, `src/sitemap.mjs`, `src/nav.mjs`, `tools/phase3f.mjs`, `tools/sitemap-table.md` (generated), `tools/_peek3f.mjs` and `tools/_cost3f.mjs` (quick-look helpers). `index.html` is regenerated by `node tools/build.mjs`.

`bands.html`, `src/bands/band1..5.*`, `shared.*` and `mascot-v2/` were **not changed**. The archive still mounts all five bands, with 0 console errors (checked).

### 1. The band: band 2 plus a living sound path (`src/bands/band2s.js`)

It is a fork of `band2.js`, not an edit. `bands.html` hydrates its prerendered markup with `band2.js` at runtime, so changing that module would have broken the archive. The fork keeps band 2's bars, Hum and caption (`band2.css` still styles them) and adds a group `.sb2-path` with three SVG paths inside the same `<svg>`:

| Layer | What it is | Token |
| --- | --- | --- |
| `.rib` | A ribbon, the page colour at 72 %, that carves a channel through the bars along the wave. It widens with the voice and around the pointer | `--page` |
| `.ln` | The sound path: a 2.25 px line that leaves Hum on both sides and runs to the edges | `--ink` |
| `.ec` | A thinner echo at a lower frequency and phase, so the path reads as a track rather than a single string | `--acc-text` |

**How it moves:**

- **Synced with Hum.** The amplitude at distance *d* from Hum is the level Hum sang at *t − d / C* (C = 520 viewBox units/s). That is the same `voice()` signal that drives the bars and, through `band:level`, Hum's own orb. Every phrase leaves Hum as a swell and takes about 1.4 s to reach the edge. The carrier also travels outward (phase `|x|·k − ωt`), so the path flows away from Hum even between phrases. It never goes flat: it keeps a 30 % hum.
- **Scroll.** Scroll energy (already in band 2) speeds up the travel (phase speed 5.2 → up to 19 rad/s) and lifts the amplitude and the bars.
- **Cursor.** The path bends toward the pointer, a Gaussian 90 units wide that eases in and out with no snapping, and the ribbon widens there. Hum still follows the cursor and still gets poked on a fast scroll.
- **Cost.** 121 samples per path with quadratic smoothing. Three `d` writes per frame are added to band 2's existing 30 fps tick in the same `createRunner`, so there is no second loop.
- **Inherited runner rules.** It starts after `load` + idle, ticks only in view (IntersectionObserver), stops when the tab is hidden, stops on the global Pause, and does nothing under reduced motion.

**Static frame.** `content()` prerenders the paths for `STATIC_T`. JS off, `prefers-reduced-motion`, `?motion=off` and `restore()` all show that identical frame (checked: the live `d` equals the prerendered `d`). The first live frame continues the static one, because live time starts at `STATIC_T`.

**Box.** The box is unchanged: 168 px on desktop and mobile, fixed in CSS, with no `style=""`. The labels (`role="img"`) now mention the wave, in EN and PL.

**The page now ships only this band:**

- `#pix1` = band2s;
- the `#pix2` slot (band 5 before Download) is removed;
- the dev band switcher, the `?band=N` / `?dev=0` pre-paint logic and the `html[data-sb]` CSS are removed;
- bands 1, 3, 4 and 5 and plain band 2 are no longer inlined.

`?band=` is now ignored. The G3 "Two Hums" handover (`syncSit`) is unchanged and still applies to band2s.

### 2. Navigation and footer: the full sitemap, EN/PL

**One source.** `src/sitemap.mjs` holds pages, groups, labels, descriptions and paths. `src/nav.mjs` renders the desktop mega-menu, the mobile menu, the footer and the table below. `tools/build.mjs` writes the table to `tools/sitemap-table.md` on every build.

**Desktop (≥ 960 px)** has three disclosure panels, one direct link, then the tools:

- **Product**: Features (Meeting actions, Meeting notes, Dictation, Launcher), Works with / PL "Modele i integracje" (Models, Integrations), Get Lintel (Download, Changelog). Each item shows its app icon on a tint tile and a one-line description.
- **Compare**: an "All comparisons" hub row, then four columns: Meeting notes and follow-ups (4 `vs`), Dictation and launcher (6 `vs`), Alternatives (5), Best for Mac (3).
- **Resources**: Help (Docs, FAQ), Trust (Privacy, Security contact, Legal), Company (About, Source code).
- **Privacy** is a direct link (SHAPE §4 keeps it in the header).
- **Tools**: EN | PL, motion Pause, the theme cycle (kept), and Download (primary).

Each panel is full width under the 64 px bar, with a dimming scrim. The panel and scrim are absolute or fixed and move with opacity and transform only, so opening a panel never shifts layout. A status line at the bottom of each panel shows the target of the hovered or focused link, for example `/pl/porownania/`; this is where the Polish slugs are visible on desktop.

**Mobile (< 960 px):**

- The bar shows the logo, Download and a menu button.
- The button opens a full-screen panel under the bar with three accordions (the same groups, with sub-headings), Privacy, a full-width Download button, and a row with EN | PL, Pause and the theme toggle.
- The panel scrolls itself (`overscroll-behavior: contain`). The page behind it gets `inert` (on `main`, the footer and the skip link) and `html.menu-open{overflow:hidden}`. Both are a class and an attribute, never inline style.
- Every row is at least 44 px tall and shows its target path in small mono under the label, for example `/pl/alternatywy/granola/`. Touch has no `title` tooltip, so this is where the Polish slugs are visible on mobile.

**Footer: the full sitemap.** It has four columns: Product (8), Compare (hub plus 10 `vs`), Alternatives and best (5 + 3), Resources and trust (7). The bottom line holds ©, "No cookies…", `llms.txt`, the Motion and Theme segments, and EN | PL.

**Links are placeholders.** Each one has `href="#"`, `data-href-en`, `data-href-pl`, and `title` set to the target in the current language. A click is cancelled and closes the menus. There are 107 such links in the page.

**EN/PL toggle:**

- It is a button in the bar, in the mobile panel and in the footer. It swaps every `data-en`/`data-pl` text and every `data-aria-*` label, sets `title` to the PL target and `lang="pl"` on `<header>` and `<footer>`, and writes `?lang=pl` with `history.replaceState`. A reload keeps PL, because the pre-paint script sets `html[data-nl=pl]` and `app.js` swaps the text before first paint.
- The page body stays English (prototype).
- In production the language switch must be a real `<a href>` to the other locale (AGENTS.md); the button exists only because this is a one-file prototype.

**Accessibility:**

- **Pattern.** It uses the disclosure pattern, not `role="menu"`: `<button aria-expanded aria-controls>` plus plain link lists labelled by their column heading (`aria-labelledby`).
- **Opening and closing.** Click, Enter or Space toggles a panel. Hover opens one only on a fine pointer, after 110 ms, and closes it 240 ms after leaving, so nothing is hover-only. Escape closes the panel and returns focus to its trigger (on mobile, to the menu button). Focus leaving the header closes the panel, and so does a click outside it.
- **Keys.** ←/→/Home/End move between the top items, and while a panel is open they switch panels. ↓/↑ on a trigger open its panel at the first or last link. Inside a panel, ↓/↑ walk the links (↑ on the first link returns to the trigger), ←/→ move to the same row of the next or previous column and wrap, and Home/End go to the first or last link. Tab is native and runs through the panel links in order.
- **Focus.** A 2 px `--acc` focus ring.
- **Accessible names.** The language button's name starts with its visible text, "EN | PL, show the menu and footer in Polish" (WCAG 2.5.3). The menu button's label switches between Open menu and Close menu (Otwórz/Zamknij menu).

### 3. Mapping table (page → group → EN → PL)

The PL slugs are a **proposal**. SHAPE-v6 §2, Q13 and §14 keep English slugs in both locales until the owner decides, and Polish slugs need a per-locale path map in `lib/seo.ts` plus an ADR before `SITE_LIVE`, because every slug becomes a protected URL. They are ASCII with no diacritics, and competitor names are not translated. The Polish labels avoid declining brand names ("Granola: alternatywy", not "Alternatywy dla Granoli"), use the app's nouns (akcje, notatki, dyktowanie) and avoid gendered verbs. In "Source", `SHAPE #n` is the row in SHAPE-v6 §2; anything else is new in this task.

| Page | Menu group (desktop and mobile) | EN label | EN path | PL label | PL path (proposed, Q13) | Source |
| --- | --- | --- | --- | --- | --- | --- |
| home | logo | Home | `/en/` | Strona główna | `/pl/` | SHAPE #1 |
| meeting-actions | Product › Features | Meeting actions | `/en/meeting-actions/` | Akcje po spotkaniu | `/pl/akcje-po-spotkaniu/` | SHAPE #2 |
| meeting-notes | Product › Features | Meeting notes | `/en/meeting-notes/` | Notatki ze spotkań | `/pl/notatki-ze-spotkan/` | SHAPE #3 |
| dictation | Product › Features | Dictation | `/en/dictation/` | Dyktowanie | `/pl/dyktowanie/` | SHAPE #4 |
| launcher | Product › Features | Launcher | `/en/launcher/` | Launcher | `/pl/launcher/` | SHAPE #5 |
| models | Product › Works with | Models | `/en/models/` | Modele | `/pl/modele/` | new (E §8.3; v7 section 4) |
| integrations | Product › Works with | Integrations | `/en/integrations/` | Integracje | `/pl/integracje/` | new (E §8.3, SHAPE Q9; v7 section 5) |
| download | Product › Get Lintel | Download | `/en/download/` | Pobierz | `/pl/pobierz/` | SHAPE #7 |
| changelog | Product › Get Lintel | Changelog | `/en/changelog/` | Lista zmian | `/pl/lista-zmian/` | SHAPE #9 |
| vs | Compare (hub) | All comparisons | `/en/vs/` | Wszystkie porównania | `/pl/porownania/` | SHAPE #11 |
| vs-granola | Compare › Meeting notes and follow-ups | Lintel vs Granola | `/en/vs/granola/` | Lintel vs Granola | `/pl/porownania/granola/` | SHAPE #12 |
| vs-otter | Compare › Meeting notes and follow-ups | Lintel vs Otter | `/en/vs/otter/` | Lintel vs Otter | `/pl/porownania/otter/` | SHAPE #13 |
| vs-fireflies | Compare › Meeting notes and follow-ups | Lintel vs Fireflies | `/en/vs/fireflies/` | Lintel vs Fireflies | `/pl/porownania/fireflies/` | SHAPE #14 |
| vs-circleback | Compare › Meeting notes and follow-ups | Lintel vs Circleback | `/en/vs/circleback/` | Lintel vs Circleback | `/pl/porownania/circleback/` | SHAPE #15 |
| vs-wispr-flow | Compare › Dictation and launcher | Lintel vs Wispr Flow | `/en/vs/wispr-flow/` | Lintel vs Wispr Flow | `/pl/porownania/wispr-flow/` | SHAPE #16 |
| vs-superwhisper | Compare › Dictation and launcher | Lintel vs Superwhisper | `/en/vs/superwhisper/` | Lintel vs Superwhisper | `/pl/porownania/superwhisper/` | SHAPE #17 |
| vs-macwhisper | Compare › Dictation and launcher | Lintel vs MacWhisper | `/en/vs/macwhisper/` | Lintel vs MacWhisper | `/pl/porownania/macwhisper/` | SHAPE #18 |
| vs-aqua-voice | Compare › Dictation and launcher | Lintel vs Aqua Voice | `/en/vs/aqua-voice/` | Lintel vs Aqua Voice | `/pl/porownania/aqua-voice/` | SHAPE #19 |
| vs-apple-dictation | Compare › Dictation and launcher | Lintel vs Apple Dictation | `/en/vs/apple-dictation/` | Lintel vs dyktowanie w macOS | `/pl/porownania/dyktowanie-macos/` | SHAPE #20 |
| vs-raycast | Compare › Dictation and launcher | Lintel vs Raycast | `/en/vs/raycast/` | Lintel vs Raycast | `/pl/porownania/raycast/` | SHAPE #21 |
| alt-granola | Compare › Alternatives | Granola alternatives | `/en/alternatives/granola/` | Granola: alternatywy | `/pl/alternatywy/granola/` | SHAPE #22 |
| alt-otter | Compare › Alternatives | Otter alternatives | `/en/alternatives/otter/` | Otter: alternatywy | `/pl/alternatywy/otter/` | SHAPE #23 |
| alt-fireflies | Compare › Alternatives | Fireflies alternatives | `/en/alternatives/fireflies/` | Fireflies: alternatywy | `/pl/alternatywy/fireflies/` | SHAPE #24 |
| alt-wispr-flow | Compare › Alternatives | Wispr Flow alternatives | `/en/alternatives/wispr-flow/` | Wispr Flow: alternatywy | `/pl/alternatywy/wispr-flow/` | SHAPE #25 |
| alt-superwhisper | Compare › Alternatives | Superwhisper alternatives | `/en/alternatives/superwhisper/` | Superwhisper: alternatywy | `/pl/alternatywy/superwhisper/` | SHAPE #26 |
| best-notes | Compare › Best for Mac | Best meeting notes apps | `/en/best/meeting-notes-apps-mac/` | Najlepsze do notatek ze spotkań | `/pl/najlepsze/aplikacje-do-notatek-ze-spotkan-mac/` | SHAPE #27 |
| best-dictation | Compare › Best for Mac | Best dictation apps | `/en/best/dictation-apps-mac/` | Najlepsze do dyktowania | `/pl/najlepsze/aplikacje-do-dyktowania-mac/` | SHAPE #28 |
| best-follow-up | Compare › Best for Mac | Best follow-up apps | `/en/best/meeting-follow-up-apps-mac/` | Najlepsze do akcji po spotkaniu | `/pl/najlepsze/aplikacje-do-akcji-po-spotkaniu-mac/` | SHAPE #29 |
| docs | Resources › Help | Docs | `/en/docs/` | Dokumentacja | `/pl/dokumentacja/` | new (E §8.2 Phase 2) |
| faq | Resources › Help | FAQ | `/en/faq/` | Pytania i odpowiedzi | `/pl/pytania/` | new (E §8.2 Phase 2) |
| privacy | Resources › Trust + top level | Privacy | `/en/privacy/` | Prywatność | `/pl/prywatnosc/` | SHAPE #6 |
| security | Resources › Trust | Security contact | `/.well-known/security.txt` | Zgłoś problem z bezpieczeństwem | `/.well-known/security.txt` | crawl layer (security.txt) |
| legal | Resources › Trust | Legal | `/en/legal/` | Informacje prawne | `/pl/informacje-prawne/` | SHAPE #10 |
| about | Resources › Company | About | `/en/about/` | O Lintelu | `/pl/o-lintelu/` | SHAPE #8 |
| source | Resources › Company | Source code | `/en/about/#source` | Kod źródłowy | `/pl/o-lintelu/#kod` | SHAPE §4 footer (About anchor) |

There are no index pages at `/alternatives/` or `/best/` (SHAPE A8), so those column headings are not links; the hub is `/vs/`. "Security contact" points to `/.well-known/security.txt` in both languages.

### 4. Deliberate departures from SHAPE-v6 §4 (owner instruction for this round)

1. **JS mega-menu.** SHAPE §4 specified a no-JS `<details>` "Features" disclosure with four items. This round uses button disclosures with JS (keyboard, hover, Escape and inert need it). Without JS the panels stay `hidden`. A production build should either server-render the panels as `<details>` or accept a JS dependency for the menu. The footer sitemap is the no-JS path to every page.
2. **The footer links leaves.** SHAPE §4 says to link hubs and best-of pages only, not individual `vs/` leaves. The footer now lists every page.
3. **More pages than SHAPE §2.** `models`, `integrations` (E §8.3 "Later"; SHAPE Q9), `docs` and `faq` (E §8.2 Phase 2) are in the menus, as asked. They need gate decisions before launch.
4. **Polish slugs** (above, Q13).
5. **Header items.** These are now Product, Compare, Resources and Privacy. The in-page anchors (How it works, Dictation, Models, Integrations) are no longer in the header; the page sections are unchanged.

### 5. Verification (`tools/phase3f.mjs`, Playwright with system Chrome; raw results in `screens/final/results.json`)

| Check | Desktop 1440 | Mobile 390 | Desktop PL | Mobile PL |
| --- | --- | --- | --- | --- |
| CLS: load, open and close every menu, full slow scroll down and back | 0 | 0 | 0 | 0 |
| CSP violations (production-shape hash CSP), console errors or warnings, non-local requests | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| Band box height | 168 | 168 | 168 | 168 |
| Band frames before `load` / per s offscreen / per s in view | 0 / 0 / 60 | 0 / 0 / 61 | 0 / 0 / 60 | 0 / 0 / 60 |
| Sound path `d` changes while live | yes | yes | yes | yes |

**Motion modes** (desktop, band centred, over 1.5 s):

| Mode | Band frames | Page-wide rAF calls | Path is the prerendered static frame |
| --- | --- | --- | --- |
| OS reduced motion | 0 | 0 | yes |
| `?motion=off` | 0 | 0 | yes |
| Paused (stored) | 0 | 0 | yes |

**Keyboard and ARIA** (`keys`): **29 of 29 pass.**

- **Desktop:**
  - Tab reaches the first trigger;
  - Enter opens it;
  - Tab enters the panel;
  - Escape closes it and returns focus;
  - →, ↓, ↓→, column wrap, Home, and ↑ back to the trigger all move as specified;
  - → while a panel is open switches panels;
  - focus leaving the header closes the panel;
  - click toggles it, an outside click closes it, hover opens it and leaving closes it;
  - every `aria-controls` target exists;
  - the focus ring is visible;
  - the status line follows focus;
  - a placeholder click does not navigate;
  - PL swaps labels, `title` and `lang` and survives a reload.
- **Mobile:**
  - the menu button's state, label, `inert` and scroll lock are correct;
  - the accordion opens;
  - the panel scrolls while the page does not;
  - Escape closes and returns focus;
  - every row is at least 44 px tall.

**Source checks:** 0 `style=` attributes in the body, no `setAttribute('style')`, and no literal colours in `band2s.*`, `nav.mjs` or `sitemap.mjs`. Only tokens are used: `--page`, `--ink`, `--sec`, `--acc`, `--acc-text`, `--card`, `--hair`, `--fill`, `--tint`.

**Main-thread cost** of the band, centred, desktop dark (CDP `TaskDuration`, median of three 3 s windows, headless software paint):

| Band | Task ms/s | Script ms/s |
| --- | --- | --- |
| band 2 (G3 build, `?band=2`, measured before this change) | 136 | 10 |
| band2s, band 2 plus the sound path | **144** | **17** |

The path adds about 8 ms/s, about 6 %. Every frame is a short task far below the 50 ms long-task line.

### 6. Lighthouse 13.6, mobile preset, 3 sequential runs (`tools/lh.mjs`, local gzip server)

| Page | Perf / A11y / BP / SEO | FCP = LCP | TBT | CLS | Main thread | Transfer |
| --- | --- | --- | --- | --- | --- | --- |
| `index.html` (median of 3; every run scored 100 in every category) | **100 / 100 / 100 / 100** | 1088 ms | 0 | 0 | 1.63 s | 65 KB |
| `index.html?lang=pl` (1 run) | 100 / 100 / 100 / 100 | 1083 ms | 0 | 0 | 1.52 s | 65 KB |

Results are in `tools/lh-3f-default.json` and `tools/lh-3f-pl.json`. The size is 258 KB raw and 64.3 KB gzip (G3: 66 KB). The four dropped bands saved more than the nav and footer added. On the mobile preset the band is below the fold, so it does not tick during a Lighthouse run. The cost table above is the real band measurement. "Non-composited animations" lists 2 items, as at G3 (the Approve button and Hum's face). It is informational.

### 7. Screens and video (`screens/final/`)

- `desktop-{light,dark}-fold.png` and `desktop-{light,dark}-hero-band.png`. The second is the hero bottom and the band singing, with the band centred and the pointer over it. At that scroll position the band's own Hum is shown; at the first fold it sits out (see known issues).
- `desktop-{light,dark}-mega-{product,compare,resources}.png`, `desktop-{light,dark}-mega-compare-keyboard.png` (focus ring and status line), and `desktop-{light,dark}-mega-{product,compare}-pl.png`.
- `desktop-{light,dark}-footer.png` and `-footer-pl.png`, plus `mobile-{light,dark}-footer.png`.
- `mobile-{light,dark}-menu.png`, `-menu-product.png`, `-menu-compare.png` and `-menu-compare-pl.png` (390 px, DPR 2).
- `mobile-{light,dark}-band.png` and `band-{light,dark}-reduced-motion.png` (the static final frame).
- `band-desktop-{dark,light}.webm`: 6.0 s each, about 1.3 MB, recorded by the CDP screencast (`tools/rec.mjs`). The band Hum is visible, a phrase starts, the pointer sweeps across the band, and a short wheel scroll swells the path.

### 8. How to reproduce

1. `node tools/build.mjs`. This regenerates `index.html` and `tools/sitemap-table.md`.
2. `node tools/serve.mjs 4317`, then open `http://127.0.0.1:4317/prototypes/v7/index.html`. Add `?lang=pl` for Polish chrome, or `?motion=off` for the static frame.
3. `node tools/phase3f.mjs shots|video|keys|checks|cost|all`.
4. `node tools/lh.mjs 'http://127.0.0.1:4317/prototypes/v7/index.html' 3f-default 3`.
5. Quick looks:
   - `node tools/_peek3f.mjs <desktop|mobile> <light|dark> <top|band|mega:<id>|mnav|foot> <out.png> [query]`;
   - `node tools/_cost3f.mjs '<query>'` (the cost method used for the baseline).

### 9. Known issues and open items

- **Polish slugs contradict SHAPE-v6 Q13.** The safe default there is English slugs in both locales. The PL paths here are a proposal for the owner, and they need an ADR and a per-locale `pagePaths` map before they become protected URLs. The Polish labels were written for this menu and have not been reviewed by a native editor.
- **`#pix2` is gone.** "The only band" was read literally: band 5 before Download and the switcher were removed. To bring a closing band back, re-add a `.bslot` with a prerendered band; the hooks in `app.js` still accept any band module.
- **The menu needs JS** (§4.1). Without JS, the footer is the only route to the pages.
- **The band's centre is empty at the first fold** (1440 × 900). This is the G3 handover: while the hero Hum is on screen, the band Hum fades out (`.hum-out`) and the sound path runs through the empty centre. Band Hum appears once the band is in the upper 60 % of the viewport, which is what `hero-band.png` and the videos show. This is the owner's first impression of the only band, so decide: keep the handover, or let the band own Hum and drop the hero perch on viewports where both fit (G3 open item).
- **The G3 tooling is stale.** `tools/capture-bands.mjs` and `tools/capture.mjs` rely on `?band=N`, `#pix2` and the removed orb, so they no longer work against `index.html`. `tools/phase3f.mjs` replaces them for this page, and `src/bands/tools/*` still works for `bands.html`.
- **Placeholder links** (`href="#"`, click cancelled). Lighthouse did not flag them, but production must render real `href`s.
- **The page body is English.** Only the chrome swaps; the band label also has PL copy but is not re-mounted on toggle.
- **The scrim is visual only** (`pointer-events: none`). A click outside closes the panel, and it also reaches whatever is under it on the page.
- **Untested:** Safari, Firefox, real touch devices, VoiceOver (the keyboard and ARIA checks ran in Chrome only).
- **Claims.** Everything in §2 and in the G3 claims list still applies. The new menu descriptions ("Follow-ups prepared for you to approve", "A model on this Mac, or your own account", "Calendars, mail, tickets and chat", "MIT licence, on GitHub") need `Claim` entries before any live build.

## Phase 3g (2026-12-12): Hum's journey and the band that starts from Hum

Owner items 1 to 3. This section replaces the G3 "Two Hums" handover (`syncSit`, `.hum-out`, `.sitout`), the docked mascot of §6 (`.docked`, section moods, sleep after 20 s) and the band Hum of Phase 3f. The logo sections were not touched.

### 1. The white line is gone

The line was `--ink`, which is near-white in the dark theme; the ribbon under it was `--page`. Both are removed. The sound path now uses `--acc` only: a ribbon at .20, a centre line at .60 and an echo at .28, all fading out towards the edges through one gradient. The path is the thread the bars sit on: each bar is centred on it and moves with it, so the two read as one object.

### 2. Band choreography (`src/bands/band2s.js`)

| State | What shows | Cost |
| --- | --- | --- |
| Calm: Hum is not in the band | A row of 4 px dots, no path | 0 frames, the runner sleeps |
| Hum has landed and its seat is fully in view: `sing(true)` | The sound front leaves Hum at 560 units/s. Bars and path wake by distance, with a swell riding on the front (near bars at about 0.1 s, the outer ones at about 1.5 s) | 30 fps |
| Singing | Each syllable travels outward, Hum's mouth opens with the same level (`--amp`), and scroll and pointer still react | 30 fps |
| Hum leaves: `sing(false)` | The source stops, the last sound runs out and the band settles to dots. If it is already off screen it settles at once | then 0 |

- The prerendered markup is still the singing frame (no JS, reduced motion). With motion on, the head script sets `html[data-sb=calm]`, so the first paint is already the dots and nothing jumps when the script mounts.
- The band has no Hum of its own any more. `#band-seat` is a sibling of `.sb`, because `.sb` clips its content.
- `mount(el, { lang, calm })` returns `{ el, sing(on), singing(), unmount() }`. `band2.js` and `bands.html` are unchanged.

### 3. Hum's journey (`Journey` in `src/app.js`)

There is one Hum (`#hum`) and three fixed-size seats: `#mascot-slot` (hero), `#band-seat` (band), `#corner-seat` (inside the footer's back-to-top button).

| Move | When |
| --- | --- |
| hero → band | After 16 px of scroll, once the band seat is in view, or slightly earlier if Hum is about to slide under the nav (this is the mobile case, so the take-off stays visible) |
| band → corner | The band seat is leaving under the nav |
| corner → band → hero | The same on the way up, with hysteresis |
| corner → hero | The button was pressed: Hum waits in the corner while the page scrolls up, then hops straight to the hero seat |

- **The hop.** Hum is moved to the new seat in the DOM and animated from where it was (FLIP), so it stays glued to the seat while the page scrolls. WAAPI, transform only: a ballistic arc on `.hum`, and crouch, stretch, hang, landing squash, rebound and settle on `.hum-sq`. It takes 1.2 to 1.4 s. The arc is capped so the peak stays on screen. A new target in mid-air continues from the current position.
- **Over the nav.** A hop that starts in view passes over the sticky nav (`html.hum-over`). One that starts behind the nav drops out from under it. With a menu open, Hum stays below the nav.
- **The button.** `<button id="totop">`, 56 px (48 px on mobile), EN and PL `aria-label`, 2 px focus ring, an arrow badge, `env(safe-area-inset-*)` offsets. It is `hidden` until Hum has landed, so it is never in the tab order without Hum. It lives in `<footer>`, so the open mobile menu makes it inert, and CSS hides it too. When it disappears after a press, focus moves to the logo link.
- **Reduced motion:** Hum changes seats instantly, the band keeps its static singing frame, the button scrolls without animation. **Paused:** also instant, and the band is frozen.
- **No JS:** Hum stays in the hero. The footer has a plain "Back to top" link to `#top`, which is also there with JS.
- **Removed:** the docked mascot followed the sections and the demos (moods, sleeping). As a button it stays idle and only looks around. Clicks on tabs, models and Connect get a small reaction. The `data-mstate` attributes in `body.html` and `data-ms` on the steps are now unused; they were left because some are in the logo sections.

### 4. Verification

`node tools/serve.mjs 4317`, then `node tools/phase3g.mjs checks|shots|all [port]` (results in `screens/final/results-3g.json`, frames in `screens/final/3g-*.png`). `node tools/_hop3g.mjs <desktop|mobile> <band|corner|hero> <out.png> [port]` draws a film strip of a hop.

- Every check passes at 1440 × 900 and 390 × 844: arc, squash and stretch, landing position, silence before landing, reveal by distance, gluing during scroll, the button by keyboard, click and tap, focus after the press, rapid scrolling, reload and `#download`, paused, reduced motion, no JS.
- CLS is 0 over the whole journey, up and down. 0 console errors or warnings, 0 outside requests.
- Lighthouse 13.6 mobile, median of 3 (`tools/lh-3g-default.json`): **100 / 100 / 100 / 100**, FCP = LCP about 1.1 s, TBT 0, CLS 0. Transfer 68 KB (3f: 65 KB).
- Main thread with the band singing, desktop: about 147 ms/s of task time, 19 ms/s of script (one 3 s window; 3f: 144 and 17).

### 5. Known issues

- **The button does cover text on mobile while the page scrolls.** The content column leaves 20 px at the side, so a 48 px button overlaps the last 36 px or so of it. At the end of the page nothing is under it. Avoiding the overlap entirely would mean hiding the button while scrolling down.
- **Mobile, stopping right at the trigger point:** the band seat is at the bottom edge then, so Hum lands partly below the fold. The band waits, calm, and the reveal starts when the seat scrolls into view.
- `env(safe-area-inset-*)` is 0 until the page sets `viewport-fit=cover`, which would need side padding everywhere; not changed here.
- `tools/phase3f.mjs` (`shots`, `video`, `checks`) looks for the old band Hum (`#pix1 .sb2-hum`) and is stale for the band; its `keys` part (menus) still works and passes 29 of 29. The 3f band screenshots and videos still show the white line.
- Older than this phase: at 390 px the hero's "Skip" button is cut off at the right edge. **Fixed in Phase 3h** (§8 there).
- Only tested in Chrome, with emulated touch. Safari, Firefox, real devices and VoiceOver are open.

## Phase 3g integration (2026-12-12): real logos in the models and integrations sections

**Wired (`src/body.html`, `src/style.css`, `tools/build.mjs`).** All logos are inline `<symbol>`s in the existing sprite, so there are no runtime requests (0 outside requests, 0 `style=` attributes).

- Brand colors at rest (not only on hover any more). Claude, Linear, Jira and Zoom: `currentColor` plus `.logo-claude|linear|jira|zoom` from `assets/logos/logos.css` (Claude and Jira use the contrast tint on one theme, see LOGOS.md). ChatGPT, Notion, Ollama, OpenCode, **Apple** (Apple Calendar and Apple Mail, tile and marquee) and **llama.cpp** (built-in model tile): `.logo-themed`, `#FAFAFA` on dark and `#111111` on light.
- Gmail, Google Calendar, Google Meet, Outlook (Calendar and Mail), Teams and Slack are the multi-color official marks from `assets/logos/color/`, inlined as symbols by `build.mjs` (`multiSymbol`). Their internal ids are prefixed `lg-<slug>-` (Outlook and Teams used `a`, `b`...; no duplicate ids on the page). On light they sit on a white tile (`--mc-bg`), on dark on the normal tile fill; in the marquee they get a 3 px white chip on light.
- The old hover-only `brand-colors.json` classes (`.b-*`) are no longer generated. `logos.css` is inlined without its `.logo-mask` rules (those would request files). The names stay in text next to every mark; tiles remain `aria-hidden`.
- Hover and keyboard focus (`.mt:hover`, `.it:hover`, focus-within): the mark lifts 1 px with a soft `drop-shadow`; transform and filter only, off under `prefers-reduced-motion`.
- The llama.cpp attribution required by LOGOS.md is **still not on any page**; add it to the credits or legal page before launch.

**Captures** (`node tools/phase3g-integ.mjs`, needs `serve.mjs 4317`) into `screens/g3g/`, results in `screens/g3g/results.json`:
- Hum journey (hero, hop into the band, landed, singing, corner, click on back to top, back in the hero): PNG frames and `journey-<desktop|mobile>-<light|dark>.webm` (desktop 1440 × 900, mobile 390 × 844, about 10 s each).
- Logo sections: `logos-models-*`, `logos-integrations-*`, `logos-grid-*` for both viewports and themes, `logos-hover-*` (desktop).
- Reduced motion: `reduced-desktop-*` and `reduced-mobile-*` (hero, band, corner, after click).

**Results.** 0 console errors or warnings, 0 outside requests, CLS 0 in every journey and logo run, and every journey ends at `scrollY` 0. `node tools/phase3g.mjs checks` still passes in full (the Hum journey is intact).
Lighthouse 13.6 mobile, median of 3 (`tools/lh-3g-integ.json`): **Performance 100, Accessibility 100, Best Practices 100, SEO 100**, FCP = LCP 1.12 s, TBT 0, CLS 0. Transfer 72 KB (before this change: 68 KB), `index.html` 283 KB.

**Cautions.** Zoom is the cropped wordmark and stays small (30 × 8 px) in its tile. The multi-color marks are svgl copies, not the owners' own kits (LOGOS.md gap 4). Slack is now the colored mark; the Slack brand guidelines are met only if the colored version is the official one.

## Phase 3h (2026-12-12): monochrome marquee, all providers and integrations, launch checklist

Owner decisions after G3c. Where this section differs from the G3 and 3g sections (logo treatment, model and integration lists, "Wordmark marquee (40 s loop, Pause)" in §3), this one is right.

### 1. One source for the names

`src/catalog.mjs` holds every model, call app, integration and automation on the page, with its logo, its text and the app's real status. `tools/build.mjs` renders the sections from it and writes `tools/launch-checklist.md`, the lines in **SHAPE-v6 §6.1**. The status is never printed on the page. To add or rename something: edit the catalog, build, copy the line into SHAPE §6.1; `phase3h.mjs checks` fails until it is there. The build also fails if a Zapier, Make or n8n count is not the one in `FACTS-app.md` (f).

### 2. Marquee

- Monochrome again, as in 3f: root logo files in the text colour (`--sec`). Pointing at an item makes it `--ink`; no brand colour. The cards keep their brand colours.
- It shows the 12 integration cards plus Zapier, Make, n8n and MCP. **Zoom, Google Meet and Microsoft Teams left the strip**: they are call capture, not integrations. The loop is 56 s (was 40 s for fewer items).
- The visible Pause button is gone. The strip pauses on hover, on keyboard focus, off screen and with the global motion toggle. Reduced motion: static.
- "Pause animation" / "Wstrzymaj animację" is clipped away until it has focus, stays in the tab order and carries `aria-pressed`. Focus alone holds the strip; a press pauses it for good, a second press resumes it, even while focused. Pressing it during a global pause turns motion back on, as the old button did. It is never `hidden`, so with reduced motion it is still there although nothing moves.
- It sits outside the `aria-hidden` strip and keeps its full size while clipped: resizing it on focus caused a small layout shift.
- Touch screens have no hover and usually no Tab key. There the header and footer motion controls are the way to pause it.
- The play state is now a class; the inline `animation-play-state` that REVIEW-3f flagged is gone.
- The hero and dictation controls behave as before. Only the layout of the hero controls changed (§8).

### 3. Models

17 options in one radio group with three labelled groups: "On this Mac" (4), "Your account" (4 cards, 8 chips) and "Any OpenAI-compatible endpoint" (1). One "Available" per group replaces one per tile. Arrow keys walk all 17 and wrap, there is one tab stop, and Hum still reacts. LM Studio and MLX are cards (H §5a proposed chips). MLX has no usable logo and shows its name. The endpoint has its own sentence in the Settings mock about where the transcript goes.

### 4. Integrations

- "Records your calls, no bot": Zoom, Google Meet, Microsoft Teams, without a Connect button.
- "Your follow-ups": the 12 cards of H §5b. Outlook Calendar and Outlook Mail are now one "Outlook" card.
- "Automations": Zapier (10,000+ apps), Make (3,500+ apps), n8n (2,000+ integrations), Webhooks, MCP. The counts are the platforms' own figures.
- An "Also" row with 12 names as text, then "See all integrations" to `/en/integrations/` (`/pl/integracje/` in PL), a placeholder link like the others.
- FAQ ("Which models…", "Which apps…", "What leaves my Mac?"), the privacy bullet, the leads and the menu descriptions follow the new lists.

### 5. Credits

The footer carries "llama.cpp logo: github.com/ggml-org/llama-brand" as plain text, and a trademark line that names OpenAI. **The legal page must carry both too** (SHAPE §6.1). The Google Drive logo is not shown, so its attribution is not needed.

### 6. Polish

Only the header, the footer, the menu and the new pause button have PL strings, including their accessible names (§8). **The page body is still English only**, so the new section copy has no Polish yet.

### 7. Closed

**G3c open question 2 is closed:** the back-to-top button stays visible on mobile. The owner accepts the slight overlap. No code change.

### 8. Fixes after REVIEW-3h

- **B1, hero Skip at 390 px.** The button row was called `.grp`, like the bordered "Compare Lintel" list, and took its `overflow:hidden`, border and background. It is now `.ctl-row`. Up to 639 px the hint has its own line above the buttons, so a longer hint no longer moves them.
- **B2, marks on the dark tile.** Zoom `#548DFF` (3.91:1), Make `#B075E3` (3.83:1) and Linear `#7E88DB` (3.79:1) are dark-theme tints, measured on the card tile `#373430`, not on the page. Light is unchanged. Details in LOGOS.md, "Dark card tile".
- **B3, header names in PL.** The home link and both navs use `data-aria-en/pl`. The motion and theme buttons also depend on state, so they carry `data-aria-<state>-<lang>` and `relabel()` in `app.js` picks one. The English names did not change. New PL strings, not yet reviewed by the owner: "Wstrzymaj ruch", "Wznów ruch", "Motyw: systemowy / jasny / ciemny. Zmień motyw", "Lintel, strona główna", "Menu główne".
- **Nit 3, FAQ "Can I stop the motion".** It now says that on a phone or in a narrow window the pause button is inside the menu, and names the footer setting.
- The other nits are unchanged.

### 9. Verification

`node tools/serve.mjs 4317`, then `node tools/phase3h.mjs checks|shots|all` (results and captures in `screens/g3h/`).

- After the fixes, all 58 checks of `phase3h.mjs checks` pass at 1440 × 900 and 390 × 844: marquee states, the pause button, the keyboard path, names against SHAPE, no duplicate ids, no overflow, 0 outside requests, 0 console errors, CLS 0.
- `phase3g.mjs checks` passes in full (Hum's journey is intact), `phase3f.mjs keys` 29 of 29.
- The fixes were probed in Chrome: Skip, Replay and Pause fully visible at 390, 360 and 320 px before and after Skip, also with reduced motion; mark contrast read from the rendered colours in both themes; header names through language, pause and theme changes at 1440 and 390 px.
- Lighthouse 13.6 mobile, median of 3 after the fixes (`tools/lh-3h.json`): **100 / 100 / 100 / 100**, FCP = LCP 1.26 s (3g: 1.12 s), TBT 0, CLS 0.
- `index.html` is 320 KB (3g: 283 KB), transfer 84 KB (3g: 72 KB). Only the 37 logo symbols the page uses are inlined.

### 10. Open

- Nothing here changes what the app can do: most of these names are not built (SHAPE §6.1).
- New copy to check against the app: the descriptions of LM Studio, MLX, Google Gemini, Asana, HubSpot, Salesforce, Webhooks and MCP, and the endpoint sentences.
- The monochrome marks go against several brand guidelines (LOGOS.md, Phase 3h) and need the owner's acceptance.
- Make's count was read by a fetch tool only, and its page also says 3,000+; n8n's pages give several figures (FACTS (f)).
- The Zoom wordmark is still small in its tile (30 × 8 px).
- The captures in `screens/g3h/` are from before the §8 fixes.
- Chrome only, with emulated touch. No Safari, Firefox, real device or VoiceOver test.
- `tools/capture.mjs` clicks integration tiles by position and was not updated for the new order.
