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
