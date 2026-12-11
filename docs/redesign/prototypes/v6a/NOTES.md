# Prototype v6a: the app window is the hero

Date: 2026-12-11. Phase 3 prototype of composition v6a (`../../COMPOSITIONS.md`). File: `index.html`, one self-contained page (inline CSS and JS, system fonts, no external requests, no `<img>`). **Status: ready for review, not accepted.** The owner has not accepted it, and nothing in it is a production component.

Screens are in `screens/`: `{desktop,mobile}-{light,dark}-{fold,full}.png`. Desktop is 1440 × 900 at 1x and mobile is 390 × 844 at 2x. The fold shots are the first viewport.

## Measurements

**Lighthouse 13.6.0**
- Setup: mobile preset (default throttling), headless system Chrome, all 5 categories.
- Served from `http://127.0.0.1:4173/` by a plain Node static server. It does not use gzip, and it returns 404 for any other path, including `/robots.txt`.
- Results: 5 runs after the last change; the table shows the median.

| Category       | Score |
| -------------- | ----- |
| Performance    | 100 |
| Accessibility  | 100 |
| Best Practices | 100 |
| SEO            | 100 |

| Metric (median of 5) | Value |
| -------------------- | ----- |
| LCP                  | 1.07 s (H1) |
| CLS                  | 0 |
| TBT                  | 25 ms |
| FCP                  | 1.06 s |

Raw runs: Performance 100 / 100 / 85 / 100 / 100. Accessibility, Best Practices and SEO were 100 in every run. LCP was 1301 / 1072 / 1693 / 1063 / 1058 ms. TBT was 89 / 25 / 581 / 0 / 0 ms. CLS was 0 in all five. Run 3 is an outlier: the machine load average was about 47 because other agents were running their own Lighthouse jobs in parallel. An earlier batch of 5 runs, made before the last pill fix, was 100/100/100/100 in all runs, with LCP 1.00 to 1.02 s, TBT 0 and CLS 0 (two of the five showed CLS 0.00006 from the pill, which is now fixed). Rerun on a quiet machine before you compare the variants.

**Confirming run after the last CSS-only fixes** (Menu language chips, Beta chip outline, `inert` moved to the inner mock, mobile hero box 400 → 412 px): one run, Performance 100, Accessibility 100, Best Practices 100, SEO 100, LCP 1.02 s, CLS 0, TBT 0 ms (load average about 110 at the time).

**Other numbers (COMPOSITIONS asks for these in Phase 3)**

| Item | Value |
| --- | --- |
| HTML | 61 KB raw, about 15 KB gzip; this is the whole page, CSS and JS included |
| DOM elements | about 680 |
| Network requests | 1 (the document only; the favicon is a `data:` URI) |
| LCP element | **H1**, read by a `PerformanceObserver` in Playwright at 1440 and at 390, light and dark. Lighthouse agrees, see the runs above |

The comprehension test from SHAPE §12 has not been run.

**Playwright checks (script in the orchestrator scratchpad, `orch3/shoot.mjs`)**

- No horizontal scroll: `scrollWidth == innerWidth` at 1440 and at 390, in both themes.
- No layout shift: CLS is 0 at load and 0 after Replay, and the hero box height and the position of the next section do not change during Replay.
- No console errors, and no network requests beyond the document.
- Theme override: with `localStorage['lintel-theme']='dark'` under an emulated light system, the first paint is dark.

**Extra checks (`orch3/extra.mjs`)**

- Bounds sweep: no visible element extends past `innerWidth` at 1440 or 390. `body{overflow-x:clip}` could hide overflow from the `scrollWidth` check, so this sweep is the stronger test.
- Box fit: the open mail card ends inside the fixed hero box at 390 and at 1440.
- Theme buttons: clicking Light, Dark and System sets or removes `data-theme` and the stored key correctly. System still holds after a reload.
- Reduced motion (`reducedMotion: 'reduce'`): Replay leaves the final frame visible.
- Accessibility: the `figcaption` of each mock is exposed. `inert` sits on the inner mock (`.win`, `.lp`, the pill), not on the `<figure>`.
- Menus: the Features dropdown (1440) and the mobile Menu (390) were opened and checked by eye in both themes.

**Accessibility**

- axe-core 4.14, with the WCAG 2.0, 2.1 and 2.2 A/AA rules and best practices: no violations at 1440 and at 390, in light and in dark.
- Lighthouse tests only the light scheme, which is why axe covers dark.
- One contrast problem was found and fixed: secondary text on the tinted current step, in light mode.

## How it is built

- **Tokens.**
  - Every colour, radius, spacing step, type size, shadow and motion timing comes from `tokens.dtcg.json` and is a CSS custom property.
  - Dark is the base `:root`. Light applies through `prefers-color-scheme: light` or `[data-theme="light"]`; `[data-theme="dark"]` forces dark.
  - No new colours. Mock traffic lights use the `fill` token, not red, yellow and green.
