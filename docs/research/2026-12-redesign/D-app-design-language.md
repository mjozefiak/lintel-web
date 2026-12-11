# D – App visual language audit (Lintel macOS app → website redesign)

Date: 2026-12-11. Scope: read-only audit of `/Users/mikolaj/Projects/lintel/lintel` (app repo, `main` @ 15c7768d). No code was modified in either repo, nothing was sent to external services.

Legend: **[Measured]** = read from a file or computed by me (path cited). **[Opinion]** = my judgement.

---

## 1. Sources and method

| Source                                                                                                                                      | Used for                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `Sources/LintelUI/Brand/LintelBrand.swift` (`BrandPalette`)                                                                                 | Single source of truth for all colour tokens (hex + alphas)          |
| `Resources/Assets.xcassets/AccentColor.colorset`, `AccentText.colorset`                                                                     | Accent / accent-text (light + dark), match `BrandPalette`            |
| `Resources/Brand/*.svg` (app icon, symbol, logo, menubar template)                                                                          | Mark geometry, wordmark, icon construction                           |
| `Resources/Assets.xcassets/AppIcon.appiconset/icon_512x512.png` (viewed)                                                                    | Icon appearance                                                      |
| `.ai/prototypes/lintel-brand/index.html`, `.ai/prototypes/lintel-app/` (+ README)                                                           | Prototype CSS the Swift tokens were taken from (radii, sizes, glass) |
| `Sources/LintelUI/TextSize.swift`, `Components/LintelRing*.swift`, `LintelPill.swift`, `PillHover.swift`; `Sources/LintelApp/Panel/*.swift` | Type scale, motion, materials, radii                                 |
| `Resources/Localizable.xcstrings` (sampled 30 strings)                                                                                      | UI copy tone                                                         |
| `lintel-web/AGENTS.md`, `lintel-web/docs/prototype/index-accepted-v5.1.html`                                                                | Website tokens to compare                                            |

**Screenshots: skipped.** `dist/` does not exist in the app repo (no built `Lintel-QA.app`), and building a debug app was out of scope ("only if already built"). The one visual I inspected is the shipped app-icon PNG. The app's own HTML prototypes (`.ai/prototypes/lintel-app/index.html`, `lintel-brand/index.html`) are the authoritative rendering of the UI and can be opened locally by whoever does the design work.

---

## 2. Do the website tokens originate from the app? — **Yes, exactly.**

**[Measured]** All five tokens named in `lintel-web/AGENTS.md:16` are in the app's `BrandPalette`:

| Web token            | App constant (`LintelBrand.swift`) | Role in app                                                       |
| -------------------- | ---------------------------------- | ----------------------------------------------------------------- |
| `#161310` warm black | `surfaceDark`, `onAccentDark`      | Brand surface (dark); app-icon background (`lintel-app-icon.svg`) |
| `#F1EEE9` ink        | `inkDark`                          | Mark ring colour on dark, primary text (dark)                     |
| `#6BBDAB` teal       | `accentDark`, `accentTextDark`     | Accent (dark) = the icon's core dot                               |
| `#F6F3ED`            | `surfaceLight`                     | Brand surface (light)                                             |
| `#267C6C`            | `accentLight`                      | Accent (light) fills/graphics                                     |

The doc comment on `BrandPalette` says the source is `.ai/prototypes/lintel-brand/index.html` ("Verdigris accent, warm neutrals, flat colour: no gradients and no glow"). The web prototype `docs/prototype/index-accepted-v5.1.html:43-44` copies those variables verbatim (`--accent`, `--accent-text`, `--tint`, `--secondary`, `--ok/--att/--er`, `--fill`, `--onacc`). It also embeds a `.nw` (new-window) scope with the app main-window neutrals (`--win:#1C1915 --side:#141210 --card:#26221E`, light `#F6F4F0 / #E7E4DE / #fff`), identical to `BrandPalette.window*/sidebar*/card*`.

**Drift between web and app (small, [Measured]):**

