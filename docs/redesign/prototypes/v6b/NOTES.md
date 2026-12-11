# v6b prototype: an editorial timeline of one meeting

File: `index.html` (EN homepage, one self-contained file: inline CSS and JS, no external requests, system font stack, a `data:` favicon). Screens are in `screens/`: `{desktop,mobile}-{light,dark}-{fold,full}.png`, with desktop at 1440×900 and mobile at 390×844 @2x. Date: 2026-12-11. Composition: `COMPOSITIONS.md` § v6b.

## Measurements

Lighthouse 13.6.0 (local `node_modules/.pnpm/lighthouse@13.6.0`), default mobile preset (Moto G Power emulation, simulated slow 4G and 4× CPU), 5 runs against Playwright's Chrome for Testing 1200 (`--headless=new`). It was served from `http://127.0.0.1` by a small Node static server with gzip that returns 404 for anything that is not a file, so `/robots.txt` is a real 404. Lighthouse sees the light theme only.

| Metric                                 | Result                                                |
| -------------------------------------- | ----------------------------------------------------- |
| Performance / Accessibility / Best Practices / SEO | **100 / 100 / 100 / 100**: all 5 runs of run A |
| LCP                                    | **0.87 s** median of run A (0.85 to 0.88 s)            |
| CLS                                    | **0** in every Lighthouse run. Playwright: 0 at 1440 dark and at 390; 0.00003 once at 1440 light (sub-pixel) |
| TBT                                    | **0 ms** median of run A (0 to 2.5 ms)                 |
| LCP element (PerformanceObserver)      | **`H1#h1`** at 1440 and 390, light and dark            |
| HTML                                   | 63.4 KB raw, 14.6 KB gzip                             |
| DOM elements                           | 671                                                   |
| `[style]` attributes                   | 0 on load and 0 after Replay                          |
| Horizontal overflow                    | None at 1440 or 390 (`scrollWidth` equals the viewport), including with the mobile Menu open |
| First beat (pill) bottom at 1440×900   | 783 px, inside the 900 px fold                        |
| axe-core 4.14 (WCAG 2.0, 2.1, 2.2 A/AA) | 0 violations at 1440 and 390, light and dark. Checked twice: as shipped, and with `inert` and `aria-hidden` removed so the mock text is included. The second pass found and fixed a dark contrast failure in the launcher's selected row |

**The two Lighthouse runs.**

- **Run A** was 5 runs on a quiet machine. It is the reliable baseline.
- **Run B** was a rerun after the last fixes, which changed CSS only: the header is no longer sticky, the mobile toggle is fixed, the H1 has a nowrap span, the Notes window uses `min-height`, and the launcher's selected-row text is darker. Run B happened while the parallel v6a and v6c agents held the load average at 45 to 55. Its Performance was 99, 100, 100, 91 and 97; LCP was 1.1 to 1.6 s and TBT 29 to 347 ms. Accessibility, Best Practices and SEO stayed at 100 and CLS at 0.
- Run B's spread is CPU contention, not the page: the page runs no script at load beyond the theme line and two listeners. **Rerun on an idle machine before comparing the variants.**

The scripts are in the scratchpad (`orch3/v6b/serve.mjs`, `shoot.mjs`, `axe.mjs`). `shoot.mjs` checks:

- A theme override survives a reload, on both the desktop toggle and the mobile Menu toggle. Dark is already applied at `DOMContentLoaded`, so there is no flash.
- Skip, clicked 500 ms into Replay, removes every play class and returns focus to Replay.
- Replay ends on the final frame.
- Under reduced motion, Replay does not start a sequence.

**Note for the orchestrator:** the scratchpad `orch3/` is shared. My first run edited, with `sed`, and then executed a sibling agent's `orch3/shoot.mjs` and `serve.mjs`, which may have re-shot that agent's screens. After that, all v6b files live in `orch3/v6b/`.

## Design rationale

