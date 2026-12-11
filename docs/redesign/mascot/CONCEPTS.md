# Mascot: four concepts (v6, Phase 3)

Date: 2026-12-11. Status: concepts for the owner to choose from; nothing here is wired into the site. Binding constraints: `SHAPE-v6.md` §7. Motion tokens: `DIRECTION.md` §9. Owner decision at G1: a flat SVG state persona (listening, thinking, acting, done) that mirrors the app's ring and also guides in empty states and on the 404.

**Files**

- `<concept>/<pose>.svg`: 4 concepts × 6 poses.
- `sheet.html`: self-contained, with no script and no external requests. It has a theme toggle (Light + dark, Light, Dark, System), a CSS-only Replay and a Reduced motion preview.
- `sheet-light.png` and `sheet-dark.png`: full-page screenshots, taken at 1440 px with reduced motion on, so they show final frames.

**Poses**

| Pose          | Used for                               |
| ------------- | -------------------------------------- |
| `idle`        | Rest. Doubles as SHAPE's `guide` pose  |
| `listening`   | The meeting is being recorded          |
| `thinking`    | The notes are being written            |
| `acting`      | The follow-ups are being prepared      |
| `done`        | Ready                                  |
| `guide-error` | The 404                                |

Every concept shows two usages on the sheet:

- An empty state: `idle` at 96 px, above "Release notes appear here after the next release."
- A 404: `guide-error` at 120 px. It comes after the H1 in the DOM and is lifted above it visually with CSS `order` (constraint 8).

## App sources the concepts derive from

- **Ring geometry:** `lintel/Sources/LintelUI/Components/LintelRing.swift` (`LintelRingShape`). On the 256 grid, the ring has outer radius 112, inner radius 66 and core radius 34, with a 60° cut centred on −135°. The sweep is drawn from the clockwise edge of the cut.
- **States:** `LintelRingAppearance.swift`.

  | State      | Ring                                                              | Dot             | Motion                      |
  | ---------- | ----------------------------------------------------------------- | --------------- | --------------------------- |
  | idle       | quiet                                                             | quiet           | none                        |
  | listening  | live (accent)                                                     | live, breathing | turns at 8 s per turn       |
  | processing | ink arc on a hairline track; reduced motion shows a 0.5 half ring | quiet           | 0.3 sweep at 1.1 s per turn |
  | error      | error colour, 120° cut                                            | no dot          | none                        |

