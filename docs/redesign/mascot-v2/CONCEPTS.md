# Mascot v2: concepts, comparison, recommendation

Date: 2026-12-11. Branch `feat/redesign-prep`. Status: exploration for the owner; nothing is wired into the site. How to run and embed it: [README.md](README.md). Live sheet: `sheet.html`. Recordings and stills: `media/`.

**Why a v2.** At G2 the owner rejected the four glyph mascots (Signal, Iris, Lintel, Tile) and the v6a/b/c prototypes. The ask was a living, characterful presence with a personality and expressions, in the spirit of the ChatGPT voice orb, the Grok companion, the Angular mascot and GitHub's Mona, on a page that feels alive (wisprflow.ai) and polished and reactive (github.com), with Lighthouse ≥ 95 (target 100), CLS 0 and reduced-motion support. Research F (`docs/research/2026-12-redesign/F-mascots-motion.md`) gives the recipe used here. Its diagnosis: the glyphs failed because they had no face and no reactions.

**What every concept has** (same runtime, same API, same 7 states):

| State | What it means on the site |
| --- | --- |
| `idle` | At rest: breathes, blinks, and glances around when nobody is pointing. |
| `listening` | Reacts to a voice: swells or stretches with a level signal (synthetic, or the demo's waveform through `setLevel`). |
| `thinking` | Notes are being written. Three of the four (all but Mochi) show the app's 1.1 s ring sweep. |
| `acting` | Follow-ups are being prepared: a card leaves the character. |
| `done` | Ready: a happy face, a hop and sparkles. |
| `sleeping` | Empty states, quiet pages; also triggered by `sleepAfter`, and pointer movement wakes it. |
| `error` | The 404 and failure states: dazed, plus the app's error ring or an equivalent. |

**Reactions** (layer 1 only, skipped under reduced motion and on touch):

- It follows the cursor: eyes, head or body, depending on the concept.
- It notices the cursor up close (`is-near`): eyes widen, brows go up, and Notch waves.
- Clicking it pokes it: a squash and a happy face.
- Pointer movement wakes it from `sleeping`.

## A · Hum: the living orb

![Hum, all states](media/hum-dark.png)

- **Personality:** the listener. Calm, attentive and a little shy. It speaks with light, not words. The anatomy is a voice orb with eyes: a teal sphere with soft inner light that slowly turns, two capsule eyes, and a mouth only when it has something to say.
- **Expressions:**
  - `listening`: the orb swells with the voice, incoming ripples, eyes wide.
  - `thinking`: looks up, squints one eye, and the app ring sweeps around it.
  - `acting`: nods and sends cards out.
  - `done`: ^ ^ eyes, a smile, a hop and a check.
  - `sleeping`: eyes shut, sinks, breathes slowly, z's.
  - `error`: dot eyes, a wobbly mouth, tilted and deflated, inside the app's 120° error ring.
- **Pros:**
  - Closest to the owner's first reference (the ChatGPT orb), and the most "product" of the four, because it listens and the product listens.
  - The app ring survives as its halo (thinking, error), so the site and the app still share a state language.
  - Calm enough for a privacy-minded, professional audience.
  - It is the most legible at 32 px: every state changes the silhouette (rings, card, check, z's, red ring with a tilt).
  - It is the lightest of the four.
- **Risks:**
  - "Orb with eyes" is a crowded pattern among AI products, so it needs Lintel's own motion (the ring, the inner light) to stay ownable.
  - Its expressions are limited to eyes, body and one small mouth, so it has less range than Mochi or Notch.
  - It cannot hold things, so it does not work in illustration scenes.
  - Teal on teal in light theme: the inner light is subtle at 32 px.

## B · Mochi: the squashy blob

![Mochi, all states](media/mochi-dark.png)

- **Personality:** the eager helper. Soft, squashy, expressive, a bit cheeky. Brows and a mouth do the talking, and squash and stretch carry the mood. It always looks the same in both themes: teal #6BBDAB body, #191610 outline, cream highlights.
- **Expressions:**
  - `listening`: stretches up with the voice, a round "ooh" mouth, brows up, sound waves coming in.
  - `thinking`: one brow up, the mouth pulled to the side, thought dots.
  - `acting`: determined brows, then a squash and a hup that launches a card off its head.
  - `done`: a big grin with ^ ^ eyes and a jump.
  - `sleeping`: slumped, with a sleep bubble and z's.
  - `error`: worried brows, small eyes, a wobbly mouth, a sweat drop and a shake.
- **Pros:**
  - The widest emotional range of the four. It reads as a character instantly, like Duolingo or Mona.
  - Squash and stretch is the cheapest way to look alive: it is all `scale`.
  - The best fit for empty states and a friendly 404.
- **Risks:**
  - It is the cutest concept. It may feel childish next to a precise native macOS UI and a privacy story (DIRECTION's rule is to stay sober).
  - It has no link to the app's ring or icon, so it is new brand vocabulary.
  - The outlined sticker style differs from the app's flat UI.
  - `error` is the weakest state at 32 px: the drop is tiny, and it reads mainly through the mouth and brows.

## C · Notch: the robot companion

![Notch, all states](media/notch-light.png)

- **Personality:** the companion. A small, tidy, original robot that is a full character with body language, so it can appear in illustrations: holding the card, pointing, cheering. The app ring (60° cut) is its antenna, and the pill's level bars are its voice meter. A cream shell with a dark visor and teal eyes looks the same in both themes.
- **Expressions:**
  - `listening`: head tilts, a hand goes up to the ear, the ears glow, level bars on the visor follow the voice, and the antenna ring turns (8 s per turn, as in the app).
  - `thinking`: hand on the chin, eyes up, one squinting, and the antenna runs the 1.1 s sweep.
  - `acting`: holds the card in both hands and sends it off.
  - `done`: both arms up and waving, ^ ^ eyes, a hop.
  - `sleeping`: lands, head droops, the visor dims, z's.
  - `error`: red X eyes, the error ring on the antenna, slumped and askew, a red chest light.
  - Bonus: it waves when the cursor comes close.
- **Pros:**
  - The most versatile concept. It is the only one that can act out scenes (hold, give, point) for feature pages and illustrations, which is what the Mona and Angie references do.
  - The strongest app tie through details: the ring antenna and the level bars.
  - It reads as "a character" to anyone.
- **Risks:**
  - **Product contradiction:** Lintel's promise is *no bot* in the meeting (FACTS-app, `no-bot` confirmed). A robot as the face of a meeting app invites exactly the "AI notetaker bot" reading the site argues against.
  - It sits on the DIRECTION §11 anti-reference: the Fireflies "AI teammate" robot. The owner's G2 feedback overrides that rule, but the risk stays.
  - It is the heaviest concept, with the most shapes (45). At 32 px it is busy: the bars and X eyes are legible on 2× screens and soft on 1×.
  - Generic-robot drift. It is original geometry, but screen-face robots are a common archetype, so keep it away from known robots (EVE, BB-8, Grok's avatars).

## D · Porter: the living doorway (wildcard)

![Porter, all states](media/porter-light.png)

- **Personality:** the doorkeeper. A living lintel: the beam over the door is its brow, the dark doorway its face, and the door leaf its mood. Shy cream eyes peek out of the dark and follow you around inside the doorway. It holds the door, lets follow-ups out one by one, and shuts the door to sleep.
- **Expressions:**
  - `listening`: the brow lifts and lights up in accent, the door swings wider, and sound waves come in.
  - `thinking`: one side of the brow goes up and a light runs along the lintel (the app's 1.1 s rhythm), with eyes up at it.
  - `acting`: the door opens wide and small cards walk out.
  - `done`: light spills onto the floor, ^ ^ eyes, a hop and a check.
  - `sleeping`: the door is shut and "snores", the brow is heavy, z's.
  - `error`: the beam slips and tilts, the door hangs crooked, dazed eyes, dust.
- **Pros:**
  - The most ownable: it *is* the name, and no other product has it.
  - The strongest silhouette changes of all four (open, shut, tilted, lit), so it reads at 32 px even in greyscale.
  - The 404 (a slipped lintel and a crooked door) is memorable and not alarming.
  - The threshold metaphor fits the product (things go out only through the door), though any caption saying so is a claim (see below).
- **Risks:**
  - An object character is less instantly lovable than a face-first creature, so it needs the motion to sell it. The stills undersell it, so watch `media/porter.webm`.
  - Eyes in a dark doorway can read as slightly spooky if overdone.
  - A door is also a "barrier" image.
  - The eyes are small: at 32 px they are about 2.5 × 3.5 px.

## Byte weight (measured)

From `node tools/check.mjs` (`gzip -9`, unminified source files, see `media/sizes.json`). The shared runtime (`core.js` 2,826 B gz, `core.css` 622 B gz) is counted in **every** concept's total. The budget is about 8 KB gzip per concept.

| Concept | Shapes in SVG (all states) | SVG gz | CSS gz | JS gz (module, without markup) | Sum of the gzipped files incl. runtime | One gzipped bundle incl. runtime | Minified bundle gz (esbuild) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A · Hum | 29 | 854 B | 1,775 B | 267 B | **6.3 KB** | 5.9 KB | **4.4 KB** |
| B · Mochi | 36 | 993 B | 1,797 B | 260 B | **6.5 KB** | 6.1 KB | **4.6 KB** |
| C · Notch | 45 | 1,066 B | 1,996 B | 268 B | **6.8 KB** | 6.4 KB | **4.8 KB** |
| D · Porter | 36 | 864 B | 1,689 B | 260 B | **6.3 KB** | 5.9 KB | **4.3 KB** |

All four are under 8 KB even unminified. "Minified" is esbuild `--minify` for the JS (module, markup and runtime) plus the CSS (`core.css` and the concept CSS), each gzipped. The page pays for the SVG markup once, in the HTML. A second instance on the same page costs only its markup (about 0.9–1.1 KB gz before HTML compression, and much less once it repeats in the same response).

## Lighthouse (mobile, median of 3)

LIGHTHOUSE_TABLE

## Legibility at 32 px

Real renders: `media/legibility-32-dpr1-{dark,light}.png` (1× screens) and `media/legibility-32-dpr2-{dark,light}.png` (2× screens). Rows: Hum, Mochi, Notch, Porter. Columns: idle, listening, thinking, acting, done, sleeping, error.

![32 px, 2x, dark](media/legibility-32-dpr2-dark.png)

| Concept | At 32 px | Weakest state |
| --- | --- | --- |
| Hum | Every state changes the silhouette (ripple rings, sweep ring, card, check, z's, a red ring plus a tilt). Readable on 1×. | The difference between `idle` and `sleeping` is only the eye shape, so it needs a 2× screen or context. |
| Mochi | Face states read well on 2×. The extras (waves, dots, card, z's) carry 1×. | `error`: the drop is about 1 px on 1×, and it reads through the brows and mouth. |
| Notch | Recognisable as a robot at any size. On 1× it is busy: bars, X eyes and arms blur. | `listening` against `idle` on 1× (the bars are about 1 px wide). |
| Porter | The strongest: the door is open, shut, crooked or lit, the beam lifts or tilts. This reads even in greyscale. | The eyes themselves (about 2.5 × 3.5 px). The state does not depend on them. |

For a tiny UI use (a 16–24 px favicon-sized element), only Hum and Porter hold up. SHAPE's sizes are 56–120 px, where all four are comfortable.

## Motion, performance and accessibility (all four)

- **Layer 0 (no JS):** inline SVG in the HTML with `data-state`, plus CSS. Every state renders and animates with JS off (`verify.cjs` checks it). Fixed `width` and `height` give CLS 0.
- **Layer 1, after idle:** the shared runtime. One passive `pointermove` listener, throttled with rAF, with reads before writes. Only visible instances are observed (`IntersectionObserver`), only on hover-capable fine pointers, and the loop stops when settled. It writes CSS custom properties through CSSOM only, so it works under the site's `style-src 'self'` CSP: 0 violations on all four embed pages (`media/verify.txt`).
- **Only `transform` and `opacity` are animated.** `check.mjs` fails on any other keyframe property. Offscreen instances pause their CSS animations.
- **Reduced motion:** with `prefers-reduced-motion: reduce` or the sheet toggle, 0 animations run, there is no pointer tracking, and every state shows its static pose (the thinking ring becomes the app's static half ring). Measured in `verify.txt`.
- **Pause:** `api.pause()` freezes every loop (measured: 0 running CSS animations). The sheet has a visible "Pause all animation" button.
- **Decorative:** `aria-hidden="true" focusable="false"`, no text in the SVG (EN and PL share one file), and the state is always also said in text.
- **Colours:** only token values (`check.mjs` checks every hex against the palette).

## Deviations from SHAPE §7 and DIRECTION §9 (owner decision needed)

The owner's G2 feedback ("alive", "interactive") conflicts with some binding rules written for the glyph mascots:

1. **Loops longer than 5 s.** DIRECTION §9 and SHAPE §7.6 say motion runs once, for 5 s or less. Breathing, blinking and glancing are continuous, and so are the listening, thinking and acting loops. WCAG 2.2.2 then requires a way to pause. The proposal, decided per page:
   - a site-level "Pause animations" control (GitHub uses one for its logo bar), wired to `pause()`; or
   - ambient loops that stop after 5 s without interaction, while pointer reactions continue. Reactions to user input are not auto-playing motion.

   Reduced motion already stops everything.
2. **JS.** SHAPE §7 says CSS only. Layer 1 adds about 2.6 KB gzip of minified JS after idle. Layer 0 works without it.
3. **Shapes per file: 29–45, against the limit of 20.** SHAPE assumed one SVG per pose. Here one SVG holds every state, so states can transition. The 4 KB gzip limit per pose still holds: the whole SVG is at most 1.1 KB gzip.
4. **Colour classes beyond SHAPE's four:**
   - fixed token values, so that a character keeps its look in both themes: cream, coal, teal, deep teal, ink-light, both error values;
   - `--accent-on`, `--surface-card` and `--surface-page`.

   These are all existing palette tokens; no new colours.
5. **Placement in the hero.** SHAPE put the mascot "not in the hero". The owner's references (Mona peeking over the hero edge) argue for a hero appearance. The embed pages show it at 120 px next to the H1, which stays the LCP element. The mascot is never the LCP element.
6. **Captions are claims.** The sheet's step labels ("Records the meeting", "Writes the notes", "Prepares follow-ups", "Ready to review") are placeholders. On the site, each caption must be a registered claim (SHAPE §7.10). Per the owner's G2 override, every model and integration is shown as available with no Coming soon badges. The mascot assets contain no third-party names or logos at all.

## Recommendation

**A · Hum as Lintel's mascot.** Of the four, it best matches what the owner pointed at (a living voice orb that looks at you) and the product's own act (listening). It keeps the app ring as part of its body language. It is the most legible at small sizes and the lightest. It stays calm enough for a privacy-first, professional tool, and it fits every SHAPE placement: hero edge, how-it-works steps, empty states, the 404.

- **If Hum feels too reserved,** take Mochi's best idea rather than Mochi itself: give Hum two-state brows and the poke squash. That costs about 10 more shapes and keeps the orb.
- **Porter is the strongest wildcard** and the most ownable (it is the name). Consider it for the 404 and the "Lintel" brand moments even if Hum is the mascot. GitHub keeps a second mascot (Ducky) for this.
- **Do not lead with Notch.** It is the best illustration character, but a robot contradicts the "no bot in your meeting" promise and sits on the Fireflies anti-reference. Use it, if at all, only in illustration scenes where it clearly lives on the Mac.

Next step if the owner picks one: port it into the chosen prototype's hero and how-it-works section with `lookAt()` tied to the demo cards, add the site-level pause control, and rerun Lighthouse inside the full page.
