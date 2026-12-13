# Hum: brand sheet

Date: 2026-12-12. Status: proposal for the owner; the owner chose icon option B on 2026-12-13. Nothing here is wired into the site, and no file in `app/` or `public/` has changed.

Hum is Lintel's mascot: a small teal orb that listens. This file holds the rules. [sheet.html](sheet.html) shows them in light and dark, and `assets/` has the files.

**Decided:** the owner chose option **B** on 2026-12-13: B for the site icon and social avatars, with A (the Lintel mark) staying on the macOS app. See [Icon options](#icon-options). The site keeps A until step 5.2 of the site spec lands.

## Sources

When sources disagree, the first one wins.

1. `docs/redesign/prototypes/v7/`, the accepted design
2. `docs/redesign/mascot-v2/a-hum/`, Hum's original drawing and motion
3. `docs/redesign/SHAPE-v6.md` §7, the older mascot rules

## Construction

| Part        | Value on the 128 grid                                                             |
| ----------- | --------------------------------------------------------------------------------- |
| Orb         | Centre 64, 64; radius 44                                                          |
| Eyes        | Two capsules, 12 × 22, centred at x 50 and 78, y 62 (2 units above the middle)    |
| Highlight   | Cream at 55 %, upper left                                                         |
| Inner light | Two cream circles at 13 % and 8 %                                                 |
| Halo        | Radius 56. A 60° cut while thinking, a 120° cut for an error                      |
| Shadow      | Ellipse, 60 × 8, centred at y 121, ink at 14 %. Only when Hum stands on something |
| Clear space | 12 units around the orb, the distance from its edge to the halo's centre line     |

The exact values are in `tools/geometry.mjs`.

## Relation to the Lintel logo

Hum comes from the logo but never replaces it. **The logo is unchanged.**

- **Same cut.** The gap in Hum's halo is centred at the upper left (225°), where the mark is cut. While thinking it is 60° wide, the same as the mark.
- **Same colour.** Hum's body is the colour of the mark's core: `#6BBDAB` on dark, `#267C6C` on light.
- **Different proportions.** The mark is a thick ring around a small core (112, 66 and 34 on a 256 grid). Hum is a large orb with a thin halo that only appears in some states. Keep it that way, so nobody mistakes one for the other.

The navigation, the footer, the macOS app icon and the `logo` field in structured data always use the Lintel mark.

## Lockups

| Lockup       | Use it for                                                            | Files                                        |
| ------------ | --------------------------------------------------------------------- | -------------------------------------------- |
| `companion`  | Default. The full Lintel logo, a hairline, then Hum                   | `assets/lockups/hum-lockup-companion-*.svg`  |
| `horizontal` | Social headers and merchandise, where the logo already appears nearby | `assets/lockups/hum-lockup-horizontal-*.svg` |
| `stacked`    | Square formats, under the same condition                              | `assets/lockups/hum-lockup-stacked-*.svg`    |

- The wordmark paths come from the app repository (`Resources/Brand/lintel-logo.svg`). Never retype the name in a font.
- `horizontal` and `stacked` put Hum where the mark normally sits, so never use them as the logo.
- Minimum height: 48 px for `horizontal`, 64 px for `companion`, 96 px for `stacked`. Below that, use Hum alone.

## Sizes

| Rendered size           | Drawing                        | What changes                                                        |
| ----------------------- | ------------------------------ | ------------------------------------------------------------------- |
| 16 to 47 px, Hum alone  | `small/hum-16-{idle,done}-*`   | The orb fills the box. No highlight, inner light or shadow          |
| 32 to 47 px, with state | `small/hum-32-*`, seven states | The orb stays the same size in every state, so states swap in place |
| 48 to 512 px            | `poses/hum-*`                  | The full drawing                                                    |

- The 16 grid is sharpest at 16 and 32 px. At 20 and 24 px its edges are slightly softer.
- The small eyes are shorter and further apart than in the full drawing. With the original spacing, two tall bars in a circle looked like a **pause button** at 16 px.
- v7 shows Hum at 92 px in the hero (80 on mobile), 100 px in the sound band (92 on mobile) and 56 px in the corner button (48 on mobile): `prototypes/v7/src/style.css:287-290, 308, 322`. All of these use the full drawing. In the hero, Hum rests in `done` (`prototypes/v7/tools/build.mjs:42`).

PNG previews from 16 to 512 px are in `assets/png/sizes/`. The enlarged pixel tests are in `assets/review/`.

## Colours

Only existing tokens from `docs/redesign/tokens.dtcg.json`. There are no new colours.

| Part                    | Dark      | Light     | Token              |
| ----------------------- | --------- | --------- | ------------------ |
| Body, ripples, sparkles | `#6BBDAB` | `#267C6C` | `accent.fill`      |
| Eyes and mouth          | `#161310` | `#FFFFFF` | `accent.on`        |
| Halo arc, check badge   | `#F1EEE9` | `#191610` | `text.primary`     |
| Halo track, z's         | `#A39B8F` | `#6B645A` | `text.secondary`   |
| Error halo              | `#FF6961` | `#D70015` | `status.error`     |
| Follow-up card          | `#26221E` | `#FFFFFF` | `surface.card`     |
| Highlight, inner light  | `#F1EEE9` | `#F1EEE9` | palette `ink-dark` |

Measured contrast:

| Pair                                    | Dark  | Light |
| --------------------------------------- | ----- | ----- |
| Orb on the page                         | 8.4:1 | 4.5:1 |
| Eyes on the orb                         | 8.4:1 | 5.0:1 |
| Wrong theme: this Hum on the other page | 2.0:1 | 3.7:1 |

Icons and stickers always use the dark-theme colours, because they carry their own background or border.

## Poses

| Pose        | Meaning                        | What it looks like                                |
| ----------- | ------------------------------ | ------------------------------------------------- |
| `idle`      | At rest                        | Open eyes                                         |
| `listening` | Hears a voice                  | Wide eyes, two ripples                            |
| `singing`   | In the v7 sound band           | Listening, with a mouth that opens with the voice |
| `thinking`  | Writing notes                  | Looks up, one eye squints, halo with a 60° cut    |
| `acting`    | Preparing follow-ups           | Looks at a card leaving to the right              |
| `done`      | Ready to review                | Happy eyes, a smile, a check, sparkles            |
| `hop`       | In the air between seats in v7 | Happy eyes, no shadow                             |
| `sleeping`  | Nothing here yet               | Closed eyes, z's                                  |
| `error`     | Something went wrong, or a 404 | Dazed, tilted, red halo with a 120° cut           |

Hum is calm, attentive and a little shy. It has a mouth only in `singing`, `done` and `error`. It has no arms, brows or speech bubbles.

In `mascot-v2`, `singing` and `hop` are not states of their own. v7 builds them from `listening` and the happy eyes (`prototypes/v7/src/style.css:302-306`).

## Motion

- **Animate `transform` and `opacity` only.** Hum must never shift the layout.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, nothing moves. Each state shows its still pose, the thinking arc becomes a static half ring, and Hum changes seats without a hop.
- **Pause:** loops longer than 5 s need a visible Pause control. v7 has one in the navigation. Also pause Hum when it is off screen or the tab is hidden.
- **One Hum per page.** In v7 a single Hum travels from the hero to the sound band to the corner button. On other pages that show Hum in their content, that place is a fourth seat for the same Hum: it starts there in the page's pose and moves to the corner once the visitor has scrolled past the seat. Two Hums are never on screen together. (Default; spec open question Q16.)
- **Without JavaScript,** Hum stays in the hero and the CSS animation still runs.
- Breathing takes 4 s, blinking 5.5 s, the halo sweep 1.1 s and a hop 1.2 to 1.4 s.

## Where Hum appears

On the site, the changelog and 404 poses below are the page's content seat (see Motion).

| Place            | Pose and size                          | Note                                                                  |
| ---------------- | -------------------------------------- | --------------------------------------------------------------------- |
| Empty list       | `sleeping`, 96 px                      | Above one sentence that says what will appear                         |
| Empty changelog  | `idle`, 96 px                          | "Release notes appear here after the next release." (SHAPE §3)        |
| 404              | `error`, 120 px                        | Comes after the H1 in the HTML and is moved above it with CSS `order` |
| OG image         | `singing` inside the sound band        | Candidates in `assets/png/og/`, English and Polish                    |
| Stickers         | `hello`, `done`, `sleeping`, `singing` | Coal die-cut border. Print at 40 mm or larger                         |
| One-colour print | `mono/hum-mono-{ink,cream}.svg`        | The eyes are holes. For stamps, engraving and embroidery              |

- Hum is always decorative: `aria-hidden="true" focusable="false"`. The text next to it carries the meaning.
- In v7's corner button, the `<button>` has the label and Hum inside it is hidden from screen readers.
- A caption that says what Lintel does is a claim and must be registered.
- The English OG candidate uses the v7 headline (`prototypes/v7/src/body.html:48`). The Polish one uses a draft (`SHAPE-v6.md:68`), because v7 has no Polish headline yet. Both should follow the final copy. They do not replace `public/og/` by themselves; step 5.2 of the site spec makes the final images.
- The "Meetings you record appear here." example comes from the app. This sheet does not propose changing the app.

## Icon options

These are for the favicon, the touch icon, the web manifest and social avatars. All four at 16, 32, 48 and 128 px are in the sheet. The pixel tests are `assets/review/icons-16px.png` and `icons-32px.png`.

| Option                      | At 16 px                          | For                                                                       | Against                                                                                        |
| --------------------------- | --------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **A · Lintel mark** (today) | Clear ring and dot                | Matches the navigation and the Dock. No work                              | Hum is missing from the tab                                                                    |
| **B · Hum on coal**         | Clear face; the orb is 13 px wide | Same tile and teal as A. Visible on any tab colour (18.5:1 tile on white) | The tab and the Dock show different icons. "Orb with eyes" is a common shape among AI products |
| **C · Hum in the cut ring** | The ring breaks into grey pixels  | Closest to the logo                                                       | Reads as an altered logo, which breaks the "logo unchanged" rule                               |
| **D · Hum up close**        | The largest, clearest eyes        | Simple and bold                                                           | No orb, so it is not clearly Hum. Weak edge on white (2.2:1)                                   |

**Recommendation: B for the site, A for the app.**

- B keeps Hum's silhouette at 16 px and looks related to A, because the tile and the teal are the same.
- The Lintel mark stays next to the name in the navigation, so the page still identifies the product.
- The macOS app icon, the menu bar icon and structured data stay on A.
- If one icon everywhere matters more to you than showing Hum, choose A.

**If you choose B,** these site files change, in a separate PR:

| Site file                                   | Replace with                                                |
| ------------------------------------------- | ----------------------------------------------------------- |
| `app/icon.svg`                              | `assets/icons/icon-b-small.svg` (sharp at 16, 32 and 48 px) |
| `app/apple-icon.png`                        | `assets/png/icons/icon-b-180.png` (square, iOS rounds it)   |
| `public/icons/icon-192.png`, `icon-512.png` | `assets/png/icons/icon-b-192.png`, `icon-b-512.png`         |

Three things to handle in that PR:

- `app/manifest.ts:15` offers `/icon.svg` at any size. Browsers would then also use the simplified favicon drawing at large sizes, so limit that entry to small sizes or point it at `icon-b.svg`.
- `lib/jsonld.ts:55` uses `icon-512.png` as the organisation's **logo**. Give the Lintel mark its own file first, or structured data will show Hum as the logo.
- `scripts/assets.mjs` generates these PNGs, so update it too, or the next `pnpm assets` run will undo the change.

## Do and don't

| Do                                                            | Don't                                                 |
| ------------------------------------------------------------- | ----------------------------------------------------- |
| Use the file that matches the theme                           | Put the dark-theme Hum on a light page (2.0:1)        |
| Use the small drawings below 48 px                            | Shrink the full drawing to 16 px; the eyes blur       |
| Keep the Lintel logo in the navigation and the footer         | Put eyes on the mark, or use Hum as the logo          |
| Let Hum react to what the page is doing                       | Use `error` or `sleeping` as decoration               |
| Show one Hum at a time, also when it sits in the page content | Build crowds, or give Hum a family                    |
| Keep Hum flat, in the approved colours                        | Add gradients, glow, new colours, arms, hats or 3D    |
| Say "Hum" or "it"                                             | Call Hum an assistant, a bot or a meeting participant |

The last rule protects the product's promise that no bot joins the meeting.

## Older rules this replaces

v7 is the accepted design, so it wins over these lines in `SHAPE-v6.md`:

| Line | Older rule                               | Now                                                                                                                                  |
| ---- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 447  | On the home page, Hum is not in the hero | Hum starts in the hero                                                                                                               |
| 464  | Four colour classes only                 | The tokens in the colour table above                                                                                                 |
| 465  | At most 20 shapes per pose               | The live Hum is one SVG with every state. Each still file is under 1 KB gzip                                                         |
| 467  | CSS only, runs once, for at most 5 s     | `mascot-v2/core.js` adds pointer reactions, and v7 adds the hops. Ambient loops are allowed, with a Pause control and reduced motion |

Still in force: no `style=""`, no gradients, filters, masks or text inside the SVG, and Hum is never the largest element the browser paints first.

## Open questions

1. **Which icon?** The default until you answer is A, so nothing changes. **Owner, 2026-12-13: option B, Hum on a dark tile.**
2. **Should the OG image show Hum?** Default: yes, step 5.2 of the site spec replaces the current images, which still use the old v5.1 design (spec open question Q17). Until then nothing changes.
3. **Should Hum appear on the privacy and comparison pages?** SHAPE §7 says no, and owner decision 8 says Hum is used widely. My default: only the corner button there, with no poses in the content.
4. **Should the macOS app use Hum?** This sheet assumes no.

## Files

| Path                                               | Contents                                                    |
| -------------------------------------------------- | ----------------------------------------------------------- |
| `assets/poses/`                                    | Nine poses, dark and light                                  |
| `assets/small/`                                    | The 32 grid (seven states) and the 16 grid (`idle`, `done`) |
| `assets/icons/`                                    | Options B, C and D: rounded, square and small               |
| `assets/lockups/`, `mono/`, `stickers/`, `scenes/` | Lockups, one-colour Hum, stickers, the sound band           |
| `assets/png/`                                      | Previews of the above, plus the OG candidates               |
| `assets/review/`                                   | The enlarged 16 and 32 px tests                             |
| `tools/`                                           | The drawing (`geometry.mjs`) and the scripts below          |

The SVGs have fixed colours and no classes, so they work anywhere. The site itself should keep using the live Hum from `mascot-v2/a-hum/`, which follows the theme and moves.

To rebuild and check everything, from the repository root:

```sh
node docs/brand/hum/tools/build.mjs     # SVG files
node docs/brand/hum/tools/render.mjs    # PNG files (needs Google Chrome)
node docs/brand/hum/tools/sheet.mjs     # sheet.html
npx prettier --write docs/brand/hum
node docs/brand/hum/tools/check.mjs     # needs Google Chrome; -v lists every check
```

`check.mjs` verifies the palette, the forbidden SVG features, the contrast values and the sheet (no blank images, no requests, no console errors, no sideways scrolling). It also compares each full-size pose with the live `mascot-v2` Hum: fewer than 0.1 % of pixels differ.