- Hairline: web dark `rgba(255,255,255,.13)`, light `rgba(25,22,16,.14)`; app `0.11` in both (brand prototype `.10`). Web glass `rgba(34,30,27,.58)` / `rgba(255,255,255,.55)` vs brand prototype `rgba(38,34,30,.66)` / `rgba(255,255,255,.70)`. Not a conflict, the web values are slightly more visible hairlines.
- Web adds `--muted:#C2BAAE` / `#554E45` (docs prototype line 432-433), not in the app. Fine, but it is a web-only invention (AGENTS.md says "do not invent colors"); it is simply a more contrasty secondary text.
- The app has **two dark surfaces**: brand surface `#161310` (icon, landing, About art) and the main-window neutral `#1C1915` (window) / `#141210` (sidebar) / `#26221E` (cards). For a "looks like the app" site, section/page backgrounds should be `#161310`-family, and any embedded app-window mock should use the window triple.

---

## 3. App design language (measured)

### 3.1 Colour (hex, light / dark)

Core tokens (`BrandPalette`, `LintelBrand.swift:7-70`):

| Token                                | Light           | Dark            | Notes                                                             |
| ------------------------------------ | --------------- | --------------- | ----------------------------------------------------------------- |
| accent (fills, caret, bars, toggles) | `#267C6C`       | `#6BBDAB`       | "Verdigris"; flat, one accent, no gradient/glow                   |
| accent.text                          | `#036152`       | `#6BBDAB`       | Light accent is 3.2:1 on selected row so text gets a darker value |
| on-accent (text on accent fill)      | `#FFFFFF`       | `#161310`       |                                                                   |
| ink / primary text                   | `#191610`       | `#F1EEE9`       | Also the mark ring colour                                         |
| brand surface                        | `#F6F3ED`       | `#161310`       | Landing page / About art                                          |
| window                               | `#F6F4F0`       | `#1C1915`       | `--win`                                                           |
| sidebar                              | `#E7E4DE`       | `#141210`       | `--side`                                                          |
| card                                 | `#FFFFFF`       | `#26221E`       | `--card`                                                          |
| secondary text                       | `#6B645A`       | `#A39B8F`       | `--sec`                                                           |
| hairline                             | `#191610` @ 11% | `#FFFFFF` @ 11% | borders/dividers                                                  |
| fill (chips, key caps, search field) | `#191610` @ 6%  | `#FFFFFF` @ 8%  |                                                                   |
| selection tint (main window)         | accent @ 14%    | accent @ 20%    | launcher: 14% / 18%                                               |
| status ok                            | `#1E8E3E`       | `#32D74B`       | graphics only (3:1); status text stays in label colour            |
| status attention                     | `#B25E00`       | `#FF9F0A`       |                                                                   |
| status error                         | `#D70015`       | `#FF6961`       |                                                                   |
| on-status glyph                      | `#FFFFFF`       | `#161310`       |                                                                   |

Rules in code: warm neutrals only (`WarmNeutralSourceScanTests` rejects system greys/`Divider()`), accent text must use `accentText`, no gradients, no glow (AGENTS.md "Brand and identity" row). Default app theme is **dark** (`.ai/prototypes/lintel-app/README.md`).

Contrast I computed (WCAG 2.x) for the web: ink/bg dark 15.99, light 16.30; accent on bg dark 8.37, light 4.53 (large text/graphics only; use `#036152` for small text = 6.69); secondary on bg dark 6.73, light 5.27; white on `#267C6C` 5.02; `#161310` on `#6BBDAB` 8.37.

### 3.2 Typography

- **System font only**: SwiftUI text styles via `NSFont.preferredFont(forTextStyle:)` (SF Pro on Mac); never a fixed point size (`TextSize.swift`). Web equivalent in the prototype: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", system-ui, sans-serif`; mono `ui-monospace, "SF Mono", Menlo`.
- Most-used styles in `Sources/` (grep counts): `.body` ≈198 (+13 semibold), `.callout` ≈158 (+11 semibold), `.caption1` 23 (+18 semibold), `.footnote` 22 (+15 semibold), `.title3` semibold 7, `.headline` 6, `.title1` bold 5. So the UI is mostly body/callout (13–14 px), small semibold captions for section headings, rare big titles.
- Brand prototype sizes (px): row title 14, row subtitle/secondary 12, section header 11 semibold secondary, pane title 18, About name 22 semibold, buttons 13 semibold, kbd 11 semibold.
- User scale: S 0.9, M 1.0, L 1.15, XL 1.3 (`TextSize.scale`). **[Opinion]** the site need not copy this, but honouring `rem` and not locking sizes matches the spirit.
- Wordmark: custom outlined lowercase "lintel" (stroke 16 on a 256 grid, butt caps, round joins, rounded dot on the i) in `lintel-logo.svg`; not a typeface, ship as SVG.

