# F. Mascots and motion: how "alive" sites are built, and a recipe for Lintel

Date: 2026-12-11. Branch `feat/redesign-prep`. Owner feedback at G2: the abstract-glyph mascots were wrong; wanted a living character with expressions (ChatGPT voice orb, Grok companion, Angular, GitHub Mona), and a page that feels alive (wisprflow.ai, github.com).

**Method.** Playwright 1.65 driving installed Google Chrome (1280x800), real cursor moves, slow wheel scroll, DOM and `getAnimations()` inspection, response sizes from the network (`content-length`, so mostly compressed transfer; media is range-requested and can be counted twice). Scripts are in `/tmp` and not committed. Media: `motion/*.jpg` (frames at hero, cursor positions, scroll steps) and the older `motion/*.webm` clips (wisprflow, linear, raycast, angular, about 0.4-0.5 MB each). **I could not record new videos**: `recordVideo` produced empty files with system Chrome, so github.com evidence is frames plus measurements, not video. Mascot desk research (primary sources and caveats) is in `motion/mascots-part-a.md`; this file keeps the conclusions. Anything not verified is marked so.

## 1. Mascots

| Mascot | Form | Personality / expression | Animation | Format and weight |
| --- | --- | --- | --- | --- |
| **ChatGPT voice orb** | Blue-white fluid sphere, no face. Replaced the black dots in Sept 2024. | None by anatomy: it swells and pulses with voice amplitude (listening vs speaking). Deliberately neutral (users ask to recolour it). | Continuous, driven by one signal (audio level). | OpenAI has published nothing; chatgpt.com blocked my probe. Native rendering, **unverified**. Open-source clones (ElevenLabs UI Orb, OGL tutorials) are WebGL/GLSL fed by an amplitude uniform. |
| **Grok companions** (Ani, Rudi, Valentine, 2025) | Full-body animated 3D avatars in the iOS app. The Grok mark itself is an abstract glyph. | Poses, scripted moves, background changes with the conversation; personality is mostly the system prompt. | Real-time 3D. | Engine **unverified** (no credible source for Unity or Live2D). A single low-quality source says the 3D mode was wound down in July 2026, unverified. Costly, moderation-heavy, uncomfortable press: wrong for us. |
| **Angular** | There is an official mascot, **Angie**, but only in the angular.dev press kit (PNG poses). The brand's live element is the gradient shield (since v17, 2023; not a 2025 rebrand). | Cheerful static poses. | The gradient logo has an animated GIF variant; nothing on the homepage is a character. | angular.dev is mostly text: 27 requests, 1.38 MB, no canvas/video/Lottie, 8 SVGs, 9 CSS animations, `animation-timeline` supported (frames in `motion/angular-*`). Lesson: Angular is *not* alive on the page. |
| **GitHub Mona** | Octocat 2.0: a **3D, soft, pink-faced cat-octopus** with big violet eyes. Ducky is the second mascot; Copilot has a pearl-textured Mona. | Eyes and head. **She turns her head and eyes towards the cursor** (measured, frames `github-mona-cursor0/1/2`); a happy "smile" mesh; sits peeking over the hero edge. | Continuous WebGL loop, see below. | See section 2. |
| **Duolingo** | Flat vector characters. | Eyebrows, eyes, mouth shapes (20+ visemes per character), nod, blink, eye-roll; "thinking" is an intentional head tilt; idle variants (8 heads x 8 bodies) hide loops. | Rive state machines in the app; web splash uses Lottie JSON. | Lily's whole Rive file is under 1 MB. duolingo.com splash: six Lottie JSON files, 41-173 KB each. |
| **Go gopher / Rust Ferris** | Flat SVG, no motion. | Charm from many situations and a few emotions (Ferris: happy, panic, gesture, "says"). | None. | 7-19 KB SVG each. |
| **Clippy / Mico (Copilot, Oct 2025)** | Clippy: paperclip with eyes. Mico: a blob that changes colour with the interaction. | Clippy failed by interrupting, ignoring dismissals and being modal. Mico appears only in voice mode, can be turned off, and has a Clippy easter egg. | Mico is signal-driven, like the orb. | Not disclosed. |
| **Claude Code Clawd** | Pixel mascot drawn with block characters. | Charm from constraint and living where the product lives. | A few frames of text. | Bytes. |

### GitHub Mona in depth (github.com, measured today)

