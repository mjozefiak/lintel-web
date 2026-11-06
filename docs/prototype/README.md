# lintel-landing: landing page prototype v5.1 (**accepted by the owner, 2026-11-06**)

Status: **accepted** together with `.ai/specs/2026-11-06-landing-page.md`; frozen copy `index-accepted-v5.1.html`. Further changes go to a new version, this one stays resolvable. History: v1 rejected as a generic template; v2 took the e2e.com / openmercatocloud.com direction; v3 made Notes the main feature (PR #56, spec B); **v4 (this `index.html`)** answers the owner's review of 2026-11-06: too angular compared with the real app, no interactive animation at the top, simulated UI not like the real app, poor readability in places, nav pushed to the left.

What changed in v4:
- **Real app look**: the hero window is built from the accepted `../lintel-app` styles (copied, scoped under `.nw`): tab strip, breadcrumb bar, formatting toolbar, author gutter (AI / You / STT), comment popover, Comments / History / Details inspector, status bar, rounded 8-16 px corners, system font, same dark and light tokens.
- **Softer page**: rounded buttons, cards, stat tiles, FAQ rows and install bar; mono only for tiny labels and quote chips; no square outlines.
- **Readability**: body copy weight 400, a lighter `--muted` text colour, 15-17 px minimum for secondary copy (was 12-13 px mono), hero text no longer sits on the bright mark.
- **Nav**: floating rounded bar, brand left, links centred, tools right (it was bunched left because the `<nav>` wrapper swallowed the auto margins).
- **Interactive top animation**: the scan-line field now reacts to the pointer (lines near the cursor bulge, brighten and thicken), a click sends a ripple, and actions in the Notes window (add a comment, Revise) send ripples from the mark. Still assembles on load; static under `prefers-reduced-motion`. Pointer move is mouse and pen only; touch gets the click ripple.
- **Models copy** (owner, 2026-11-06): v1 uses local models only; connecting other models (including cloud ones) is planned and will always be opt-in. The page claims "local by default, your call", not "nothing is ever uploaded", and says in the FAQ that other models are planned. Update the copy again when that feature ships.

Launch timing (owner, 2026-11-06): not known; the page may go live some time after PR #56 merges. Build it behind a deploy flag and publish when the owner says so.

- Source: `SHAPE.md`, PR #56 and spec B, `../lintel-app`, `docs/perf.md`.
- Open: `cd .ai/prototypes/lintel-landing && python3 -m http.server 8791 --bind 127.0.0.1`, then `http://127.0.0.1:8791/index.html`.
- Query: `?theme=dark|light`, `?lang=pl|en`, `?q=saf`, `?mode=clip`, `?review=1`.
- Runtime: one HTML file, inline CSS and JS, no external requests.

## v5.1 (2026-11-06): mobile pass

At 390 px: the hero mark is smaller and quieter (alpha .24) so it no longer sits on the headline and lead; the Notes window drops the explorer, keeps all three tabs in a horizontally scrollable strip, shows the path on one line with an ellipsis, scrolls the formatting toolbar sideways, and has a fixed height (about 1000 px instead of 1600); stat tiles are 2x2 and compact, the three perf tiles are one row of numbers. No horizontal overflow (checked every element against the viewport). Lighthouse mobile and desktop 100 / 100 / 100 / 100.

## v5 (2026-11-06): demos start by themselves, fixed-size boxes, new bottom tiles

- **01 Record** and **03 Dictate** play once when scrolled into view (IntersectionObserver, 45-55% visible), then show Replay. Every box is pre-rendered at full size and content only fades in, so nothing resizes or pushes the layout. Measured: Record card constant (457 px during the run on desktop), Dictate card constant (456 px).
- The Record demo is a mini Notes window built with the same `.nw` classes as the hero window: transcript with timestamps on the left, notes with AI gutter and quote chips on the right, a "Writing notes with the local model" shimmer between them, status line, status bar.
- **land-around**: the two old cards were replaced by two real launcher panels on a scan-line backdrop: *find files* (types `q4 r` or `~/Documents/q4` by itself with live ranking, tabs files/paths) and *clipboard* (list mode with preview, filters, cycles through clips and pastes). Both tiles have the same fixed size (537 px desktop) and keep it when switching tabs.
- With `prefers-reduced-motion` all demos jump to their final state. Language switch keeps the current state.
- Not in the static HTML: demo content is built by JS, so without JS these boxes are empty (the SEO-relevant copy is outside them).

## v3 story order

1. **land-hero**: headline, then an interactive replica of the Notes window (`land-notes-window`): explorer with search, three open tabs, document with AI / You authorship bars and quote chips, Notes/Transcript layers, comment popover, Comments / History / Details inspector, status bar, Hide content (⌘⇧H). Interactions: open another note, switch layer, add a comment to any block, press **Revise**: the document locks, the agent writes "1/2, 2/2", revises only the commented block (the due date in T1), **skips the block you edited** and says so, and adds an AI entry to History with Compare. This mirrors spec B rules N4 and N5.
2. `land-stats`: 3 h / 2 sources / 90 days / 0 uploads (all from the meeting-notes spec; "0 uploads" depends on the telemetry assumption).
3. `land-manifesto`: scroll-lit words about meetings and authorship.
4. `01 Record` (`land-record`, meeting demo), `02 Correct` (`land-trust`, compare card with restore), `03 Dictate` (`land-dictate`; dictations are also saved as notes).
5. `land-around`: "A few keystrokes faster." The launcher panel (⌘Space, ⌘⇧V, live ranking), clipboard and file-search cards, with the measured perf numbers from `docs/perf.md`.
6. `land-privacy`, `land-install`, `land-faq` (8 questions, notes-first, also in JSON-LD), `land-footer`.

## Design language (from the references)

Giant light-weight type with the headline staggered left/right; mono labels in brackets (`[ features ]`); hairlines instead of cards; numbered sections with a sticky title; big numbers; one signature visual. Palette stays on the brand tokens (warm black `#161310`, ink `#F1EEE9`, teal `#6BBDAB`; light theme on `#F6F3ED` / `#267C6C`). No gradients or glow beyond the real glass panel.

Signature visual: a canvas of horizontal scan lines. Terrain-like dim lines rise from the bottom; the Lintel mark, scaled up, sits behind the glass panel as bright lines and the panel blurs it. The lines assemble on load (1.3 s) and sweep on every keystroke. Static CSS lines are the no-JS and reduced-motion fallback.

## Screens (stable IDs, `data-screen`)

`land-nav`, `land-hero`, `land-hero-panel`, `land-shortcuts`, `land-find`, `land-clipboard`, see the story order above, `land-privacy`, `land-install`, `land-faq`, `land-footer`.

## What actually works (interactive)

- Hero panel: typing re-ranks per keystroke (exact > prefix > word start/acronym > substring > fuzzy), match highlighting, ↑↓ / ↩ / ⌘↩ / Esc, empty state, no-results state, path mode (`~/`, `~/doc`), ARIA combobox + live result count.
- Shortcuts: ⌘Space / Ctrl+Space opens the panel, ⌘⇧V clipboard mode (preview, filters ⌘1–⌘3, ⌃X twice to delete), Esc closes. Key-cap buttons do the same by click.
- Find card (Apps/Files/Paths tabs), clipboard scene (click a clip to paste into a mock note).
- Dictation and meetings are now two numbered sections (`03`, `04`) instead of tabs; dictation demo (simulated HUD, raw words, cleaned text) and meetings demo (transcript, then Summary / Decisions / Tasks / Open questions), EN and PL.
- CSS-only scroll effects: manifesto words light up one by one (`animation-timeline: view()`, colors only, both states pass contrast), scroll progress bar, sticky section titles. Guarded by `@supports` and `prefers-reduced-motion`.
- Theme (system default, toggle, `localStorage` for the choice only) and EN/PL switch.
- No-JS: hero shows the static empty-state panel, all text is in the HTML. Note: in this prototype the PL text is applied by JS; the real site renders `/pl/` on the server.

## Simulations and assumptions (do not treat as facts)

- Dictation and meeting data are fictional; no audio, no model. "Copy Markdown" only shows a toast.
- Fixture apps/files/clips are fictional.
- `8 MB`, `SHA-256`, version `1.0.0`, `github.com/lintel-app/lintel`, are placeholders filled at build time. The performance numbers in `land-around` are measured values from `docs/perf.md` (panel open 12-16 ms cold, file query p95 7.1 ms over 1,000,000 synthetic names, 36 MB with 510k entries); they are a dev Mac, release build, and must be re-measured or softened before launch. The earlier "1.2M names in about 3 seconds" claim in v1 was invented and is gone.
- Gatekeeper note (self-signed build) stays until the release is notarized. "No telemetry" is a claim to confirm against the app. Tagline "Type. Find. Gone." is a placeholder. Meetings are shown as shipped, per the decision that the page goes live only after that module is active.
- SEO markup (canonical, hreflang, OG, JSON-LD) is present but points to `lintelapp.com`, which is not live; OG image URL is a placeholder.

## Verification (observed, Chrome DevTools MCP, localhost)

| Check | Result |
|---|---|
| Lighthouse mobile, light/EN | Accessibility 100, Best Practices 100, SEO 100, Agentic Browsing 100 |
| Lighthouse mobile and desktop, dark/PL | 100 / 100 / 100 / 100 |
| Lighthouse Performance | Not produced by the audit tool. Trace instead: LCP 74 ms, CLS 0.00 (localhost, no throttling, so this is a ceiling, not a production figure) |
| Console | No errors or warnings |
| Horizontal scroll at 390 px | None (`scrollWidth` 390) |
| Interactions run in the browser | typing (`saf`, `qr`, `sl`, nonsense, `~/`, `~/doc`), ⌘⇧V clipboard mode, ⌘Space back, dictation demo end to end, meetings demo end to end, tab switching |

Defects found and fixed during verification: `aria-selected` on rows without a role; icon colors below 4.5:1; language button name not containing its visible text; `[hidden]` panes overridden by `display:grid`; class-name collisions (`.s`, `.sec`) that broke type size and button height; opacity in the scroll animation lowering measured contrast; secondary text on the selected row in dark mode (4.37:1).

Evidence in `evidence/`: `lh-desktop/`, `lh-mobile/`, `lh-mobile-light/` (reports), `hero-light-en-desktop.png`, `hero-clip-dark-pl-desktop.png`, `hero-clip-dark-pl-mobile.png`, `find-light-en-desktop.png`, `meetings-dark-en-mobile.png`.

## Not checked

- Lighthouse Performance score itself and real throttled mobile numbers (needs the production build on the real host).
- Safari and Firefox (`animation-timeline: view()` falls back to a static page; not observed there). Physical keyboards with VoiceOver; only automated a11y checks ran.
- Reduced-motion rendering, forced-colors, and no-JS were implemented but not observed in the browser.
- Light/PL, dark/EN desktop full-page screenshots, and sections privacy, install, FAQ, footer were not visually inspected one by one at both widths; only audited by Lighthouse.
- Security headers, text compression (the 41 kB uncompressed HTML flagged by the trace is a server setting), and image/OG asset generation belong to the spec.

## Open decisions (carried from SHAPE.md)

Hosting (Cloudflare Pages recommended), notarization, telemetry claim, final tagline, whether `lintel-brand` should darken `--secondary` on the selected-row tint in dark mode (4.37:1) and the Notes icon color (3.93:1), both found by Lighthouse here.