### 3.3 Corner radii (counts from `RoundedRectangle(cornerRadius:)` in Swift + prototype CSS)

| Radius | Where                                                                                          |
| ------ | ---------------------------------------------------------------------------------------------- |
| 4–5    | small tags, 5 px kbd (prototype `kbd`), prog bars 2                                            |
| 6      | sidebar row (`.si`), compact controls (16 uses)                                                |
| 7      | app-icon tiles in result rows (28 px tile, r7)                                                 |
| **8**  | **most common (30 uses)**: launcher selected row, buttons, form inputs, code blocks            |
| 10     | banners, grouped form sections ("cards"), 6 uses                                               |
| 12     | cards/windows, 11 uses; prototype window r12                                                   |
| 14     | confirmation HUD glass; prototype stage                                                        |
| 16     | launcher panel glass (`PanelController.swift:50`, prototype `.panel`)                          |
| 20     | 40 px-high capsule pill (full radius)                                                          |
| 22     | suggestion HUD (glass)                                                                         |
| full   | status dots/circles, toggle (34×20, r10), progress bar (3 px, r2)                              |
| Icon   | 185/824 ≈ 22.5% of the plate (continuous "squircle" style, `style: .continuous` used app-wide) |

All Swift rounded rects use `style: .continuous` (superellipse). **[Opinion]** CSS cannot do continuous corners natively; `border-radius` is a close approximation; scale 6/8/12/16 and keep nesting rule (inner = outer − padding).

### 3.4 Spacing

Stacks: `spacing: 8` (67), `0` (60), `6` (51), `2` (48), `10` (41), `12` (28), `4` (25); paddings mostly 6/8/10 horizontally, 12/16/20 for panes and cards (`.padding(20)` 11 uses, `.padding(16)` 6, `.padding(24)` 4). Prototype: launcher row 40 px high with 8 px outer margin; section header 26 px; sidebar 190 px; pane padding 16×20; banner padding 12×14. Base unit ≈ 2 px with a 4/8/12/16/20/24 ladder. **[Opinion]** map to web 4-pt grid (4, 8, 12, 16, 20, 24, 32, 48).

### 3.5 Materials, depth, vibrancy

- **Launcher panel and HUDs use macOS 26 Liquid Glass**: `NSGlassEffectView` with `cornerRadius = 16` (launcher) and 14 (confirmation bubble) (`Panel/PanelController.swift:49-57`, `ConfirmationHUD.swift:20-23`); SwiftUI `.glassEffect(.regular, in:)` on the meeting HUD (rounded rect), suggestion HUD (r22) and Windows HUD (capsule). The launcher keeps glass; selected row is a plain rounded rectangle (`LauncherView.swift:7`).
- **Main window / Settings do NOT use glass or sidebar material**: flat warm neutrals (`SettingsSidebar.swift:6`: "no sidebar material and no glass in Settings"), cards separated by 1 px hairlines, no shadows beyond the system window shadow.
- Web mapping of the glass in the prototype: `background: var(--glass); backdrop-filter: blur(30px) saturate(1.3); border: 1px solid var(--hair)`.
- Elevation: none in-app other than the icon drop shadow (`dy 12, blur 16, black 35%`). Web prototype adds `--elev: 0 40px 90px -30px` for hero mock windows (acceptable only on window mock-ups).

### 3.6 Iconography

