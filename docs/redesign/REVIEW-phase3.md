# REVIEW phase 3: prototypes v6a, v6b, v6c and mascot concepts

Date: 2026-12-11. Reviewer: Claude (read-only; nothing committed).

**Method and limits.**

- Opened the fold screenshots (desktop and mobile, light and dark) for all three prototypes, plus both mascot sheets.
- Did not open every full-page shot, and did not diff pixels against the app goldens.
- Fidelity to the goldens is judged by eye and from the NOTES tables.
- Grepped all HTML files for inline `style=`, external URLs, and claim text, and compared the copy with `FACTS-app.md`.
- Computed contrast ratios by hand from the token hex values.
- **Not done:** the Lighthouse rerun and live per-element contrast measurement. The Chrome DevTools browser was locked by another process.
- **Not checked:** the comprehension test, and the NOTES numbers for v6b and v6c, which I only read.

## Passed (no action)

- **Inline styles:** `grep 'style="'` returns 0 in v6a, v6b, v6c and `mascot/sheet.html`.
- **External requests:** none. The only URL hits are the `w3.org` SVG namespace and the v6a footer `<a href="https://github.com/">`, a link and not a request.
- **Focus and motion:** `:focus-visible` rules and a `prefers-reduced-motion` block are present in all three. The mascot sheet has a Reduced motion control.
- **Contrast (computed from tokens):**

| Pair                                           | Ratio |
| ---------------------------------------------- | ----- |
| `accent-text-light` #036152 on `surface-light` | 6.69  |
| white on `accent-light` (button)               | 5.02  |
| `onAccentDark` on `accent-dark`                | 8.37  |
| secondary dark on surface                      | 6.73  |
| secondary light on surface                     | 5.27  |
| accent dark on card                            | 7.14  |
| secondary light on sidebar                     | 4.60  |

- **Mascot:** all 24 SVGs use only token hexes. `#D70015` and `#FF6961` are the error pair; `#6B645A` is secondary-light. The CONCEPTS table reports every pose under 20 shapes and 4 KB gzip.
- **Mobile 390:** no clipping or overflow is visible in the folds. The v6a card title truncates deliberately ("sup…").

## BLOCKING

1. **"Lintel asks first" is false in v6a and v6b. Owner: copywriter (prototype copy). Fix v6a and v6b; v6c already fixed it.**
   - Evidence: `v6a/index.html:836`, "...or by Claude if you choose it; Lintel asks first." `v6b/index.html:~762` and `:826-827`, "You can choose Claude instead. Lintel asks first." and "...the meeting text goes to it, and Lintel asks first."
   - FACTS-app §e: choosing the provider in settings is the consent, with no window. The sentence also lies about the app's current behaviour.
   - v6c (`index.html:985`, `:1019-1020`) uses the safe wording: "through your own Claude account".
   - Fix: reuse the v6c wording in the other two before any of them is picked.

2. **Audio retention is stated incompletely in v6a and v6b. Owner: copywriter.**
   - Evidence: v6a FAQ, "Recordings, notes and dictations are saved on this Mac, encrypted." v6b privacy list, the same sentence.
   - FACTS §a: by default the recording is deleted once the transcript is ready. Opt-in "Keep recordings" keeps it encrypted for 30 days.
   - v6c (`:985`, `:1018`) has the scoped sentence. Use it.

3. **v6b FAQ names connectors as available. Owner: copywriter plus claims registry.**
   - Evidence: `v6b/index.html:828`, "Which apps can it prepare follow-ups for? Gmail, Outlook, Google Calendar, Jira, Slack, Linear, Asana and more. Each one only after you connect it."
   - FACTS §b: no connector exists in code. Connector names may appear only on a "planned" surface, per phase, never as "works with". Outlook, Slack, Linear and Asana are not in any shipped phase.
   - v6b NOTES line 74 says Gmail, Google Calendar and Jira are `gated`. It does not mention Outlook, Slack, Linear and Asana, which the FAQ names.
   - Fix: drop the FAQ item, or turn it into "planned" wording.

4. **The hero of all three prototypes presents actions as working. Owner: owner/product decision, then the orchestrator for the gate.**
   - Evidence: the mail card "Sends from … (Google)" in all three; Jira rows in all three; v6a "Create in Jira"; v6c "Created in Jira as you. Jira gets exactly these fields." and "Google sends the invitations from your account."
   - FACTS §b: nothing is built. The prototypes' own NOTES mark this `gated` (v6c NOTES:124-125, v6b NOTES:74).
   - It is a preview fixture, not copy. It becomes blocking for the first `SITE_LIVE` build.
   - Production needs one of: ship phases 0-2 first and show only Draft, Mac calendar and `.ics` with no vendor names; or put a visible "Coming soon" on the hero. v6a's hero has neither.
   - Do not carry any of the three heroes into a live page as is.

