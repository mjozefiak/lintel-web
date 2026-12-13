# Prototype v7b: kinetic editorial, alive homepage (EN)

Date: 2026-12-11. Branch `feat/redesign-prep`, not committed by this agent. File: `index.html`, a single self-contained page with inline CSS and JS, system fonts only and no external requests. Screens and videos are in `screens/`. Copy is **English only; Polish is deferred** (no PL strings were written; the language link points to `/pl/` as a placeholder).

v7b is the contrasting sibling of v7. It is bolder and more editorial: very large, tight display type (800 weight, −0.045em), kinetic section headings whose two lines slide in from opposite sides as you scroll, a scroll-pinned three-step story, a big ticker band, and a large mascot that starts in the hero and then **follows the reader** (docked bottom right at ≥1400 px, docked into the nav bar below that).

## What is on the page

| Section | What moves / reacts | Rest state (no JS, reduced motion, Skip) |
| --- | --- | --- |
| Hero | H1 (static text, LCP) with a blinking block caret; on scroll it eases up and fades (CSS `scroll()` timeline). Magnetic "Download for Mac" button follows the pointer by a few px. | Same text, no movement |
| Hero stage | **A meeting turning into follow-ups in real time.** Transcript lines stream in (`Recording 16:xx` counter), each commitment is underlined as it is said, and **its action card slides in immediately** (Jira ticket, Google Calendar invite, Gmail email). A pill moves Listening → Follow-up found → Writing notes… → Ready · 3 actions. A fake pointer then clicks **Send** and the card flips to Sent. Loops while visible; Skip / Replay. The visitor can take over: pick a time chip, then "Add and Invite 2 People", "Create in Jira", "Send". | All lines and cards, pill "Ready · 3 actions", cards awaiting the click |
| Ticker | 46 s marquee: Recap email · Gmail · Invite · Google Calendar · Ticket · Jira · Message · Slack · Issue · Linear · Page · Notion | Static row |
| How it works | **Scroll-pinned** (330vh, `position: sticky`): 01 Record (pill "Meeting in Google Chrome · Record") → 02 Notes → 03 Follow-ups, giant numerals, app-style step rail (3 px bar + tint), progress bar on a CSS `view-timeline`. | Three steps stacked, all visible |
| Dictation | Hold-to-talk key (`fn`, works with pointer and Space/Enter): raw speech streams in grey with the filler words, they are struck through, then the clean sentence "lands" word by word; HUD pill Listening → Tidying up → Pasted. Autoplays and loops while visible. | Clean sentence, pill "Pasted" |
| Meeting notes | App window (sidebar, title, "On this Mac", tabs Notes / Transcript / My notes); in Transcript, "Marek? heard at 10:21" with Yes / No renames Speaker 4. | Notes tab |
| **Works with your models** (new) | Editorial list: llama.cpp, Ollama (on your Mac); Claude, ChatGPT, OpenCode (through your own account), each "Available". Rows are toggle buttons; the name slides on hover, the mascot looks at the hovered row, and the settings mock ("Notes are written by …") and its footnote update. | llama.cpp selected |
| **Integrations** (new) | GitHub-style pixel band ("follow-ups approved · one example year"): staggered twinkle, cells light up under the pointer. 10 tiles with neutral monograms, all "Available": Apple Calendar, Google Calendar, Outlook Calendar, Apple Mail, Gmail, Outlook Mail, Jira, Linear, Slack, Notion. Hover lift. | Static band and tiles |
| Privacy | Five big statements that rise in on scroll (`view()`), consent line. | Visible |
| Launcher | Glass panel: ⌥ + Space keys press, the query "harbor" types, the selection bar glides down the rows; facts (16 ms, 7 ms, 36 MB, measured 2 Nov 2026). | Query "harbor", first row selected |
| Compare | Three cards (Granola, Wispr Flow, Raycast) with hover lift and arrow nudge. | |
| FAQ | `<details>`; answers updated for models and integrations. | |
| Download | Huge closing line, magnetic CTA, version, SHA-256 (fixture). | |

Every section also changes the mascot's mood when it crosses the middle of the viewport (how → listening/thinking/acting per step, dictation → listening, notes/models/compare → thinking, integrations/launcher → acting, download → done, footer → sleeping). After 15 s without input it falls asleep (closed eyes, floating "z"); any input wakes it. Four quick clicks on it make it dizzy (error pose) for 1.8 s.

