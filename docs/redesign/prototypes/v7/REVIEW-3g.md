# Review of Phase 3g (independent, 2026-12-12)

Method: Playwright with system Chrome against `node tools/serve.mjs 4317`, at 1440 × 900 and 390 × 844 (touch), dark and light. I ran the author's `tools/phase3g.mjs checks` (all passed, desktop and mobile) and wrote separate probes for computed colors, logo colors, the button on mobile, and Lighthouse. No source changes were needed. I re-ran `node tools/build.mjs` before testing and it reproduced `index.html`.

| # | Item | Verdict | Evidence |
|---|------|---------|----------|
| 1 | No white wave line, brand tokens only, integrated with bars | **PASS** | Every paint inside `.sb2s` computes to `--acc` only (`#6BBDAB` dark, `#267C6C` light). It is the gradient stops, the three path strokes at opacity .28 and .60, and the bar rects. There is no `--ink` or `--page`. The screenshot shows bars centred on the path. |
| 2 | Sound path and spectrum come from Hum, not independent | **PASS** | The band is calm (4 px dots, no path, 0 frames) until Hum lands. Bar rise times grow with distance (0.15 s near, 1.2 s far). The check "silent until Hum lands" passes. |
| 3a | Journey: hero → hop (squash and stretch) → band → sings → corner | **PASS** | The hop is an arc (peak 40 px above the start). Squash and stretch are scaleY 0.68 to 1.18. Hum lands centred in the band gap, and the corner button holds Hum. |
| 3b | Click or Enter scrolls to the top and Hum returns | **PASS** | Both end at y = 0 with Hum in the hero. The button is hidden and focus moves to the logo link. |
| 3c | Button a11y | **PASS** | It is a `<button>` with an `aria-label` ("Back to top" / "Wróć na górę") and a 2 px focus ring, and Tab reaches it. It is `hidden` until Hum lands, so it is not in the tab order before that. It sits in the footer, so the open menu makes it inert. It is 56 px on desktop and 48 px on mobile, and it is inside the viewport. |
| 3d | Transform and opacity only | **PASS** | The `animate()` keyframes in `src/app.js` contain only `transform` and `opacity`. |
| 3e | CLS 0 | **PASS** | CLS was 0 over the whole journey, up and down, on both viewports (PerformanceObserver, input-flagged shifts included). Lighthouse CLS is also 0. |
| 3f | Reduced motion, no JS | **PASS** | Reduced motion swaps seats instantly, with 0 animations and a static singing frame. With no JS, Hum stays in the hero and the footer has a plain `#top` link. |
| 3g | No overlap on mobile 390 | **PARTIAL (not a blocker)** | The 48 px button sits at 334–382 px, and the content column ends at 370 px. While the page scrolls, it covers the right edge of cards (the step card in the 1400 px screenshot) and about 2 text sample points. At the end of the page nothing is under it. This is the author's known issue §5. It is acceptable for a floating button, but it does not meet "no overlap" literally. Options: hide the button while scrolling down on mobile, or accept it. |
| 3h | Safe areas | **PASS with caveat** | The CSS uses `env(safe-area-inset-*)`, but the viewport has no `viewport-fit=cover`, so the insets are 0 today (the author notes this). It is harmless now. |
| 4 | Apple logo for Apple Calendar and Apple Mail | **PASS** | Both marquee items and both integration cards use `#lg-apple`. It is `#FAFAFA` on dark and `#111111` on light, and the app name stays in text. |
| 5 | llama.cpp logo matches LOGOS.md | **PASS, with a pre-launch to-do** | The official mark from `ggml-org/llama-brand` is used in the model card, themed (`#FAFAFA` / `#111111`). The required attribution ("llama.cpp logo: github.com/ggml-org/llama-brand, CC BY-NC 4.0 …") is not on any page yet (`grep llama-brand index.html` finds 0). LOGOS.md already says the orchestrator must add it before launch. |
| 6 | Brand-colored logos, black/white marks visible, accessible names, hover | **PASS** | Black/white marks (apple, notion, chatgpt, ollama, opencode, llama.cpp) are `#FAFAFA` on dark and `#111111` on light, at about 17:1. Brand marks keep their brand color: Claude `#D97757` (dark) / `#C25F40` (light), Jira `#4D8DFF` / `#0052CC`, Linear `#5E6AD2`, Zoom `#0B5CFF`. The multi-color marks (Google, Microsoft, Slack) render in full color. Visible text names accompany all logos (`aria-hidden` on the icon, name in text), and the marquee is `aria-hidden`. Hover shows the brand color (Zoom measured at `#0B5CFF` in both themes). The screenshots look right on both themes. |
| – | Lighthouse mobile, median of 3 | **PASS** | Performance, Accessibility, Best Practices and SEO all scored 100 on every run. FCP = LCP about 1.1 s, TBT 0, CLS 0, 72 KB transferred. |
| – | Console errors | **PASS** | There were 0 console errors or warnings in my probes and in the author's checks, and 0 outside requests. |
| – | No `style=""` in source | **PASS** | There are no `style=` attributes in `src/*.html` or in the JS output. The only hits for `style="` are two comments in `shared.js` and `band2s.js`. `build.mjs` also fails the build on a `style=` attribute in the markup. |

## Verdict

**PASS, with no blockers.** The only deviation from the owner's list is the mobile button, which slightly overlaps card edges while scrolling (3g). Before launch, add the llama.cpp attribution and decide on `viewport-fit=cover`.

## Not tested

Safari, Firefox, real devices and VoiceOver (Chrome only, with emulated touch).