5. **v6a: "Nothing is sent, booked or created until you click." appears as a global trust line, twice (`:644`, `:780`).**
   - Owner: copywriter.
   - FACTS §e allows it only on actions surfaces, and only while `gated`. In v6a it is also the opening line of the Local-first list, where it reads as a general privacy claim.
   - v6b `:763` and `:697` do the same.
   - Move it to the actions surface, or add "Follow-ups:" so it is scoped.

## NON-BLOCKING

1. **Mascot A and B at 32 px.**
   - Evidence: `mascot/sheet-light.png`, the "All concepts" overview row.
   - `idle` and `thinking` differ only by the grey versus dark arc split. `acting` differs only by one or two 6 px squares, which are barely visible at 32 px. `guide-error` is a red ring and `idle` is a grey ring, so they are told apart by colour.
   - These are the concepts that look most like the app logo, and the ones that fail the sheet's own rule ("the state has to read by shape, not by colour").
   - C (Lintel) and D (Tile) read by shape at 32 px: the open lintel, the beam tilted in error, and the face. C `acting` is acceptable. D `acting` is only a teal chip.
   - Owner: designer, at the pick.
   - Recommendation: choose from C or D, or give A/B a shape change in `thinking` and `acting`.

2. **Mascot colours in the error state.**
   - `#D70015` and `#FF6961` are the app's error pair. They are graphics only, so there is no text contrast issue.
   - Confirm that `tokens.dtcg.json` lists both as `color.palette.error-*`; the sheet uses them. Owner: tokens maintainer.

3. **Secondary text on sidebar fill in light, 4.60:1.**
   - Passes AA for normal text with little margin. Any extra opacity on top would fail, and I did not measure the 12 px sidebar counts live. The v6a NOTES say axe found no violations, and they list one contrast fix already applied.
   - Re-run axe after every copy change. Owner: front-end.

4. **`accent-light` #267C6C is 4.53:1 on surface and 3.96:1 on the sidebar.**
   - It is correct to use it for fills and graphics only. Any text in that colour on the sidebar would fail.
   - A grep of the v6b/v6c tokens shows `.pill .ok` and `.dict-points .ic` use the fill accent for icons. That is fine. Keep text on `accent-text`.
   - Owner: front-end, add a lint or test.

5. **v6c mobile: "See Dictation" wraps awkwardly in dark** (`v6c/screens/mobile-dark-fold.png`, "See" on one line and "Dictation" on the next). Add `white-space: nowrap` to the link. Owner: v6c front-end.

6. **v6b mobile: the Beta chip sits outside the button with a wide gap.**
   - Evidence: `v6b/screens/mobile-dark-fold.png`.
   - v6a puts the chip inside the button and v6c puts it beside the button.
   - Pick one pattern in the production component. Owner: designer.

7. **v6a/v6b dictation hero line** ("It also types what you say into any app.") is a secondary claim in the hero. It is fine, but it is the only dictation claim above the fold in v6b and v6c. Owner: product, at the pick.

8. **Lighthouse numbers in the NOTES.**
   - v6a NOTES: median 100 in every category, LCP 1.07 s, TBT 25 ms, CLS 0 (one outlier run at 85 under load average about 47). Plausible for a 61 KB single-file page on a local server.
   - I did not rerun them. A production run behind Cloudflare will differ. The numbers prove nothing about the final build.
   - Owner: orchestrator, rerun the chosen variant on a quiet machine.

9. **Fidelity.**
   - By eye, v6a (Actions window and pill) and v6c (full app window with sidebar, list, tabs) follow the app's look: tokens, radii, accent tint, pill shape.
   - v6c has the best fit: it shows the app window, the Meetings list, and "On this Mac" as the golden does.
   - Deviations are listed in each NOTES (condensed mail card, Harbor fixture instead of Nordlys).
   - The Polish speaker labels are avoided, as FACTS §d requires.

## Summary for the owner

- Prototype v6c is the only one whose copy is consistent with FACTS-app (privacy, retention, Claude consent). Prefer it, or port its wording into the others.
- No prototype is ready for a live page while the actions hero shows vendor names as working.
