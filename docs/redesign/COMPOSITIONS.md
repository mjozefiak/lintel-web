# Redesign v6: homepage compositions v6a, v6b, v6c

Date: 2026-12-11. Status: Phase 2 candidates. Phase 3 builds them as HTML prototypes. One file with three sections, chosen over three files because the directions share everything except composition and motion:

- **Shared:** tokens (`tokens.dtcg.json`), copy (`BRIEF.md`), section content (`SHAPE-v6.md` §3.1), components (`DIRECTION.md` §7).
- **Hero copy** for all three, as drafts to be registered as claims:
  - H1 "The meeting ends. The follow-ups are ready." / „Spotkanie się kończy. Dalsze kroki są już gotowe.”
  - Sub-line "Lintel writes the notes on your Mac, then prepares each follow-up: the recap email, the invite, the ticket. You check it and click."
  - CTA "Download for Mac" with a Beta label.
  - Dictation line under the CTA, so the second job is visible in the hero: "It also types what you say into any app." plus the text link "See Dictation" (`/dictation/`). Whether Dictation also moves up to home section 3 is open (SHAPE Q12).
  - Requirements line "macOS 26 · Apple silicon · Free and open source" (the canonical wording; wireframes abbreviate it).

**Budget context** for every option, from SUMMARY §3 and B §4:

- LCP is about 1.05 s against a 1.2 s budget, so roughly 150 ms of headroom.
- The home page is 121 KB of HTML with 34 inline SVGs already.
- TBT must stay at or under 150 ms and CLS must be 0.

In all three options the LCP element must be the H1 text. Mocks are text and CSS, with no `<img>`.

---

## v6a: the app window is the hero (recommended)

**Idea.** The product sits next to the headline, the way the app shows up in real life. Right after the meeting the pill says "Ready · 3 actions", and the Actions tab is open with the recap email card. The visitor sees the result before reading a second sentence.

**Hero.**

- **Left column:** H1, sub-line, CTA, requirements line, the dictation line with its "See Dictation" link, and the trust line "Nothing is sent, booked or created until you click." (from `actions.js`) in `type.callout` secondary with the lock icon.
- **Right column:** one fixed box of about 560 × 420 px containing:
  - an Actions tab window mock: header "3 actions · 1 needs you", one open **mail card**, "Send the freeze notice to support", with its evidence block "**You:** I’ll send the freeze notice to support today", fields To, Subject and Message, the "Sends from …" line, **Send**, Open as Draft and Dismiss;
  - two collapsed rows: an event, "Book the design review", and a Jira ticket, "Fix the two crash reports". These are the action items of the Harbor sprint planning notes (`notes.preview/meeting-notes@light-m-en.png`);
  - the pill above the window's top edge.

**Section order.** Hero → How it works (step rail with 4 mascot poses) → Meeting notes → Dictation → Local first → Launcher → Compare → FAQ → Closing CTA (SHAPE §3.1).

```text
DESKTOP 1440
+----------------------------------------------------------------------------------+
| (ring) lintel     Features v   Compare   Privacy          EN|PL   [Download]     |
+----------------------------------------------------------------------------------+
|                                                                                  |
|  The meeting ends.                       ( (o)  Ready · 3 actions   Open  x )    |
|  The follow-ups are ready.               +-----------------------------------+   |
|                                          | o o o                             |   |
|  Lintel writes the notes on your Mac,    | 3 actions · 1 needs you           |   |
|  then prepares each follow-up: the       | Check each one, then approve it.  |   |
|  recap email, the invite, the ticket.    | +-------------------------------+ |   |
|  You check it and click.                 | | [@] Send the freeze notice  ✓ | |   |
|                                          | | You: "I'll send the freeze..."| |   |
|  [ Download for Mac ]  Beta              | | To: Support  Subject: Harbor..| |   |
|  macOS 26 · Apple silicon · Free, OSS    | | [Send] Open as Draft  Dismiss | |   |
|                                          | +-------------------------------+ |   |
|  (lock) Nothing is sent, booked or       | [cal] Book the design review      |   |
|  created until you click.                | [tkt] Fix the two crash reports   |   |
|                                          +-----------------------------------+   |
|----------------------------------------------------------------------------------|
|  How it works                                                                    |
|  (m)1 Record ----- (m)2 Notes ----- (m)3 Actions ----- (m)4 You approve           |
|----------------------------------------------------------------------------------|
|  Meeting notes written on your Mac        [ Notes | My notes | Transcript ]       |
|  ...                                      [ window mock: Harbor sprint planning ] |
+----------------------------------------------------------------------------------+

MOBILE 390
+------------------------------+
| (ring) lintel  [Download] ≡  |
+------------------------------+
| The meeting ends.            |
| The follow-ups are ready.    |
| Lintel writes the notes ...  |
| [   Download for Mac   ] Beta|
| macOS 26 · Apple silicon     |
| ( (o) Ready · 3 actions  > ) |
| +--------------------------+ |
| | [@] Send freeze notice   | |
| | You: "I'll send the..."  | |
| | To: Support              | |
| | [Send]   Dismiss         | |
| +--------------------------+ |
| (lock) Nothing is sent ...   |
|------------------------------|
| How it works                 |
| (m) 1 Record                 |
| (m) 2 Notes   ...            |
+------------------------------+
```