## Mascot slot contract (for the mascot-v2 integration)

- One element: `<div id="mascot-slot" data-state="idle" data-variant="orb">` inside `<div class="mdock" id="mdock" aria-hidden="true">`. The dock owns position and size (fixed, transform-only, hero → dock); the slot owns only the drawing.
- **State:** `data-state` ∈ `idle | listening | thinking | acting | done | sleeping | error`. All page logic goes through `window.LintelMascot.set(state)`.
- **Gaze:** custom properties `--lx` and `--ly` on the slot, each −1…1 (pointer tracking, or a demo target via `LintelMascot.lookAt(el)`).
- **Loading another mascot:** `#mascot=a|b|c|d` in the URL (also on `hashchange`) runs `import('../../mascot-v2/<v>/index.js')`, i.e. `docs/redesign/mascot-v2/<v>/index.js`. The module must export `mount(slot, {state, variant, motion})`; it may return `{setState(s), look(x, y), destroy()}`. If the module is absent or the import fails (always under `file://`), the fallback orb stays, silently. Without the hash nothing is requested.
- **Fallback orb:** inline SVG, 2.2 KB raw / 0.7 KB gzip, plus 7.4 KB / 2.0 KB gzip of CSS. Warm-black body (`#26221E` dark, `#191610` light) with a rim and the brand ring (60° cut, the error pose widens it to 120° in the error colour), ink sclera, warm-black pupils with a white highlight, brows, five mouth shapes. Poses: `screens/mascot-{light,dark}-{state}.png`. All motion is `transform`/`opacity`, with separate groups for blink, breathe, tilt, nod, hop and squash so they never fight.

## Measurements

### Lighthouse 13.6, mobile preset (median of 3)

LH_TABLE_PLACEHOLDER

### Other checks (Playwright 1.65 with the cached Chromium 1200 build; scripts in `/tmp/v7b-build/h/`, not committed)

| Check | Result |
| --- | --- |
| LCP element | `H1#h1` at 1440 and at 390 (PerformanceObserver). At first the 390 LCP was the lead paragraph; fixed by keeping the H1 one text block (`<br>`, not block spans) and shortening the lead |
| CLS during a full wheel scroll, motion on | CLS_PLACEHOLDER |
| Horizontal overflow | none at 1440 and 390 (`scrollWidth == innerWidth`); sections use `overflow-x: clip` (not `hidden`, which would break `sticky` and `view()`) |
| Console / page errors | none |
| axe-core 4.14 (wcag2a/aa, 2.1/2.2 aa, best-practice) | **0 violations** in light and dark at 1440 and 390, with Notes and Transcript tabs. Two fixes were needed: decorative numerals moved to CSS `content` (they failed contrast while `aria-hidden`), recording timer in ink, launcher selected row text in ink |
| Reduced motion (`reducedMotion: 'reduce'`) | `data-motion=off`, **0 running animations**, **0 hidden reveal targets** (every `.h-item`, transcript line, word, `.rv`, step has opacity 1), the How section is stacked (not pinned). The only DOM changes while scrolling are mascot state/caption updates, by design (a state change is information, not motion) |
| Pause control (nav ⏸, footer "Pause motion") | after clicking: **0 running time-based animations, 0 DOM mutations in 3 s**; label switches to "Play motion"; persisted in `localStorage`; resuming restarts the loops. Scroll-driven effects stay (they move only when the user scrolls) |
| Network | 1 request (the document; favicon is a `data:` SVG). Even `#mascot=a` adds only the one relative module request |
| `style="` in markup | 0. Script writes only custom properties (`--lx/--ly`, `--cx/--cy`, `--sy`, `--mgx/--mgy`, dock vars) through `style.setProperty` (CSSOM), as research F §5 allows; production CSP must allow that |

### What the motion costs

