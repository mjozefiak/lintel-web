# Lintel landing page: shape (om-ux-shape, Shape mode)

Status: proposal, acceptance pending. Next step: `om-ux-design` builds the prototype from this file.

> **Update 2026-11-06 (v3):** positioning changed by the owner. The main feature is meeting recording, transcripts with speakers and the editable Notes workspace (PR #56); launcher, clipboard and file search are supporting features. Everything below that ranks the launcher panel as the hero is superseded: the hero is the Notes window, the launcher panel moved to a section "A few keystrokes faster". See README.md for the current story order.

## Recommendation

One long-scroll page, EN + PL, whose hero is a **working Lintel launcher panel** the visitor types into. The page then walks through the four jobs the app does (find an app or file, paste from clipboard history, dictate, record a meeting), each with one small interaction. Everything below the first screen loads lazily. The single conversion path is **Download for Mac (DMG)**, with "Star on GitHub" as the secondary one.

Decisive trade-off: a real, typeable demo costs some JS in the hero, but the hero is the product. A video or screenshot carousel is cheaper for Lighthouse but proves nothing about speed, which is the product's one claim. We keep Lighthouse 100 by rendering the hero statically (HTML and CSS, results for the empty state already in the markup) and attaching the interaction (~6 KB, no framework) after first paint.

## Problem and evidence

- **Known** (AGENTS.md, specs, brand): native macOS 26 launcher, Apple silicon only; app search, file search with its own FSEvents index, encrypted clipboard history, local dictation, local meeting notes (not registered yet); MIT-licensed; DMG from tag-triggered GitHub Actions; everything runs on the Mac, no account, no cloud; brand Lintel approved (warm bone `#F6F3ED`, ink `#191610`, teal `#267C6C`, dark mode default in the app prototype); EN + PL.
- **Known** (owner, 2026-11-06): Next.js static export in a separate repo `lintel-web`; plugin catalog is a future goal; Lighthouse 100 and enterprise SEO required; animations must keep visitors on the page.
- **Inferred**: visitors are Mac power users who currently use Spotlight, Raycast or Alfred and judge a launcher in seconds. The fastest proof is typing into it.
- **Assumed**: privacy ("never leaves your Mac") is the strongest differentiator against cloud transcription tools and Raycast's account model. Unverified.
- **Unknown**: whether meeting notes ship at launch (the plugin is not registered), final tagline, final domain, real DMG size and version, whether Gatekeeper notarization is in place (the release uses a self-signed cert, so the install section must tell the truth about the first-launch warning).

Diagnosis: for a Mac power user comparing launchers, the obstacle is not awareness but proof that this one is faster and private, and a screenshot cannot show either.

## Outcomes

- **User outcome**: within 30 seconds the visitor has typed a query, seen it answered, and understands what is local and what is not.
- **Behavioral signal**: share of sessions that type in the hero demo; click-through on Download; scroll depth to the install section.
- **Business effect**: DMG downloads and GitHub stars.
- **Guardrails**: Lighthouse 100/100/100/100 on mobile and desktop; CLS 0; LCP < 1.2 s; INP < 100 ms; no feature claim the app does not ship (the landing goes live only when the meetings module is active).

## Scope

**Now**: home page EN + PL with hero demo, four feature scenes, privacy section, install section with honest Gatekeeper steps, FAQ (also emitted as structured data), footer; full technical SEO; analytics without cookies.
**Later**: plugin catalog and docs, changelog page from GitHub Releases, blog, comparison pages (vs Spotlight, Raycast, Alfred).
**Not doing**: video background, 3D, Lottie, parallax libraries, cookie banner (no cookies, no third-party trackers), waitlist form, account, pricing, testimonials we cannot source, auto-playing audio.

## How it works (prototype screens)

IDs are stable for review feedback: `land-*`.

1. **land-nav**. Logo, links "Features", "Privacy", "Install", "FAQ"; language switch EN/PL; theme switch (system default); primary button "Download for Mac". Sticky, 56 px, becomes opaque after 8 px scroll.
2. **land-hero**. H1 (draft): "Type. Find. Gone." Sub: "Lintel is the Mac launcher that searches apps and files, remembers your clipboard and writes down what you say. Everything stays on your Mac." Buttons: "Download for Mac" (primary, with "macOS 26 · Apple silicon · 8 MB" under it, values filled from the release at build time) and "Star on GitHub". Below: the **live panel** (760 pt glass look, from lintel-brand). Idle hint under the field: "Try it: type `saf` or press ⌘⇧V". States:
   - empty: "Suggested" (3 apps) and "Recently used".
   - typing: results re-rank per keystroke with the same tiers as the app (exact > prefix > word start > substring > fuzzy), match characters highlighted, ↑↓ moves selection, ↩ shows a short "Opened Safari" toast, Esc clears.
   - no match: "Nothing called “xyz”. Lintel searches filenames, not file contents."
   - `/` or `~` prefix: path mode listing a fake folder.
   - prefers-reduced-motion: no typing autoplay; results still update instantly.
   Without JS the panel renders the empty state statically, so the page still reads.
3. **land-shortcuts**. Strip "Try the real shortcuts" with key caps that are focusable buttons and also respond to the physical keys while the page has focus: ⌘Space opens the hero panel (scrolls to it), ⌘⇧V switches it to clipboard mode (list with preview, filters 1–9, ⌃X delete confirmation text "Press ⌃X again to delete"), ⌘⇧H hides content. The page never captures keys outside these and never blocks the browser's own ⌘ shortcuts when focus is in a form.
4. **land-find**. "Apps and files, before you finish typing." Two columns: copy and a mini panel with a segmented control Apps / Files / Paths. Scroll-linked: filename index counter animates ("1,284,311 names indexed") once, CSS only. Caption: "Its own index kept fresh by FSEvents. No Spotlight."
5. **land-clipboard**. "Everything you copied, encrypted." Scene: a stack of clips slides in on scroll; clicking a clip pastes it into a mock text editor. Caption: "AES-GCM with a key in your Keychain. Passwords from password managers are never saved."
6. **land-dictate-meet**. One tabbed scene, lazy-loaded when 200 px from the viewport: tab "Dictate" (hold a key chip, HUD capsule with level bars, words appear, "Cleaned up by a model on your Mac") and tab "Meetings" (a timeline with Speaker 1 / Speaker 2, then notes: Summary, Decisions, Tasks, Open questions; shown as a shipped feature). Play, Pause and Replay buttons; the demo never autoplays with sound, there is no sound.
7. **land-privacy**. "Nothing leaves your Mac." Three facts with a small diagram: no account, no cloud, no telemetry. Link "Read the source" to GitHub (MIT). Claims must match AGENTS.md; "no telemetry" is an assumption until confirmed.
8. **land-install**. Three steps: Download, drag to Applications, open and press ⌘Space. Requirements row. Gatekeeper note: "The first launch needs a right-click → Open because the build is signed with a self-signed certificate." Checksum line with SHA-256 of the DMG. Remove this note when notarized.
9. **land-faq**. 8 questions (Is it free? Does it replace Spotlight? What about Apple silicon only? Where does dictation run? Which languages? How do I uninstall? Can I write plugins? Why macOS 26?), accordion with native `<details>`. Plugins answer: "Not yet. Plugins are compiled in today; a catalog is planned."
10. **land-footer**. Links GitHub, Releases, License MIT, Third-party notices, Privacy, language links. No newsletter.

Error and degraded states: JS off (static panel, all content readable), slow network (demo scene shows a fixed-size skeleton, no layout shift), reduced motion (no autoplay or scroll animation; state changes are instant), forced colors (borders instead of glass).

## SEO and performance contract (for the spec)

- Next.js `output: 'export'`, App Router, server components by default; client components only for the hero panel, shortcut handler, and demo scene.
- Routes `/en/` and `/pl/` (not query strings), `x-default` pointing to `/en/`, reciprocal `hreflang`, `canonical`, `lang` attribute, localized metadata.
- Structured data JSON-LD: `SoftwareApplication` (applicationCategory `UtilitiesApplication`, operatingSystem `macOS 26`, offers price 0, license, downloadUrl, softwareVersion), `Organization`, `WebSite`, `FAQPage`, `BreadcrumbList`. Ratings only if real.
- `sitemap.xml` with alternates, `robots.txt`, Open Graph and Twitter cards with a generated 1200×630 image per language, `theme-color` per scheme, web manifest, favicons (SVG + 180 px apple-touch).
- Performance: self-hosted variable font subset with `font-display: swap` and `size-adjust` fallback (no Google Fonts request), images in AVIF/WebP with dimensions, critical CSS inlined, no third-party scripts, JS budget 30 KB gzip total, `content-visibility: auto` for sections below the fold, CSS `animation-timeline: view()` with a static fallback.
- Headers (GitHub Pages cannot set them): decide host in the spec. Cloudflare Pages or Netlify allow CSP, HSTS, Cache-Control immutable, which Lighthouse best-practices and security checks reward. This is the main open decision.
- Accessibility: WCAG 2.2 AA, one H1, landmark roles, skip link, visible focus, 44 px targets, live-region announcement for hero results ("3 results"), demo controls reachable by keyboard.
- Verification: Lighthouse CI on mobile and desktop in the lintel-web pipeline, axe, Rich Results Test, hreflang check, link check.

## Validation

- **Riskiest belief**: visitors will type into the hero demo instead of scrolling past it, and doing so raises Download clicks.
- **Smallest test**: ship the prototype page to five Mac users (with `om-synthetic-users` for a first pass, clearly labeled synthetic, not evidence) and watch whether they type unprompted. After launch, compare Download click rate between sessions with and without a hero keystroke. If fewer than ~30% type, move the "Try: saf" hint into the field as an animated placeholder and shorten the page.
- **Second belief**: privacy is the strongest message. Test two H1 variants after launch.

## Decisions (owner, 2026-11-06)

1. **Hosting**: not GitHub Pages. Railway or Cloudflare Pages; the spec recommends Cloudflare Pages (static, headers, CDN). Final pick in the spec.
2. **Launch timing**: the landing goes live only after active work ends, when the meetings and notes module is active with its final UI. No "Coming soon" badge: the meetings scene is shown as a shipped feature, built from the final `lintel-app` screens.
3. **Notaryzacja**: open. Default assumption: install section carries the Gatekeeper note (right-click, Open) until the release is notarized.
4. **Telemetry**: open. Default assumption: copy says "Everything stays on your Mac"; "no telemetry" is marked "to confirm" in the prototype.
5. **Domain**: lintelapp.com (canonical `https://lintelapp.com/en/`, `/pl/`).

Tagline "Type. Find. Gone." stays a placeholder.

## Evidence limits

Based on the repo (AGENTS.md, specs, `lintel-brand`, `lintel-app` README), not on user research or competitor measurements. No analytics baseline exists. Lighthouse 100 is a target; it is only verifiable once the prototype and the implementation are measured. Performance numbers (JS budget, LCP) are engineering proposals, untested.