**Motion.** The hero is **static in its final frame**: the server-rendered HTML is what every visitor sees, with or without JS, and nothing that was painted is hidden or replayed on hydration (DIRECTION §9: "content is visible at first paint" wins over the demo). The story plays only when the visitor presses **Replay**, as one sequence of 4 s or less (`sequence-max`):

1. The pill shows the closing ring with "Writing notes" and then "Finding actions" (`ring-sweep`).
2. The pill changes to "Ready · 3 actions · Open" (`base` 200 ms).
3. The three rows appear, staggered by 80 ms (`instant`), and the mail card opens (opacity and transform).

**Skip** (shown while the sequence plays) jumps to the final frame; Replay and Skip sit in the window's corner (AGENTS.md demos rule). Under reduced motion Replay shows the final frame at once. Nothing loops.

**Risks against the budget.**

| Risk                                         | Estimate (to be measured in Phase 3)                                                 | Mitigation                                                                                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The mock's paragraph becomes the LCP element | Low: the H1 at 60 px over 2 lines is a larger text block than any mock line at 14 px | Keep the mock's text in short lines; a Playwright test reads the LCP element from a `PerformanceObserver` (`largest-contentful-paint`) and expects `H1` (LHCI cannot assert on that audit's details) |
| HTML weight                                  | About +8 KB raw for the hero mock                                                    | Mock markup is minimal: CSS-drawn chrome and one ring `<symbol>`                                                                                                                                     |
| TBT from the sequence                        | Negligible: class toggles in the existing hydration island                           | No new library                                                                                                                                                                                       |
| CLS                                          | 0: the box is fixed and the final frame is server-rendered                           |                                                                                                                                                                                                      |

**Mascot role.** It is not in the hero, where the pill already carries the ring state. It appears in section 2, "How it works", as the state persona: `listening` → `thinking` → `acting` → `done`, each 56 px and each one-shot near the viewport.

**Why it wins.**

- The proof is above the fold on desktop and right under the CTA on mobile.
- The H1 stays the LCP element.
- The fixed proof box is exactly what the "actions slip" fallback needs (SHAPE §8): the Notes window swaps in with no layout change.

---

## v6b: an editorial timeline of one meeting

**Idea.** Tell one meeting from start to finish, as a timeline down the page. The hero is type only. The product appears step by step, one small app component per beat, and the mascot travels with the story.

**Hero.** A centred H1, sub-line, CTA and requirements line, with no mock. Directly under it the timeline starts.

**Section order.** Hero → Timeline, the core of the page:

| Step           | Beat                   | Component                                                      |
| -------------- | ---------------------- | -------------------------------------------------------------- |
| First          | A meeting starts       | Pill prompt "Meeting in Google Chrome · Record"                |
| Then           | The meeting ends       | Pill closing ring                                              |
| Then           | The notes are written  | Notes excerpt                                                  |
| A moment later | 3 follow-ups are ready | Action card                                                    |
| When you click | You approve the email  | Toast "Sending in 10 s · Undo" (claim `actions-undo`, `gated`) |

The steps carry no clock times: minute stamps would promise how long notes and actions take, which is a `Fact` we have not measured (review S11).

Then Dictation ("between meetings") → Local first → Launcher → Compare → FAQ → CTA.

```text
DESKTOP 1440
+----------------------------------------------------------------------------------+
| (ring) lintel     Features v   Compare   Privacy          EN|PL   [Download]     |
+----------------------------------------------------------------------------------+
|                         The meeting ends.                                        |
|                     The follow-ups are ready.                                    |
|          Lintel writes the notes on your Mac, then prepares each ...             |
|                  [ Download for Mac ]  Beta                                      |
|                  macOS 26 · Apple silicon · Free, OSS                            |
|----------------------------------------------------------------------------------|
|  First  (m:listening) |  A meeting starts          ( (o) Meeting in Chrome [Record] x ) |
|         |             |                                                          |
|  Then   (m:thinking)  |  The meeting ends. Lintel writes the notes.              |
|         |             |                            [ notes excerpt: Decisions ]  |
|  Later  (m:acting)    |  3 follow-ups are ready, each with the sentence          |
|         |             |  it came from.             [ action card: email ]        |
|  Click  (m:done)      |  You click Send.           ( Sending in 10 s · Undo )    |
|----------------------------------------------------------------------------------|
|  Between meetings: talk, and it types.   ( (o) |||||| )  "Tuesday, sorry, Wed..." |
+----------------------------------------------------------------------------------+

MOBILE 390
+------------------------------+
| (ring) lintel  [Download] ≡  |
+------------------------------+
|     The meeting ends.        |
|  The follow-ups are ready.   |
|  [   Download for Mac   ]    |
|------------------------------|
| (m) A meeting starts         |
| ( (o) Meeting in Chrome  [●])|
| (m) Notes are written        |
| [ notes excerpt          ]   |
| (m) 3 follow-ups ready       |
| [ action card            ]   |
| (m) You click Send           |
| ( Sending in 10 s · Undo )   |
+------------------------------+
```

**Motion.** Every beat is server-rendered in its final state and stays that way on scroll: no beat is reset or replayed when it enters the viewport (DIRECTION §9). Only the mascot's ambient pose motion may start near the viewport. One Replay button at the top of the timeline plays the beats in order (pill → ring → card → toast), 200 to 1100 ms each, using the app's timings; Skip jumps to the final state (AGENTS.md demos rule). Nothing is scroll-linked or sticky. Reduced motion shows every beat in its final state.

**Risks against the budget.**

| Risk                           | Estimate                                                                       | Mitigation                                                           |
| ------------------------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| No product above the fold      | A conversion risk, not a Lighthouse risk                                       | The first beat (the pill) must sit inside the 900 px fold on desktop |
| HTML weight                    | About +15 KB raw (5 small mocks plus the timeline)                             | Reuse the same components on the feature pages                       |
| JS for Replay and mascot poses | A small IntersectionObserver (mascot only) in the existing island; TBT about 0 | One observer for all poses                                           |
| Four mascot poses near the top | Up to 4 × 4 KB gzip if each pose is separate                                   | One `<symbol>` sprite shared by all poses                            |
| LCP                            | The best of the three: a text-only hero                                        |                                                                      |

**Mascot role.** The mascot is the narrator: one pose per beat, beside the time stamp, 56 px. This gives it the most visibility of the three options.

**Why not first.** The headline promise ("the follow-ups are ready") is proven only on the second screen. Most competitors studied show the product at the fold [A §3, captured 2026-12-11: every site except Superwhisper]. We have no conversion data, so this is a convention, not evidence that it converts. It is the strongest storytelling option, and its timeline is reused as section 2 of v6a.

---

## v6c: stacked product proof

**Idea.** A short centred hero, then one large, real-looking app window that spans the content width, as Circleback does (`screens/circleback-desktop-fold.png`, captured 2026-12-11). Then full-width bands, each one app surface shown whole: the Actions inbox, the Notes window, dictation into a text field, and the launcher panel (glass). The page reads like a tour of the app.

**Hero.** H1, sub-line and CTA, centred. Below them a 1120 px window (sidebar: All notes, Meetings, Dictations, **Actions 3**; detail: the meeting with the Actions tab) starts at about 70 % of the fold height.

**Section order.** Hero plus big window → Band: Actions inbox ("Everything Lintel prepared after your meetings, in one place.") → Band: Notes and transcript → Band: Dictation → Band: Launcher → Local first → Compare → FAQ → CTA.

```text
DESKTOP 1440
+----------------------------------------------------------------------------------+
| (ring) lintel     Features v   Compare   Privacy          EN|PL   [Download]     |
+----------------------------------------------------------------------------------+
|                         The meeting ends.                                        |
|                     The follow-ups are ready.                                    |
|                  [ Download for Mac ]  Beta                                      |
|   +--------------------------------------------------------------------------+   |
|   | o o o                                                                    |   |
|   | All notes   8 | Harbor sprint planning              [Open] [Copy]        |   |
|   | Meetings    6 | [ Notes | My notes | Transcript | Actions 3 ]            |   |
|   | Dictations  2 | 3 actions · 1 needs you                                  |   |
|   |>Actions     3 | [ mail card open ... ]                                   |   |
|   +--------------------------------------------------------------------------+   |
|==================================================================================|
|  Actions inbox band     |  Notes band     |  Dictation band   |  Launcher band   |
+----------------------------------------------------------------------------------+

MOBILE 390
+------------------------------+
|     The meeting ends.        |
|  The follow-ups are ready.   |
|  [   Download for Mac   ]    |
| +--------------------------+ |
| | Actions 3 (tab strip)    | |
| | [ mail card ]            | |
| +--------------------------+ |
|==============================|
| Band: Actions inbox (crop)   |
| Band: Notes (crop)           |
+------------------------------+
```

**Motion.** None by itself. The big window is an **interactive demo**: the tabs Notes / Transcript / Actions switch on click and use `base` 200 ms opacity. The launcher band has the blinking caret (`caret` 1.1 s, which stops after 5 s). Nothing plays automatically in the hero.

**Risks against the budget.**

| Risk                                         | Estimate                                                                                                                          | Mitigation                                                                              |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| The big window's text block competes for LCP | Medium: a 1120 px window partly in the fold, with a summary paragraph that can outsize the H1 on mobile                           | Keep the window's visible text in rows; the same Playwright LCP-element test            |
| HTML and DOM weight                          | About +25 KB raw. The desktop window and the mobile crops are different markup, so either both ship (DOM size) or one is reflowed | Build each mock once with container queries; never hide duplicates with `display: none` |
| `backdrop-filter` in the launcher band       | Paint cost on low-end mobile                                                                                                      | Mobile gets the opaque `card` fallback                                                  |
| Interactive tabs                             | Hydrating a bigger island (TBT plus 10 to 30 ms, estimated)                                                                       | Reuse the existing demo island; tabs as `<button role="tab">`                           |

**Mascot role.** The guide inside the product. When the visitor dismisses the last card in the inbox band, the empty state "Nothing to review" shows the `done` pose. The 404 and changelog empty states use the same guide. It never appears outside an app surface. This is the subtlest of the three options, and the persona idea is weakest here.

**Why not first.** It is the most faithful to the app but the heaviest, and the mobile story is the weakest: whole windows do not shrink, so it becomes a stack of crops. Its interactive tabs are worth keeping for `/meeting-notes/` and `/meeting-actions/`.

---

## Recommendation

**Build v6a as the primary direction, and keep v6b and v6c as the Phase 3 comparison prototypes.** The deciding trade-off:

- v6a puts the headline proof at the fold while keeping the H1 as the LCP element and the hero at a fixed size.
- That fixed size is also what lets the hero fall back to meeting notes if actions slip (SHAPE §8).

v6b loses the fold to typography, and v6c pays in weight and mobile complexity. Borrow from both:

- v6b's meeting timeline becomes v6a's section 2.
- v6c's interactive tabbed window becomes the proof block of `/meeting-notes/` and `/meeting-actions/`.

**Phase 3 should measure, per prototype:**

- LCP element and time (mobile, median of 5)
- HTML KB
- DOM nodes
- TBT
- the 5-second comprehension test (SHAPE §12)
