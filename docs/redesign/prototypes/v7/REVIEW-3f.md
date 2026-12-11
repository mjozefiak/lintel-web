# Review of Phase 3f (index.html + src), 2026-12-11

**Verdict: PASS. No blockers.** The non-blocking findings are listed at the end, ranked by severity.

Method: my own Playwright scripts (system Chrome, desktop 1440×900 and mobile 390×844, light and dark, EN and PL, reduced motion) and Lighthouse 3 runs with the default mobile preset on `http://127.0.0.1:4317/prototypes/v7/index.html`. Scripts and raw output are in `/tmp/rv3f/` (`pw.mjs`, `pw2.mjs`, `lh-*.json`). I wrote nothing else in the repo.

## 1. Sitemap coverage: PASS

`src/sitemap.mjs` has 35 entries: the SHAPE-v6 §2 rows 1–29 and `legal`, plus `models`, `integrations`, `docs`, `faq` and `security`. I checked the built DOM link by link, as `data-href-en` in the EN set and `data-href-pl` in the PL set.

| Surface | Links | Missing pages |
| --- | --- | --- |
| Desktop mega-menu (Product, Compare, Resources, plus the direct Privacy link) | 34 | none |
| Mobile menu | 36 | none |
| Footer | 35 (all pages plus `llms.txt`) | none |

- **Every page is covered.** That includes the MVP pages and the four feature pages, `models`, `integrations`, `download`, `changelog`, `privacy`, `about`, `docs`, `faq` and `legal`. The compare cluster is complete: the `vs` hub, 10 `vs` pages, 5 `alternatives` and 3 `best`.
- **The two surfaces agree with each other.** Every PL path in the DOM equals the PL path in `sitemap.mjs`. The `source` entry (`/en/about/#source`) is present in all three surfaces.
- **PL labels are right.** In PL mode every footer link shows the PL label from `sitemap.mjs`, and its `title` carries the PL path (for example `/pl/prywatnosc/`). `<header>` and `<footer>` get `lang="pl"`. The panel descriptions are Polish (`Dalsze kroki gotowe do zatwierdzenia`, and so on). The EN | PL button's accessible name starts with its visible text.
- **Slug decision (see finding 2).** The PL slugs match `NOTES.md` §3 (the proposal: `akcje-po-spotkaniu`, `porownania`, `alternatywy`, `najlepsze/...`). I found no recorded owner decision or ADR. SHAPE-v6 §2, Q13 and N4 still say English slugs in both locales.

## 2. Accessibility of the menus: PASS

- **Pattern.** The three triggers are `<button aria-expanded aria-controls>`, and each `aria-controls` id exists. It is the disclosure pattern, not `role=menu`.
- **Keyboard on desktop.**
  - Enter and Space toggle the panel.
  - ArrowDown on a trigger opens the panel and focuses its first link. Tab enters the panel, and ArrowDown walks the links.
  - ArrowRight on a trigger moves focus to the next trigger.
  - Escape from inside a panel closes it, sets `aria-expanded=false` and returns focus to the trigger.
  - Tabbing out of the header closes the panel, and so does a click outside.
  - Hover opens a panel and moving away closes it; hover is never the only way.
- **Focus visible.** Triggers, panel links, Privacy, the EN | PL button, the tools and the burger all show a 2 px solid outline (`rgb(38,124,108)` in light theme).
- **Mobile menu.**
  - The burger's `aria-expanded` and `aria-controls="mnav"` work, and its label switches between Open menu and Close menu.
  - While the menu is open, `main`, the footer and the skip link are `inert` and `html` has `overflow:hidden`. The panel scrolls itself (scrollHeight 1508 vs clientHeight 780).
  - After 80 Tab presses focus is still inside the panel (it wraps back to the burger), so focus is trapped by the inert page.
  - Escape closes the menu, returns focus to the burger and removes `inert`. Resizing to desktop width while open closes it cleanly.
  - The three accordions have `aria-expanded` and `aria-controls` that resolve. All 21 visible rows are at least 44 px tall, and there is no horizontal scroll.
- **Theme toggle works.** The cycle is system → light → dark → system. Body background goes `#F6F3ED` → `#161310` as expected, and `localStorage['lintel-theme']` is set and cleared.
- **Contrast.** I measured the colours of the menu and header text in both themes. The lowest values are:

  | Theme | Lowest text | Ratio |
  | --- | --- | --- |
  | Light | Header "Download" button | 5.02:1 |
  | Light | Compare column headings and the `PL` label | 5.27:1 |
  | Dark | Compare descriptions (`.mi-d`) | 5.75:1 |

  All are above 4.5:1. The only value below 3:1 is the decorative `|` separator in the language button (1.25 light, 1.35 dark). It is not content.
