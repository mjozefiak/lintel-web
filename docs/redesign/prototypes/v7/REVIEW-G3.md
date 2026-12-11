# REVIEW-G3: v7 sound bands, real logos, Hum

Reviewed 2026-12-11 on branch `feat/redesign-prep`, `index.html` rebuilt from `src/` with `node tools/build.mjs` (output byte-identical to the committed working copy). Playwright 1.65 with system Chrome, served by `tools/serve.mjs` on 4317. Nothing was edited, committed or pushed apart from this file. Ad-hoc scripts lived in `/tmp/rev`.

## Verdict

**VERDICT: PASS (B1 fixed)**

## Blockers

### B1. Text contrast below AA in dark theme (medium, about a 10 minute fix)

- **Repro.** Dark scheme (`colorScheme: 'dark'`, or `data-theme=dark`), `index.html?dev=0`. Compute WCAG contrast for every visible text node (fg composited over the ancestor background, opacity applied; large-text threshold 3:1). Light theme: 0 failures. Dark theme, 5 failures:

  | Element | Where | Contrast | Needs |
  | --- | --- | --- | --- |
  | `<kbd>⌘↩</kbd>`, `<kbd>⌘⌫</kbd>` | Approve and Dismiss chips in the dictation/approval demo (`.mini .chip`) | 3.52 | 4.5 |
  | `.spk span i` (Y, K, M) | speaker avatars in the transcript demo | 4.31 | 4.5 |

- **Cause.** `src/style.css:148`: `.kbd,kbd{background:var(--fill);color:var(--sec);font:600 .75rem}`. `--sec` on `--fill` is about 3.5:1 in dark. `src/style.css:398`: `.spk span i` uses `--acc-text` on `--tint` at `.625rem`.
- **Not introduced by G3.** Both rules and the markup are in HEAD. Lighthouse cannot catch them because it runs the light scheme (all a11y runs are 100).
- **Suggested fix.** `kbd{color:var(--ink)}` (the `.talk kbd` rule at line 369 already does this). For the initials, use `--ink` or a slightly stronger `--acc-text` in dark, then re-run the contrast script in both themes. Not applied here because it is a token choice and the avatar one is not a one-liner.

## Non-blocking notes

1. **Dark hover on 7 of 14 logos does nothing visible.** The generated classes map ollama, opencode, notion, chatgpt, jira, slack, teams and zoom to `--ink` in dark, because their brand colours are black or too dark (contrast 1.47 to 3.4 on the dark surface). That is a sound accessibility decision and is documented in `tools/brand-contrast.json`. The 6 logos that do change (claude `#D97757`, gmail, google calendar, google meet, linear, outlook) pass. In light, `ollama`, `opencode` and `notion` change from `#191610` to `#000000`, which is imperceptible. Decide whether "hover colour" is meant to be visible for these; if so, use a tint instead.
2. **Logo coverage.** llama.cpp (`Lc`), Apple Calendar (`AC`) and Apple Mail (`AM`) still use monogram tiles (`nologo`), and the marquee shows "Apple Calendar" as plain text between logo items. It is intentional (no licensed or available mark), but it reads as inconsistent.
3. **PL is only partly testable.** `index.html` is hard-coded EN (`app.js:401` mounts bands with `lang:'en'`; the PL link points to `/pl/`, which does not exist in the prototype). The band modules do support PL: through `bands.html` with the PL toggle at 390 px, all 5 bands render Polish copy and aria-labels with no horizontal overflow. Full-page PL cannot be verified until the Next.js port.
4. **Band 3 reduced-motion frame.** The merged line runs into the left edge of the Summary card (`screens` look: wave ends under the card at about x=940). Probably intentional ("writes into the summary"), cosmetic only.

## Results by requirement

### (a) Nothing resembles GitHub's contribution grid: PASS