- **Theme toggle** (owner decision at G1; this supersedes DIRECTION §10 and A6).
  - A three-way control (System, Light, Dark) with `aria-pressed`. It is in the header on desktop and in the Menu on mobile.
  - The choice is stored in `localStorage['lintel-theme']`, and System removes the key.
  - A one-line inline script in `<head>` sets `data-theme` on `<html>` before first paint, inside a try/catch, so there is no flash. In production its CSP hash comes from `scripts/postbuild.mjs`.
  - The page has no `style` attributes; `grep 'style="'` returns 0.
- **Hero (v6a).**
  - Left column: the H1, sub-line, CTA with Beta label and requirements line, then the trust line and the dictation line with "See Dictation".
  - Right column: one fixed 560 × 592 px box. It holds the pill "Ready · 3 actions · Open" above an Actions window: "3 actions · 1 needs you", the open mail card and two collapsed rows (event, Jira).
  - The figure is `inert` and labelled by a `figcaption`. Replay and Skip sit outside it.
- **Motion.**
  - The server HTML is the final frame. Replay adds one class that plays a sequence of about 3.1 s:
    - the pill shows "Writing notes" with an ink arc sweeping on a track;
    - it then shows "Finding actions", while the window shows "Finding actions in this meeting…";
    - it changes to "Ready · 3 actions" (200 ms);
    - the header fades in, the card rises, and the two rows stagger by 80 ms.
  - Only `opacity` and `transform` are animated. Skip, or the end of the sequence, removes the class.
  - Under `prefers-reduced-motion` all animation is off and Replay does nothing visible. Nothing loops.
  - Everything outside the hero is static.
- **Mobile (< 640 px).**
  - The hero shows a crop, not a shrunken window: the pill, the header and the mail card. The Subject field, Open as Draft and the two rows are dropped.
  - Every mock keeps text at 12 px or larger. The launcher loses its glass and uses an opaque card.
  - The nav collapses to the logo, Download and a `<details>` Menu, which needs no JS.
- **Sections** follow SHAPE §3.1: Hero → How it works → Meeting notes → Dictation → Local first → Launcher → Compare + FAQ (`<details>`, no JS) → Closing CTA → Footer (3 columns plus a bottom line).
- **Mascot.** "How it works" has four dashed 56 px boxes labelled "Mascot", each with a caption "Placeholder · listening / thinking / acting / done", and a note that the concepts arrive in Phase 3. The boxes are `aria-hidden`.

## Fidelity to the app (goldens opened)

| Mock | Source | Matched |
| --- | --- | --- |
| Actions window and mail card | `lintel/.ai/prototypes/lintel-actions/index-v5.html`, Actions tab (rendered and compared in light and dark); copy from `actions.js` `COPY.en` | Header "N actions · N need you" plus "Check each one, then approve it."; card with a 36 px icon tile, title, "To:" sub-line and a status word on the right; evidence block "**You:** “…”" with "Show in Transcript"; labelled fields; "Sends from … (Google)."; Send, Open as Draft, Dismiss; open card with an accent border |
| Notes window | `notes.preview/meeting-notes@light-m-en.png` | Harbor sprint planning content verbatim (Summary, Decisions, Action items with "— owner: Ola, due: Thursday", Topics, Participants); Open and Copy secondary buttons; segmented tabs with the selected one in tint |
| Transcript excerpt | `notes.preview/meeting-transcript@dark-m-en.png` | Bold speaker, mono timestamp in `accent.text` on a `fill` chip, plain text; Orchard weekly sync lines verbatim |
| Pill | `ui.pill/message-done@light-m-en.png`, `ui.pill/working@light-m-en.png` | Capsule, accent check (not the status green), "Open" chip in `fill`, close button in a `fill` circle; ink arc on a faint track while working |
| Dictation pill | `ui.pill/live-wave@dark-m-en.png`, `dictation.hud-pills/recording@light-m-en.png` | Ring without a dot (dictation), accent level bars, capsule that follows the theme |
| Tidy-up card | `dictation.tidy-up/standard@dark-m-en.png` | Title, help line, "Standard" value, the before line in secondary, then "→" and the after line in semibold |
| Local first list | `onboarding.privacy/with-consent@light-m-en.png` | Icon plus one literal sentence per line; the consent info line, verbatim |
| Launcher | `lintel/.ai/prototypes/lintel-brand/index.html` §1 | 56 px field, 26 px section headers, 40 px rows, selected row in tint with a 3 px accent bar, 28 px tiles, 32 px kbd footer, 16 px radius, glass |

**Deviations from the goldens and prototypes**

1. **Hero box size.**
   - The box is 560 × 592, not "about 560 × 420" (COMPOSITIONS).
   - The open mail card with real fields does not fit in 420, even condensed. The pill also sits fully above the window, so it does not cover the title bar.
2. **Condensed mail card.**
   - The message is clipped at 3 lines; the app's textarea scrolls.
   - There is no Cc row and no keyboard-hint footer.
   - The Zapier "Send to …" button from v5 is dropped.
3. **Fixture.**
   - The actions prototype uses the Nordlys and Ingrid story. The site uses the Harbor story (DIRECTION §8.4), so these card texts are new:
     - the quote "I’ll send the freeze notice to support today.";
     - the subject "Harbor release freezes on Friday";
     - the message body;
     - the addresses `support@harbor.example` and `you@harbor.example`.
   - The status "Needs you" on "Book the design review" with "Who will do it?" is also new.