- **Lighthouse accessibility is 100** in all 3 runs.

## 3. The band: PASS

- **Only one band.** `index.html` has exactly one `.sb`/`.bslot` (`#pix1`, `data-band="2"`, class `sb2s`) and one band module. The old bands 1, 3, 4 and 5 are not inlined. The accessible label and caption describe Hum singing with the spectrum bars.
- **Living sound path.** SVG paths `.sb2-path .rib/.ln/.ec` are rewritten every frame (the `d` values change between samples), together with the 2×N spectrum bars.
- **Synced with Hum.** The Hum `--amp` value and the bar heights come from one voice envelope (the code emits `band:level` and Hum calls `setLevel`). Over 60 samples at 50 ms, Hum's amplitude ranged 0.16–0.91 and its Pearson correlation with the first bar's height was 0.67.
- **Reacts to scroll.** Six wheel ticks pushed a bar from about 8 px to 95 px and Hum's amplitude moved with it.
- **Reacts to the cursor.** The code adds a Gaussian bump around the pointer and moves the wave source toward it (`onMove`, `px`/`py`). My empirical pointer test was inconclusive because the voice envelope dominated (see finding 5). Support is code-level only.
- **Paused offscreen.** After scrolling to the footer, two samples 600 ms apart were identical (bars, path and `--amp` 0). The runner stops when the band leaves the viewport (observed, not traced in code).
- **Reduced motion.** With `prefers-reduced-motion: reduce` the band keeps the static frame. Two samples 700 ms apart were identical, there are 0 running animations, and the band has no `is-live` class. The "Pause motion" control is still present.
- **CLS is 0.** The layout-shift observer over a full scroll-through gave 0, and Lighthouse reported 0.
- **No inline style attributes in the source.** The three `style=""` strings in `index.html` are inside comments. There are no hex or rgba colours in `src/bands/band2s.css` or the new band JS, and the band uses `--acc`, `--acc-text`, `--ink` and `--page`. See finding 1 for runtime style attributes.

## 4. Lighthouse (mobile preset, 3 runs, default URL): PASS

| Run | Perf | A11y | BP | SEO | FCP/LCP | TBT | CLS | SI |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100 | 100 | 100 | 100 | 1096 ms | 0 | 0 | 1096 ms |
| 2 | 100 | 100 | 100 | 100 | 1103 ms | 0 | 0 | 1103 ms |
| 3 | 100 | 100 | 100 | 100 | 1114 ms | 0 | 0 | 1114 ms |

**Median: Performance 100** (the threshold was 95), CLS 0.

## Blockers

None.

## Non-blocking findings, severity-ranked

1. **Low. Runtime inline `style` attributes (AGENTS.md says "No inline `style` attributes anywhere").** After load the DOM has 3 elements with a `style` attribute. Two Hum `<svg>` elements get `--bd`, `--lx`, `--ly` and `--amp` through `svg.style.setProperty` (`core.js`). `.marq-track` gets `animation-play-state` through `el.style.animationPlayState=...` in `app.js`. The static HTML has none, and CSSOM changes pass a `style-src` CSP without `unsafe-inline`. Fix before production: toggle a class such as `.marq-paused` on the marquee instead. Keep Hum's CSSOM custom properties and record them as an accepted exception in `docs/redesign/`.
2. **Low, needs an owner decision. Polish slugs have no recorded decision.** The PL paths in the menus and footer are the `NOTES.md` proposal. SHAPE-v6 Q13 and N4 still default to English slugs. Before `SITE_LIVE`, the owner must decide, write an ADR, add a per-locale path map to `lib/seo.ts`, and make `pagePaths` and the sitemap agree, because every slug becomes a protected URL. The 19 `/pl/porownania/...`, `/pl/alternatywy/...` and `/pl/najlepsze/...` URLs (hub, 10 `vs`, 5 alternatives, 3 best) are the largest part of that surface.
3. **Low. The mobile burger is 36×36 px.** That meets WCAG 2.2 AA (24 px, SC 2.5.8) but is below the 44 px used for the menu rows. Raise it to 44×44, for example with padding or a pseudo-element hit area.
4. **Info. Links are placeholders.** All nav links are `href="#"` with `data-href-*`, and the desktop panels are `hidden` without JS. The production build needs real `<a href>` links, a real language `<a>`, and either `<details>` panels or a no-JS fallback. The footer is already the no-JS route to every page. `NOTES.md` §4 already says this.
5. **Info. The pointer reaction was not confirmed by measurement.** When I measured bar heights near the pointer against far bars, the voice envelope (quiet about 40% of the time) swamped the effect. A deterministic test needs `?motion=off` plus a synthetic `pointermove` while the envelope is held, or a fixed seed. Behaviour is covered at code level only.