- **SF Symbols** in the UI (most used: `exclamationmark.triangle`, `checkmark.circle.fill`, `plus`, `xmark`, `magnifyingglass`, `arrow.down.circle`, `info.circle`, `folder`, `doc.on.doc`, `text.bubble`, `record.circle.fill`, `person.2.wave.2`), default weight, monochrome, tinted by status colour or secondary text. **[Opinion]** On the web, SF Symbols can't be redistributed outside Apple platforms; use a similar outline set (e.g. self-drawn SVG, 1.5 px stroke) or the brand ring.
- App icons shown in results are the actual app icons (28 px, r7 in prototype).
- Menu bar uses the template mark (`lintel-menubar-template.svg`, small-cut variant for ≤24 px).
- Status: filled circles with a glyph (22 px banner badge, 18 px error badge), never emoji.

### 3.6b Keyboard-first visual idiom

Key caps (`kbd`: fill 6–8%, r5, 11 px semibold) are a recurring motif (shortcuts in row footers, recorder uses 20 px kbd r8). Selected row has a 3 px accent bar at the left edge (r2, inset 8 px top/bottom) plus the tint fill (brand prototype `.row.sel:before`). Matched text is bold in `accent-text`.

### 3.7 Motion

**[Measured]** Motion is minimal and always Reduce-Motion aware (`accessibilityReduceMotion` in `LintelRing`, `LintelPill`, `PillHover`):

- Working ring: Core Animation, 8 s/turn idle ("live"), 1.1 s/turn when processing sweep (sweep 0.3 of the ring, 0.5 static under Reduce Motion), dot "breathes", static under Reduce Motion (`LintelRingAppearance.swift:99-107`).
- Pill hover expand: `.spring(duration: 0.2)`, expand delay 300 ms, collapse delay 500 ms; input level bars `.easeOut(duration: 0.08)`.
- Confirmation bubble lives 1.4 s; delete-confirm window 5 s.
- Slide/fade for panels are short AppKit defaults (ease-out). No parallax, no bounce, no decorative looping other than the slow ring.
  **[Opinion]** Web: 120–200 ms ease-out transitions, no scroll-jacking, one slow decorative loop at most (the ring), all gated by `prefers-reduced-motion`.

### 3.8 Tone of UI copy