| Item | Bytes |
| --- | --- |
| Whole page | 134.9 KB raw, 30.7 KB gzip (v6c: 84.6 / 18.5) |
| All CSS | 54.9 KB raw, 12.1 KB gzip |
| All JS (inline, motion + demos + theme) | 23.6 KB raw, 7.1 KB gzip; head script 0.4 KB |
| Mascot SVG + CSS | 9.6 KB raw, 2.7 KB gzip |
| Pixel band (364 cells) | 4.3 KB raw, 0.3 KB gzip |
| DOM | about 1,560 elements |

MOTION_COST_PLACEHOLDER

## Deliberate deviations (do not file as bugs)

1. **Owner override at G2 vs `FACTS-app.md` §b and §c:** every model (llama.cpp, Ollama, Claude, ChatGPT, OpenCode) and every integration (Apple/Google/Outlook calendars, Apple Mail, Gmail, Outlook Mail, Jira, Linear, Slack, Notion) is shown as **Available**, with no Coming/Soon badges, and the hero cards name Gmail, Google Calendar and Jira. FACTS says no connector exists in code, only Claude Code and local models ship, and Ollama is not mentioned at all. **This must be reconciled with the claims registry before any `SITE_LIVE` build.** Third-party marks are plain text wordmarks or two-letter monograms on the neutral `fill` tile; no official logos.
2. **DIRECTION §9** (no autoplay stories, no scroll reveals, no pinning, loops stop after 5 s): overridden by the G2 "alive" request. Kept from §9: transform/opacity only, every loop has a pause control, reduced motion gives the final frame, CLS stays 0, the H1 is never animated in, and nothing hides content unless JS is running the sequence (with a CSS failsafe that reveals after 4 s if JS never starts).
3. **DIRECTION §10** (no theme toggle): a System / Light / Dark toggle is in the nav and footer, as in v6c (a one-line head script avoids a flash; it needs a CSP hash).
4. **DIRECTION §5** (monospace only for timestamps and SHA; headings 600/700): v7b uses mono eyebrow labels with a blinking block cursor (github.com style), and 800-weight display type.
5. **DIRECTION §8.5** (no model names in mocks): the settings mock names the chosen model, because the section is about model choice.
6. **DIRECTION §6** (no shadows on page cards): hover lifts use transform plus an accent outline layer that fades in; no animated `box-shadow`. The kbd keys use a static 3D `box-shadow` that changes on press (not animated).
7. Ticker and numerals were outlined (`-webkit-text-stroke`) in the first build; the variable system font shows its overlapping contours through the stroke, so they are solid secondary and tint now.

## Copy rules kept from FACTS / REVIEW

"Local first, your call"; recordings sentence in the scoped FACTS wording; "No bot joins" with the consent line; "Through your own … account" (never "Lintel asks first"); the "Nothing is sent, booked or created until you click." trust line only on action surfaces (hero stage, integrations); no "nothing leaves this Mac". Grep for `coming|soon|planned|not available|asks first|sent anywhere` returns nothing in copy.

## Screens and videos (`screens/`)

VIDEO_PLACEHOLDER

- `{desktop,mobile}-{light,dark}-full.png`: whole page, final state (`?motion=off`; full-page captures cannot show scroll-driven states correctly).
- `…-fold.png`, `…-hero-live.png` (cards arriving), `…-hero-approve.png` (pointer clicking Send), `…-how-pinned-step3.png`, `…-dictation-live.png`, `…-models.png`, `…-integrations.png`: viewport shots with motion on. Mobile shots are @2x.
- `mascot-{light,dark}-{idle,listening,thinking,acting,done,sleeping,error}.png`: the fallback orb's poses at hero size.

Recording method: Playwright's `recordVideo` writes no file with the cached Chromium 1200 build (the installed Playwright expects 1254), so the videos are CDP `Page.startScreencast` JPEG frames sampled at 25 fps and encoded to VP8 WebM by Playwright's bundled ffmpeg (`pipe:0`). Headless Chrome draws no pointer, so the recording script injects a grey dot that follows the pointer; it is not part of the page. Each file was checked by loading it in a `<video>` element (duration, size, a non-black frame).

## Open items

- The owner override on availability (deviation 1) versus the claims registry and FACTS.
- Polish copy.
- Lighthouse ran on a heavily loaded shared machine (load average 25–40); rerun on a quiet one.
- Safari/Firefox: `animation-timeline` falls back to IntersectionObserver reveals and a class-based dock (checked by code path, not in a real browser).
