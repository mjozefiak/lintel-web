# Sound bands: five replacements for the v7 pixel band

Date: 2026-12-11. Branch `feat/redesign-prep`, not committed. Status: **options for the owner**, not accepted.

The owner said the full-width pixel band in v7 (`#pix1`, `#pix2`, labelled "Listen · Write · Prepare · Approve") looks too much like github.com. These five bands replace it with sound. None of them uses a cell grid, a mono uppercase eyebrow or a blinking block cursor, which are the GitHub tells. They take the spirit of Wispr Flow's audio motion but use the app's own material instead of gradient ribbons: the pill's level bars, the ring with its 60° cut, hairlines, cards and tiles, and the Hum mascot.

Preview: `node tools/serve.mjs 4327` from `prototypes/v7`, then open `http://127.0.0.1:4327/prototypes/v7/bands.html`. All five bands are stacked, with System/Light/Dark, EN/PL and Motion on/Paused toggles and a live readout of each band's hooks. Add `?motion=off` for the final frames, or `?lang=pl` or `?theme=light`. `v7/index.html` and `src/body.html` were not touched.

## The five options

| # | Name | One line | Height desktop / mobile | Hum |
| --- | --- | --- | --- | --- |
| 1 | Voice to words to follow-ups | A live level waveform. Each spoken word first appears as a pulse of sound, then resolves into its text. The promise is underlined, and a chip flies to its prepared follow-up (Ticket, Invite, Email) | 184 / 236 px | – (hooks only) |
| 2 | Hum sings the spectrum | Mirrored level bars (the app pill's bars at band scale) fan out from Hum. They follow a synthetic voice with three moving formants, rise under the cursor and swell when you scroll. Hum listens, its orb swells with the level, and it squashes on a fast scroll | 168 / 168 px | in the band |
| 3 | Two voices, one summary | Ola's and Piotr's voice lines carry their turns from left to right, converge, and continue as one teal line that writes the summary card, one point per turn | 184 / 272 px | – (hooks only) |
| 4 | Hum's ring prepares the actions | An oscilloscope trace in the shape of the app ring (300°, the cut at the upper left) pulses around Hum with the voice. At the end of each phrase a prepared card (Notes, Invite, Email, Ticket) leaves the ring and waits at the side. Hum nods each one out, then beams | 184 / 272 px | in the band |
| 5 | Hairlines that ring (wildcard) | The page's own 1 px hairlines become four strings. A short phrase plucks them in order, three times per visit; your pointer plucks a string whenever it crosses one (a tap on touch). The four steps ride on them as notes. Once quiet, nothing runs | 168 / 168 px | – (hooks only) |

Screens (`screens/`, named `b<n>-<desktop|mobile>-<light|dark>-<en|pl>-<live|static>.png`): every band at 1440 and 390 px, light and dark, EN and PL. `live` is a moment about 3.6 s into the story. `static` is the reduced-motion final frame, which is the server-rendered markup. There are also static frames at the tablet widths: `b<n>-w768-…` and `b<n>-w1024-…`, light, EN and PL. Below 960 px, bands 1 and 4 show tiles only on their cards and band 3 shows initials only.

## Recommendation

**Default: band 2, "Hum sings the spectrum", in the `#pix1` slot (after the hero).**

- It reads as sound at a glance, from any distance and at any width. The composition is centred and the SVG is cropped (`slice`), so mobile keeps the same 168 px box with no second layout.
- It is the closest to the "alive" brief: it answers the cursor and the scroll, not only a timer.
- It introduces Hum right after the hero, doing the one thing Lintel does first: listening.
- Unlike bands 1 and 4, it does not repeat the hero's transcript-to-cards story, which sits directly above it.

**For the second slot (`#pix2`, before Download): band 5.**

- It keeps the old band's job, the four steps in order, so nothing the owner liked is lost.
- It is calm next to the download CTA.
- It is the only band that goes fully idle while in view. It plays its phrase three times, about 3.5 s of ringing in every 9 s, and then renders 0 frames until someone plucks it. While it rings it costs about the same as the others.

Two Hums would compete in the same viewport: the band's Hum and the v7 docked mascot. When band 2 is in view, hide the docked mascot or let it sit out. Band 5 has no Hum of its own, so the docked mascot can react through `band:level` and `band:state`.

Second choice for the default is band 4. It has the most character, but it repeats the hero's "cards appear" beat, and its cards shrink to tiles on mobile. Band 1 is the most literal explanation of the product and the busiest. Band 3 is the most elegant for meetings, but it is quiet at a glance and its summary card adds reading.

## Module contract

Files: `shared.js` / `shared.css` (runtime and box), `band<n>.js` / `band<n>.css`. Bands 2 and 4 import `../../../../mascot-v2/a-hum/hum.js` (which imports `core.js`) and need `mascot-v2/core.css` and `mascot-v2/a-hum/hum.css` on the page. The page also needs the v7 tokens (`src/style.css` `:root`). There are no other dependencies.

Every `band<n>.js` exports:

- `markup(lang)`: the full static final frame as an HTML string, wrapped in `<div class="sb sb<n>" data-band data-lang role="img" aria-label>`. It is Node-safe; `tools/build-preview.mjs` imports the modules in Node and prerenders `bands.html` with it.
- `content(lang)` and `label(lang)`: the inner markup and the accessible label.
- `mount(el, { lang })`: hydrates the markup already in `el`. It injects (`innerHTML` with constant strings only) only when `el` is empty or in another language. It returns a controller `{ el, unmount() }`. Bands 2 and 4 add `hum` (the mascot controller) and band 5 adds `pluck(i, pos, strength)`.
- `unmount(el)`: stops everything, removes listeners, flushes `band:level` 0 and restores the static final frame. It also works without keeping the controller. Mounting twice on the same element unmounts first.

Language comes from `opts.lang`, then `el.dataset.lang`, then the nearest `[lang]`. Production has per-locale routes, so the build renders `markup('pl')` on `/pl/`. The preview's EN/PL toggle re-mounts client-side with the same functions. Each band ships complete EN and PL copy; the Polish was written, not translated, and is gender-neutral (see the copy table).

### Hooks for Hum (or anything else)

Events are dispatched on `el` and bubble:

| Event | `detail` | When |
| --- | --- | --- |
| `band:level` | `{ level: 0..1 }` | About 20 Hz while live, only on change ≥ 0.02. Always a final `0` when the band pauses, goes offscreen, the tab hides, motion turns off, or it unmounts, so a listener never freezes mid-swell |
| `band:state` | `{ state }`, one of Hum's state names: `idle`, `listening`, `thinking`, `acting`, `done` | On change. Bands 1, 3 and 4 run listening → thinking/acting → done per story; band 2 is `listening`; band 5 is `listening` while ringing and `idle` at rest |

Bands 2 and 4 use these events themselves. Their Hum is paused from the moment it mounts and is resumed only while the band runs, so `?motion=off`, a persisted Pause, offscreen and a hidden tab stop the mascot's own rAF loop too. their in-band Hum is driven by `el.addEventListener('band:level', e => hum.setLevel(e.detail.level))`, and band 4 also drives `hum.setState` from `band:state`. Wiring the docked v7 mascot is the same two lines: `setLevel` on level, `setState` on state.

### Runtime rules (all in `shared.js` `createRunner`)

- **Start.** Nothing runs before `load` plus `requestIdleCallback` (timeout 1.5 s), so a band never competes with LCP.
- **Only while visible.** The band ticks only while it is in view (IntersectionObserver, 80 px margin), the tab is visible (`visibilitychange`) and motion is `on`. The clock is the band's own live time, so pausing and resuming continues the story where it stopped.
- **Motion modes.** These are read from the page, the same as v7:
  - `prefers-reduced-motion: reduce`, `?motion=off` or `html[data-motion=off]` mean **off**: the static final frame, and nothing is scheduled.
  - `html[data-motion=paused]` (the v7 global Pause) means **paused**: frozen in place, and CSS loops are paused too, through `.sb[data-motion=paused]`. That covers WCAG 2.2.2 for loops longer than 5 s.
  - A MutationObserver on `data-motion` plus media-query listeners keep this live.
- **Motion technique.** Motion is SVG attribute writes (`d`, `height`, `y`, `stroke-opacity`) at 30 fps (band 5: 60 fps while ringing), plus class toggles that are written only on change (`classSetter`). A few CSSOM custom properties are set with `el.style.setProperty`: band 1's chip flight (`--x0..--y1`) and band 5's note offset (`--dy`). CSSOM is allowed by `style-src 'self'`. There is no `style=""` in any markup and no `setAttribute('style')`.
- **Fixed size.** Every box height is fixed in CSS, per breakpoint, before any JS runs. Live states use `opacity` and `transform` only, inside `contain: layout paint style`.

## Verification (Playwright 1.x, system Chrome 158, `tools/verify.mjs`, results in `screens/results.json`)

`bands.html` itself carries the production-strength CSP: `default-src 'self'; script-src 'self'; style-src 'self'`, no inline script or style. All checks ran against it.

| Check | Band 1 | Band 2 | Band 3 | Band 4 | Band 5 |
| --- | --- | --- | --- | --- | --- |
| Box height: JS off = mounted = after EN→PL = after unmount (desktop / mobile) | 184 / 236 ✓ | 168 / 168 ✓ | 184 / 272 ✓ | 184 / 272 ✓ | 168 / 168 ✓ |
| Static frame: JS off vs JS on with reduced motion, pixel diff (desktop / mobile) | 0 % / 0 % | 0 % / 0 % | 0 % / 0 % | 0 % / 0 % | 0 % / 0 % |
| Band rAF callbacks per s: offscreen / live / Paused / tab hidden (simulated: `document.hidden` overridden plus a `visibilitychange` event) | 0 / 60 / 0 / 0 | 0 / 60 / 0 / 0 | 0 / 60 / 0 / 0 | 0 / 60 / 0 / 0 | 0 / 60 / 0 / 0 |
| Page-wide rAF callbacks (wrapped `requestAnimationFrame`, Hum included) in 1.7 s, at `?motion=off` without an OS setting / with Pause set before mount | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| Band identical 1 s apart, pointer moved between the shots (off / paused) | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ | ✓ / ✓ |
| `band:level` max seen, and the value after Pause | 0.92 → 0 | 0.78 → 0 | 0.99 → 0 | 0.98 → 0 | 1 → 0 |
| JS gzip (CSS gzip) | 3.2 KB (1.3) | 2.6 KB (0.4) + Hum | 2.5 KB (1.0) | 2.4 KB (0.7) + Hum | 3.1 KB (0.7) |

Page-wide results, all five bands live:

- **CLS 0.0000 on desktop (1440 × 900) and mobile (390 × 844),** with 0 layout-shift entries over a full slow scroll and every band playing.
- **0 CSP violations, 0 console errors or warnings,** on both viewports.
- **Source checks** (grep over `src/bands/*.{js,css}`, `preview.html`, `bands.html`): no `style=` attribute, no hex or `rgb()` colour. Every colour is a v7 token: `--acc`, `--acc-text`, `--on-acc`, `--ink`, `--sec`, `--card`, `--page`, `--hair`, `--fill`, `--tint`, `--err`, or one of them at an opacity. The Lintel favicon of the preview page is the only literal colour, and it is the logo itself. The shared runtime is 3.7 KB gzip.
- **Main-thread cost, one band live alone and centred** (Chrome `Performance.getMetrics` TaskDuration, headless, so painting is in software; 3 s windows):
  - The total varies between runs: **60 to 123 ms per second** of task time per band.
  - Script is only **4 to 10 ms/s**, style recalculation 10 to 23 ms/s and layout 3 to 5 ms/s; the rest is paint.
  - Idle baseline with motion paused: 0.3 ms/s.
  - **Reference:** the v7 page with `#pix1` in view measured **215 ms/s** by the same method, though that figure also includes the other v7 motion in view. Every frame is a short task, far below the 50 ms long-task line, and nothing runs before idle, so TBT and LCP are unaffected.
  - The cost was not measured on a GPU-backed browser.
  - **Band 5 at rest,** frames per 3 s window over 33 s in view with no pointer: 169, 37, 0, 169, 39, 0, 170, 38, 0, 0, 0. That is three phrases, then nothing.
- **Reduced motion:**
  - Hum's CSS loops stop through mascot-v2's own `prefers-reduced-motion` rule.
  - With `?motion=off` but no OS setting, `.sb[data-motion=off] *` removes the band's animations.
  - With JS off and motion allowed, Hum's ambient CSS loops (breathe, blink, inner light) keep running. That is mascot-v2's design (layer 0), not band state.

How to re-run:

1. `node tools/serve.mjs 4327` in `prototypes/v7`.
2. `node src/bands/tools/build-preview.mjs` (prerenders `bands.html`; pass `pl` for a Polish prerender).
3. `node src/bands/tools/verify.mjs all`, or one of `shots` / `checks` / `extra` (motion off and paused at load, band 5 rest, the 768 and 1024 px frames). `shots` and `checks` can be followed by band numbers, such as `2,5`.
4. `node src/bands/tools/peek.mjs <band> <light|dark> <desktop|mobile> <ms> [query]` for a single quick shot to `/tmp`.

## Copy (EN / PL) and claims

| Band | EN | PL |
| --- | --- | --- |
| 1 captions | Listens on your Mac · Writes it down · Prepares the follow-ups | Słucha na Twoim Macu · Zapisuje · Przygotowuje akcje |
| 1 transcript | Ola: I’ll fix the two crash reports by Thursday. / Piotr: I’ll book the design review for the export. / You: I’ll send the freeze notice to support today. (the v7 hero lines) | Ola: Do czwartku naprawię oba zgłoszone błędy. / Piotr: Umówię przegląd projektu eksportu. / Ty: Dziś wyślę supportowi info o zamrożeniu. |
| 1 chips | Ticket · Invite · Email | Zgłoszenie · Zaproszenie · E-mail |
| 2 caption | Listens on your Mac | Słucha na Twoim Macu |
| 3 card | Summary · Harbor sprint planning: Ola fixes the two crash reports by Thursday / Piotr books the design review / The release freezes on Friday | Podsumowanie · Planowanie sprintu Harbor: Ola naprawi oba błędy do czwartku / Piotr umówi przegląd projektu / Wydanie zamrażamy w piątek |
| 4 cards | Notes · Invite · Email · Ticket | Notatki · Zaproszenie · E-mail · Zgłoszenie |
| 5 notes | Listens · Writes the notes · Prepares the actions · You approve | Słucha · Pisze notatki · Przygotowuje akcje · Ty zatwierdzasz |

Each band also has a one-sentence `aria-label` in both languages (`role="img"`; the visuals are decorative and the copy repeats the page).

- **Polish rules.** No gendered past-tense verbs; first person is future perfective ("naprawię", "wyślę"), and "Ty"/"Twoim" are capitalised, as BRIEF §5 rule 6 requires.
- **Spoken register.** "info" in band 1 is deliberately colloquial: it is a transcript of speech. It also keeps the line inside the 390 px box.

Claims carry the same caveats as v7 NOTES §2. Bands 1 and 4 show actions (Ticket, Invite, Email) as **prepared**, never sent: no card says Sent, Created or Booked. Even so, actions are a design, not shipped code (`FACTS-app.md` (b)), so the claims gate applies before any `SITE_LIVE` build. "Listens on your Mac" is the v7 step-1 wording (`no-bot`, verified).

## Known gaps

- **Untested surfaces.** Safari, Firefox, a real touch device and VoiceOver were not tested. Band 5's touch path (tap plucks the nearest string; drags are left to scrolling via `touch-action: pan-y`) was only exercised with an emulated touch context.
- **Hum markup.** Bands 2 and 4 embed Hum's SVG in their static markup (from `hum.js` `markup`), so a change to the mascot changes the bands. That is intended, since there is one source.
- **Wide screens.** Band 2's bars are an SVG with `preserveAspectRatio="xMidYMid slice"`. Above 1440 px wide they scale up by the ratio (1.33× at 1920 px); below 1440 px the edges are cropped.
- **Band 3 strokes.** Band 3's lines stretch horizontally with the column. The strokes stay at 2 px (`vector-effect: non-scaling-stroke`), but the wave period widens on large screens.
- **Integration into v7.** This is not done: v7's `index.html` was out of scope. Each band would replace `<div class="pix" id="pix1|pix2">`, add its CSS, and boot with `mount()` from the page's existing `boot()`.