**[Measured]** (sampled `Localizable.xcstrings`; EN base + PL): short, sentence case for sentences, Title Case for actions ("Write Notes", "Open Privacy Settings…", "Go to a note"), plain verbs, calm and specific error messages that say what is safe ("That didn't finish. Nothing was changed."; "Clipboard history is unavailable while the keychain is locked."; "You can record now. Notes are written once the model is on this Mac."). Typographic apostrophe (’), ellipsis (…) for actions that open dialogs, "N things to do" rather than alarms, no exclamation marks, no marketing words, no emoji, no mention of AI hype ("a built-in language model", never "AI magic"). The owner decided (2026-11-27, #348) that the UI draws **no AI marks or writer labels**. Privacy statements are literal ("Audio exists only in memory and is never written").
**[Opinion]** Web voice: quiet, literal, first-person-plural sparingly, numbers and mechanisms over adjectives.

### 3.9 App icon and mark concept

**[Measured]** (`lintel-app-icon.svg`, `lintel-symbol.svg`, viewed `icon_512x512.png`):

- Plate: warm black `#161310`, 824×824 of a 1024 canvas (macOS safe area ≈ 80.5%), r185, drop shadow dy12/blur16/35%.
- Mark: a **thick cut ring** (outer r112, inner r66 on a 256 grid, thickness 46) in ink `#F1EEE9`, with a **60° wedge removed at −135° (upper-left)**, the cut edges are straight radial lines (not rounded); a **solid teal disc** `#6BBDAB` r34 centred in the hole. Scaled 2.2× and centred in the icon.
- Reads as: an aperture / lens / "listening ring" with a status dot — the same ring that becomes the working indicator in-app (`LintelRing`: idle, listening, warning, processing, error; the cut widens to 120° for error). A small-size variant (`lintel-symbol-small.svg`) is used ≤24 px.
- Flat: two colours, no gradient, no highlight, no glow. Light version: ink `#191610` ring + `#267C6C` core (`lintel-symbol.svg`).
- Name: "Lintel" = the beam over a doorway (**[Opinion]**: the ring cut reads as a threshold/opening).

---

## 4. Proposed web design tokens (mirror of the app)

Names mirror app names (`--win`, `--side`, `--card`, `--sec`, `--hair`, `--fill`, `--tint`) so the site and the app can be compared line by line. Dark is the app's default and the brand-first theme; light via `prefers-color-scheme` and/or `[data-theme]`.

```css
:root {
  color-scheme: dark light;

  /* Brand surfaces (landing, About art) */
  --bg: #161310; /* surfaceDark */
  --ink: #f1eee9; /* inkDark */
  --accent: #6bbdab; /* accentDark */
  --accent-text: #6bbdab; /* accentTextDark */
  --on-accent: #161310;
  --sec: #a39b8f; /* secondaryTextDark (6.7:1 on --bg) */
  --hair: rgba(255, 255, 255, 0.11);
  --fill: rgba(255, 255, 255, 0.08);
  --tint: rgba(107, 189, 171, 0.2);
  --glass: rgba(38, 34, 30, 0.66);

  /* App window mock-ups (only inside screenshots/mock windows) */
  --win: #1c1915;
  --side: #141210;
  --card: #26221e;

  /* Status (graphics only; text stays in --ink) */
  --ok: #32d74b;
  --att: #ff9f0a;
  --er: #ff6961;
  --on-status: #161310;

  /* Type */
  --font:
    -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', system-ui, 'Segoe UI',
    sans-serif;
  --mono: ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace;
  --fs-caption: 0.6875rem; /* 11 */
  --fs-small: 0.75rem; /* 12 */
  --fs-body: 0.875rem; /* 14 app body; use 1rem+ on marketing copy */
  --fs-title: 1.125rem; /* 18 pane title */
  --fs-name: 1.375rem; /* 22 */

  /* Shape */
  --r-xs: 5px;
  --r-sm: 6px;
  --r-md: 8px;
  --r-lg: 10px;
  --r-xl: 12px;
  --r-2xl: 16px;
  --r-pill: 999px;

  /* Space (2px base) */
  --s-1: 4px;
  --s-2: 8px;
  --s-3: 12px;
  --s-4: 16px;
  --s-5: 20px;
  --s-6: 24px;

  /* Motion */
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --t-fast: 120ms;
  --t-base: 200ms;
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme='dark']) {
    --bg: #f6f3ed;
    --ink: #191610;
    --accent: #267c6c;
    --accent-text: #036152;
    --on-accent: #fff;
    --sec: #6b645a;
    --hair: rgba(25, 22, 16, 0.11);
    --fill: rgba(25, 22, 16, 0.06);
    --tint: rgba(38, 124, 108, 0.14);
    --glass: rgba(255, 255, 255, 0.7);
    --win: #f6f4f0;
    --side: #e7e4de;
    --card: #fff;
    --ok: #1e8e3e;
    --att: #b25e00;
    --er: #d70015;
    --on-status: #fff;
  }
}
:root[data-theme='light'] {
  /* same values as the media block */
}

@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
```

Usage rules lifted from the app: one flat accent; no gradients, no glows, no coloured shadows; small accent text uses `--accent-text` (light `#036152`, not `#267C6C`); accent fill + `--on-accent` text for primary buttons (r8, 13–14 px semibold, padding 6×14); hairline-bordered cards (`--card`, r10–12, 1 px `--hair`); selected/active item = `--tint` fill + 3 px accent bar; key caps as `--fill` r5 semibold; grey = warm (`--sec`), never neutral grey.
**[Opinion]** Marketing deviation worth allowing: larger type (16–18 px body, light weight 300 as in the prototype, which is _not_ in the app, where body is regular), because a page is read, an app is scanned. Keep the glass pattern for **the mock launcher only**, not as a site-wide card style (the app itself keeps Settings flat).

Lighthouse note [Opinion]: system-font stack means no webfont request (good for CLS/LCP); these tokens are pure CSS variables, zero JS; contrast above passes AA for all text pairs when the small-text rule (`--accent-text`) is followed.

---

## 5. Mascot constraints (derived from the app icon and brand)

1. **Built from the mark's geometry**, not a new character language: ring (outer:inner = 112:66, thickness ≈ 41% of radius), 60° radial cut at upper-left (−135°), solid core disc r34 (≈30% of outer r). The cut can act as a "mouth/opening" or "listening gap"; the core as an "eye/pupil/status light". [Opinion]
2. **Palette = brand only**: ink `#F1EEE9` (dark) / `#191610` (light) for the body; teal `#6BBDAB` / `#267C6C` for the single accent (core, maybe one small highlight); warm black `#161310` plate. Status colours only to show state (error = cut widens to 120° like the app's error ring, not red face). No extra hues, no skin tones, no gradients, no glow, no outlines in new colours.
3. **Flat, two-tone, geometric**: straight radial cut edges (not rounded), uniform thickness, no drop shadow other than the icon's (dy12 / blur16 / 35%) when on a plate. Stroke-less filled shapes; must hold at 16–24 px in the "small cut" variant.
4. **Expression through the system the app already has**: states = the ring's five states (idle, listening, warning, processing with progress, error). Animation = slow turn (8 s/turn idle), sweep (1.1 s/turn) for working, 200 ms spring-ish for hover, dot breathe; **static under `prefers-reduced-motion`**. No bouncing, no mouth flapping, no looping > 1 element.
5. **Tone**: calm, literal, no hype, no emoji, no AI sparkles, no AI marks (owner decision on #348); mascot never speaks marketing copy; if it has a caption, use app-style microcopy ("Listening", "Ready", "Nothing was changed.").
6. **Accessibility/perf**: inline SVG (≤ ~2 KB, no raster, no webfont), `role="img"` with a text alternative or `aria-hidden` when decorative, CSS-only animation on `transform`, below-the-fold or non-LCP, explicit width/height to avoid CLS; works on both themes via `currentColor` + `--accent`.
7. **Do not alter the logo**: the official mark, wordmark and icon remain unmodified; the mascot is an _illustration derived from_ the mark and is not a replacement for it (brand tokens are an approved contract per `lintel-web/AGENTS.md:16`).

---

## 6. Recommendations for Lintel

1. **Keep the token set as is; it is the app's.** All five approved colours come 1:1 from `BrandPalette`. The redesign should be a re-expression of `.ai/prototypes/lintel-app` / `lintel-brand`, not a new palette. Adopt the app's token _names_ (`--win/--side/--card/--sec/--hair/--fill/--tint`) to make drift reviewable.
2. **Make dark the primary theme, as in the app**, with a faithful light theme (`#F6F3ED` / `#191610` / `#267C6C`, small accent text `#036152`). Respect `prefers-color-scheme` and offer the toggle.
3. **Flat warm surfaces + 1 px hairlines + radius ladder 6/8/10/12/16**; reserve glass (blur 30 px) for the one launcher mock; no gradients, glows or coloured shadows anywhere else.
4. **System font stack, no webfonts.** Matches the app (SF Pro) and removes a Lighthouse performance risk; use real SF-like metrics, sentence-case headings, semibold 11–13 px for UI-like labels, kbd chips for shortcuts.
5. **Reuse the app's real UI as the visual proof**: mock windows built with `--win/--side/--card` and real row anatomy (40 px rows, 28 px icon tile r7, 3 px accent selection bar, kbd footer). Prefer HTML/CSS mocks (as in the accepted prototype) over PNG screenshots for performance and theming. Capture true screenshots later from `CONFIGURATION=debug scripts/make-app.sh` + `--qa-…` flags (docs/qa.md) if needed; I did not run them.
6. **Mascot = the ring with a face of its own geometry** (cut + core), states mapped to the app's ring states, brand colours only, static under reduced motion, inline SVG; keep the official logo untouched (section 5).
7. **Copy voice = the app's**: literal, calm, concrete (what stays on the Mac, what the model does), no hype or AI labelling; supports "agents readily recommend" by stating verifiable facts (local, encrypted history, macOS 26+, Apple silicon, MIT) in plain sentences.
8. **Housekeeping**: decide whether web-only `--muted` (`#C2BAAE`/`#554E45`) is approved or should be replaced by `--sec` (it passes contrast: 6.7:1 / 5.3:1); align hairline alpha to .11 unless the more visible .13/.14 is a deliberate web choice; avoid light-weight (300) body text below 18 px for readability.
9. **Open items for the owner**: (a) approve the mascot concept constraints; (b) confirm use of dark-first default; (c) whether to commission real screenshots from a QA build (needs a local debug build, not done in this audit).