`?band=1..5` and default, desktop and mobile, light and dark, plus reduced-motion final frames viewed for bands 1, 2, 3, 4 and 5. Bands are: level bars (1), two waves merging into a summary card (3), Hum with spectrum (2), Hum in a pulse ring with cards (4), and four hairlines with step pills (5). No `.pix`, `[class*=pixel]` or `[class*=contrib]` element exists on the page (0 matches in all 24 runs). Class names `sb1-grid` and `sb3-grid` are CSS layout columns, not cell grids.

### (b) Logos: PASS (with notes 1 and 2)

- All 14 logos resolve to a sprite `<symbol>`; none blank. Rendered sizes are 22×22 (models), 19 to 20 (integrations) and Zoom's wordmark 30×8. On mobile (390 px, DPR 2) none lies outside its tile.
- At rest: `currentColor` = ink in both themes (dark `rgb(241,238,233)`, light `rgb(25,22,16)`). Viewed models (dark) and integrations (light desktop, light mobile).
- Hover (real pointer hover on every tile): the brand colour applies as specified in light for all 14; in dark for the 6 non-fallback logos (note 1). Keyboard focus on the selected tile also takes the brand colour (verified by G3's own capture as well).

### (c) CLS, inline styles, third-party requests: PASS

- **CLS 0** for default and bands 1 to 5, desktop 1440×900 and mobile 390×844, light and dark (24 runs), over a full scroll to the bottom.
- **Third-party requests: 0** in all 24 runs; **console errors or warnings: 0**.
- **Inline styles.** The static `index.html` contains no `style="` attribute (the only two text matches are comments in the JS). The runtime DOM does carry `style` on a few SVG and track elements, but only CSSOM custom properties and `animation-play-state` set via `el.style.setProperty`, which a strict `style-src` allows (G3's capture ran under a hash CSP with 0 violations). Slot box heights were stable per band (168/184 px desktop; 168/236/272 mobile).

### (d) `prefers-reduced-motion`: PASS

For every band, in light and dark: 0 `requestAnimationFrame` calls over 2.5 s, 0 running non-scroll-driven animations, 0 `.is-live` bands, and byte-identical screenshots of the slot 2.5 s apart. The final frames are meaningful, not blank.

### (e) Contrast AA: FAIL in dark only (B1)

Light: 0 failures. Dark: B1.

### (f) Lighthouse mobile (`tools/lh.mjs`) and Hum: PASS

| Page | Perf | A11y | BP | SEO | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- |
| `?band=1` (this review) | 99 | 100 | 100 | 100 | 0 | 61 ms |
| `?band=3` | 100 | 100 | 100 | 100 | 0 | 0 |
| `?band=5` | 100 | 100 | 100 | 100 | 0 | 0 |
| default and `?band=4` (G3's own, 3 runs each) | 100 | 100 | 100 | 100 | 0 | 0 |

Single run each for the three pages I ran; band 2 and band 4 were not re-run, so I rely on G3's numbers for those. Hum is present in the mascot slot at every viewport and reacts: its state follows the section (listening, acting, listening, thinking, acting, idle as the page scrolls), it follows the pointer (`--lx` changes from -0.87 to -0.17 with the pointer), and `--amp` follows the band's level in band 2. The slot Hum fades out while a band's own Hum is in view (opacity 0 at that sample, by the documented handover rule); never two at once.

## B1 fixed

`src/style.css:148` (`.kbd,kbd`) and `:398` (`.spk span i`) now use `color:var(--ink)` (existing token, no new colours); rebuilt with `node tools/build.mjs`. Playwright contrast re-run on `index.html?dev=0` (all visible text, AA 4.5:1, large 3:1): dark 0 failures (was 5; kbd 3.52 and initials 4.31 are now about 12:1, `--ink` `#F1EEE9` on the fill/tint), light 0 failures (kbd and initials `#191610`). Layout-shift total in both themes: CLS 0. Only the colour property changed, so no size or layout change.