- **Hero is type only, centred** (v6b). It holds the H1 "The meeting ends. / The follow-ups are ready.", the sub-line, "Download for Mac" with the Beta label, the requirements line, and the dictation line with "See Dictation". The H1 uses `<br>`, not block `<span>`s: with spans the LCP element was a `SPAN`, not the `H1`.
- **The timeline is the core of the page.** It has 5 beats with the labels First / Then / Then / A moment later / When you click, and no clock times (review S11). Each row is: label plus mascot placeholder | rail node | beat text | one app component.
  1. A meeting starts: the prompt pill "Meeting in Google Chrome · Record · ×" (`ui.pill/prompt`).
  2. The meeting ends: the closing-ring pill, with "Writing notes" and then "Finding actions" (`ui.pill/working-hover`, `ui.ring/processing`, and `actions.js` `procHover`). It uses an ink arc on a hairline track with a quiet core, not accent.
  3. The notes are written: the Notes window for "Harbor sprint planning" (`notes.preview/meeting-notes`). It has Open and Copy, the Notes / My notes / Transcript tabs, Summary, Decisions, and Action items with the golden's exact strings and its 48 px document indent.
  4. 3 follow-ups are ready: the pill "Ready · 3 actions · Open" (`ui.pill/message-done` pattern) above the Actions tab. That tab shows "3 actions · 1 needs you / Check each one, then approve it.", the open mail card (evidence, To/Subject/Message, "Sends from …", Send / Open as Draft / Dismiss, ⌘↩), two collapsed rows (design review, crash reports) and the trust line. Anatomy and strings come from `lintel-actions` (`.ac`, `.ev`, `.fg`, `.cacts`, `.trust`).
  5. You approve the email: the pill "✓ Sending in 10 s · Undo" (`ui.pill/message-undo` pattern; claim `actions-undo`, `gated`) and the trust line.
- **Then:** Dictation (the live-wave pill, a field with the typed result, and the "Tidy up my text" card copied from `dictation.tidy-up/standard`) → Local first (the `onboarding.privacy` icon list in grouped rows) → Launcher (`lintel-brand` panel metrics: 56 px field, 26 px section headers, 40 px rows, 3 px selection bar, 32 px kbd footer; glass, with an opaque card on mobile and as the `@supports` fallback; three Facts with `measuredOn`) → Compare (link rows) → FAQ (`<details>`) → Closing CTA (release line and SHA-256 in mono) → Footer (SHAPE §4: three columns, then the bottom line "No cookies. No trackers. No third-party requests.").
- **Motion.** Every beat is server-rendered in its final state, and nothing plays on load or on scroll. **Replay** (above the timeline) plays the beats in order: classes are toggled on `.tl` and `.beat`, and only `opacity` and `transform` change. The beats start at 150, 1000, 1900, 2900 and 3900 ms and the run ends at 4.5 s, inside `sequence-max`. The ring sweeps 2 × 1.1 s, and the action rows stagger by 80 ms. **Skip** takes Replay's exact grid cell, so swapping them causes no layout shift. Reduced motion shows the final state at once. An `aria-live` line announces "Playing" and "Showing the final state".
- **Theme.** Dark tokens sit on `:root`, and light comes from `prefers-color-scheme` or from `[data-theme="light"]`. A tiny inline head script (try/catch around `localStorage`) sets `data-theme` before first paint. The toggle has three states (System / Light / Dark) and its selected state is drawn from `html[data-theme]` in CSS, so the control never flashes. In production the script needs a CSP hash.
- **Mobile (below 640 px).** Each beat stacks as label row, text, component. The action beat shows only the open card, without the window chrome, header, collapsed rows or kbd hint, and with the field labels above the inputs. Nothing is drawn with `scale()`. The pill text truncates with an ellipsis, as the app does (`prompt-long-name`). Header: logo, Download and a `<details>` Menu that holds the language switch and the theme toggle.

## Deviations from the goldens and the tokens

- **Pill surface.** The app pill floats over the desktop and has no page token. The prototype uses `surface.card` (white) in light and `surface.window` in dark, plus a hairline and `shadow.mock`. The light golden is a warmer off-white.
- **The 10 s undo pill** reuses the `message-undo` golden (check, text, Undo chip in `fill`). The actions prototype's toast is an inverted ink capsule; I followed the golden.
- **Action card.** Its border is `inset 1.5px accent` with no drop shadow, because the site has no coloured shadows. The prototype's `--warn`, `--ter` and `--group` are mapped to tokens: "Needs you" is ink semibold with an `status.attention` dot (status colour on the glyph only), `--ter` becomes `text.secondary`, and `--group` becomes `surface.card`.
- **The processing-ring track** uses `line.hairline` (ink at 11 %) as the nearest token to the golden's faint grey track.
- **Launcher icon tiles** are `fill` tiles with ink initials. The brand prototype uses arbitrary inline colours, which would be new colours and inline styles.
- **Window traffic lights** are three `fill` dots (DIRECTION §4).
- **Launcher selected row:** the secondary text ("Application", ⌘1) is ink, not secondary. Secondary on `tint.launcher` over glass fails AA in dark.
- **The header is not sticky** (SHAPE §4 does not ask for it, and v6b says nothing is sticky).
- **Mock type** follows the app sizes (14 px rows, 12 to 13 px secondary, 12 px floor), not the golden's @2x pixels.