4. **Window chrome.** The title bar shows "Harbor sprint planning · Actions" instead of the app's sidebar and list columns (the v6c-style full window is out of scope for v6a). The traffic lights use `fill` (DIRECTION §4), not the system colours shown in the v5 prototype.
5. **Selected tab.** The tab is drawn in tint, as in the goldens, not as the white segment shown in the v5 prototype.
6. **H1 size.** The display token is 60 px; the H1 here is capped at 56 px. At 60 px "The meeting ends." no longer fits the 520 px hero column and breaks badly. The line breaks are fixed: "The meeting ends." / "The follow-ups" / "are ready."
7. **Borders.** The open action card uses a 1.5 px accent border, as in the actions prototype, not the 2 px `border.width.selected`. The numbered step circles also use 1.5 px.
8. **Beta label on the primary button** is an outline chip (`accent.on` at 50 %) so the label keeps its contrast in light mode.
9. **Launcher icon tiles** use `fill` with line icons, not the prototype's taupe tiles; those would be new colours.

## Copy and claims

- **Verbatim copy.**
  - From COMPOSITIONS and BRIEF: the H1, sub-line, CTA, requirements line, dictation line, and the H2s "Meeting notes written on your Mac", "Talk, and it types in any app", "Local first, your call" and "Launcher, clipboard history and files, one shortcut away".
  - From `actions.js`: the trust line.
  - From the onboarding golden: "Recordings, notes and dictations are saved on this Mac, encrypted.", "No account and no sign-up." and the consent line.
- **Owner decisions at G1 applied.**
  - Beta counts as shipped.
  - Claude is named only in Local first and the FAQ, never in the hero or a mock.
  - OpenCode and ChatGPT appear only in the FAQ, as "next".
- **Never used:** "Nothing is sent anywhere", "nothing is ever uploaded", the word "AI", exclamation marks, "automatically".
- **Audio retention (Q11 is still open).** The copy says only "saved on this Mac, encrypted". It says nothing about deletion.
- **Facts.** The three launcher facts (16 ms, 7 ms, 36 MB, measured 2 Nov 2026) come from `content/facts.ts`.
- **Release data is sample data.** The release card (0.3.0, 14 January 2027, SHA-256) says so on the page.
- **Copy I wrote, which needs claims or review:**
  - the "How it works" H2 and step sentences;
  - the meeting notes lead and bullets (`speakers`, `languages`);
  - the dictation lead (`tidy-up`);
  - the Local first lead and the "who writes the notes" line (`writer-choice`);
  - the launcher lead;
  - the Compare lead;
  - all FAQ answers; "Does it work offline?" is an assumption;
  - the closing H2 "Try it after your next meeting" and its lead;
  - the footer tagline.
- **Parity with v6b and v6c.** They were built in parallel, so check that the invented copy above is the same in all three.

## Known gaps

- **App checks still owed.** The claims `no-bot` (How it works step 1, FAQ) and `speakers` (meeting notes lead) appear outside the FAQ. SHAPE §6 asks for both to be verified in the app; that has not been done.

- English only, with no Polish page. The PL link points to `/pl/`, and no internal link resolves in the prototype.
- No `noindex`: the prototype is meant for Lighthouse SEO. Production keeps the `SITE_LIVE` rule.
- There is no JSON-LD (`FAQPage`, `SoftwareApplication`) and no hreflang or canonical. Both belong to `lib/seo.ts` and `lib/jsonld.ts`.
- No CSP header is served. In production the inline theme script and demo script need hashes.
- The Features dropdown and the Menu are `<details>`. A small script closes them on an outside click or Escape.
- The two `<meta name="theme-color">` tags follow the system only and ignore a manual override.
- The fixed mock heights were tuned at 390 and 1440. Between 640 and 1199 px the hero stacks, with the 560 px box centred, and I only checked that by eye. Mobile was tested at 390 only, not at 320.
- Lighthouse ran without gzip on a local server, so the numbers are not Cloudflare numbers. The Lighthouse Performance runs used the light scheme.

## Open questions

1. Accept the hero box at 560 × 592, or cut the mail card further (for example, drop the Message field) to get closer to 420?
2. Should the mobile hero keep the two collapsed rows, so "3 actions" is visible, at the cost of about 110 px more height?
3. Does the "Needs you" state belong on the event row? The app's "Who will do it?" pattern applies when the speaker is unclear, and the Harbor notes name Piotr as the owner.
4. Should the closing H2 be "Try it after your next meeting" or "Download for Mac"? BRIEF names the close level "Download for Mac (beta)".
5. Should the theme toggle sit in the header on desktop (as here) or only in the footer, to keep the header to one primary action?

## Review fixes (2026-12-11)
Copy-only: removed "Lintel asks first", scoped audio-retention sentence (FACTS-app §a), "Follow-ups:" prefix on the trust line. Screenshots predate these text edits; layout unchanged in principle, retake before a final pick.