- **Hero:** a 3D Mona peeks over the edge of the colour bar under the CTA (a 175x175 canvas, clipped by the section). Her head and eyes follow the pointer. Colored confetti squares float around her (CSS `mona-particle-burst`, 4 s, SVG).
- **Mid page:** a `300x150` canvas inside a pixel grid band: Mona hops across a grid of coloured cells and leaves a trail of green/pink/blue squares, like a contribution graph. A second band later does the same. The same asset serves all three (cached; the transfer list shows several fetches in one load).
- **Tech:** three.js (`__THREE__` global, a `GLTFLoader` chunk of about 118 KB) plus `mona-smile-*.glb`, **222,804 B, `immutable`, 1-year cache**. I parsed the glb: 13 plain nodes (`Body`, `Leg_1`, `Leg_2`, `Eye`, `Eyelash`, `Pupil`, `Pupil_Highlight`, `FaceSmile2`, `Head`, `Mouth`, `Nose`, `MonaHead`, `Mona`), **no skin, no morph targets, no baked animation clips, no textures**. All motion (head turn, eyes, hop) is JavaScript transforming nodes. Total cost: about 340 KB for the character. The page's `landing-pages-*.js` is 628 KB.
- `requestAnimationFrame` ran about 90 times per second in the hero (all rAF users together) and about 180 per 2 s far down the page, so the loop is not obviously paused offscreen (not conclusive).
- **Other motion on the page:** auto-scrolling logo bar (60 s CSS loop, with a visible pause button); a blinking text cursor on the mono eyebrow labels ("BUILT WITH GITHUB ▮"); colour-strip and ducky "enter" animations (1.8 s, CSS); 10 opacity transitions on grid cells; pixel-corner decorations; a **1.3 MB hero MP4** (`autoplay` false until triggered) and a 310 KB AV1 loop for Copilot. Total page: 6.4 MB over 140 requests (3.0 MB media).
- **/features/copilot:** dark, 3 looping muted MP4s of the real Copilot app (0.7-0.85 MB each, 24.9 MB of media in my capture because of range requests), 200 inline SVGs, one Mona canvas (148 px), stills of the product as 74-96 KB webp. **No Lottie and no Rive anywhere on github.com.**
- **404:** two inline base64 SVG illustrations (a Star Wars-costumed Mona), no JS, no canvas. The old parallax Octocat is gone.
- **Brand rules** (brand.github.com/graphic-elements/mascots): "less is more", not a space filler, not a logo; never to explain, interrupt, sell, or for serious topics (money, security, apologies, crises). Worth copying as our own rules.

## 2. Motion and interactivity on alive sites

### github.com (homepage)

| What | Trigger | Technique | Cost |
| --- | --- | --- | --- |
| Mona head/eye follow | cursor, continuous | three.js, 13-node glb, JS | about 340 KB, hero 175 px |
| Mona hops through pixel grid, trail of coloured cells | scroll into view | WebGL canvas 300x150 over a CSS grid | shared asset |
| Particle burst around Mona | load / enter | CSS keyframes on SVG rects, 4 s, once | bytes |
| Colour strip under hero draws in, ducky rides it | load | CSS animation 1.8 s | bytes |
| Logo bar | loop | CSS `translateX`, 60 s, pause button | bytes |
| Mono labels with blinking block cursor | loop | CSS, 833 ms x 3 | bytes |
| Hero and Copilot product videos | scroll/viewport | muted MP4 (AV1 for Copilot) | 0.3-1.3 MB |
| Feature cards, sticky sections | scroll | gsap present (`gsapVersions`), mostly CSS transitions | inside 628 KB bundle |

Feel: a very precise grid (hairline borders, 1 px rules, pixel squares) with one soft 3D character as the single organic element. Movement is small and tied to *your* cursor and scroll. The pixel squares are the "polished" part: they echo the contribution graph and give the page a visual rhythm.

### wisprflow.ai (frames `wispr2-*`, older `wisprflow-*`, `wisprflow.webm`)

| What | Trigger | Technique |
| --- | --- | --- |
| Hero dictated text travels along a looping SVG path and dives into a waveform pill; labels such as "Grammar corrected" flip in | load, loop | SVG `<textPath>` (5 instances, one in Hindi), GSAP 3.15 + MotionPathPlugin; 2 SMIL animations |
| Sticky "How it works" with three steps (Speak naturally / Edits as you speak / Use it anywhere) and a blurred photo morphing under a dark pill | scroll, pinned and scrubbed | GSAP ScrollTrigger: 6 triggers, 1 pin, 1 scrub |
| Waveform pill in the demo | loop | animated bars, SVG/CSS |
| Product toasts and a footer icon | in view | 2 Lottie `.lottie` files, 25 KB and 1.3 KB |
| Background "melt" blobs | ambient | one `canvas.flow-melt-canvas` (400x468) in `.flow-bg-layer` |
| Big black rounded section sliding up over cream, serif italic emphasis | scroll | CSS |
| Quote cards, press logos | scroll | reveal transitions |