## Copy: strings I wrote (not literal from BRIEF, SHAPE, goldens or `actions.js`)

- Timeline H2 "One meeting, start to finish" and its lead.
- The beat texts: "Lintel sees the call and asks before it records. Click Record, or let it pass.", "The ring closes while Lintel writes the notes on your Mac, then looks for the follow-ups.", "A summary, the decisions, and the action items…", "The recap email, the invite, the ticket. Each card shows who said it and the sentence it came from.", "You check it and click Send. For 10 seconds you can still undo it."
- Mail card fixtures: the subject "Harbor release freezes on Friday", the message body, `support@harbor.example`, and "Sends from kasia@harbor.example (Google)". "You" is assumed to be Kasia. The row metas "Email · Gmail", "Event · Google Calendar · Piotr" and "Ticket · Jira · Ola, due Thursday". The quote "I’ll send the freeze notice to support today." follows COMPOSITIONS.
- Dictation H2, lead and bullets; Local first lead and the two sub-lines; the launcher lead and fact labels; the Compare lead; all FAQ answers; the closing H2 "Your next meeting can end with the follow-ups done"; the footer tagline.
- **Illustrative values:** "Version 0.3.0 beta · 14 January 2027" (from BRIEF's example) and the SHA-256 line are placeholders. In production they come from `lib/release.ts`.

## Claims to register or verify before any of this copy ships

- `gated` (actions-v1): `actions-prepare`, `actions-evidence`, `actions-approve`, `actions-undo` (the 10 s), and the connector names Gmail, Google Calendar and Jira in the mocks and in the FAQ list.
- "Does a bot join my call? No…" depends on `no-bot`, which is a hard **verify** gate.
- "English and Polish" depends on `languages` (**verify**).
- "Dictations are saved on this Mac, encrypted" depends on `encrypted-at-rest`.
- Claude as an optional notes writer depends on `writer-choice` plus the Claude exception in `demos-content.test.ts`. Claude is named only in Local first and in the FAQ, never in the hero or the mocks. "OpenCode and ChatGPT" appear only in the FAQ, tagged **Next** (planned).
- The FAQ sentence "If you choose Claude to write the notes, the meeting text goes to it" states what is sent. This is an assumption and needs confirming in the app.
- "Hold the shortcut and talk" names no specific key. Check that the claim matches the app's default.
- Audio retention (Q11) is avoided: the page says only "saved on this Mac, encrypted".

## Known gaps

- EN only. The PL link, `hreflang` and slugs are placeholders, and all internal links point at future paths that return 404 locally.
- Mascot: five dashed **PLACEHOLDER** boxes, 56 px, `aria-hidden`, with the pose named in the caption: listening, thinking, thinking, acting, done. No pose art and no ambient motion yet.
- The Features `<details>` dropdown and the mobile Menu open over the content (absolute positioning, no layout shift). They close on Escape or an outside click; there is no full menu-button keyboard pattern.
- Lighthouse runs the light theme only. Dark is covered by axe and by eye.
- The mocks are `inert`. Their buttons are `<span>`s, so the cards are not interactive (by design: v6b is a story, not a demo).

## Open questions

1. **Five beats with four poses.** The composition table has 5 beats, but the wireframe and the pose set have 4. I used listening, thinking, thinking, acting, done. Should "notes are written" merge into "meeting ends", leaving 4 beats with 4 poses?
2. **Beat 1 versus the `listening` pose.** The prompt pill appears before recording starts, while `listening` means "Recording". Should the beat show the live pill instead, or should the pose change?
3. **The fold.** At 1440×900 only the first beat's pill and text are above the fold. Is that enough proof, given COMPOSITIONS' conversion risk?
4. **The trust line** appears twice, in the card and as the beat 5 text. Should one of them go?
5. **The undo pill** follows the app golden; the actions prototype's toast is an inverted capsule. Which one is right?

## Review fixes (2026-12-11)
Copy-only: removed "Lintel asks first", scoped audio retention, FAQ connector list replaced by "coming soon", "Follow-ups:" prefix on the trust line. Screenshots predate these text edits; retake before a final pick.