- **Goldens:** `Tests/MeetingsPluginTests/Gallery/Goldens/ui.ring/{idle,listening,processing,error}@*.png`, `ui.pill/message-done@light-m-en.png` (a check plus "Saved") and `notes.explorer/empty-meetings@light-m-en.png` (the idle ring above one sentence).
- **Palette:** `BrandPalette` in `LintelUI/Brand/LintelBrand.swift`, which matches `tokens.dtcg.json` `color.mascot.*` one to one. The app icon (`Resources/Brand/lintel-app-icon.svg`) is the squircle tile that concept D borrows.
- **The mark is not modified.** `lintel-symbol.svg` stays as it is. The ring concepts use their own proportions: A has a thinner band (58/88 against the mark's 66/112), and B has a band of 72/104 with a smaller core that moves.

## The concepts

### A · Signal

**Idea.** The app ring itself, given a voice through marks outside the ring:

- `listening`: two accent waves go into the cut.
- `thinking`: the ink sweep runs on a faint track, exactly as in the app.
- `acting`: two accent "cards" leave through the cut.
- `done`: an accent ring with an ink check in the core, after the pill's "Saved".
- `guide-error`: the app's error ring.

**Link to the app.** One to one with `LintelRingAppearance`: the same tones, the same cut, the same timings.

**Strengths**

- The most faithful concept: the site and the app speak one visual language, with zero new vocabulary.
- The smallest files (215–338 B gzip).
- Reads at 32 px.

**Risks**

- It is barely a "persona": it is a status icon with extras.
- `idle` is close to the mark at a glance (only the proportions differ), which pushes against constraint 9.
- Without colour, `idle` and `listening` differ only by the waves.

### B · Iris

**Idea.** The ring is an eye and the core is its pupil, so it looks where the work is:

- `idle`: the pupil rests low, in quiet tones.
- `listening`: the ring is accent and the pupil, larger, looks into the opening, where the sound comes from.
- `thinking`: the pupil looks up-right while the ink sweep runs.
- `acting`: the pupil watches a card leave through the cut.
- `done`: the eye closes into a happy arc.
- `guide-error`: a small, low pupil in the wide red ring, which reads as dazed.

**Link to the app.** The same ring, states, tones and timings as A. Gaze is the only thing added.

**Strengths**

- A real character for 2 to 4 shapes.
- State reads by **shape** (gaze direction, pupil size, the closed eye), not only by colour.
- Warm without being cute.
- The most distinct from the logo of the two ring concepts.

**Risks**

- An eye can read as surveillance next to "recording" copy, which is a tone risk on the privacy-adjacent sections. Mitigation: the mascot never appears on `/privacy/` (SHAPE §7 already says so).
- The dictation variant (SHAPE: no dot) does not exist, because the pupil is the character. Proposal: dictation uses the same pose.

### C · Lintel

**Idea.** The name: a door frame whose beam sticks out past the posts. The core (a dot) waits on the sill and follow-ups pass through the door:

- `listening`: the beam turns accent, the dot breathes and waves come in from the left.
- `thinking`: three lines are written inside the doorway.
- `acting`: cards cross the threshold.
- `done`: a check fills the doorway.
- `guide-error`: the beam has slipped and tilted, in the error colour.

**Link to the app.** The core dot, the accent "live" beam and the quiet tones. Otherwise it is new vocabulary. It ties to the product name and to "nothing goes out until you click" (the threshold).

**Strengths**

- The most ownable and story-like concept.
- Every pose differs in silhouette, so it is the strongest in greyscale.
- The 404 tilt is memorable and not alarming.

**Risks**

- It does not mirror the ring, so the site and the app no longer share one state glyph.
- Five to eight shapes per pose.
- At 32 px the thinking lines are 1.75 px tall (the cards, at about 7 × 5 px, read well).
- A "gate" can read as a barrier.

### D · Tile

**Idea.** A small creature cut from the app-icon squircle, with the ring as its antenna:

- `listening`: the antenna turns in accent and the mouth is the pill's level bars.
- `thinking`: the eyes look up-right and the antenna runs the sweep.
- `acting`: it watches a card.
- `done`: closed happy eyes and a smile.
- `guide-error`: flat eyes and a wide red antenna ring.

**Link to the app.** The icon silhouette, the ring states on the antenna and the level bars from `ui.pill/live-wave`.

**Strengths**

- The most expressive concept, and the easiest for anyone to read as "a character".
- Good for empty states.

**Risks**

- It reads as a **robot or "AI teammate"**, which is the anti-reference in DIRECTION §11 (Fireflies).
- It is the heaviest concept (357–473 B gzip, up to 9 shapes).
- A face makes motion feel like emotion, which is harder to keep sober.
- Avoid any drift towards existing robot characters.

### Recommendation

**B (Iris)**, with **A** as the conservative fallback. B is the only concept that is both a persona and a 1:1 mirror of the ring's states, and it is the lightest after A. C is the best story but breaks the shared glyph. D conflicts with the anti-reference.

## Size per pose

Measured with `gzip -9 < file | wc -c`. Each cell shows shapes / raw bytes / gzip bytes. The limits are 20 shapes and 4096 B gzip, and every pose passes.

| Concept  | idle            | listening        | thinking         | acting          | done            | guide-error     |
| -------- | --------------- | ---------------- | ---------------- | --------------- | --------------- | --------------- |
| a-signal | 2 / 316 / 237   | 4 / 572 / 338    | 4 / 560 / 307    | 4 / 576 / 306   | 2 / 398 / 281   | 1 / 272 / 215   |
| b-iris   | 2 / 324 / 242   | 2 / 372 / 265    | 4 / 586 / 318    | 3 / 457 / 293   | 2 / 407 / 278   | 2 / 331 / 248   |
| c-lintel | 5 / 528 / 272   | 7 / 797 / 386    | 8 / 897 / 339    | 7 / 782 / 328   | 5 / 611 / 318   | 5 / 508 / 294   |
| d-tile   | 5 / 717 / 357   | 9 / 1218 / 453   | 8 / 1105 / 473   | 6 / 843 / 396   | 6 / 964 / 440   | 6 / 1050 / 395  |

The whole sheet (`sheet.html`, 172,048 B raw) is 8.7 KB gzip, because the poses repeat.

## How the files are made

The geometry was authored by hand as numbers (radii, angles, rectangles) in a small generator. It writes plain SVG, one shape per line, with no tool-generated illustration. The Figma generator was not used, because the brief forbids sending project details to external services. Three scripts live outside the repository, in the session scratchpad `/private/tmp/claude-501/s/723794631762/scratchpad/orch3/mascot/`:

- `gen.mjs <out-dir>` writes the pose files.
- `build-sheet.mjs <out-dir>` inlines the poses into `sheet.html`, so the sheet cannot drift from the files.
- `check.mjs <out-dir>` runs the checks below and prints the size table.

`shoot.cjs` and `verify-motion.cjs` (in the same folder) take the screenshots and check the motion controls.

**If you edit a pose by hand, rerun `build-sheet.mjs`, or move these scripts into the repo before Phase 4.**

## Constraint compliance (SHAPE §7)

`check.mjs` was run over every file. It checks for:

- forbidden elements, including `<style>`, `<text>`, `<title>`, gradients, masks, filters and SMIL
- `style`, `id`, `href` and `role` attributes
- `viewBox="0 0 256 256"` plus `width` and `height`
- `aria-hidden="true" focusable="false"`
- a colour class on every shape
- at most 20 shapes and at most 4 KB gzip

**All 24 poses pass.** Other points:

- **Colour:** the four classes only (`.m-ink`, `.m-accent`, `.m-quiet`, `.m-error`).
- **IDs:** there are none, so constraint 5 is met trivially. No `<symbol>` was needed, because no pose repeats a part.
- **Motion:**
  - It is CSS only, in the sheet's stylesheet (the future `app/globals.css`), on `transform` and `opacity`. It runs once, and the longest run is 5 s.
  - Every animation ends on the static frame, which is the SVG file itself. For example, `listening` turns from −225° to 0° at the app's 8 s-per-turn speed, so it stops after 5 s exactly at the canonical cut. `thinking` runs 4 sweeps at 1.1 s.
  - The reduced-motion half ring is a separate shape that is hidden only while the sweep runs. The 0.3 sweep is a subset of the 0.5 half ring, so the two coincide at the final frame.
  - Under `prefers-reduced-motion: reduce` there is no animation, so the final frame shows at once.
- **No external requests:** Playwright logged 3 requests while loading the sheet, all `file://`.
- **Motion was verified in Playwright** (`verify-motion.cjs`):

  | Step                            | Running animations |
  | ------------------------------- | ------------------ |
  | On load                         | 360                |
  | After 6 s                       | 0                  |
  | After Replay                    | 360 (names `*-b`)  |
  | Reduced motion checkbox         | 0                  |
  | `prefers-reduced-motion` media  | 0                  |

## Gaps and questions for the owner

1. **The track colour.** The app's processing track is `hairline` (ink at 0.11 alpha), which is not one of the four mascot classes. The concepts use `.m-quiet` with `opacity=".35"` (an attribute, so it stays CSP-safe). Either accept this or add a fifth class, `.m-track { fill: var(--line-hairline) }`. That is an existing token, not a new colour.
2. **Error with a character.** The app's error ring has no dot. B, C and D keep a pupil, a dot or a face in `guide-error`, because the persona must still be "someone". A follows the app exactly.
3. **`done` has no ring equivalent in the app.** A and C borrow the pill's check (`ui.pill/message-done`). B and D use a happy closed eye.
4. **Dictation variant.** The variant without a dot applies only to A (drop the core). In B, C and D the dot or face is the character.
5. **`<g class="m-settle">` wrapper.** The `done` settle scales a `<g>`. It is not a shape, so it does not count against the 20-shape budget. The future Vitest test should count only `path`, `circle` and `use`.
6. **The standalone files have no colour.** Their colour comes from the host's CSS classes, so opening an `.svg` directly shows black shapes. This is expected: they are meant to be inlined. View them in `sheet.html`.
7. **The sheet's theme toggle is a demo.** It uses radio inputs plus `:has()` so that it needs no script. The site follows the G1 decision instead: a system default, a manual override, and a tiny pre-paint inline script that sets `data-theme` on `<html>`, with its hash added to the CSP. The CSS variables in the sheet are named after the tokens (`--text-primary`, `--accent-fill`, `--text-secondary`, `--status-error`), so the four class rules can move into `globals.css` unchanged.

## Accessibility

- **Every pose is decorative:** `aria-hidden="true" focusable="false"`. There is no `role="img"`, `<title>` or `aria-label`, and the text next to the pose carries the meaning: the step text, the empty-state sentence, or the 404 H1. The mascot never carries information on its own. That includes `guide-error`, where the H1 "This page isn't here." does the work.
- **No text inside the SVG,** so EN and PL share one file.
- **State is never colour alone.** Each pose also differs in shape:

  | Concept | How the poses differ in shape                                                      |
  | ------- | ---------------------------------------------------------------------------------- |
  | A       | waves, sweep, cards, check, wide cut                                               |
  | B       | gaze, pupil size, closed eye, wide cut                                             |
  | C       | silhouette changes, including the tilted beam                                      |
  | D       | mouth, eyes, card, antenna                                                         |

  A's `idle` and `listening` are the closest pair: they differ only by the two waves.
- **Contrast** of every graphic colour against the page (measured; graphics need 3:1): accent 4.53:1 light and 8.37:1 dark, quiet 5.27 and 6.73, error 4.86 and 6.56. On the card surface, accent is 5.02 and 7.14. The faint thinking track (quiet at 0.35) is below 3:1 on purpose: it is the app's "still to come" hint, and the ink arc on top carries the state.
- **Motion** is short, one-shot ambient motion (5 s or less), so it needs no Pause button (WCAG 2.2.2). It is fully off under reduced motion. Captions next to poses that state product behaviour must be registered claims (SHAPE §7.10).
- **Legibility** was checked in the sheet at 32, 56, 96, 120 and 200 px, in both themes. At 32 px one grid unit is 0.125 px. The thinnest details are D's flat mouth in `thinking` and `guide-error` (9 units, about 1.1 px), D's closed eyes in `done` (about 1.25 px), and C's text lines and A's waves (14 units, about 1.75 px). They are legible on a 2× screen and soft on 1×.
