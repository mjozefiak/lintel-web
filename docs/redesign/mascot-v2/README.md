# Mascot v2: four living characters

Date: 2026-12-11. Branch `feat/redesign-prep`. Status: exploration for the owner. Nothing here is wired into the site.

This round answers the G2 feedback: the abstract glyphs (Signal, Iris, Lintel, Tile) were rejected. The owner wants a living character with a personality and expressions (references: ChatGPT voice orb, Grok companion, Angular, GitHub Mona) that reacts to the cursor and the page, within Lighthouse ≥ 95 (target 100), CLS 0, and with `prefers-reduced-motion` support. The recipe follows research F (`docs/research/2026-12-redesign/F-mascots-motion.md` §3): layer 0 is inline SVG plus CSS, layer 1 is a small script after idle, and only `transform` and `opacity` are animated.

| Concept | Folder | Character |
| --- | --- | --- |
| A · **Hum** | `a-hum/` | A living teal orb with eyes. It swells with the voice and has the app ring as a halo. |
| B · **Mochi** | `b-mochi/` | A soft, squashy blob with brows and a mouth. Squash and stretch carry the mood. |
| C · **Notch** | `c-notch/` | A small robot companion. The app ring is its antenna, level bars on the visor are its voice. |
| D · **Porter** | `d-porter/` | A living doorway: the lintel is the brow, the doorway the face, the door the mood. |

The comparison, sizes, 32 px legibility and the recommendation are in [CONCEPTS.md](CONCEPTS.md).

## Open these

- `sheet.html` (double-click, works from `file://`, no network): every concept × every state, live. It has a stage with state buttons and a voice-level slider for each concept, the 96/56/32 px strips and four scenes (How it works steps, peeking over a card edge, 404, empty state). Controls: theme (System, Light, Dark), Reduced motion, Follow cursor, Pause all animation.
- `media/`:
  - `hum.webm`, `mochi.webm`, `notch.webm`, `porter.webm`: about 25 s each. The cursor circles the character and pokes it, then the clip steps through listening → thinking → acting → done → error → sleeping and wakes it. The Notch and Porter clips are in light theme, Hum and Mochi in dark.
  - `overview-tour.webm`: all concepts × all states, dark then light, with the cursor sweeping across.
  - `overview-{dark,light}.png`, `sheet-{dark,light}.png`, `<concept>-{dark,light}.png`: static final frames (reduced motion).
  - `legibility-32-dpr{1,2}-{dark,light}.png`: real 32 px renders.
  - `verify.txt` (behaviour checks), `sizes.json` (byte budget), `lighthouse.json` (scores), `videos.json` (sizes and durations of the webm files).
- `embed/<concept>.html`: one character in a realistic hero, served with the site's CSP. These are the Lighthouse and CSP test pages. Serve them with `node tools/serve.mjs 4710`, then open `http://localhost:4710/embed/hum.html`.

## Files per concept

```
core.js             shared runtime (pointer follow, states, synthetic voice, sleep, poke, pause)
core.css            shared colour classes and motion switches (reduced motion, paused, offscreen)
tokens.css          demo-only token layer (the site already defines these variables in globals.css)
a-hum/hum.js        ES module: exports `markup` (the SVG string) and `mount(el, opts)`
a-hum/hum.css       the character's states and motion
a-hum/hum.svg       the same markup as a file (generated from hum.js by tools/build.mjs)
```

The same layout applies to `b-mochi/mochi.*`, `c-notch/notch.*` and `d-porter/porter.*`.

## Embedding (how a prototype or the Next.js site uses it)