Feel: **the page is alive because the product's own artefact (the text) is the moving thing**. It runs at about 58 fps idle. The price: 4.6 MB over 185 requests, 56 scripts, GTM and ad tags 0.7 MB, 2.7 MB images; Lighthouse mobile performance 45 (A-competitors). It looks alive *and* is slow: that is the trap to avoid.

### Others (older clips in `motion/`)

- **Linear** (`linear.webm`, frames `linear-*`): almost no libs, 335 inline SVGs, 4 CSS animations, 1.3 MB of images. Alive through crisp product UI and subtle hover states, not through characters.
- **Raycast** (`raycast.webm`): 196 SVGs, 40 animations (18 running), one canvas, no JS animation library detected, 2.4 MB of images. Keyboard-themed micro-interactions, glow, and shortcut-key animations.
- **Angular**: scroll-timeline supported but used lightly; weight is fonts and scripts, not motion.

### What "alive" consists of (synthesis)

1. A **protagonist element that moves because the product does** (Wispr's text, GitHub's Mona, Raycast's keys).
2. **Input-reactive micro-motion**: cursor tracking, hover lifts, scroll pinning. Reaction reads as aliveness more than any loop.
3. **Small ambient loops** (blink, cursor blink, logo ticker), always with a pause.
4. **Structure that makes motion read as polished**: grids, hairlines, consistent easing.
5. Everything above the fold stays cheap; heavy things are below it and deferred.

## 3. Recipe for Lintel within Lighthouse 100

**Budget.** Keep the first load unchanged: the mascot's final pose is inline SVG, in the HTML, in a fixed box (explicit `width`/`height` or `aspect-ratio`), so CLS is 0 and LCP is text/image as before. Everything below runs after `load`.

1. **Layer 0, server-rendered (0 JS):** inline SVG, 1 KB gzip or so per pose; states as `data-state` on the root (`idle | listening | thinking | acting | done | error`). CSS only for: blink (`scaleY` on the lids, 120 ms every 3-6 s via `animation-delay` jitter), breathing (`transform: translateY/scale` 4-6 s), the ring sweep for thinking (the app's 1.1 s per turn), a done check drawn with `stroke-dashoffset`. Animate **only `transform` and `opacity`** (compositor, no layout, no paint).
2. **Layer 1, tiny JS after idle (about 1 KB, `requestIdleCallback`):**
   - pointer tracking: one `pointermove` listener, `requestAnimationFrame`-throttled, writes `--lx` and `--ly` (clamped -1..1) on the mascot root; CSS turns them into pupil `translate` (about 3-4 px) and a head tilt (about 3 deg). Attach it only while the root intersects the viewport (`IntersectionObserver`), remove it when not; skip entirely on `(hover: none)`.
   - blink and look-around scheduler (random timers), plus the state machine that follows the page: the demo steps set `data-state`.
   - idle "attention": after 6 s without pointer movement, look briefly at the nearest CTA.
3. **Layer 2, canvas, optional:** a single 2D canvas (not WebGL) for an ambient glow or pixel-grid effect (GitHub-style squares), drawn at 30 fps, paused when offscreen or when the tab is hidden, size fixed in CSS. Prefer plain CSS/SVG squares with staggered `animation-delay` first; they cost bytes and no JS.
4. **Scroll-driven sections:** use CSS `animation-timeline: view()` / `scroll()` (Chrome and Safari support it; Raycast, Linear and Angular already ship feature-detected use) inside `@supports`, with the end state as the default so unsupported browsers show the final layout. No GSAP, no Lenis. If a pinned scene is required, `position: sticky` + CSS scroll timeline.
5. **Lazy heavy formats only if CSS/SVG cannot do it.** Costs (measured with jsdelivr brotli, 2026-12-11, runtime only, no asset): `lottie_light` **40 KB**; `@rive-app/canvas-lite` wasm **300 KB** (+ JS wrapper; I did not measure the wrapper in isolation); full Rive canvas wasm **794 KB**; dotLottie wasm **385 KB**; three.js module **139 KB** (GitHub additionally pays 223 KB for the glb). Asset samples: Rive UI loops about 15 KB, Duolingo Lily under 1 MB, Duolingo web Lottie 41-173 KB each, Wispr Lottie 1.3-25 KB. I did **not** run Lighthouse with these libraries; my estimate (unmeasured) is that anything loaded after `load` on idle and below 300 KB compressed will not affect the mobile score, but it does count in total transfer and TBT if its init is long. Decide by building a spike and measuring, as ADR 0001 did.
6. **Reduced motion:** `@media (prefers-reduced-motion: reduce)`: no loops, no tracking, no blink, no hops; the mascot shows the pose for the current state and changes pose instantly (state change is information, so keep it). Pause button on anything looping more than 5 s (WCAG 2.2.2); the logo-bar pattern from GitHub shows how. Do not run `animation-timeline` effects for this setting; use the final layout.
7. **Never:** third-party tags (Wispr's 0.7 MB of GTM/ads), autoplay video above the fold, animating `top/left/width/height/box-shadow`, layout-affecting reveals (hidden elements must keep their box; reveal by `opacity`/`transform`), canvas without a fixed CSS size, `will-change` on many nodes, text typed by JS into the LCP node, WebGL in the hero, a mascot that interrupts (Clippy) or speaks first.
8. **Demo ties:** the mascot is the "narrator" of the hero action card. When the demo advances, `data-state` moves listening -> thinking -> acting -> done; its gaze goes to the card being produced, then to the Approve button. That uses the same state machine as the app ring and costs no extra asset.

## 4. Recommendation: mascot forms

The abstract glyphs failed because they had **no face and no reactions**. Mona works because she has eyes, looks at you, and sits in the page's structure. ChatGPT's orb works because it reacts continuously to one signal. Lintel should combine both:

**Primary: "Lintel", a living orb with eyes (build this).**
- **Form:** the app ring becomes a soft, rounded, slightly squashed orb (keep the ring and its 60-degree cut as a tiny notch or as a ring orbiting it so the brand link survives). Warm black body with the teal as light, two large eyes (white sclera, dark iris/pupil, one small highlight each), no mouth at first. Eyes carry 80% of the character. Colours only from the approved palette.
- **Expressions (SVG, 6-8 poses, all sub-4 KB):**
  - idle: eyes half-relaxed, slow breathing; blinks every 3-6 s;
  - listening: eyes wide, pupils large, body leans toward the sound, small teal "ripple" rings;
  - thinking: eyes look up-right, one brow (a small arc) raised, the ring sweeps around it;
  - acting: eyes follow a card leaving; quick nod (3 px down and up);
  - done: eyes turn into upward arcs (happy), a tiny hop (translateY -6 px, 300 ms ease-out), check appears;
  - error / 404: eyes small, pupils low, body flat (dazed), looks sideways;
  - delight on poke: eyes squeeze shut for 200 ms, squash 4 percent.
- **Reads at 32 px:** use only large eye shapes, 2-state brows, and body squash; avoid pupils smaller than 3 px.
- **Behaviour:** looks at the cursor within 3-4 px of pupil travel; blinks randomly; looks at CTA after idle; never blocks content; sits at the hero edge ("peeking", as Mona does) so it is not a space filler; appears again at demo steps, the empty state, the 404 and the end CTA.
- **Cost:** about 3-6 KB SVG, about 1 KB JS, CSS keyframes: no libraries. Score-neutral.

**Optional companion (phase 2, only if the owner wants more character): a small robot "helper"** (cube head, one antenna that is the ring) that carries the action cards: it *holds up* the draft the orb prepared and blinks "ready". Keep it to 3 poses and the same eye language so both feel like one species. I do not recommend it at launch: two characters double the design, QA and copy work (also in Polish), and GitHub's own rules favour one mascot with restraint.

**Do not build:** a Grok-style companion (3D, moderation, wrong tone), WebGL/three.js Mona clone (about 340 KB and main-thread cost for a hero gimmick), or a Clippy-style assistant that talks.

**Add as site-wide "aliveness" at near-zero cost** (from the GitHub/Wispr analysis): (a) the hero artefact itself animates (a transcript line turning into an action card, like Wispr's text path, but as CSS translate/opacity steps), (b) one pixel-grid divider band in teal/ink tones with staggered CSS squares and the orb peeking over it, (c) blinking mono cursor on eyebrow labels, (d) hover lifts on cards and a kbd-key press animation on shortcuts (Raycast), (e) CSS scroll-timeline reveals with reduced-motion fallbacks.

## 5. Open items

- Run a real spike: the orb in three variants (CSS only; CSS + 1 KB JS; Rive lite) in the existing Lighthouse harness to confirm the 100 and TBT. Unmeasured here.
- Check that "pointer follow" does not conflict with the no-inline-style rule (it sets CSS custom properties via `style.setProperty` from script, which is allowed by CSP as long as `style-src` allows CSSOM; verify in the postbuild headers).
- Polish alt text and `aria-hidden` policy: the mascot is decorative (`aria-hidden`, no focus), the state is conveyed in text elsewhere.
- Unverified in this pass: how ChatGPT's orb is rendered, Grok's 3D stack, Raycast/Arc/Cursor mascots, whether GitHub pauses its WebGL loop offscreen.
