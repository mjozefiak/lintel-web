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