**Layer 0: server-rendered, no JS.** Put the markup inline in the HTML with the state already set, and link the CSS. Every state renders and animates (blink, breathing, the state's motion) without any script. The box size comes from the `width` and `height` attributes, so CLS is 0.

```html
<link rel="stylesheet" href="mascot-v2/core.css">
<link rel="stylesheet" href="mascot-v2/a-hum/hum.css">
<!-- markup from a-hum/hum.svg (or `markup` from hum.js); set data-state and the size -->
<svg class="mx mx-hum" data-state="listening" viewBox="0 0 128 128" width="96" height="96" aria-hidden="true" focusable="false">…</svg>
```

**Layer 1: enhance after idle.** Mounting adds pointer follow, the synthetic voice level while listening, random blink offsets, poke, auto-sleep and the state API.

```js
import { mount } from './mascot-v2/a-hum/hum.js';
requestIdleCallback(() => {
  const hum = mount(document.querySelector('svg.mx-hum'), { sleepAfter: 12000 });
  hum.setState('thinking');
});
```

If `el` is a container without an `svg.mx` inside, `mount` injects `markup` into it (client-only use, for example the prototypes).

### API

`mount(el, opts) → api`. `el` is the server-rendered `<svg class="mx …">` or a container.

| Option | Default | Meaning |
| --- | --- | --- |
| `state` | the markup's `data-state` | Initial state: `idle`, `listening`, `thinking`, `acting`, `done`, `sleeping` or `error` (`STATES` in `core.js`). |
| `size` | the markup's attribute | Sets the `width` and `height` attributes in px. Prefer setting them in the server markup. |
| `follow` | `true` | The eyes, head or body follow the pointer. It is skipped automatically on `(hover: none)`, on touch, and under reduced motion. |
| `poke` | `true` | Clicking the character triggers a squash and a happy reaction, and wakes it if it is asleep. |
| `sleepAfter` | `0` (off) | Falls asleep after this many ms in `idle` without pointer movement, and wakes on the next movement. |

| Method | Meaning |
| --- | --- |
| `setState(name)` | Switch state. CSS transitions take care of the in-between. |
| `state` | The current state (getter). |
| `setLevel(v)` | Real input level 0..1 while listening (for example from the demo's waveform). `null` returns to the built-in synthetic voice. It never touches the microphone. |
| `lookAt(target)` | Look at an element or at `{x, y}` in viewport px, for example the card the demo just produced or the Approve button. `null` returns to the pointer. |
| `setFollow(bool)` | Turn pointer follow on or off. |
| `poke()` | Play the poke reaction from code. |
| `pause()` / `resume()` | Freeze or restart every loop of this instance (WCAG 2.2.2). |
| `destroy()` | Unobserve, remove listeners, and remove injected markup. |

Global: `setMotion('reduce' | 'full' | null)` from `core.js` forces the motion mode for every mascot on the page (`null` follows the OS). The sheet's Reduced motion checkbox uses it.

### What the runtime does and does not do

- **One shared `pointermove` listener** (passive), throttled with `requestAnimationFrame`. Each frame first reads every visible mascot's rect, then writes. It runs only while at least one mascot is visible (`IntersectionObserver`), only on `(hover: hover) and (pointer: fine)`, and never under reduced motion. The loop stops once the eyes settle.
- **It writes only CSS custom properties**, through CSSOM (`--lx`, `--ly`, `--amp`, `--bd`), plus classes and data attributes. CSP `style-src 'self'` does not block CSSOM, and `tools/verify.cjs` checks this under the site's exact CSP. It never injects `<style>`, never sets a `style=""` attribute in markup, and makes no network requests.
- **Offscreen mascots get `data-off`,** which pauses their CSS animations.
- **Every animation is on `transform` or `opacity`,** and `tools/check.mjs` fails on any other keyframe property. Each base style is the static frame, so `prefers-reduced-motion: reduce` (or `setMotion('reduce')`) removes every animation and shows a meaningful pose per state. The thinking ring becomes the app's static half ring.
- **Accessibility:** the SVG is decorative (`aria-hidden="true" focusable="false"`) and contains no text. The state is always also said in text next to it, so a poke is a bonus, not a control.

### Colours

All colours are token values (`tokens.dtcg.json`), with no new colours:

- **Theme-adaptive classes:** `f-ink`/`s-ink` → `--text-primary`, `f-acc` → `--accent-fill`, `f-on` → `--accent-on`, `f-qt` → `--text-secondary`, `f-err` → `--status-error`, `f-card` → `--surface-card`, `s-pg` → `--surface-page`.
- **Fixed classes,** so a character keeps its own look in both themes: `f-cream` #F1EEE9 (ink-dark), `f-coal` #161310 (surface-dark), `f-teal` #6BBDAB (accent-dark), `f-deep` #267C6C (accent-light), `s-line` #191610 (ink-light), `s-red` #FF6961 (error-dark), `f-crim` #D70015 (error-light).

This is wider than SHAPE §7.3, which allows four classes (`m-ink`, `m-accent`, `m-quiet`, `m-error`). See CONCEPTS.md, "Deviations from SHAPE §7".

## Tools (reproducible, all inside this folder)

```
node tools/build.mjs                  # writes <concept>.svg, sheet.html, embed/*.html from the modules
node tools/check.mjs                  # forbidden elements and attributes, palette, keyframe properties, gzip sizes -> media/sizes.json
node tools/serve.mjs 4710             # static server with the site's CSP and gzip (for embed/ and Lighthouse)
NODE_PATH=../../../node_modules node tools/verify.cjs   # behaviour checks (needs serve.mjs on 4710) -> paste into media/verify.txt
NODE_PATH=../../../node_modules node tools/record.cjs [png|video|all]   # PNGs and webm into media/
NODE_PATH=../../../node_modules node tools/frames.cjs media/hum.webm out.png 8   # contact sheet of video frames
node tools/lighthouse.mjs             # mobile Lighthouse, 3 runs per embed page, median -> media/lighthouse.json
```

Video capture note: Playwright 1.65's `recordVideo` produced no file here, because the cached ffmpeg rejects one of its arguments, with both system Chrome and the bundled Chromium. `record.cjs` therefore records the CDP screencast (about 60 fps captured), resamples it to a constant 30 fps, and encodes it with Playwright's own ffmpeg (libvpx, webm). `videos.json` lists each file's size and its duration, as read back by Chrome.
