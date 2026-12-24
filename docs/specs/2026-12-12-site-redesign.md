# Site redesign (v7): implementation spec

> **Status: Ready** (2026-12-12, declared by the author of this spec; the design and the nine decisions in "Decisions in play" are the owner's). Five questions need the owner: Q2 before step 0.10, the other four before the launch steps 5.4 and 5.5. Every other step starts on defaults that can be changed. **Steps 0.3 (PR #9), 0.2 (the update feed, PR #8), 0.1 (the redesign documents, PR #10) and 0.4 and 0.9 (preview deploys and the token pipeline, PR #11) are merged, all on 2026-12-13. Step 0.5 is in PR #12; step 0.7 is current.** See also "What the owner has to do, and when".
>
> **Supersedes:** [`docs/specs/2026-11-06-landing-page.md`](2026-11-06-landing-page.md), partially: its design, sitemap, page structure, copy and phasing. Its claims and release rules still apply where this spec does not change them.
>
> **Prototype:** [`docs/redesign/prototypes/v7/index.html`](../redesign/prototypes/v7/index.html) (accepted at gate G4). Source: `docs/redesign/prototypes/v7/src/`.

Short names used below: **v7** is the accepted prototype (`docs/redesign/prototypes/v7`), **app scope** is `docs/redesign/APP-LAUNCH-SCOPE.md`, **SHAPE** is `docs/redesign/SHAPE-v6.md`, **BC** is `BACKWARD_COMPATIBILITY.md`. `branch:path` points at code on an unmerged remote branch.

## 📝 TLDR

- The site grows from 2 pages per language to **33 pages per language** (66 URLs), in the v7 design, with Polish slugs on Polish pages.
- It stays a Next.js static export on Cloudflare Pages: no third-party requests, no cookies, no inline styles.
- Each of the 43 catalog names (49 until 2026-12-23) has its own claim and route badge. Launch requires the stage 1 names and routes. Later names carry a Coming badge.
- The work is **48 steps** in six phases, grouped in 13 stage PRs (ALT-01 to ALT-13, Q10). Every merge deploys a working `noindex` site.
- Two parts of today's setup do not survive 66 pages, which I confirmed by building them. The single CSP rule breaks at page 30, and one catch-all route sends every template's CSS and JS to every page. Both have a tested replacement below.
- The launch date depends on the app. Stage 1 is estimated at 154 to 290 engineer-days in the [stages proposal](../redesign/STAGES-PROPOSAL.md).

## Problem Statement

The live site describes an older product. It leads with a notes workspace, has one long page plus a legal page, is dark unless told otherwise, and shows nothing about follow-ups, models or integrations. The owner accepted v7, which leads with "The meeting ends. The follow-ups are ready." and needs feature, comparison, trust and help pages around it.

Three things make this more than a reskin:

1. **The page promises more than the app does.** Zoom, Google Meet and Microsoft Teams already support capture. Stage 1 still requires a release check for capture and recording suggestions in Google Meet. The catalog shows a route badge for each name.
2. **The technical base was sized for 4 pages.** See "Evidence from the scratch build".
3. **URLs become permanent at launch.** Polish slugs, redirects and `hreflang` must be right before `SITE_LIVE`.

## Scope and non-goals

**In scope:** all 33 pages in English and Polish, the 404 page, the v7 components (Hum, sound band, mega-menu, demos), the token pipeline, per-locale slugs, the claims, catalog and competitor registries, release data with betas, `llms.txt`, structured data, budgets, the launch gate, and the documents that describe all of this.

**Not in scope:**

- App features. They are in the app scope; this spec only consumes their status.
- Writing the home copy. It comes from `docs/redesign/copy/home.{en,pl}.md`, written in parallel.
- Drawing Hum. Brand assets come from `docs/brand/hum/`.
- A blog, a newsletter, search, analytics, forms, accounts, pricing.
- `.md` copies of pages and `llms-full.txt` (research B found no evidence that they help).
- Index pages at `/alternatives/` and `/best/` (SHAPE A8). Those two URLs answer 404.
- A third language.

## Current state and target

| Area           | Today on `main`                                                                                                                                                       | Target                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Pages          | Home and `legal` per language (`lib/seo.ts:8`)                                                                                                                        | 33 per language, from one registry                                            |
| Slugs          | Same in both languages (`lib/seo.ts:13`)                                                                                                                              | Per-locale path map                                                           |
| Routes         | `app/[locale]/…`                                                                                                                                                      | `app/en/…` and `app/pl/…`, thin files over shared templates                   |
| Theme          | Dark unless the visitor picks light (`app/[locale]/layout.tsx:50`, `lib/theme.ts:14`)                                                                                 | System by default, with a system, light and dark control                      |
| CSP            | One `/*` rule with every page's hashes (`scripts/lib/headers.mjs:36`)                                                                                                 | One rule per page with that page's hashes                                     |
| Release data   | Newest published release, betas included, no label (`lib/release.ts:104-116`); an unusable `.dmg.sha256` hides the SHA line                                           | A changelog (step 0.10); no "Beta" label                                      |
| Claims         | 13 claims, 4 statuses (`content/claims.ts:9`); `launchBlockers()` is tested but stops nothing (`content/claims.ts:112`)                                               | One claim per named product, a fifth status, and a gate that stops the deploy |
| Product names  | Forbidden in copy and demos (`tests/unit/demos-content.test.ts:73`)                                                                                                   | Allowed when they come from the catalog                                       |
| Lighthouse     | Performance 0.99, others 1.0, LCP 1200 ms, on 4 URLs (`lighthouserc.mobile.cjs`)                                                                                      | See "Performance budgets"                                                     |
| Update feed    | Served on `main`: `/appcast.xml` is the newest published release's uploaded `appcast.xml`, copied byte for byte (`scripts/lib/appcast.mjs`, merged 2026-12-13, PR #8) | Done in step 0.2                                                              |
| Mobile TBT fix | Merged on 2026-12-13 (PR #9, step 0.3).                                                                                                                               | Done in step 0.3                                                              |

### Prior spec drift

Differences between the old spec and reality that this spec settles:

- The old spec is "local models only in v1", with the fact `uploads = 0` (`content/facts.ts:40`). The fact stays: on beta.2 it is true by default, because no provider is chosen until the user chooses one (`ProviderNotesTests.swift:27`, `ProviderSourceSettingsTests.swift:37`). It goes in step 2.7, where the page advertises card actions or providers as something that sends text, with the owner's consent (L0 decision of 2026-12-19).
- `gatekeeper` says the app is not notarized. It is signed and notarized since beta.1 (app scope P10). The section that shows it goes in step 2.7 and the claim in step 2.7b. Until then the owner can hide the sentence by setting `NOTARIZED=1`.
- `release.snapshot.json` still names the repository `mjozefiak/Pounce`. The releases are in `mjozefiak/lintel`. Step 0.10 fixes it.
- BC §2 says "non-prerelease". Owner decision 4 changes that; step 0.2 carried the new text.
- `paths.specs` in `.ai/agentic.config.json` is `.ai/specs`, while this repository keeps specs in `docs/specs/`. This spec stays in `docs/specs/`; the config is corrected in step 0.1.

### Evidence from the scratch build

I tested the riskiest assumptions on 2026-12-12 in a throwaway copy of the repository (Next 16.4.5, all 33 page ids in both languages). Nothing from it is in the repository.

| Question                                                          | Result                                                                                                                                                                 |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Does today's single CSP rule hold?                                | **No.** `postbuild` fails: "line 3 is 4055 characters (limit 2000)". The 68 HTML files have 71 different script hashes, and the line passes the limit at the 30th file |
| Does one CSP per page fit?                                        | **Yes.** The longest is 410 characters with 4 hashes. 71 header rules in total, against a limit of 100                                                                 |
| Can one catch-all route serve all templates?                      | **It builds, but every page links every template's CSS and JS.** Loading templates with `import()` did not change that                                                 |
| Do separate per-locale folders (`app/pl/porownania/[leaf]`) work? | **Yes.** Each page links only its own CSS and JS, with the right `<html lang>`, canonical and `hreflang`, and a Polish slug never appears under `/en/`                 |
| Does Cloudflare apply a removed and re-set header as documented?  | **Not tested.** The documentation describes it. Step 0.5 must prove it on a real deployment before it merges                                                           |
| Can build scripts read the TypeScript registries directly?        | **Yes.** Node 24 imports `content/claims.ts` as it is, if the file uses only erasable types and relative imports                                                       |

## Proposed Solution

1. **One page registry** (`content/pages.ts`) holds every page: id, both paths, template, labels, whether it is published. Routes, navigation, `hreflang`, canonical, sitemap, `llms.txt`, Lighthouse URLs and budgets all read it.
2. **Thin routes over shared templates.** Each URL pattern has a small file per language that calls a template factory.
3. **One catalog** (`content/catalog.ts`, ported from `catalog.mjs`) holds the 43 names. Each has exactly one claim.
4. **The launch gate runs in the deploy**, so an unshipped claim stops a live build.
5. **Interactive parts load late.** Every page is complete without JavaScript. Hum, the band and the demos start after load and idle, as in v7.

**Alternatives rejected:**

| Alternative                                            | Why not                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| One catch-all route                                    | Measured: CSS and JS of every template on every page                           |
| `'unsafe-inline'` or a CSP without script hashes       | Loosens a protected surface (BC §4)                                            |
| `app/[locale]/vs/[slug]` next to `[locale]/porownania` | A static export then has to generate a placeholder page for the other language |
| Shipping all 66 pages in one change                    | Cannot be reviewed, and hides regressions                                      |
| Keeping unshipped names off the previews               | B1 keeps all names, each with a route badge (decision 6, updated by Q1 and Q2) |

## 📝 Delta

Requirement ids (R1 to R25) are used in the steps and in the test plan. No capability files exist yet, so step 5.6 creates them in `docs/specs/capabilities/`.

### Capability: site-routing

#### ADDED Requirement R1: One registry defines every page

The site SHALL build exactly the pages that the registry marks as published.

- WHEN the site is built THEN the set of HTML paths in `out/` equals the published registry paths in both languages, plus `/` and the 404 page. The component test pages are never in `out/`.

#### ADDED Requirement R2: Polish pages have Polish paths

Each page SHALL use the path in the sitemap table for its language.

- WHEN `/pl/porownania/dyktowanie-macos/` is opened THEN it answers 200 with `lang="pl"`, and its English alternate is `/en/vs/apple-dictation/`.
- WHEN `/pl/vs/` or `/en/porownania/` is opened THEN it answers 404.

#### MODIFIED Requirement R3: Language alternates are reciprocal

Canonical, `hreflang`, sitemap entries and the language link SHALL come from the page id, not from the path.

- WHEN page A lists B as its alternate THEN B lists A, and `x-default` is the English page.

Frozen by: `tests/unit/seo.test.ts`, `tests/unit/crawl.test.ts`, `tests/e2e/seo.spec.ts`

#### MODIFIED Requirement R4: Published URLs keep working

A published URL that moves SHALL redirect permanently to its new address.

- WHEN `/pl/legal/` is opened THEN it answers 301 to `/pl/informacje-prawne/`.
- WHEN `/` is opened THEN it still answers 302 to `/en/`.

Frozen by: `tests/unit/headers.test.ts`, `tests/unit/postbuild.test.ts`

#### ADDED Requirement R25: The app's sign-in document is never lost

The site SHALL serve the OAuth Client ID Metadata Document that the app names as its client id, at one fixed address.

- WHEN `/client-metadata.json` is requested THEN it answers 200 as `application/json`, and its `client_id` is its own address on `https://lintelapp.com`.
- WHEN a build does not contain it, or its `client_id` differs from its address, THEN the build fails.

### Capability: security-headers

#### MODIFIED Requirement R5: The CSP covers each page's own scripts

Each page SHALL be served with one CSP that contains only that page's script hashes, and never `'unsafe-inline'`.

- WHEN any published page or an unknown URL is requested from the deployed site THEN the response has exactly one `content-security-policy` header and the browser reports no violation.
- WHEN the generated file would exceed 100 rules or 2,000 characters in a line THEN the build fails.
- WHEN the export lacks `404.html`, the root `index.html` or a registry page, or has a page below `/_next/static/`, `/icons/` or `/og/`, THEN the build fails.
- **Exception, accepted by the orchestrator (technical decision, 2026-12-18; the owner can reverse it):** a page URL with a percent-encoded character and a trailing slash (`/%65n/`, `/pl%2Flegal/`) answers 200 under the 404 page's policy, which is stricter, so the browser blocks that page's scripts and reports violations. The page is shown but not interactive (theme control, hydration). Cloudflare matches `_headers` against the path as sent, and the fallback is not shipped for this. Measured by `tests/e2e/seo.spec.ts`; see "Known limit" in [ADR 0003](../decisions/0003-csp-per-page.md).

Frozen by: `tests/unit/headers.test.ts`, `tests/unit/postbuild.test.ts`, `tests/e2e/seo.spec.ts`

### Capability: claims-and-launch-gate

#### ADDED Requirement R6: Every named product has one claim

- WHEN a name is in the catalog THEN exactly one claim refers to it, and no claim refers to a name that is not there.
- WHEN copy or a demo contains a name from the test's list of known products that is neither in the catalog nor in the competitor registry THEN the unit tests fail. The list starts with the names that `tests/unit/demos-content.test.ts` bans today, every catalog name and the ten competitors; a step that writes about another product adds it.

#### ADDED Requirement R7: `shipped-at-launch` shows on previews and blocks launch

- WHEN a claim has this status and `SITE_LIVE` is unset THEN its text renders anywhere on the page.
- WHEN a claim has this status THEN its text is absent from JSON-LD and from `llms.txt`.
- WHEN a claim has this status and a production deploy has `SITE_LIVE=1` THEN the deploy stops before the upload and lists the claim.

#### ADDED Requirement R26: B1 availability badges

- WHEN a catalog name is presented as an option THEN it carries its Native, Via Zapier, Via webhook, Via endpoint or Coming badge in the current locale. A badge gives no date.
- WHEN a claim is `coming` THEN it is absent from JSON-LD and `llms.txt`, and the claim status alone does not block launch.
- WHEN a named stage 1 route or its required evidence is missing THEN the live deploy lists the gap and stops.

#### ADDED Requirement R8: Time passing never stops a deploy

- WHEN a competitor fact or a platform number is past its review date THEN a scheduled check fails and the pull request check reports it, and the deploy still runs.

The reason is the update feed: `/appcast.xml` is part of every deploy, so a deploy blocked by an old date would also hold back app updates.

#### ADDED Requirement R9: Comparisons use sourced facts only

- WHEN a comparison page shows something about a competitor THEN it comes from the comparison data (`content/compare-matrix.ts`) with an `https` source and a check date, both visible on the page. A page that says nothing about a thing is not evidence that the app lacks it.

### Capability: release-data

#### MODIFIED Requirement R10: Betas are offered, without a label

The download SHALL be the newest published release, pre-releases included, and the update feed SHALL come from the same release. That release is validated unconditionally (owner decision of 2026-12-19, BC §2): it must have its `.dmg`, `.dmg.sha256` and `appcast.xml`, all `uploaded`, and the build never falls back to an older release.

- WHEN that release is a pre-release THEN every download button and the release line show it like any release, without a "Beta" label (owner answer to Q2, 2026-12-19).
- WHEN that release lacks its `.dmg`, `.dmg.sha256` or `appcast.xml`, or one of them is not `uploaded` THEN a strict build fails and names the release, the file and its state, and an older release is never used. This holds for a release with none of the three files too. A build that is not strict uses the committed snapshot for the download (no SHA-256 line) and its feed step fails the build.
- WHEN the `.dmg.sha256` file is there but gives no usable SHA-256 for the DMG, or does not match the digest GitHub reports THEN a strict build fails and any other build hides the SHA-256 line and warns.

Frozen by: `tests/unit/release.test.ts`

#### ADDED Requirement R11: The changelog is built from the release

- WHEN the newest release has a `CHANGELOG.md` THEN `/changelog/` lists its versions, newest first, without rendering raw HTML.
- WHEN it cannot be read THEN the page shows the empty state, and the deploy still succeeds.

#### ADDED Requirement R12: The update feed is never lost

- WHEN any step of this plan deploys THEN `/appcast.xml` still answers with the bytes of the release asset.

### Capability: visual-shell

#### MODIFIED Requirement R13: Theme follows the system

- WHEN the visitor has made no choice THEN the page follows `prefers-color-scheme`, also without JavaScript.
- WHEN the visitor picks light or dark THEN it is kept on the next page without a flash.

Frozen by: `tests/unit/theme.test.ts`, `tests/e2e/layout.spec.ts`

#### ADDED Requirement R14: Tokens come from one file

- WHEN `tokens.dtcg.json` changes and the generated CSS does not THEN the tests fail.
- WHEN any token pair used for text has a contrast below WCAG AA THEN the tests fail.

#### ADDED Requirement R15: Motion can be stopped

- WHEN the visitor prefers reduced motion THEN every demo shows its final state, Hum and the band are still, and nothing is scheduled.
- WHEN the visitor presses Pause THEN all motion stops and the choice is kept on the next page.

#### ADDED Requirement R16: Pages work without JavaScript

- WHEN JavaScript is off THEN nothing loops, and all text, the final state of every demo, every link and the download work, and every page can be reached from the footer.

#### ADDED Requirement R17: Nothing shifts

- WHEN any page loads, plays or hydrates THEN its cumulative layout shift is 0.

#### ADDED Requirement R18: One Hum per page

- WHEN Hum moves between its seats (hero, band, page content, corner) THEN it is the same element, moved by transforms only, hidden from assistive technology, and never covering a focused control.

### Capability: discovery

#### MODIFIED Requirement R19: Previews are never indexed

- WHEN `SITE_LIVE` is unset THEN every response has `X-Robots-Tag: noindex`, every page has the robots meta tag, `robots.txt` disallows everything, and there is no sitemap and no `llms.txt`.

Frozen by: `tests/unit/site.test.ts`, `tests/unit/crawl.test.ts`, `tests/e2e/seo.spec.ts`

#### MODIFIED Requirement R20: Structured data matches the page

- WHEN a page is built THEN its JSON-LD has the types listed for its template, contains only shipped claims, and never contains a rating or a review.

Frozen by: `tests/unit/jsonld.test.ts`

#### ADDED Requirement R21: `llms.txt` lists the site

- WHEN the build is live THEN `/llms.txt` has one H1, a summary, and links to every published English and Polish page, and contains only shipped claims.

### Capability: quality-gates

#### MODIFIED Requirement R22: Lighthouse runs on every template

- WHEN CI runs THEN one URL of each published template passes the thresholds in "Performance budgets".

Frozen by: `tests/unit/size.test.ts`, `lighthouserc.mobile.cjs`

#### ADDED Requirement R23: Both languages are complete

- WHEN a page is published THEN both languages have every key, neither has placeholder text, and the page fits at 320 px without horizontal scrolling.

#### ADDED Requirement R24: Trademarks are acknowledged

- WHEN the legal page is opened THEN it carries the trademark note and the llama.cpp attribution in both languages, and every page with logos links to it.
- WHEN any page with the new footer is opened THEN the footer carries both short notes, `footer.credit.llama` and `footer.credit.marks`.

## Architecture

### Folder layout

```text
app/(root)/                 `/` → `/en/` (step 3.8 drops its stylesheet import)
app/en/layout.tsx           <html lang="en">, head script, metadata base
app/en/…/page.tsx           18 thin route files with English folder names
app/pl/layout.tsx           <html lang="pl">
app/pl/…/page.tsx           18 thin route files with Polish folder names
app/global-not-found.tsx    one bilingual 404
templates/                  one factory per template (server components)
components/ui/              buttons, chips, icons, grouped rows, tables, FAQ, step rail
components/shell/           header, menus, footer, theme, motion, language link
components/hum/             Hum, its engine, its journey
components/band/            the sound band
components/demos/           hero story, dictation, notes, models, integrations, launcher
components/islands/         LazyIsland (exists), boot order
content/pages.ts            page registry
content/catalog.ts          43 product names
content/claims.ts           claims (exists)
content/competitors.ts      competitor ids and names, review dates
content/compare-matrix.ts   who has what, with sources and dates
content/facts.ts            measured numbers (exists)
content/{en,pl}/…           copy, one module per page
styles/                     tokens.css (generated), base.css, one file per template or demo
```

A route file only names its language and template, for example `app/pl/porownania/[leaf]/page.tsx`:

```tsx
import { vsRoute } from '@/templates/vs';

const route = vsRoute('pl');
export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
```

There are 18 route files per language: home, 13 single pages (`meeting-actions`, `meeting-notes`, `dictation`, `launcher`, `models`, `integrations`, `download`, `changelog`, `docs`, `faq`, `privacy`, `legal`, `about`), the `vs` hub, and three leaf routes (`vs/[leaf]`, `alternatives/[leaf]`, `best/[leaf]`). A unit test compares the folders with the registry, so a missing or extra folder fails.

**Rules:**

- A template imports only its own CSS file and the shared base. The per-page size check enforces it.
- Links are plain `<a href>`, so a page never loads another page's code.
- `generateStaticParams` returns published leaves only. A leaf route is added in the same step as its first published leaf, because a static export cannot build a dynamic route with no pages.

### How old and new pages coexist

Each merge to `main` deploys to production, which stays `noindex`. So the site has to be whole after every step:

- The registry lists all 33 pages from step 0.6, with `published: false` until the page exists.
- Navigation, footer, sitemap, `hreflang`, `llms.txt` and cross-links show published pages only. A menu group with no published page is hidden. No link ever leads to a page that does not exist yet.
- Download buttons lead straight to the `.dmg` until step 3.2 publishes the download page.
- The old home and legal pages keep `app/globals.css` and `app/demos.css`, imported by their own templates instead of the layout. New pages import `styles/base.css`. The scratch build showed that separate route folders do not share CSS.
- Step 2.7 replaces the old home, step 2.7b deletes its code, and step 3.8 replaces the old legal page and deletes the old styles.
- The old legal page keeps the old header until step 3.8. That header links to sections of home, so step 2.7 points those links at the new section ids.

### Component mapping from v7

Every file in `prototypes/v7/src` and the modules it loads, with its destination. "Not ported" files stay in `docs/redesign` as history.

| v7 source                                                                                   | Destination                                                           | Step     | What changes                                                                                |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------- |
| `sitemap.mjs`: `PAGES`, `href`                                                              | `content/pages.ts`, `lib/seo.ts` (`pathFor`)                          | 0.6      | Typed; adds `template` and `published`                                                      |
| `sitemap.mjs`: `MENU`, `DIRECT`, `FOOTER`, `UI`                                             | `content/nav.ts`                                                      | 0.6      | Refers to page ids; unpublished pages filtered out                                          |
| `nav.mjs`: header and mega-menu                                                             | `components/shell/Header.tsx`, `components/shell/MegaMenu.tsx`        | 1.3      | Real links; the line that shows target paths is removed                                     |
| `nav.mjs`: mobile menu                                                                      | `components/shell/MobileMenu.tsx`                                     | 1.3      | `<details>`, so it opens without JavaScript                                                 |
| `nav.mjs`: footer                                                                           | `components/shell/Footer.tsx`                                         | 1.4      | Keeps the llama.cpp credit                                                                  |
| `nav.mjs`: table output                                                                     | Not ported                                                            | none     | The registry test replaces it                                                               |
| `catalog.mjs`: data                                                                         | `content/catalog.ts`                                                  | 0.7      | `status` moves to claims                                                                    |
| `catalog.mjs`: render functions                                                             | `components/demos/models/`, `components/demos/integrations/`          | 2.5, 2.6 | JSX instead of strings                                                                      |
| `catalog.mjs`: `checklist()`                                                                | `scripts/launch-gate.mjs`                                             | 0.8      | The gate prints the list from the claims                                                    |
| `shell.html`: head script                                                                   | `lib/boot.ts`                                                         | 1.1      | One inline script for theme, motion and calm band; hashed. The `?lang=pl` switch is dropped |
| `shell.html`: icon and metadata                                                             | `lib/seo.ts`, `app/icon.svg`                                          | 5.2      | Icon: option B, Hum on a dark tile (owner, 2026-12-13)                                      |
| `body.html`: icon symbols                                                                   | `components/ui/icons.tsx`                                             | 1.2      | Only the icons a page uses are in that page                                                 |
| `body.html`: hero                                                                           | `components/demos/hero/`                                              | 2.3      | Final state on the server. First used on `/meeting-actions/`                                |
| `body.html`: band slot                                                                      | `components/band/BandSlot.tsx`                                        | 1.7      | Fixed 168 px box                                                                            |
| `body.html`: how it works                                                                   | `components/ui/StepRail.tsx`                                          | 2.1      | Shared by home and feature pages                                                            |
| `body.html`: dictation                                                                      | `components/demos/dictation/`                                         | 2.1      | Shows ⌥ Space instead of fn (app scope P9)                                                  |
| `body.html`: meeting notes                                                                  | `components/demos/notes/`                                             | 2.2      | Shows the app's real note layout (app scope P5)                                             |
| `body.html`: models                                                                         | `components/demos/models/`                                            | 2.5      | Real radio inputs inside a `fieldset`                                                       |
| `body.html`: integrations                                                                   | `components/demos/integrations/`                                      | 2.6      | Calls are never called integrations                                                         |
| `body.html`: privacy, compare, FAQ, download                                                | `templates/home.tsx` with `components/ui/`                            | 2.7      | FAQ uses `<details>`                                                                        |
| `body.html`: launcher                                                                       | `components/demos/launcher/`                                          | 2.4      | Facts from `content/facts.ts`                                                               |
| `app.js`: theme                                                                             | `components/shell/ThemeControl.tsx`                                   | 1.1      | Replaces `components/ThemeToggle.tsx`                                                       |
| `app.js`: motion                                                                            | `components/shell/MotionControl.tsx`, `lib/motion.ts`                 | 1.1      | One small store that every island listens to                                                |
| `app.js`: `Nav`                                                                             | `components/shell/MegaMenu.tsx`                                       | 1.3      | Language is a real link                                                                     |
| `app.js`: `Seq`, `watch`, `splitChars`                                                      | `lib/sequence.ts`, `lib/visible.ts`, `components/demos/SplitText.tsx` | 1.2      | Text is split on the server, so it stays readable                                           |
| `app.js`: `Mascot`                                                                          | `components/hum/Hum.tsx`, `components/hum/engine.ts`                  | 1.6      | Server-rendered; its engine starts after load and idle                                      |
| `app.js`: `Band`                                                                            | `components/band/Band.tsx`                                            | 1.7      | Stops off screen and in hidden tabs                                                         |
| `app.js`: `Journey`                                                                         | `components/hum/journey.ts`                                           | 1.8      | Same hysteresis; a fourth seat for page content                                             |
| `app.js`: hero story                                                                        | `components/demos/hero/`                                              | 2.3      |                                                                                             |
| `app.js`: how it works                                                                      | `components/ui/StepRail.tsx`                                          | 2.1      |                                                                                             |
| `app.js`: dictation, notes tabs                                                             | `components/demos/dictation/`, `components/demos/notes/`              | 2.1, 2.2 |                                                                                             |
| `app.js`: models, integrations, marquee                                                     | `components/demos/models/`, `components/demos/integrations/`          | 2.5, 2.6 | Marquee pause button fixed (open note from REVIEW-3h)                                       |
| `app.js`: launcher                                                                          | `components/demos/launcher/`                                          | 2.4      |                                                                                             |
| `app.js`: reveal fallback, `boot`                                                           | `components/islands/Boot.tsx`                                         | 1.2      | Start order: load, idle, Hum, band, demos near the viewport                                 |
| `style.css`                                                                                 | `styles/base.css` and one file per template or demo                   | 1.2 on   | Split by owner; colours and sizes only through tokens                                       |
| `bands/band2s.js`, `bands/band2s.css`, `bands/band2.css`                                    | `components/band/engine.ts`, `styles/band.css`                        | 1.7      | Writes SVG attributes only                                                                  |
| `bands/shared.js`, `bands/shared.css`                                                       | `components/band/runner.ts`, `styles/band.css`                        | 1.7      | 30 frames per second                                                                        |
| `bands/band1.*`, `band2.js`, `band3.*`, `band4.*`, `band5.*`                                | Not ported                                                            | none     | Rejected variants                                                                           |
| `bands/preview.*`, `bands/favicon.svg`, `bands/README.md`, `bands/tools/`, `bands/screens/` | Not ported                                                            | none     | Prototype tools                                                                             |
| `mascot-v2/core.js`, `mascot-v2/core.css`                                                   | `components/hum/engine.ts`, `styles/hum.css`                          | 1.6      | Sets custom properties through CSSOM only                                                   |
| `mascot-v2/a-hum/hum.svg`, `hum.js`, `hum.css`                                              | `components/hum/HumSvg.tsx`, `styles/hum.css`                         | 1.6      | Geometry is checked against `docs/brand/hum/assets/poses/`                                  |
| `assets/logos/*.svg`, `assets/logos/color/`, `logos.css`                                    | `public/logos/`, `components/ui/Logo.tsx`, `styles/logos.css`         | 1.5      | Logo colours live only there, never in the tokens                                           |
| `tools/build.mjs`                                                                           | `scripts/logos.mjs` (sprite part only)                                | 1.5      | Next builds the rest                                                                        |

### Hum and the sound band within the CSP

The CSP stays `style-src 'self'` with no inline styles. v7 was built for this, and the port keeps four rules:

1. **Markup has no `style` attribute.** SVG geometry uses presentation attributes (`d`, `r`, `transform`), which the CSP does not restrict.
2. **Moving values are set from script** with `element.style.setProperty('--lx', …)`. That is CSSOM, which `style-src` allows. Hum uses `--lx`, `--ly`, `--amp` and `--bd`; the stylesheet turns them into transforms.
3. **Hops use the Web Animations API**, transforms only. Hum is one element that moves between four seats: `#mascot-slot` in the hero, `#band-seat` in the band, `#page-seat` in the page content, `#corner-seat` in the back-to-top button. The first two exist only on home. A page has at most one `#page-seat`. Hum starts there in the pose of that page, and moves to the corner once the visitor has scrolled past the seat. On pages with none of the first three, Hum starts in the corner.
4. **The band writes SVG attributes only**, in a fixed 168 px box, at 30 frames per second. It stops when it is off screen, the tab is hidden or motion is paused. Without JavaScript or with reduced motion it shows one still frame.

In v7 the band costs about 147 ms of main-thread time per second while it sings. It starts after load and idle, so it does not count towards TBT, but step 1.7 measures it on a throttled phone profile and halves the frame rate if any single task passes 50 ms.

**Where Hum appears** (decision 8, "used widely"):

| Place                                                                | Hum                                                                                 |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Every page                                                           | In the back-to-top button                                                           |
| Home                                                                 | Hero, band, corner, as in v7                                                        |
| Feature pages, models, integrations                                  | The page seat beside "How it works", in the matching state                          |
| Download (done), changelog empty state (idle), docs and about (idle) | The page seat, one pose                                                             |
| 404                                                                  | The page seat, in the error pose                                                    |
| Comparison, privacy and legal pages                                  | Only the button. SHAPE §7 keeps characters out of sober pages; see open question Q6 |

The page seat holds **the same Hum, not a second one**. So at any moment a page shows one Hum, and the corner is empty while Hum is in the content. Without JavaScript, Hum stays in its first seat. This is a default the owner can change (Q16).

### Inline scripts and the per-page CSP

A page has four inline scripts today: three short shared ones, and the page's own React payload. The payload's hash is different on every page, which is what breaks the single rule.

`scripts/postbuild.mjs` will write `/*` first, with the policy for the 404 page and all other headers. Each page then gets one rule:

```text
/pl/porownania/granola/
  ! Content-Security-Policy
  Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-…' …
  Cache-Control: public, max-age=0, must-revalidate
```

- `!` removes the header set by the earlier rule. Cloudflare documents this, including removing and setting it again in one rule, but it has not been tried on this project. **Step 0.5 may only merge after a deployed preview shows exactly one CSP header on a page and on an unknown URL, and that `/` answers 302 to `/en/`.**
- If that fails, the fallback is to move each page's payload script into a same-origin file after the build. Then every page shares the same few hashes and one rule is enough.
- Rule count: 66 pages, `/`, `/*`, three static folders, `/appcast.xml` and `/client-metadata.json` make **73 of 100**. Room for 27 more pages, so 13 per language. The build fails above 100 rules and warns at 90.
- `parseHeaders`, `headersFor` and `headerProblems` (`scripts/lib/headers.mjs`) learn the `!` rule, so the local server and the tests behave like Cloudflare.

### Tokens

`docs/redesign/tokens.dtcg.json` is the source. `scripts/tokens.mjs` writes `styles/tokens.css`, which is committed. No new dependency.

- Output: `:root` holds the dark values. The light values are in `@media (prefers-color-scheme: light)` for a page without a choice, and in `[data-theme='light']` for an explicit one.
- Names follow the token path, for example `color.dark.text.primary` becomes `--text-primary`.
- A unit test runs the script in memory and compares the result with the file. `tests/unit/contrast.test.ts` reads the generated file.
- The four brand colours and the logo do not change. The mark group is used as it is.

### Theme and motion

| Setting | Stored as                                  | `<html>`                                                       | Default                                           |
| ------- | ------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------- |
| Theme   | `lintel-theme`: `light`, `dark` or nothing | `data-theme`, absent for system                                | System                                            |
| Motion  | `lintel-motion`: `paused` or nothing       | `data-motion`: `on`, `paused` or `off`, set by the head script | On, or `off` when the system asks for less motion |

One inline script in the head applies both before the first paint. **Loops run only under `data-motion="on"`.** In v7 the Hum loops are plain CSS and also run without JavaScript, when the Pause button cannot work (WCAG 2.2.2). Here a page without JavaScript is still. Visitors who chose a theme on the old site keep it, because the key and values stay the same. The "Theme" control is in the header on wide screens, in the menu on phones, and in the footer. The "Motion" control is in the footer only (owner, 2026-12-13).

**Nothing else may force a theme.** Today the layout sets `data-theme="dark"`, which counts as an explicit choice, and fixes `theme-color` and `color-scheme` to dark (`app/[locale]/layout.tsx:16`, `:50`). Step 1.1 removes the attribute, sets `color-scheme` to `dark light`, and writes two `theme-color` tags, `#161310` for a dark system and `#F6F3ED` for a light one, as v7 does. When the visitor picks a theme, and on every load with a stored or requested theme, `ThemeControl` sets both tags to that theme's colour, also as in v7.

The `?theme=light` and `?theme=dark` address parameter (`lib/theme.ts:14`) stays. The browser tests and reviews use it; it wins over the stored choice for that page view and is never stored.

The old pages must follow the new default too. Step 1.1 adds the light values in `app/globals.css` and `app/demos.css` to a `prefers-color-scheme` block, so both generations of pages agree.

### Localised paths

- `pathFor(locale, pageId)` is the only function that builds a page URL. `languageAlternates(pageId)`, canonical, the sitemap, breadcrumbs, the language link and `llms.txt` all call it.
- The language link leads to the same page in the other language and carries `hreflang` and `lang`.
- Anchors are localised where the sitemap says so: `#source` and `#kod`.
- `/pl/legal/` is the only published URL that moves. `_redirects` gets `/pl/legal/ /pl/informacje-prawne/ 301`, with and without the final slash.
- Before launch, slugs can still change, with one exception: **the home and privacy addresses in both languages are fixed from the first vendor submission** (Google checks the home page and the privacy policy before launch; app scope, section 9). After `SITE_LIVE` each of the 66 URLs is protected by BC §1.

### Client code boundary

`CODE_REVIEW.md` allows `"use client"` only in demos, islands and the theme and language controls. Step 1.1 extends that list to `components/shell/`, `components/hum/` and `components/band/`. Templates stay server components. Anything interactive below the first screen loads through `LazyIsland`.

## Data Model

There is no database. These are the build-time registries, all plain TypeScript with relative imports so that Node scripts can read them.

### Pages

```ts
// content/pages.ts
export type TemplateId =
  | 'home'
  | 'feature'
  | 'models'
  | 'integrations'
  | 'download'
  | 'changelog'
  | 'vs-hub'
  | 'vs'
  | 'alternatives'
  | 'best'
  | 'docs'
  | 'faq'
  | 'privacy'
  | 'legal'
  | 'about';

export type Page = {
  id: string; // 'vs-granola'
  template: TemplateId;
  path: { en: string; pl: string }; // below the locale: 'vs/granola', 'porownania/granola'
  label: { en: string; pl: string };
  published: boolean;
};
```

`PageId` is the union of the ids. `security` and `source` are links, not pages, and live in `content/nav.ts`.

### Claims

```ts
export type ClaimStatus =
  'shipped' | 'unreleased' | 'shipped-at-launch' | 'planned' | 'assumption' | 'coming';

export type Claim = {
  // existing fields, plus:
  keys: readonly string[]; // replaces `key`; empty until a page uses the claim
  catalogId?: string; // set for every named product
  route?: CatalogRoute; // derived from the catalog
  scope?: string; // where to find the app work, for example 'APP-LAUNCH-SCOPE.md, Gmail'
  subject?: 'site'; // what the claim is about; omitted means the app (see below)
  statedBy?: 'file'; // for a fact directly stated by a tagged file
  verifiedIn?: string; // a verified release or site evidence reference (ADR 0005)
};
```

| Status              | Meaning                                                                  | Where it may appear          | JSON-LD and `llms.txt` | Blocks `SITE_LIVE` |
| ------------------- | ------------------------------------------------------------------------ | ---------------------------- | ---------------------- | ------------------ |
| `shipped`           | In a published release, betas included, and checked there (`verifiedIn`) | Anywhere                     | Yes                    | No                 |
| `unreleased`        | Built, not in a release yet                                              | Anywhere on a preview        | No                     | Yes                |
| `shipped-at-launch` | Promised for launch, perhaps not built yet                               | Anywhere on a preview        | No                     | Yes                |
| `planned`           | Intended, no date                                                        | FAQ and privacy only         | No                     | Yes                |
| `assumption`        | Believed, not confirmed                                                  | FAQ and privacy only         | No                     | Yes                |
| `coming`            | Scheduled for a later stage                                              | Anywhere with a Coming badge | No                     | No                 |

`shipped-at-launch` is the status SHAPE calls `gated`. `launchBlockers()` permits `shipped` and the `coming` status of a matching catalog entry with a Coming route and badge. An ordinary claim with `coming` blocks launch. The launch gate validates `verifiedIn` for every shipped claim. An app claim starts with a published tag in the same repository as the download and uses one or more references.

- `v0.1.0-beta.2 | test: Tests/Suite/FeatureTests.swift` cites a passing test on the tag that covers the whole claim.
- `v0.1.0-beta.2 | manual: result-id` cites a matching dated PASS in the sole results region of [manual-trial.md](../launch/manual-trial.md).
- `v0.1.0-beta.2 | file: LICENSE :: "MIT License"` cites an exact fragment on the tag for a fact directly stated by the file. The claim must have `statedBy: 'file'` and use only file references. Application behavior needs a test or a recorded manual run.
- A claim about the site (`subject: 'site'`) cites `site | test: tests/e2e/smoke.spec.ts :: "sets no cookies [site-no-trackers]"` or `site | content: docs/example.md :: "exact excerpt"`. For a test, the gate reads the Playwright JSON report of the same commit: every test whose full title carries `[claim-id]` must have passed, with no skip, retry or expected failure; an empty or weak test is judged in review. For a content reference, the verifier checks the excerpt immediately after a claim marker. Record the deployed commit and passing CI in the PR as required by ADR 0005.

The preview omits `FAQPage` until at least one answer has verified shipped claims.

A claim can be registered before its copy exists. The test checks every listed key in both languages. The launch gate warns about unused product claims. Catalog claims are linked through their catalog id.

**Retired in step 2.7b**, after the old home is gone: `manifesto` and `correct` (old copy), `gatekeeper` (the app is notarized), `other-models` (replaced by one claim per model). The fact `uploads` stays while it is true by default on beta.2 (tests above); it goes in step 2.7, where the page advertises card actions or providers as something that sends text, with the owner's consent.

### Product claims

The step 0.7 status table reflects the final PR #26 evidence review of the published `v0.1.0-beta.2` tag. The separate system, processor and license facts are `shipped`. The FAQ claims `requirements` and `free-mit` need evidence for their additional promises. `files` still needs the filenames-only test on a published tag, and `encrypted-at-rest` needs a concrete test or recorded result. See Linear LIN-121 and [the manual checks](../launch/manual-checks-before-launch.md). The offline gate has 126 blockers. With publication and the three file facts confirmed it has 123.

| Claim id                                                                 | Starting status     | Why                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hero-notes`, `record`, `record-audio-deleted`                           | `unreleased`        | In the beta (P10), not checked there; check 8 (and 2 for `record`). `record-audio-deleted` also needs the text to say transcript, not notes                                                                                      |
| `record-points-checked`                                                  | `unreleased`        | The Record demo says every point is checked against the recording; check 8 verifies that every point matches the recording (not yet run).                                                                                        |
| `encrypted-at-rest`                                                      | `unreleased`        | Cite a tagged test or recorded manual result that covers the claimed storage paths (LIN-121).                                                                                                                                    |
| `no-bot`, `languages`                                                    | `unreleased`        | In the beta (P10), needs a run (checks 2 and 5)                                                                                                                                                                                  |
| `consent-reminder`                                                       | `unreleased`        | Code and tests on `v0.1.0-beta.2`, but the HUD in them is a stand-in (`rig.hud`): the reminder has not been seen in the app (check 3). The sentence stays on the page; only the launch is blocked                                |
| `speakers`                                                               | `unreleased`        | In the beta, needs a run (check 4). Default labels are Polish in every language until P6 is fixed; tracks over 90 minutes are not split                                                                                          |
| `dictate`                                                                | `unreleased`        | Partial on the tag: tidy-up is off by default. PR #27 reworded the page (no "every dictation"); pasting by hand is still to be tried (check 6)                                                                                   |
| `tidy-up`                                                                | `unreleased`        | Levels and Light have tests on `v0.1.0-beta.2`, but "take out the false starts" is Standard, which needs a model, and the real-model tests are off in CI (check 6). Only Standard and Light are offered; the page names no other |
| `files`                                                                  | `unreleased`        | lintel#505 passed against the tag’s sources. The filenames-only test file is absent from the published tag. Cite a release containing it with tests for FSEvents and folder browsing, or record check 15.                        |
| `clipboard`                                                              | `unreleased`        | Add-on, off on a new install. PR #27 softened "never saved" to what is skipped; a password from a manager and from its extension is still to be tried (check 7)                                                                  |
| `local-first`                                                            | `unreleased`        | True with "by default". PR #27 rewrote the card (a cloud model is the user's choice); a network check without Claude chosen is still missing (check 9)                                                                           |
| `gatekeeper`                                                             | `unreleased`        | The tag is signed and notarized, so the claim is false; retired in step 2.7b                                                                                                                                                     |
| `no-account`                                                             | `unreleased`        | No account code on the tag, no clean first run yet (check 1)                                                                                                                                                                     |
| `free-mit`                                                               | `unreleased`        | The FAQ needs evidence of a free download and no account or subscription in addition to the license.                                                                                                                             |
| `license-mit`                                                            | `shipped`           | The tagged LICENSE directly states MIT.                                                                                                                                                                                          |
| `download-price`                                                         | `unreleased`        | The tagged LICENSE grants permissions to recipients of a copy. Evidence of a zero price for obtaining the installer is still needed.                                                                                             |
| `requirements`                                                           | `unreleased`        | The FAQ explains the rationale for the OS and architecture. The platform facts alone cover only the requirements themselves.                                                                                                     |
| `requirements-system`                                                    | `shipped`           | The tagged `Package.swift` and `Resources/Info.plist` establish macOS 26.                                                                                                                                                        |
| `requirements-processor`                                                 | `shipped`           | The tagged release packaging script builds the app for `arm64`.                                                                                                                                                                  |
| `network-housekeeping`                                                   | `unreleased`        | Download hosts have tests; "if you allow it" rests on Sparkle asking first, and the tests read only the plist keys (app `CHANGELOG.md:79`); check 9                                                                              |
| `actions-prepare`, `actions-evidence`, `actions-approve`, `actions-undo` | `shipped-at-launch` | Nothing is built yet (P1 to P3)                                                                                                                                                                                                  |
| `writer-choice`                                                          | `shipped-at-launch` | Two writers today; complete with app scope F9                                                                                                                                                                                    |
| `suggest-recording`                                                      | `shipped-at-launch` | Stage 1 includes the Google Meet recording suggestion (#264, Q8)                                                                                                                                                                 |
| `site-no-trackers`, `site-motion`                                        | `unreleased`        | Cite exact included tests in `verifiedIn` and record deployment and green CI in the PR. Trackers await check 10 on the deployed site. Motion awaits step 06c.                                                                    |
| `competitor-registry`                                                    | `unreleased`        | Becomes `shipped` in step 4.1                                                                                                                                                                                                    |
| `legal-placeholder`                                                      | `unreleased`        | Until the owner accepts the legal page (Q10)                                                                                                                                                                                     |
| `no-telemetry`                                                           | `assumption`        | Until the owner confirms it (Q9)                                                                                                                                                                                                 |

### Catalog: 43 names, 43 claims

Owner decision 2026-12-23: MLX, OpenCode, DeepSeek, Perplexity, Azure OpenAI and AWS Bedrock left the catalogue, which had 49 names; DeepSeek and any other service stay reachable through the OpenAI-compatible endpoint.

Routes and stages follow [STAGES-PROPOSAL.md, section A and Q1–Q10](../redesign/STAGES-PROPOSAL.md). The stage column is the target for native support. Zapier, webhook and endpoint routes cover names from stage 1. The capture claims for Zoom, Google Meet and Microsoft Teams start as `shipped-at-launch` until each has a recorded check in a published release. The separate Meet recording suggestion remains a stage 1 blocker.

| Name                       | Claim id                            | Stage | Route     | Starting status         | App today or decision                                                                                |
| -------------------------- | ----------------------------------- | ----- | --------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| llama.cpp                  | `writer-llama-cpp`                  | 1     | `native`  | shipped-at-launch       | Writes notes and dictation; no follow-ups                                                            |
| Ollama                     | `writer-ollama`                     | 1     | `native`  | shipped-at-launch       | Dictation only                                                                                       |
| LM Studio                  | `writer-lm-studio`                  | 1     | `native`  | shipped-at-launch       | Dictation only                                                                                       |
| Claude                     | `writer-claude`                     | 1     | `native`  | shipped-at-launch       | Signed-in user-owned CLI works for notes and dictation. API key and follow-ups ship in stage 1 (Q7). |
| ChatGPT                    | `writer-chatgpt`                    | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Google Gemini              | `writer-gemini`                     | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Groq                       | `writer-groq`                       | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| OpenRouter                 | `writer-openrouter`                 | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Mistral                    | `writer-mistral`                    | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| xAI Grok                   | `writer-grok`                       | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| OpenAI-compatible endpoint | `writer-endpoint`                   | 1     | `native`  | shipped-at-launch       | Dictation only, servers on this Mac only                                                             |
| Zoom                       | `capture-zoom`                      | 1     | `native`  | shipped-at-launch       | Capture works; release check left                                                                    |
| Google Meet                | `capture-google-meet`               | 1     | `native`  | shipped-at-launch       | Capture works. The separate recording suggestion must ship in stage 1 (Q8).                          |
| Microsoft Teams            | `capture-microsoft-teams`           | 1     | `native`  | shipped-at-launch       | Capture works; release check left                                                                    |
| Gmail                      | `actions-connector-gmail`           | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Google Calendar            | `actions-connector-google-calendar` | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Outlook                    | `actions-connector-microsoft`       | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Apple Calendar             | `actions-connector-calendar-mac`    | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Apple Mail                 | `actions-connector-mail-draft`      | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Linear                     | `actions-connector-linear`          | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Jira                       | `actions-connector-jira`            | 1     | `native`  | shipped-at-launch       | Jira Cloud in stage 1. Jira Data Center in stage 2 (Q4).                                             |
| Asana                      | `actions-connector-asana`           | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| HubSpot                    | `actions-connector-hubspot`         | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Salesforce                 | `actions-connector-salesforce`      | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Slack                      | `actions-connector-slack`           | 2     | `zapier`  | Derived (pending route) | Managed Zapier in stage 1. Native Slack in stage 2 (Q5).                                             |
| Notion                     | `actions-connector-notion`          | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Zapier                     | `actions-connector-zapier`          | 1     | `native`  | shipped-at-launch       | Managed mode in stage 1. Suggestions in stage 2 (Q6).                                                |
| Make                       | `actions-connector-make`            | 2     | `webhook` | Derived (pending route) | Not built                                                                                            |
| n8n                        | `actions-connector-n8n`             | 2     | `webhook` | Derived (pending route) | Not built                                                                                            |
| Webhooks                   | `actions-connector-webhook`         | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| MCP                        | `actions-connector-mcp`             | 2     | `coming`  | coming                  | Not built                                                                                            |
| ClickUp                    | `actions-connector-clickup`         | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Google Drive and Docs      | `actions-connector-google-drive`    | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Trello                     | `actions-connector-trello`          | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Monday                     | `actions-connector-monday`          | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Todoist                    | `actions-connector-todoist`         | 2     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Apple Reminders            | `actions-connector-apple-reminders` | 1     | `native`  | shipped-at-launch       | Not built                                                                                            |
| Things                     | `actions-connector-things`          | 2     | `coming`  | coming                  | Not built                                                                                            |
| Obsidian                   | `actions-connector-obsidian`        | 2     | `coming`  | coming                  | Not built                                                                                            |
| Discord                    | `actions-connector-discord`         | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Teams chat                 | `actions-connector-teams-chat`      | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| Pipedrive                  | `actions-connector-pipedrive`       | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |
| GitHub                     | `actions-connector-github`          | 3     | `zapier`  | Derived (pending route) | Not built                                                                                            |

Gmail and Google Calendar share one route setting. If Google verification misses launch, change it from `native` to `zapier`. Google has received no submission yet. The agent prepares the instructions, and the owner submits once the home and reviewed privacy page are live.

The ids are the ones the copy deck uses (`docs/redesign/copy/home.en.md`), with two exceptions, five ids in all. The deck tags Gmail and Google Calendar with the shared `actions-connector-google`, and they ship separately, so each has its own id here. It tags the three call apps only with `record` and `no-bot`, and here they are `capture-zoom`, `capture-google-meet` and `capture-microsoft-teams`. Step 0.7 updates those tags in both decks.

The catalog keeps the prototype's fields (logo, description, group). The texts are the copy deck's, except where the app scope shows that they are wrong. **Step 0.7 settles the model texts, because it is the first to publish them in code**, and updates both decks:

- **Claude.** “Through your own Claude account” uses the existing signed-in `claude` CLI installed by the user. An Anthropic API key is also supported in stage 1, but the card does not name it (2026-12-23): the app has no field for a key yet. Launch has no Anthropic approval dependency (Q7).
- **ChatGPT, Gemini, Groq, OpenRouter, Mistral and Grok** (owner decision 2026-12-23). The app will have a ready entry for each, so all six are `native`: ChatGPT with an OpenAI API key or a ChatGPT Plus or Pro plan, the others with the user’s API key. Until a release has them they carry the “Coming” badge.
- **Group title.** "Your account or API key", „Twoje konto lub klucz API”. This is the default of Q4; the owner can change it.
- **Also to revise:** `faq.models.a` lists Google Gemini under "Through your own account", and `models.where.cloud` says the transcript goes "through your own account".
- **48 GB.** The page names 48 GB for local follow-ups until a Mac with 32 GB passes a release test. Use the `local-follow-up-memory` fact beside the built-in model. Step 2.5 shows it.

**Release evidence (Q9).** A routed claim derives its status from its shipped route and a dated vendor fact for the same name and route. For Zapier, record one managed run and cite the individual Zapier app listings. For endpoints, cite the vendor’s compatible API and record one run per provider. Make and n8n use their webhook documentation and the verified Webhooks release.

### Facts and platform numbers

`audio-sources`, `panel-open`, `file-search` and `memory` stay. `meeting-length` and `retention-days` stay on the old home until step 2.7, leave the registry in step 2.7b if no page uses them, and are checked against the release before a new page uses them. `uploads` stays on the old home while it is true by default, and goes in step 2.7 with the owner's consent.

`zapier-apps` (10,000+), `make-apps` (3,500+) and `n8n-integrations` (2,000+) become facts with their source pages and `measuredOn: 2026-12-12`. They describe those platforms, never Lintel. Step 5.4 measures them again. A routed product has a separate fact for the capability of its selected route, with the vendor source and `measuredOn`.

### Competitors

`content/competitors.ts` has the ten ids, the names in their forms and the review period. What the pages say about them is one table, `content/compare-matrix.ts`:

```ts
type Page = { url: string; checkedOn: string }; // https, the maker's own page; the day it was read
type Cell = {
  mark: 'yes' | 'no' | 'partly';
  note?: { en: string; pl: string };
  sources: [Page, ...Page[]];
};
type Row = {
  id: string; // 'bot'
  label: { en: string; pl: string };
  lintel: { mark: 'yes' | 'no' | 'soon'; claim?: string; note?: { en: string; pl: string } };
  others: Partial<Record<CompetitorId, Cell>>;
};
```

A row that one app has is a row of every app whose own pages confirm the function; where they neither confirm it nor rule it out, there is no cell. A "no" needs a page that says so.

One measure for paid features (ruling of 2026-12-24). Where Lintel's side is `yes` and the other app has a substantial part of the row only on a paid plan, or only after a free allowance that does not renew, the mark is `partly` and the note names the plan. A free allowance that renews (by week or month), or a shorter history, leaves `yes`: the "Free" row names it. Where Lintel's side is `no` or `soon`, the other app stays `yes` and the note names the plan, so that the page shows where it is stronger. A property of a feature that the row does not sell by itself (no bot, Polish, audio deleted afterwards) keeps its own mark when the feature is paid: `partly` would read as a bot that sometimes joins. Where the maker does not say whether a free limit renews (Fireflies, "Limited AI summaries"), the mark stays `yes`, in the other app's favour.

Each page has its own date, so one rereading is dated on its own, and the date under a table is the oldest of its sources. `comparisonFor` throws, so the build fails, on a source that is not `https`, a missing, impossible or future date, or a missing language. A cell is due for review after 90 days. Lintel's side of a row stands on a claim; a claim that no release has shows as "coming soon".

Other products listed on `alternatives` and `best` pages need the same: a source and a date for every statement.

## API Contracts

The site has no server API. These are the contracts it reads and the files it produces.

### Build inputs

| Variable         | Meaning                                                       | Change                                                     |
| ---------------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| `SITE_URL`       | Origin                                                        | None                                                       |
| `SITE_LIVE`      | `1` makes the site indexable. Set only by the owner           | Meaning unchanged; step 0.8 adds a gate                    |
| `GITHUB_REPO`    | Source of releases                                            | Value must be `mjozefiak/lintel`                           |
| `GITHUB_TOKEN`   | Server-side only                                              | None                                                       |
| `RELEASE_STRICT` | `1` fails the build when release data cannot be read          | New, from `origin/feat/appcast-feed`                       |
| `E2E_FIXTURES`   | `1` makes the local test server show the component test pages | New, set only by `playwright.config.ts`. No build reads it |
| `NOTARIZED`      | `1` hides the Gatekeeper note                                 | Unused after step 2.7; removed from BC §3 in step 2.7b     |

### Release data

Step 0.2 merged the branch with two small text corrections (see the step). Its `scripts/lib/releases.mjs` already picks the newest published release with pre-releases included, and the download and the update feed share that rule. Step 0.10 adds:

```ts
export type ReleaseInfo = {
  // existing fields, plus:
  prerelease: boolean; // as GitHub reports it; no "Beta" label is shown
  notesUrl: string; // the release page on GitHub
};
export type ChangelogEntry = { version: string; date: string };
```

- The changelog comes from the `CHANGELOG.md` asset of that release, which every release carries. Only the versions and their dates are read from it; the "Unreleased" section is skipped. The page writes its own summary of each version (owner decision of 2026-12-23, see [Changelog](#changelog)).
- A changelog that cannot be read gives the empty state and a warning. It never fails a build, not even with `RELEASE_STRICT`.
- **The sources disagree on two points.** The branch says pre-releases get no label, following an owner decision of 2026-11-21. The app's updates spec (D17) and v7 show "Beta", and D17 also switches to the newest stable release once one exists. The owner answered Q2 on 2026-12-19: no "Beta" label on the download button and the release line, so the 2026-11-21 decision stands and the Beta chip of v7 is not built (this spec first labelled betas, because v7 was accepted later). The branch's selection rule of 2026-11-21 (the feed may fall back to an older release, the download skips a release without a finished DMG) was replaced by the owner's decision of 2026-12-19: the download and the feed come from the newest published release, which is validated unconditionally, and the build never falls back to an older one (BC §2), so a download is never older than the update feed. Offering the newest stable release instead is not only a display choice: BC §2 protects the rule that the button and the feed come from the same release, so the owner would have to change that rule or let the two differ. See open question Q2: the label is settled; which release to offer once a stable one exists is still open.

### Generated files

`_headers`, `_redirects`, `.well-known/security.txt`, `appcast.xml`, `llms.txt`, `styles/tokens.css`, the logo sprite and the OG images are all generated. None is edited by hand. `public/client-metadata.json` is the exception: a small file kept by hand and checked by the build.

### Structured data per template

| Template                             | JSON-LD                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| Home                                 | `Organization`, `WebSite`, `SoftwareApplication`, `FAQPage`                   |
| Feature, models, integrations        | `BreadcrumbList`, `FAQPage`                                                   |
| Download                             | `BreadcrumbList`, `SoftwareApplication` with version and file size, `FAQPage` |
| `vs`                                 | `BreadcrumbList`, `SoftwareApplication` (Lintel only), `FAQPage`              |
| `alternatives`                       | `BreadcrumbList`, `FAQPage`                                                   |
| `best`                               | `BreadcrumbList`, `ItemList`, `FAQPage`                                       |
| About                                | `BreadcrumbList`, `Organization`                                              |
| FAQ                                  | `BreadcrumbList`, `FAQPage`                                                   |
| Hub, docs, changelog, privacy, legal | `BreadcrumbList`                                                              |

No ratings, reviews or competitor markup. FAQ answers appear on the page. JSON-LD includes only answers whose covering claims are all shipped and verified. A template emits `FAQPage` only when at least one answer qualifies.

### `llms.txt`

Written by `scripts/postbuild.mjs` on live builds only. It has one H1, a two-sentence summary, and link lists for English and Polish with one line per page. It uses the same claim filter as the JSON-LD. The footer links to it on live builds only, because previews do not have the file.

### Client ID Metadata Document

The app's MCP sign-in (app scope F5) can register with a server by naming the address of a small JSON file. The file has to be on a domain Lintel controls.

- **Address:** `https://lintelapp.com/client-metadata.json`. The file name is the one in the app's actions spec, which still speaks of GitHub Pages; the site is on Cloudflare Pages. The address is a default until the step merges (Q18).
- **Content:** `client_id` (the document's own address, letter for letter), `client_name`, `client_uri`, `redirect_uris`, `grant_types`, `response_types`, and `token_endpoint_auth_method: none`. It never holds a secret. The app side supplies the redirect addresses, and the fields are checked against the current MCP authorization spec when the step is built.
- **Same on every build.** `client_id` is always the production address, also on previews.
- **Never moved or removed** once an app release uses it.

## UI/UX

Prototype: `docs/redesign/prototypes/v7/index.html`. Hum follows `docs/brand/hum/HUM.md`. Shared primitives are in `components/ui/` and `components/shell/`.

### The full list

This table has the same 35 rows, in the same order, as `docs/redesign/prototypes/v7/tools/sitemap-table.md`: 33 pages, plus `security` (an existing file) and `source` (an anchor on the About page). "Step" is the one that publishes the page.

| Page               | Menu group                             | EN label                  | EN path                                | PL label                        | PL path                                              | Template        | Step   |
| ------------------ | -------------------------------------- | ------------------------- | -------------------------------------- | ------------------------------- | ---------------------------------------------------- | --------------- | ------ |
| home               | logo                                   | Home                      | `/en/`                                 | Strona główna                   | `/pl/`                                               | home            | 2.7    |
| meeting-actions    | Product › Features                     | Meeting actions           | `/en/meeting-actions/`                 | Akcje po spotkaniu              | `/pl/akcje-po-spotkaniu/`                            | feature         | 2.3    |
| meeting-notes      | Product › Features                     | Meeting notes             | `/en/meeting-notes/`                   | Notatki ze spotkań              | `/pl/notatki-ze-spotkan/`                            | feature         | 2.2    |
| dictation          | Product › Features                     | Dictation                 | `/en/dictation/`                       | Dyktowanie                      | `/pl/dyktowanie/`                                    | feature         | 2.1    |
| launcher           | Product › Features                     | Launcher                  | `/en/launcher/`                        | Launcher                        | `/pl/launcher/`                                      | feature         | 2.4    |
| models             | Product › Works with                   | Models                    | `/en/models/`                          | Modele                          | `/pl/modele/`                                        | models          | 2.5    |
| integrations       | Product › Works with                   | Integrations              | `/en/integrations/`                    | Integracje                      | `/pl/integracje/`                                    | integrations    | 2.6    |
| download           | Product › Get Lintel                   | Download                  | `/en/download/`                        | Pobierz                         | `/pl/pobierz/`                                       | download        | 3.2    |
| changelog          | Product › Get Lintel                   | Changelog                 | `/en/changelog/`                       | Lista zmian                     | `/pl/lista-zmian/`                                   | changelog       | 3.3    |
| vs                 | Compare (hub)                          | All comparisons           | `/en/vs/`                              | Wszystkie porównania            | `/pl/porownania/`                                    | vs-hub          | 4.1    |
| vs-granola         | Compare › Meeting notes and follow-ups | Lintel vs Granola         | `/en/vs/granola/`                      | Lintel vs Granola               | `/pl/porownania/granola/`                            | vs              | 4.1    |
| vs-otter           | Compare › Meeting notes and follow-ups | Lintel vs Otter           | `/en/vs/otter/`                        | Lintel vs Otter                 | `/pl/porownania/otter/`                              | vs              | 4.2    |
| vs-fireflies       | Compare › Meeting notes and follow-ups | Lintel vs Fireflies       | `/en/vs/fireflies/`                    | Lintel vs Fireflies             | `/pl/porownania/fireflies/`                          | vs              | 4.2    |
| vs-circleback      | Compare › Meeting notes and follow-ups | Lintel vs Circleback      | `/en/vs/circleback/`                   | Lintel vs Circleback            | `/pl/porownania/circleback/`                         | vs              | 4.2    |
| vs-wispr-flow      | Compare › Dictation and launcher       | Lintel vs Wispr Flow      | `/en/vs/wispr-flow/`                   | Lintel vs Wispr Flow            | `/pl/porownania/wispr-flow/`                         | vs              | 4.3    |
| vs-superwhisper    | Compare › Dictation and launcher       | Lintel vs Superwhisper    | `/en/vs/superwhisper/`                 | Lintel vs Superwhisper          | `/pl/porownania/superwhisper/`                       | vs              | 4.3    |
| vs-macwhisper      | Compare › Dictation and launcher       | Lintel vs MacWhisper      | `/en/vs/macwhisper/`                   | Lintel vs MacWhisper            | `/pl/porownania/macwhisper/`                         | vs              | 4.3    |
| vs-aqua-voice      | Compare › Dictation and launcher       | Lintel vs Aqua Voice      | `/en/vs/aqua-voice/`                   | Lintel vs Aqua Voice            | `/pl/porownania/aqua-voice/`                         | vs              | 4.3    |
| vs-apple-dictation | Compare › Dictation and launcher       | Lintel vs Apple Dictation | `/en/vs/apple-dictation/`              | Lintel vs dyktowanie w macOS    | `/pl/porownania/dyktowanie-macos/`                   | vs              | 4.3    |
| vs-raycast         | Compare › Dictation and launcher       | Lintel vs Raycast         | `/en/vs/raycast/`                      | Lintel vs Raycast               | `/pl/porownania/raycast/`                            | vs              | 4.4    |
| alt-granola        | Compare › Alternatives                 | Granola alternatives      | `/en/alternatives/granola/`            | Granola: alternatywy            | `/pl/alternatywy/granola/`                           | alternatives    | 4.5    |
| alt-otter          | Compare › Alternatives                 | Otter alternatives        | `/en/alternatives/otter/`              | Otter: alternatywy              | `/pl/alternatywy/otter/`                             | alternatives    | 4.5    |
| alt-fireflies      | Compare › Alternatives                 | Fireflies alternatives    | `/en/alternatives/fireflies/`          | Fireflies: alternatywy          | `/pl/alternatywy/fireflies/`                         | alternatives    | 4.5    |
| alt-wispr-flow     | Compare › Alternatives                 | Wispr Flow alternatives   | `/en/alternatives/wispr-flow/`         | Wispr Flow: alternatywy         | `/pl/alternatywy/wispr-flow/`                        | alternatives    | 4.5    |
| alt-superwhisper   | Compare › Alternatives                 | Superwhisper alternatives | `/en/alternatives/superwhisper/`       | Superwhisper: alternatywy       | `/pl/alternatywy/superwhisper/`                      | alternatives    | 4.5    |
| best-notes         | Compare › Best for Mac                 | Best meeting notes apps   | `/en/best/meeting-notes-apps-mac/`     | Najlepsze do notatek ze spotkań | `/pl/najlepsze/aplikacje-do-notatek-ze-spotkan-mac/` | best            | 4.6    |
| best-dictation     | Compare › Best for Mac                 | Best dictation apps       | `/en/best/dictation-apps-mac/`         | Najlepsze do dyktowania         | `/pl/najlepsze/aplikacje-do-dyktowania-mac/`         | best            | 4.6    |
| best-follow-up     | Compare › Best for Mac                 | Best follow-up apps       | `/en/best/meeting-follow-up-apps-mac/` | Najlepsze do akcji po spotkaniu | `/pl/najlepsze/aplikacje-do-akcji-po-spotkaniu-mac/` | best            | 4.6    |
| docs               | Resources › Help                       | Docs                      | `/en/docs/`                            | Dokumentacja                    | `/pl/dokumentacja/`                                  | docs            | 3.6    |
| faq                | Resources › Help                       | FAQ                       | `/en/faq/`                             | Pytania i odpowiedzi            | `/pl/pytania/`                                       | faq             | 3.7    |
| privacy            | Resources › Trust + top level          | Privacy                   | `/en/privacy/`                         | Prywatność                      | `/pl/prywatnosc/`                                    | privacy         | 3.1    |
| security           | Resources › Trust                      | Security contact          | `/.well-known/security.txt`            | Zgłoś problem z bezpieczeństwem | `/.well-known/security.txt`                          | file            | exists |
| legal              | Resources › Trust                      | Legal                     | `/en/legal/`                           | Informacje prawne               | `/pl/informacje-prawne/`                             | legal           | 3.8    |
| about              | Resources › Company                    | About                     | `/en/about/`                           | O Lintelu                       | `/pl/o-lintelu/`                                     | about           | 3.5    |
| source             | Resources › Company                    | Source code               | `/en/about/#source`                    | Kod źródłowy                    | `/pl/o-lintelu/#kod`                                 | anchor in about | 3.5    |

### Rules for every page

- **Copy.** Both languages, every key, following the rules in `docs/redesign/BRIEF.md`: no "AI", no exclamation marks, "Local first, your call" and never "nothing leaves your Mac", no gendered verbs in Polish. Each page step writes its own copy; only home has a separate source.
- **Claims.** Each sentence about what Lintel does refers to a claim. Each number refers to a fact.
- **SEO.** One `h1`, a title of at most 60 characters and a description of at most 160 (the copy deck notes that its home description is longer; step 2.7 shortens it), separate sharing title and text where the copy has them, canonical, both alternates, OG image, breadcrumbs except on home. Titles and descriptions are unique across the 66 pages.
- **Structure.** Header, `main` with a skip link, footer. The first paragraph answers the page's question in two or three sentences.
- **States.** Final state without JavaScript, with reduced motion, and in forced colours. Focus is always visible. Checked at 320, 390, 768, 1024 and 1440 px, in light and dark.

### Home

Sections follow v7 in order. Copy comes from `docs/redesign/copy/home.{en,pl}.md`.

| #   | Section                                                      | Data                                        | Claims                                                                                                                    |
| --- | ------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Hero: headline, download without Beta, meeting window, cards | `ReleaseInfo`                               | `hero-notes`, `actions-prepare`, `actions-evidence`, `actions-approve`                                                    |
| 2   | Sound band                                                   | None                                        | None (decorative, hidden from assistive technology)                                                                       |
| 3   | How it works, four steps                                     | None                                        | `record`, `hero-notes`, `actions-prepare`, `actions-approve`, `suggest-recording`                                         |
| 4   | Dictation                                                    | None                                        | `dictate`, `tidy-up`                                                                                                      |
| 5   | Meeting notes                                                | None                                        | `hero-notes`, `speakers`, `languages`                                                                                     |
| 6   | Models                                                       | `catalog.ts`                                | `writer-choice` and every `writer-*` name                                                                                 |
| 7   | Integrations                                                 | `catalog.ts`, platform facts                | Every `capture-*` and `actions-connector-*`                                                                               |
| 8   | Privacy                                                      | None                                        | `local-first`, `encrypted-at-rest`, `record-audio-deleted`, `actions-approve`, `no-account`, `no-bot`, `consent-reminder` |
| 9   | Launcher                                                     | Facts `panel-open`, `file-search`, `memory` | `files`, `clipboard`                                                                                                      |
| 10  | Compare: links to published comparisons                      | `pages.ts`                                  | None                                                                                                                      |
| 11  | FAQ, eight questions                                         | None                                        | As in the answers                                                                                                         |
| 12  | Download                                                     | `ReleaseInfo`                               | `no-account`                                                                                                              |

- The headline is the largest element painted first. Hum comes after it in the markup.
- The Compare section stays hidden until the first comparison page is published.
- The example data (names, "Harbor") stays fictional, with `.example` addresses.

### Feature pages: meeting actions, meeting notes, dictation, launcher

| #   | Section             | Content                                                  |
| --- | ------------------- | -------------------------------------------------------- |
| 1   | Title and answer    | What it does in two sentences, then the download         |
| 2   | Demo                | The same demo as on home, final state on the server      |
| 3   | How it works        | Three to five steps, with Hum                            |
| 4   | Details             | See below                                                |
| 5   | What leaves the Mac | One short block for this feature, with a link to Privacy |
| 6   | Compare             | Links to the published comparisons for this feature      |
| 7   | FAQ                 | Four to six questions                                    |
| 8   | Download            | Button and release line                                  |

- **Meeting actions.** What a card shows: the quote, who said it, the fields, the account. Types of cards. How long Undo lasts: 10 seconds for mail and Slack, 6 seconds for tickets and for events with guests; an event only for you is created at once, and Undo deletes it. "Who will do it?" when the speaker is unclear. All of it is `shipped-at-launch`.
- **Meeting notes.** Recording without a bot, speakers and names, the Notes and Transcript tabs (the app has a third, "My notes", which v7 and the copy deck leave out), Polish and English, what happens to the audio, who writes the notes. The demo shows the app's real layout (topics, decisions, next steps) and not a summary, because notes written on this Mac have none.
- **Dictation.** Hold or press, the text lands at the cursor, the tidy-up levels that the release offers, the Accessibility permission. The shortcut shown is ⌥ Space, the app's default.
- **Launcher.** Apps, files and encrypted clipboard history, with the three measured facts and their date. It says that these are add-ons, turned on in Settings, because they are off on a new install.

### Models

1. Title and answer: you choose who writes the notes.
2. The model picker from home, with all 11 names and one route badge per name.
3. One block per group: what runs where, what you need, what is sent. On this Mac nothing is sent. With an account, API key or your own endpoint, the transcript goes to the chosen provider or host.
4. How to set it up, with a link to Docs.
5. FAQ: which Macs can run the built-in model, whether you can change your mind, what a provider sees.

Claims: `writer-choice` and every `writer-*` name. Without JavaScript the list is complete and the settings picture shows the built-in model.

### Integrations

1. Title and answer: follow-ups land where you work, after your click.
2. "Records your calls, no bot": Zoom, Google Meet, Microsoft Teams, described as capture, each with a badge.
3. "Your follow-ups": the 12 cards with their route badges. For Zapier the action depends on what the user configured.
4. "Automations": five names with route badges. Make and n8n show Via webhook, and MCP shows Coming. Attribute platform counts to the platforms.
5. "Also": 12 names with route badges.
6. What a connected app receives, and how to disconnect it.
7. FAQ.
8. A link to the trademark note on the legal page.

The moving strip is hidden from assistive technology, because the lists below it hold the same names.

### Privacy

Sober page, no Hum in the content.

1. "Local first, your call" and the direct answer.
2. What stays on this Mac, and for how long.
3. **What can leave, and when**, as a real table:

   | What                                                   | Where it goes                         | When                                                                                    | Claim                       |
   | ------------------------------------------------------ | ------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------- |
   | The transcript                                         | The provider you chose                | After you choose one in Settings                                                        | `writer-choice`             |
   | The fields on a card                                   | The app you connected                 | After you click                                                                         | `actions-approve`           |
   | Fields for the configured action                       | Zapier and the connected service      | When you approve the managed card. Zapier applies its default account and locked fields | `actions-connector-zapier`  |
   | The transcript                                         | The OpenAI-compatible host you set    | When you choose your endpoint as the writer                                             | `writer-endpoint`           |
   | Card fields, meeting title and date, quote and speaker | Your automation                       | After you click                                                                         | `actions-connector-webhook` |
   | Dictated text, never the sound                         | The provider you chose for tidying up | After you choose one in Settings                                                        | `writer-choice`             |
   | A model download                                       | The download server                   | When you install a model                                                                | `network-housekeeping`      |
   | An update check                                        | `lintelapp.com`                       | Only after you allow it; the app asks once                                              | `network-housekeeping`      |
   | The download of an update                              | GitHub (`github.com`)                 | When you install an update                                                              | `network-housekeeping`      |

4. No Lintel account and no bot. Telemetry stays in the FAQ until the owner confirms `no-telemetry`. Zapier suggestions in stage 2 require a privacy update because they send app and action names to Zapier before approval.
5. Telling the other people in the call.
6. Security contact.
7. FAQ.

It never says that Lintel "asks first" before using a provider. In the app, choosing the provider is the consent.

### Download

1. Title, with no Beta label when the release is a beta (owner answer to Q2, 2026-12-19).
2. Version, date, size, the button, and the SHA-256 if there is one.
3. Requirements: macOS 26, Apple silicon, free space for models (a new fact, measured in step 3.2).
4. Install in three steps.
5. What Lintel asks for: microphone, typing into other apps, hearing a call.
6. How to check the file: `shasum -a 256 ~/Downloads/Lintel.dmg`.
7. Hum, done. FAQ.

**States:** release found; release whose checksum file gives no usable SHA-256 (line hidden outside a strict build); only the snapshot (the button leads to the GitHub releases page, with no version shown).

### Changelog

Versions newest first, each with its date, three to six sentences about what the user notices and a "Full notes" link to the GitHub release (owner decision of 2026-12-23: the app's notes are not shown). The sentences are written per language in `content/{en,pl}/changelog.ts` under the version number, say only what works in that version, carry the claim `changelog-summaries` and never name the app's old name. A release without a summary shows its number, date and link; it never fails a build or a deploy, and the `Review dates` check reports it. **Empty state:** Hum and "Release notes appear here after the next release."

### Comparison hub

How facts are collected and how often they are checked, then three lists: one-to-one, alternatives, best. FAQ.

### One-to-one comparison

The page speaks for Lintel first, with every statement still true, sourced and dated (owner decision of 2026-12-23).

1. "Lintel vs X" and one line about Lintel alone. It never sends the reader to the other app; who should pick which is in point 4.
2. **The biggest differences.** Four cards, each with Lintel's answer and X's side by side. Three where no honest fourth difference can be confirmed. Under them, one line says what Lintel lacks and links to every table group that shows it, also where Lintel has it only soon.
3. **The full table**, in groups: data, price, in meetings, outside meetings, devices and teams. It holds every row the cards do not. Each cell of X has numbered sources.
4. When to choose Lintel. When to choose X: every point stands on rows of the page (a test).
5. The build fails on a page with no row where X has what Lintel lacks.
6. FAQ (with the oldest macOS Lintel runs on), sources with dates, the next five comparisons, download.

A thing that could not be confirmed has no cell. The line under the cards and "When to choose X" name the same lacks on every page they concern: Windows, Linux, a phone, Intel Macs and team features (a test).

### Alternatives

"X alternatives for Mac", the direct answer, what to look for, a table of four to six options with Lintel included, one section per option with "Best for" and "When to choose it", FAQ, sources. It links to the matching `vs` page and `best` page.

### Best apps

"Best … for Mac", "Updated {date}", and the disclosure "We make Lintel" above the list. Then the direct answer, the table, what IT should check, one section per app, how we chose, FAQ, sources. The order is marked as our opinion.

### Docs

One page of short task sections with a table of contents: install and first start, permissions, record a meeting, dictate, set up a model, connect an app (from the release that can do it; until then the page has no such section), shortcuts, where data is and how long it stays, updates, troubleshooting. Each section has a stable anchor in both languages. Settings are named exactly as in the app.

### FAQ

All questions from the other pages that a visitor may ask before downloading, in five groups: price and licence, Macs, meetings, privacy, models and apps. A shared answer is written once, in `content/{en,pl}/answers.ts`. That file exists from step 2.1, every page step adds its own answers to it, and each answer says whether the FAQ page shows it.

### About

Who makes Lintel, the MIT licence, how to get in touch, that there is no account and no Lintel server, and the source code section (`#source`, `#kod`) with a link to the repository. Hum, small.

### Legal

Publisher, contact, hosting, the site's own privacy statement (no cookies, no analytics, no third-party requests), then:

- **Trademark note** (both languages): the names and logos belong to their owners, they show what Lintel works with, and none of those companies endorses Lintel.
- **llama.cpp credit**, as its licence requires: "llama.cpp logo: github.com/ggml-org/llama-brand (CC BY-NC 4.0, with BRAND-USAGE.md permission)".
- The MIT licence of the app.

No field stays in brackets, because the page is public before the launch (2026-12-23). `legal-placeholder` blocks the launch until the owner accepts the whole text.

### 404

One bilingual page, because Cloudflare serves a single `404.html` for every unknown address. Hum in the error pose, one sentence per language, and links to home, download and comparisons in both languages, published pages only. It follows the system theme. This replaces `data-theme="dark"` in `app/global-not-found.tsx:18`.

## Edge Cases & Failure Scenarios

| Case                                               | Behaviour                                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| GitHub cannot be read during a production build    | The build fails (`RELEASE_STRICT`), and the last deploy stays online with its update feed |
| The newest release lacks a required file           | A strict build fails and names it; an older release is never used (BC §2)                 |
| A build without the update feed while one is live  | The deploy stops (guard from step 0.2)                                                    |
| A claim that is not shipped is merged after launch | The pull request check fails, because CI runs the launch gate when `SITE_LIVE` is on      |
| A competitor changes price                         | The weekly check asks for a review after 90 days; the page shows its check date meanwhile |
| A page is added beyond the header limit            | The build fails above 100 rules, after a warning from 90                                  |
| Browser storage is blocked                         | System theme, motion on, no error                                                         |
| The script that moves Hum fails                    | Hum stays still in its first seat; nothing else depends on it                             |
| A tab is hidden or the section is off screen       | Band, marquee and demos stop                                                              |
| An unknown Polish address                          | The bilingual 404 with status 404                                                         |
| An old link to `/pl/legal/`                        | 301 to the new address                                                                    |

## Performance budgets

### Lighthouse CI thresholds

Decision 9 sets a target of 100 and accepts 95. CI uses these values, for mobile and desktop, on the median run:

| Assertion                          | Today            | New                                            | Why                                                                                                                                                                                                                   |
| ---------------------------------- | ---------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Performance                        | Error below 0.99 | **Error below 0.95, warning below 0.99**       | The owner's floor. The score varies on shared runners, so 0.99 as an error fails without a real cause                                                                                                                 |
| Accessibility, Best Practices, SEO | Error below 1.0  | **Error below 1.0**                            | Stricter than the owner's floor on purpose. These do not vary between runs and pass today, so a drop is a real defect. They may go to 0.95 without a new decision if a Lighthouse update adds an audit we cannot meet |
| Cumulative layout shift            | Error above 0    | **Error above 0**                              | Decision 9                                                                                                                                                                                                            |
| Total blocking time                | Error above 150  | **Error above 150 ms**                         | Unchanged. Step 0.3 removes the header that pushed it over                                                                                                                                                            |
| Largest contentful paint           | Error above 1200 | **Error above 1800 ms, warning above 1500 ms** | v7 measures 1.26 to 1.32 s, above today's limit. The new limit leaves room for the runner and still catches a real regression. See open question Q5                                                                   |

**Pages tested:** both home pages with 5 runs, one English page per template with 3 runs, and `/pl/porownania/granola/` for long Polish text with 3 runs. The list comes from the registry, published pages only. The new "Agentic Browsing" category is reported and not asserted.

Lighthouse moves to its own CI job with separate mobile and desktop lanes, because the present single job has a 30-minute limit (`.github/workflows/ci.yml`).

### Byte budgets

`scripts/size.mjs` checks every published page instead of four fixed ones. Sizes are gzip.

| Budget             | Limit  | v7 measured                           |
| ------------------ | ------ | ------------------------------------- |
| HTML               | 80 KB  | 41.8 KB of body, 18.9 KB of it logos  |
| CSS loaded first   | 20 KB  | 15.9 KB for the whole home page       |
| JavaScript first   | 150 KB | React and Next use about 133 KB today |
| Largest late chunk | 45 KB  | 22.5 KB for all v7 scripts together   |

**The HTML budget is the one to watch.** Next writes the page's React payload next to its markup, so inline SVG can count twice. Step 1.5 measures this with the full logo set. If home would pass 80 KB, the logos move to a cached same-origin sprite file.

## 📋 Phasing

| Phase                  | Steps               | Result when it ends                                                                            |
| ---------------------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| 0. Foundations         | 0.1 – 0.11 and 0.2b | Two open branches merged, CSP and routes ready for 66 pages, claims enforced, old design still |
| 1. Shell               | 1.1 – 1.8           | Theme, header, footer, Hum and band exist as tested components                                 |
| 2. Product pages, home | 2.1 – 2.7b          | Six product pages, then the v7 home; the old home's code deleted                               |
| 3. Trust and help      | 3.1 – 3.8           | Privacy, download, 404, changelog, about, docs, FAQ, legal; old styles deleted                 |
| 4. Comparisons         | 4.1 – 4.6           | 19 comparison pages                                                                            |
| 5. Launch              | 5.1 – 5.6           | Indexable site                                                                                 |

**What can run in parallel:**

- **0.2, 0.3 and 0.1 are merged. Steps 0.4, 0.7 and 0.9 are current; 0.4 and 0.9 are in this pull request, 0.7 follows.** The numbers are kept, so this is the one place where the order is not numeric. 0.2 needed no document of the redesign.
- After 0.1: 0.7 and 0.9 run beside the main chain of phase 0. 0.2b can be built any time after 0.1. 0.10 needs 0.2 and 0.4; 0.8 and 0.11 need 0.6.
- After 1.2: 1.3, 1.4, 1.5, 1.6 and 1.7 run side by side. 1.8 needs 1.4, 1.6 and 1.7.
- After phase 1: 2.1 goes first, because it creates the feature template. Then 2.2 to 2.6 run side by side, and so do 3.1 to 3.7 and 4.1. 2.7b follows 2.7, and 3.8 waits for 2.7b and 3.4.
- After 4.1: 4.2 to 4.6 run side by side.
- 5.1 to 5.3 run once all pages are published. 5.4 and 5.5 wait for the app.

**Longest chain, 18 steps:** 0.2, 0.1, 0.4, 0.5, 0.6, 1.1, 1.2, 1.6 (or 1.4, 1.7), 1.8, 2.1, 2.3 (or another page that home needs), 2.7, 2.7b, 3.8, 5.3 (or 5.1, 5.2), 5.4, 5.5, 5.6.

"Side by side" means that no step needs the other's result. Steps that publish pages all edit `content/pages.ts` (their own `published` line), and most add to `content/claims.ts` and `answers.ts`. Those conflicts are small but real; the backlog counts them.

### What the owner has to do, and when

| Before step   | Action                                                                                                                                                                                                                     | If it is missing                                                    |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **0.2, done** | The secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` and the variable `RELEASE_REPO=mjozefiak/lintel` were set on 2026-11-21 (`docs/redesign/GATE-G4.md:45`); 0.2 was reviewed and merged as PR #8 on 2026-12-13 | Nothing: the published beta receives updates through `/appcast.xml` |
| 0.4           | Check that the token may also create preview deploys                                                                                                                                                                       | No previews, so 0.5 and 0.10 cannot pass their exit tests           |
| 0.10          | Answer Q2                                                                                                                                                                                                                  | Answered 2026-12-19: no "Beta" label                                |
| 2.7           | Compare the new home with v7                                                                                                                                                                                               | The step does not merge                                             |
| 4.1 to 4.6    | Read the tone of the comparison pages                                                                                                                                                                                      | These steps do not merge                                            |
| 5.4           | Answer Q9, Q10 and Q11                                                                                                                                                                                                     | The launch audit stays open                                         |
| 5.5           | Answer Q1; afterwards set `SITE_LIVE=1`                                                                                                                                                                                    | The site stays `noindex`                                            |

Today's live page still says that the app is not notarized, which is no longer true. Setting `NOTARIZED=1` hides that sentence now, without waiting for this plan.

## 📋 Implementation Plan

Every step is one or more commits that cite its number. The 13 stage PRs follow ALT-01 to ALT-13 (Q10). Privacy goes out in its own PR after ALT-03 so the owner can review the copy before publication and submit Google verification when both pages are live (Q3). A stage that contains a risk-high step gets the independent review. Unless a step says otherwise, it must pass the **full gate**: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`, `pnpm lhci`, plus `pnpm size`. Interface steps carry `needs-qa`; steps marked **risk-high** touch a protected surface and need a review by someone else. No step sets `SITE_LIVE`.

### Phase 0: foundations

#### Step 0.1: Land the redesign documents (second, after 0.2)

- **Build:** rebase `feat/redesign-prep` on `main` after 0.2 and merge it: research, prototypes, tokens, brand assets, copy, this spec and its audit. `AGENTS.md`, `BACKWARD_COMPATIBILITY.md` and `docs/specs/2026-11-06-landing-page.md` are changed on both sides: keep `main`'s text in BC §1, §2 and §4 and drop the §7 rows that 0.2 and 0.3 have delivered, but keep the names `Lintel.dmg` and `Lintel.dmg.sha256`. Set `paths.specs` to `docs/specs`. Update the "Status" paragraph in `AGENTS.md`.
- **Lint is red on this branch today, so this is required:** add `docs/redesign/prototypes` and `docs/redesign/mascot*` to the ESLint and Prettier ignore lists, add `docs/research/2026-12-redesign` to the Prettier list, then run `prettier --write` on every file that `prettier --check .` still lists (12 on 2026-12-13, all in `docs/`). `deploy.yml` runs lint before it builds, so a red lint on `main` would stop every deploy, the update feed included.
- **Files:** `docs/`, `AGENTS.md`, BC, `.ai/agentic.config.json`, `eslint.config.mjs`, `.prettierignore`.
- **Tests:** the gate, with no change to the site.
- **Depends on:** 0.2, 0.3. **Done when:** `pnpm lint` is green, `main` contains this spec and `out/` is unchanged.

#### Step 0.2: Land the update feed branch (risk-high, merged 2026-12-13, PR #8)

- **Why first:** `v0.1.0-beta.1` is published and asks `https://lintelapp.com/appcast.xml` for updates, which answered 404 on 2026-12-12. This step needed nothing from the redesign and did not wait for its large documents branch. Its pull request links to this spec on `feat/redesign-prep`.
- **Build:** reviewed and merged `origin/feat/appcast-feed` into `main` without redesigning it: `/appcast.xml`, the shared release rule, `RELEASE_STRICT`, the deploy guards, the new BC §1 and §2. Two corrections to its text went into the same pull request:
  - BC §2 says the button has no "beta" label or notice. Take those words out, so that the protected text does not settle Q2.
  - BC §3 names the secret `LINTEL_WEB_DEPLOY_HOOK`. The app's release workflow uses `LINTEL_WEB_DISPATCH_TOKEN` (ADR 0002). Correct the name.
- **Files:** as on the branch (15 files, among them `scripts/lib/appcast.mjs`, `scripts/lib/releases.mjs`, `lib/release.ts`, `.github/workflows/deploy.yml`).
- **Tests:** the branch's own, including `tests/unit/appcast.test.ts`. Step 0.3, merged first, removed the mobile blocking-time failure. Do not change the limit.
- **Depends on:** 0.3 (merged). The owner set the two Cloudflare secrets and the variable `RELEASE_REPO=mjozefiak/lintel` first: without the secrets nothing is uploaded, and without the variable the deploy fails.
- **Done when:** `https://lintelapp.com/appcast.xml` is identical to the newest release's asset, compared by SHA-256. **Met on 2026-12-13.**
- **Covers:** R10 (selection), R12.

#### Step 0.2b: Client ID Metadata Document (risk-high)

- **Build:** `public/client-metadata.json` as described in "API Contracts", a cache and content type rule for it in `_headers`, and a build check that the file is in `out/` and that its `client_id` is its own production address. It becomes a protected address in BC §1, next to the update feed.
- **Files:** `public/client-metadata.json`, `scripts/postbuild.mjs`, `scripts/lib/headers.mjs`, `tests/unit/{postbuild,headers}.test.ts`, BC §1.
- **Tests:** a build without the file, with invalid JSON or with another `client_id` fails; the content type; exactly one cache rule.
- **Depends on:** 0.1, 0.2. The app side supplies the redirect addresses. Risk-high because it adds a protected address.
- **Done when:** the live address answers 200 as `application/json` with the committed bytes. It must be live before the app's F5 is released.
- **Covers:** R25.

#### Step 0.3: Land the mobile blocking-time fix (risk-high)

- **Build:** rebase and merge `origin/feat/mobile-tbt-coop`, which drops `Cross-Origin-Opener-Policy` by the owner's decision of 2026-11-23.
- **Files:** `scripts/lib/headers.mjs`, `tests/unit/headers.test.ts`, BC §4, ADR 0001 and 0002, `docs/launch/cloudflare-setup.md`, `docs/specs/2026-11-06-landing-page.md`.
- **Tests:** the branch's own. **Depends on:** no other step. Merged on 2026-12-13, before 0.2, by the owner's decision.
- **Done when:** CI is green on the runner with mobile TBT under 150 ms.

#### Step 0.4: Preview deploys for pull requests

- **Build:** a workflow that builds each pull request from this repository (not from forks) and uploads it with `wrangler pages deploy --branch`. The build gets `GITHUB_REPO` from the variable `RELEASE_REPO`, as production does; without it a preview shows the snapshot and never reads a release. It never receives `SITE_LIVE`.
- **Files:** `.github/workflows/preview.yml`, `tests/unit/workflows.test.ts`, ADR 0002, `docs/launch/cloudflare-setup.md`.
- **Tests:** the workflow test asserts that `SITE_LIVE` is absent, `GITHUB_REPO` is set, forks are skipped, and the branch is never `main`.
- **Depends on:** 0.1, 0.2, and the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` that the deploy already uses. **Done when:** a preview address answers with `X-Robots-Tag: noindex`.
- **Covers:** R19.

#### Step 0.5: One CSP per page (risk-high)

- **Build:** first, tests that pin today's headers for every page, `/` and an unknown URL. Then one rule per page as described above, the `!` rule in the header model, and limits with a warning at 90 rules.
- **Files:** `scripts/postbuild.mjs`, `scripts/lib/headers.mjs`, `scripts/serve.mjs`, `docs/decisions/0003-csp-per-page.md`, BC §4.
- **Tests:** `headers.test.ts`, `postbuild.test.ts` with a 66-page fixture, `seo.spec.ts` (no violation on any page).
- **Depends on:** 0.3, 0.4.
- **Done when:** on the **deployed preview**, a page and an unknown URL each answer with exactly one CSP and the browser reports no violation, and `/` answers 302 to `/en/`. If not, this step ships the fallback. (It passed. The exception for percent-encoded page URLs in R5 was accepted instead of shipping the fallback.)
- **Covers:** R5.

#### Step 0.6: Page registry, Polish slugs, route folders (risk-high)

- **Build:** first, tests that pin today's URLs, canonicals and alternates. Then `content/pages.ts` with all 33 pages (only home and legal published), `content/nav.ts`, `app/en` and `app/pl` in place of `app/[locale]`, `pathFor` by page id, the `/pl/legal/` redirect. Every list that names `/pl/legal/` today changes here too: the byte budgets, the Lighthouse URLs and the browser tests. `scripts/serve.mjs` answers only `/` with a redirect today, so it learns to read `out/_redirects`; otherwise the redirect test gets a 404. The old pages look the same.
- **Files:** `app/**`, `templates/home-v5.tsx`, `templates/legal-v5.tsx`, `content/pages.ts`, `content/nav.ts`, `lib/{seo,crawl,jsonld,i18n}.ts`, `scripts/lib/headers.mjs`, `components/{Nav,Footer}.tsx`, `scripts/{size,serve}.mjs`, `lighthouserc.mobile.cjs`, `tests/unit/{seo,crawl,jsonld,headers}.test.ts`, `tests/e2e/{seo,a11y}.spec.ts`, `docs/launch/cloudflare-setup.md`, `docs/decisions/0004-localised-paths.md`, BC §1.
- **Tests:** registry against folders against `out/`; paths compared with the sitemap table; reciprocal alternates; the redirect; `/pl/vs/` is a 404. The accessibility test visits `/pl/informacje-prawne/` and first checks the page's `h1`, so that it can never pass on the 404 page.
- **Depends on:** 0.5.
- **Done when:** `/pl/informacje-prawne/` works, `/pl/legal/` redirects to it, and no page links another template's CSS.
- **Covers:** R1, R2, R3, R4.

#### Step 0.7: Catalog and claims

- **Build:** `content/catalog.ts` with 49 names, one claim each with the starting statuses above, the statuses `shipped-at-launch` and `coming`, B1 per-name badges, product claims, and facts for the platforms and routes. Correct the date of the three launcher facts: `content/facts.ts` says 2026-11-02, while their source `docs/perf.md` in the app repository says 2026-10-31. `allowedInStructuredData` allows only `shipped`. Keep `uploads`: the old home shows "0 uploads" as a number (`content/en.ts:57`, `content/pl.ts:57`), "by default". That is true on beta.2, because nothing is sent until the user chooses a provider, so the slot stays and the row keeps four numbers. It stops being true on the page that advertises card actions or providers as something that sends text (step 2.7), and goes there with the owner's consent. Until then the stat is covered by the claim `local-first` (key `stats.3`). Settle the model texts and the deck's claim tags (see "Catalog"). Replace the ban on product names with the rule of R6 and move it to `catalog.test.ts`, because step 2.7b deletes `demos-content.test.ts`.
- Copy for crawlers and sharing (JSON-LD, titles, meta tags, Open Graph, Twitter, the manifest, `llms.txt`, moved pages and OG images) needs claim keys for its text. Each text leaf in the English and Polish message catalogs and the demos needs a claim, a fact or a reviewed label with a reason in `content/labels.ts`. The copy of every claim key, fact key and reviewed label is pinned by key in `tests/fixtures/reviewed-copy.json`. After reviewing a change in both languages, run `UPDATE_REVIEWED_COPY=1 pnpm exec vitest run tests/unit/copy-coverage.test.ts` and review the resulting diff. The new claims for dictation audio, raw transcripts, dictation shortcuts, retention, the launcher and install duration are `unreleased`.
- **Files:** `content/{catalog,claims,facts}.ts`, `content/{en,pl}.ts`, `app/globals.css` (the row of numbers), `components/CatalogName.tsx`, `lib/{jsonld,crawl}.ts`, `tests/unit/{content,demos-content,jsonld,catalog}.test.ts`, `docs/redesign/copy/home.{en,pl}.md`, `docs/launch/claims-audit.md`, BC §5.
- **Tests:** names against claims in both directions; every `scope` points to a heading in the app scope; a name from the list of known products that is in neither registry fails; the old home has no horizontal scrolling or shift with four numbers.
- **Depends on:** 0.1. **Done when:** the gate is green and `launchBlockers()` lists unshipped stage 1 and product claims. The catalog supplies a badge for each name and both discovery formats omit every unshipped name.
- **Covers:** R6, R7 (first two cases), R26.

#### Step 0.8: Launch gate in the deploy (risk-high)

- **Build:** `scripts/launch-gate.mjs` lists blocking claims, missing routes or route evidence, missing badge text, missing `verifiedIn`, unpublished pages and bracketed legal placeholders. Valid `coming` entries pass. `deploy.yml` and `ci.yml` run it when the repository variable `SITE_LIVE` is `1`. The local Lighthouse build sets `SITE_LIVE=1` itself (`scripts/lhci.mjs:10`) and does not run the gate. A separate weekly workflow fails for facts past their review date and reports them on pull requests.
- **Files:** `scripts/launch-gate.mjs`, `.github/workflows/{deploy,ci,freshness}.yml`, `docs/launch/claims-audit.md`, BC §3.
- **Tests:** gate unit tests for each reason to fail; the workflow test checks the order (gate, then build, then upload) and that dates cannot stop a deploy.
- **Depends on:** 0.2, 0.6, 0.7. **Done when:** `SITE_LIVE=1 node scripts/launch-gate.mjs`, run locally or in CI, exits with an error and lists the blockers, and the workflow test proves the order gate, build, upload. **The repository variable `SITE_LIVE` is not touched**: switching it on to test the gate could put an unfinished site online.
- **Covers:** R7 (last case), R8, R26.

#### Step 0.9: Token pipeline

- **Build:** `scripts/tokens.mjs` and the generated `styles/tokens.css`. Nothing uses it yet.
- **Files:** `scripts/tokens.mjs`, `styles/tokens.css`, `package.json`, `tests/unit/{tokens,contrast}.test.ts`.
- **Tests:** generated file is current; contrast of every text pair in both themes. The contrast test also keeps reading `app/globals.css` until step 3.8 deletes it. Fix the pattern for `app/globals.css`, which misses the light block because of its quotes, and fail when either theme yields no values of its own.
- **Depends on:** 0.1. **Done when:** the tests pass and the site's CSS is unchanged.
- **Covers:** R14.

#### Step 0.10: Beta label and changelog data

- **Build:** `prerelease` and `notesUrl` in `ReleaseInfo`, the changelog loader and parser, a correct `release.snapshot.json`. The old download section shows a beta like any release, with no Beta label (owner answer to Q2, 2026-12-19).
- **Files:** `lib/release.ts`, `lib/changelog.ts`, `scripts/lib/releases.mjs`, `release.snapshot.json`, the old download section and its strings, `docs/decisions/0005-betas-and-changelog.md`, BC §2.
- **Tests:** beta and stable releases, a missing checksum, unreadable and hostile changelog text, strict mode.
- **Depends on:** 0.2, 0.4. **Needs the owner:** Q2, answered on 2026-12-19: no "Beta" label. **Done when:** the preview shows the newest beta, read from GitHub and not from the snapshot, with no Beta label.
- **Covers:** R10, R11 (data).

#### Step 0.11: Quality gates for many pages

- **Build:** the Lighthouse thresholds and page list above, read from the registry; `pnpm size` over all published pages; Lighthouse as its own CI job.
- **Files:** `lighthouserc.{mobile,desktop}.cjs`, `scripts/{lhci,size}.mjs`, `.github/workflows/ci.yml`, `AGENTS.md`, `CODE_REVIEW.md`, ADR 0001.
- **Tests:** `size.test.ts`; a test that every published template has a Lighthouse URL.
- **Depends on:** 0.3, 0.6. **Done when:** both CI jobs finish in under 20 minutes.
- **Covers:** R22.

### Phase 1: shell

Components built here are used first by step 2.1. Until then, unit and browser tests cover them through a test page in each language, `app/en/fixtures/` and `app/pl/fixtures/`.

`scripts/postbuild.mjs` always moves those pages, with the header rules they need, from `out/` to `.next/fixtures/`. So no build can deploy them. `scripts/serve.mjs` also serves that folder when `E2E_FIXTURES=1`, and `playwright.config.ts` sets the flag for its own server. The component tests therefore run the same way in CI and on a developer's machine, with the normal order `pnpm build`, then `pnpm test:e2e`. A unit test checks that `out/` has no test page. The registry test ignores both folders.

#### Step 1.1: Theme and motion

- **Build:** first, tests that pin today's stored choice. Then the head script, `ThemeControl`, `MotionControl`, the motion store, the two test pages, and system theme on the old pages. Remove what forces dark today: the layout's `data-theme`, and the fixed `theme-color` and `color-scheme` (see "Theme and motion"). Update the client code rule in `CODE_REVIEW.md` and point its "Replica fidelity" section at v7.
- **Files:** `lib/{boot,theme,motion}.ts`, `components/shell/`, `components/{Nav,ThemeToggle}.tsx`, `app/{en,pl}/layout.tsx`, `app/{en,pl}/fixtures/`, `lib/seo.ts`, `app/globals.css`, `app/demos.css`, `app/global-not-found.tsx`, `scripts/{postbuild,serve}.mjs`, `playwright.config.ts`, `tests/unit/{theme,postbuild,contrast}.test.ts`, `tests/e2e/{layout,seo}.spec.ts`, `CODE_REVIEW.md`, `AGENTS.md`.
- **Tests:** system, light and dark with and without JavaScript; no flash; old stored values still work; blocked storage; the `color-scheme` and both `theme-color` tags, before and after a choice and after a reload; `?theme=` is not stored.
- **Depends on:** 0.6, 0.9. **Covers:** R13, R15.

#### Step 1.2: Base styles and building blocks

- **Build:** `styles/base.css`, buttons, chips, icons, grouped rows, tables, FAQ, release line, section headings, the reveal fallback, start order, the sequence helper.
- **Files:** `styles/base.css`, `components/ui/`, `components/islands/Boot.tsx`, `lib/{sequence,visible}.ts`.
- **Tests:** accessibility of each block in both themes, forced colours, 320 px.
- **Depends on:** 1.1. **Covers:** R16, R17.

#### Step 1.3: Header and menus

- **Build:** the header, the three-group menu, the phone menu, the language link.
- **Files:** `components/shell/{Header,MegaMenu,MobileMenu,LanguageLink}.tsx`, `styles/shell.css`.
- **Tests:** keyboard, Escape, focus return, hidden empty groups, both languages at 320 px, the phone menu without JavaScript.
- **Depends on:** 1.2. **Covers:** R16, R23.

#### Step 1.4: Footer

- **Build:** the full footer, the theme and motion controls in it, the llama.cpp credit and the trademark line (`footer.credit.marks`), the back-to-top button with a seat for Hum. The `llms.txt` link of v7 is left out until step 5.1, because the file does not exist before that.
- **Files:** `components/shell/Footer.tsx`, `styles/shell.css`.
- **Tests:** every published page is linked; no link leads to a missing file; both credit lines in both languages; the button never covers the focused element.
- **Depends on:** 1.2. **Covers:** R16, R24.

#### Step 1.5: Logos

- **Build:** a script that makes the sprite from the v7 logo files with unique ids, the `Logo` component, `logos.css`. A page includes only the logos it uses.
- **Files:** `scripts/logos.mjs`, `public/logos/`, `components/ui/Logo.tsx`, `styles/logos.css`.
- **Tests:** every catalog logo exists, no `style` attributes, unique ids, contrast in both themes.
- **Depends on:** 0.7, 1.2. **Done when:** the size of a page with all logos is recorded and the inline or sprite decision is made.

#### Step 1.6: Hum

- **Build:** Hum as server-rendered SVG with all states, its engine, still poses for small sizes.
- **Files:** `components/hum/`, `styles/hum.css`, `tests/e2e/smoke.spec.ts`, BC §4.
- **Tests:** geometry matches `docs/brand/hum/assets/poses/`; no `style` in the HTML; hidden from assistive technology; still with reduced motion; the live DOM has `style` only on Hum, with the four properties of ADR 0008.
- **Depends on:** 1.2. **Covers:** R15, R18.

#### Step 1.7: Sound band

- **Build:** the band in its fixed box with a still first frame, starting after load and idle.
- **Files:** `components/band/`, `styles/band.css`.
- **Tests:** stops off screen, when hidden and when paused; layout shift 0; task time on a 4x throttled CPU.
- **Depends on:** 1.2. **Covers:** R15, R17.

#### Step 1.8: Hum's journey

- **Build:** the move between the four seats: hero, band, page content and corner.
- **Files:** `components/hum/journey.ts`, `components/hum/Seat.tsx`.
- **Tests:** one Hum at any scroll position; pages with only a page seat, or only the corner; fast scrolling; pause in mid-hop.
- **Depends on:** 1.4, 1.6, 1.7. **Covers:** R18.

### Phase 2: product pages, then home

Each step publishes its page in both languages with copy, claims, metadata and JSON-LD, adds its shared answers to `answers.ts`, and adds a browser test for its demo, `tests/e2e/demo-<name>.spec.ts`. Page steps may also edit `lib/jsonld.ts`, and demo steps `components/islands/LazyIsland.tsx`. It also settles the copy deck's wording notes (U1 to U14) for the texts it is the first to use. **Tests for all of them:** accessibility in both themes, layout at five widths, no shift, reduced motion, no JavaScript, key parity. **They cover** R16, R17, R20 and R23.

#### Step 2.1: Feature template and Dictation

- **Build:** `templates/feature.tsx`, the step rail, the dictation demo. Also three things that every later page uses: `answers.ts` for shared answers, separate sharing title and text in `pageMetadata` (the page's own title and description when a page has none), and a cross-browser filter in `playwright.config.ts` that includes `demo-*.spec.ts`.
- **Files:** `templates/feature.tsx`, `components/ui/StepRail.tsx`, `components/demos/dictation/`, `content/{en,pl}/{dictation,answers}.ts`, `lib/seo.ts`, `playwright.config.ts`, `tests/unit/seo.test.ts`, `tests/e2e/demo-dictation.spec.ts`, route files.
- **Tests also:** WebKit and Firefox run the new demo test; the sharing fields and their fallback.
- **Depends on:** 0.7, 0.10, 0.11, 1.3, 1.4, 1.8.

#### Step 2.2: Meeting notes

- **Build:** the notes window with its two tabs, Notes and Transcript, in the app's real note layout.
- **Files:** `components/demos/notes/`, `content/{en,pl}/meeting-notes.ts`, route files. **Depends on:** 2.1.

#### Step 2.3: Meeting actions

- **Build:** the hero story as a reusable demo: transcript, notes, three cards, approve and undo.
- **Files:** `components/demos/hero/`, `content/{en,pl}/meeting-actions.ts`, route files. **Depends on:** 2.1.

#### Step 2.4: Launcher

- **Build:** the launcher demo with its three facts and the add-on note. The shortcuts in the picture are the ones the app has (copy deck U8).
- **Files:** `components/demos/launcher/`, `content/{en,pl}/launcher.ts`, route files. **Depends on:** 2.1.

#### Step 2.5: Models

- **Build:** the model picker and the settings picture, with the texts settled in step 0.7 and the 48 GB line beside the built-in model. Choosing a model changes only the notes row, because notes and dictation are separate settings in the app (copy deck U6).
- **Files:** `templates/models.tsx`, `components/demos/models/`, `content/{en,pl}/models.ts`, route files.
- **Tests also:** the page shows all 11 model names with their route badges. **Depends on:** 1.5, 2.1. **Covers also:** R6.
- **Since the owner decision of 2026-12-23:** six providers are native entries, every model can be tried in the settings picture, its sentence names the company that gets the transcript, and what no release has carries the sign beside that sentence.

#### Step 2.6: Integrations

- **Build:** the lists, the moving strip, the connect demo.
- **Files:** `templates/integrations.tsx`, `components/demos/integrations/`, `content/{en,pl}/integrations.ts`, route files.
- **Tests also:** all 32 names have their route badges, call apps are described as capture, and the strip can be stopped with the keyboard.
- **Depends on:** 1.5, 2.1. **Covers also:** R6, R15.

#### Step 2.7: Home

- **Build:** the v7 home from the parts above, with the copy deck. The hero uses native stage 1 examples: Google Calendar and Jira Cloud by default, Apple Calendar in the Google fallback. Wording notes of the deck that no earlier step settled are settled in the pull request. The route switches to the new template. The old header, which the old legal page still uses, gets the new section ids (`#features` becomes `#how`, `#install` becomes `#download`).
- **Files:** `templates/home.tsx`, `content/{en,pl}/home.ts`, route files, `components/Nav.tsx`, `playwright.config.ts`, `tests/e2e/{layout,seo,smoke}.spec.ts`, removal of `tests/e2e/{demos,field}.spec.ts`.
- **Tests that change here**, because they check the old home and fail as soon as the route switches: `layout.spec.ts` (old demo boxes, Polish `h1`, nine FAQ items, section ids, the theme button) and `seo.spec.ts` (the theme button, and a `BreadcrumbList` that the new home does not have). `demos.spec.ts` and `field.spec.ts` go now; the `demo-*.spec.ts` files already cover the new demos in all browsers.
- **Tests also:** the twelve sections in order; the headline is the largest first paint; Hum visits the hero, band and corner; every link of the old header leads to an existing section.
- **Depends on:** 2.2 to 2.6, and `docs/redesign/copy/home.{en,pl}.md`.
- **Done when:** both home pages pass every budget, and an owner QA confirms the match with v7.

#### Step 2.7b: Remove the old home's code (risk-high)

- **Build:** delete what no route uses any more. Retire the claims only the old home used (`manifesto`, `correct`, `gatekeeper`, `other-models`), the facts no page uses, and the variable `NOTARIZED`. No visible change.
- **Delete:** `templates/home-v5.tsx`, `components/sections/`, the old demo files directly in `components/demos/`, `components/{HeroField,DemoBox}.tsx`, `content/demos.ts`, `app/demos.css`, `lib/{demos,field,notes}/`, `lib/{launcher,ranker}.ts`, and the unit tests that only cover them: `demos-content`, `field`, `notes-reducer`, `ranker` and `timeline`. A module that a new demo imports stays, together with its test, and the pull request names it.
- **Files also:** `content/{claims,facts,messages,en,pl}.ts`, `tests/unit/content.test.ts`, `.github/workflows/deploy.yml`, `docs/launch/{claims-audit,cloudflare-setup}.md`, BC §3, `components/islands/LazyIsland.tsx`. In `cloudflare-setup.md`, also correct the two checks that describe the old site: release data in the Install section, and an LCP of 1.2 s.
- **Tests:** the full gate; a search finds no import of a deleted file; R6 still runs from `catalog.test.ts`.
- **Depends on:** 2.7. Risk-high because it changes BC §3 and the deploy workflow.
- **Done when:** the HTML of every page has the same text as before the step.

### Phase 3: trust and help

Same shared tests as phase 2. All steps depend on 2.1 and can run side by side, except 3.8, which goes last because it deletes the old styles.

#### Step 3.1: Privacy

- **Build:** the page with the "what can leave" table. **Files:** `templates/privacy.tsx`, `content/{en,pl}/privacy.ts`, route files.
- **Tests also:** each table row refers to a claim; "never leaves" and similar phrases are absent in both languages.

#### Step 3.2: Download

- **Build:** the page in its three states, the disk space fact. **Files:** `templates/download.tsx`, `content/{en,pl}/download.ts`, `content/facts.ts`, route files.
- **Tests also:** beta, stable, unusable checksum, snapshot. **Depends also on:** 0.10. **Covers also:** R10.

#### Step 3.3: Changelog

- **Build:** the page and its empty state. **Files:** `templates/changelog.tsx`, `content/{en,pl}/changelog.ts`, route files.
- **Tests also:** a summary of each version in the language of the page (owner decision of 2026-12-23, ADR 0005); nothing of the app's notes; the empty state. **Depends also on:** 0.10. **Covers also:** R11.

#### Step 3.4: 404

- **Build:** the bilingual page in the new design. **Files:** `app/global-not-found.tsx`, `styles/not-found.css`.
- **Tests also:** status 404, its own CSP, system theme, links only to published pages.

#### Step 3.5: About

- **Build:** the page with the source code anchor. **Files:** `templates/about.tsx`, `content/{en,pl}/about.ts`, route files.
- **Tests also:** `#source` and `#kod` exist and the footer links reach them.

#### Step 3.6: Docs

- **Build:** the page and its table of contents. **Files:** `templates/docs.tsx`, `content/{en,pl}/docs.ts`, route files.
- **Tests also:** anchors are unique and the same set in both languages.

#### Step 3.7: FAQ

- **Build:** the page only, from the answers that earlier steps put in `answers.ts`, plus the questions no other page has. Pages published later add theirs. **Files:** `templates/faq.tsx`, `content/{en,pl}/{faq,answers}.ts`, route files.
- **Tests also:** `FAQPage` matches the visible questions backed by verified shipped claims and is omitted when none qualify. **Covers also:** R7.

#### Step 3.8: Legal

- **Build:** the legal page in the new design with the trademark note and the credit. Delete the old legal template, the old header and footer, and `app/globals.css`. The layout of `/` imports that file too; drop the import, because the page only redirects. **Files:** `templates/legal.tsx`, removal of `templates/legal-v5.tsx`, `content/{en,pl}/legal.ts`, route files, `app/(root)/layout.tsx`, `app/globals.css`, `components/{Nav,Footer}.tsx`, `tests/unit/{legal,content,contrast}.test.ts`, `tests/e2e/seo.spec.ts` (it looks for the old header's `/#faq` link). **Changed when the step was built (2026-12-24):** none of the removals happen here; they move to step 5.5, because production without the design flag and its 404 page still use the old template, header, footer and styles.
- **Tests also:** both notes in both languages. **Depends also on:** 2.7b, 3.4. **Covers also:** R24.

### Phase 4: comparisons

Same shared tests. Each step collects its facts from source pages and records the date. An owner reads the tone before merge.

#### Step 4.1: Comparison hub, template and Granola

- **Build:** `content/competitors.ts`, `content/compare-matrix.ts`, the cards and the table, sources, the `vs` template, the hub and one page. The hub comes first because breadcrumbs and the menu link to it. **Files:** those, `components/ui/Comparison.tsx`, `templates/{vs,vs-hub}.tsx`, `content/{en,pl}/vs/granola.ts`, route files.
- **Tests also:** the hub lists every published comparison; every competitor cell has a source; a page with no row where the other app is stronger fails; competitor names appear only on comparison pages, in menu labels, in the footer and in the Compare sections of home and feature pages. **Depends on:** 2.1. **Covers also:** R9.

#### Step 4.2: Otter, Fireflies, Circleback

- **Build:** three pages. **Files:** `content/compare-matrix.ts`, `content/{en,pl}/vs/*.ts`. **Depends on:** 4.1. **Covers also:** R9.

#### Step 4.3: Wispr Flow, Superwhisper, MacWhisper, Aqua Voice, Apple Dictation

- **Build:** five pages. **Files:** as in 4.2. **Depends on:** 4.1. **Covers also:** R9.

#### Step 4.4: Raycast

- **Build:** one page. **Files:** as in 4.2. **Depends on:** 4.1. **Covers also:** R9.

#### Step 4.5: Alternatives

- **Build:** the template and five pages. **Files:** `templates/alternatives.tsx`, `content/{en,pl}/alternatives/*.ts`, `content/competitors.ts`, route files. **Depends on:** 4.1. **Covers also:** R9.

#### Step 4.6: Best apps

- **Build:** the template and three pages. **Files:** `templates/best.tsx`, `content/{en,pl}/best/*.ts`, `content/competitors.ts`, route files.
- **Tests also:** the disclosure comes before the list; `ItemList` matches the page. **Depends on:** 4.1. **Covers also:** R9, R20.

### Phase 5: launch

#### Step 5.1: Structured data and `llms.txt`

- **Build:** a check of every template's JSON-LD, `llms.txt` and its footer link (live builds only), a short decision on crawlers. **Files:** `lib/jsonld.ts`, `scripts/postbuild.mjs`, `components/shell/Footer.tsx`, `docs/decisions/0006-crawlers.md`.
- **Tests:** types per template; no unshipped claim in either output; all 66 links; the file and its link are both absent on previews. **Depends on:** phases 2 to 4. **Covers:** R19, R20, R21.

#### Step 5.2: Sharing images and icons

- **Build:** OG images per template and language with Hum, using `docs/brand/hum/`. The existing `/og/en.png` and `/og/pl.png` addresses stay. This replaces today's images, which show the old design (Q17). The logo in the JSON-LD gets its own file first: it uses `icon-512.png` today (`lib/jsonld.ts:55`), so changing the icon would show Hum as the logo. The site icon becomes option B, Hum on a dark tile (owner, 2026-12-13), with the files and the three precautions in `HUM.md`, "If you choose B". The logo in the navigation, the footer and the JSON-LD stays the Lintel mark. **Files:** `scripts/assets.mjs`, `public/og/`, `lib/{seo,jsonld}.ts`, `app/icon.svg`, `app/apple-icon.png`, `public/icons/`, `app/manifest.ts`, `tests/unit/assets.test.ts`.
- **Tests:** `assets.test.ts`: size, existence for every page. **Depends on:** phases 2 to 4.

#### Step 5.3: Other browsers and assistive technology

- **Build:** a pass on Safari, Firefox, an iPhone, an Android phone, VoiceOver in both languages and 200% zoom, with fixes. v7 was never tested there. **Files:** as found, `docs/launch/manual-qa.md`.
- **Tests:** one regression test per fix; WebKit and Firefox run every template. **Depends on:** phases 2 to 4. **Covers:** R13, R15, R16, R18.

#### Step 5.4: Launch audit ⚠

- **Build:** check the stage 1 and other shipped claims against the release candidate and record `verifiedIn`. Check the badges for later names and collect the route evidence from Q9. Measure the facts and the three platform numbers again, refresh competitor facts, review all Polish copy, complete the legal page. Update `docs/launch/claims-audit.md` and `docs/launch/cloudflare-setup.md`. **Files:** `content/`, `docs/launch/`.
- **Tests:** the launch gate's list contains only what the app still has to ship. **Depends on:** 0.2b, 0.8, 5.1 to 5.3 and the app's release candidate. **Needs the owner:** Q9, Q10, Q11.

#### Step 5.5: Launch (risk-high) ⚠

- **Build:** set the remaining claims to `shipped`. All stage 1 names and routes must pass the launch gate. Later names retain their Coming badges. Moving a name between stages or removing it requires an owner decision. With the design flag, this step also swaps today's `/og/{en,pl}.png` and icons for the v7 ones that step 5.2 put beside them under `og/v7/` and `icons/v7/`. **Files:** `content/`.
- **Tests:** the launch gate passes with no blockers. **Depends on:** 5.4 and the app release. **Needs the owner:** Q1.
- **After the merge, by the owner and not in the pull request:** set the variable `SITE_LIVE=1`, run the deploy, go through the checklist below.
- **Undo:** remove the variable and deploy again. The site is `noindex` within minutes, and search engines drop it later.

#### Step 5.6: Archive the Delta

- **Files:** `docs/specs/capabilities/`, this spec, `AGENTS.md`.
- **Build:** write the requirements above to `docs/specs/capabilities/{site-routing,security-headers,claims-and-launch-gate,release-data,visual-shell,discovery,quality-gates}.md`, mark this spec as implemented, and remove the redesign wording from `AGENTS.md`. Documents only. **Depends on:** 5.5.

## Migration & Backward Compatibility

| BC surface              | What changes                                                                                 | How it stays safe                                                                                             | Steps               |
| ----------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------- |
| §1 Public addresses     | 63 new addresses. `/pl/legal/` moves                                                         | A 301 in the same step as the sitemap and alternates. `/en/`, `/pl/`, `/en/legal/`, `/` and OG addresses stay | 0.6, all page steps |
| §1 Update feed          | `/appcast.xml` appears                                                                       | Byte-for-byte copy, guarded by the deploy. Never renamed                                                      | 0.2                 |
| §1 App sign-in document | `/client-metadata.json` appears                                                              | Checked in every build. Never moved once an app release uses it                                               | 0.2b                |
| §2 Release assets       | Pre-releases count. The site also reads `CHANGELOG.md`                                       | Additive. The app already publishes both files                                                                | 0.2, 0.10           |
| §3 Build variables      | `RELEASE_STRICT` added, `NOTARIZED` removed, the name of the app's dispatch secret corrected | `SITE_LIVE` keeps its meaning and stays off by default. `NOTARIZED` is ignored before it is removed           | 0.2, 0.8, 2.7b      |
| §4 Headers and CSP      | One CSP per page. COOP dropped                                                               | Per-page CSP is tighter: each page allows fewer scripts. COOP follows the owner's decision of 2026-11-23      | 0.3, 0.5, 1.6       |
| §5 Facts and claims     | New status, 49 product claims, four claims retired (`uploads` stays until 2.7)               | Stage 1 claims and routes must ship. B1 badges identify later names, which pass the gate.                     | 0.7, 2.7b           |
| §6 Not protected        | Components, classes, folders, fixtures                                                       | None needed                                                                                                   | Phases 1 to 3       |

Each step that changes a surface updates `BACKWARD_COMPATIBILITY.md` in the same pull request.

## Risks & Impact Review

| Risk                                                                     | Severity | Mitigation                                                                                                      | What remains                                                            |
| ------------------------------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| The app needs far longer than the site, or some names never ship         | High     | The site can be finished and stay `noindex` until the stage 1 names and routes pass the gate                    | The launch date is the app's. Only a new owner decision can drop a name |
| Cloudflare treats the removed and re-set CSP differently from its docs   | High     | Tested on a deployed preview before merge; a fallback is designed                                               | Low                                                                     |
| A deploy stopped by the launch gate also stops app updates               | High     | The gate runs on pull requests first, dates never stop a deploy, and the last deploy stays online with its feed | A new app release waits until `main` is fixed                           |
| A preview or an early deploy is indexed while it promises unbuilt things | High     | `noindex` by header, meta tag and `robots.txt`, tested in every step; only the owner can set `SITE_LIVE`        | People with the link can read it, as today                              |
| A comparison contains a wrong or old fact about a competitor             | Medium   | Source and date per cell, required section on their strengths, weekly review check                              | Legal risk in comparative advertising; the owner reads each page        |
| Home passes the HTML or LCP budget                                       | Medium   | Measured in step 1.5, before home is built; logos can move to a file                                            | The LCP limit may need another look on the runner                       |
| Brand owners object to the one-colour or tinted logos                    | Medium   | Accepted by the owner (decision 7); trademark note; each logo can be replaced by its name                       | Accepted                                                                |
| 33 pages of Polish read like translations                                | Medium   | Copy is written per page, checked against the brief, and reviewed as a whole in step 5.4                        | Depends on reviewer time                                                |
| Safari or real phones behave differently from Chrome                     | Medium   | WebKit and Firefox in CI on every template; a manual pass in step 5.3                                           | Low                                                                     |
| Lighthouse in CI takes too long                                          | Low      | Own job, two lanes, fewer runs outside home                                                                     | Low                                                                     |

**If a step goes wrong:** revert its pull request. Each step leaves the site whole, so reverting is safe in reverse order. Cloudflare Pages can also roll back to an earlier deploy; that brings back the update feed of that moment, so a new deploy should follow quickly.

## Test plan

| Requirement                 | Built in                | Proved by                                                                                         |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
| R1 Registry                 | 0.6                     | `tests/unit/pages.test.ts` (new), `tests/unit/postbuild.test.ts`                                  |
| R2 Polish paths             | 0.6                     | `tests/unit/pages.test.ts`, `tests/e2e/seo.spec.ts`                                               |
| R3 Alternates               | 0.6                     | `tests/unit/seo.test.ts`, `tests/unit/crawl.test.ts`                                              |
| R4 Redirects                | 0.6                     | `tests/unit/headers.test.ts`, `tests/e2e/seo.spec.ts`                                             |
| R5 CSP                      | 0.5                     | `tests/unit/headers.test.ts`, `tests/e2e/seo.spec.ts`, and `curl` on the deployed preview         |
| R6 One claim per name       | 0.7, 2.5, 2.6           | `tests/unit/catalog.test.ts` (new)                                                                |
| R26 B1 badges               | 0.7, 0.8, 2.5, 2.6      | `tests/unit/catalog.test.ts`, `tests/unit/launch-gate.test.ts`                                    |
| R7 `shipped-at-launch`      | 0.7, 0.8, 3.7           | `tests/unit/content.test.ts`, `tests/unit/jsonld.test.ts`, `tests/unit/launch-gate.test.ts` (new) |
| R8 Dates never stop deploys | 0.8                     | `tests/unit/workflows.test.ts`                                                                    |
| R9 Sourced comparisons      | 4.1 – 4.6               | `tests/unit/compare-matrix.test.ts`                                                               |
| R10 Betas                   | 0.2, 0.10, 3.2          | `tests/unit/release.test.ts`                                                                      |
| R11 Changelog               | 0.10, 3.3               | `tests/unit/changelog.test.ts` (new)                                                              |
| R12 Update feed             | 0.2                     | `tests/unit/appcast.test.ts` (on the branch), SHA-256 after each deploy that touches it           |
| R13 Theme                   | 1.1, 5.3                | `tests/unit/theme.test.ts`, `tests/e2e/layout.spec.ts`                                            |
| R14 Tokens                  | 0.9                     | `tests/unit/tokens.test.ts` (new), `tests/unit/contrast.test.ts`                                  |
| R15 Motion                  | 1.1, 1.6, 1.7, 2.6, 5.3 | `tests/e2e/motion.spec.ts` (new)                                                                  |
| R16 No JavaScript           | 1.2 – 1.4, page steps   | `tests/e2e/nojs.spec.ts` (new)                                                                    |
| R17 No shift                | 1.2, 1.7, page steps    | `tests/e2e/layout.spec.ts`, Lighthouse                                                            |
| R18 One Hum                 | 1.6, 1.8, 5.3           | `tests/e2e/hum.spec.ts` (new)                                                                     |
| R19 `noindex`               | 0.4, 5.1                | `tests/unit/site.test.ts`, `tests/unit/workflows.test.ts`, `tests/e2e/seo.spec.ts`                |
| R20 Structured data         | Page steps, 5.1         | `tests/unit/jsonld.test.ts`                                                                       |
| R21 `llms.txt`              | 5.1                     | `tests/unit/postbuild.test.ts`                                                                    |
| R22 Lighthouse              | 0.11                    | `pnpm lhci`, `tests/unit/size.test.ts`                                                            |
| R23 Both languages          | 1.3, page steps         | `tests/unit/messages.test.ts`, `tests/e2e/layout.spec.ts`                                         |
| R24 Trademarks              | 1.4, 3.8                | `tests/unit/legal.test.ts`, `tests/e2e/layout.spec.ts`                                            |
| R25 Sign-in document        | 0.2b                    | `tests/unit/postbuild.test.ts`, `tests/unit/headers.test.ts`, `curl` on the live address          |

## Launch gate checklist

`SITE_LIVE=1` may be set only when every line is true. The first group is checked by `scripts/launch-gate.mjs`; the rest by people.

**Checked by the script**

- [ ] Every stage 1 name and route has shipped with recorded release evidence. Each routed name has a dated fact. Later names have Coming badges
- [ ] No claim is `unreleased`, `shipped-at-launch`, `planned` or `assumption`
- [ ] All 33 pages are published in both languages
- [ ] No brackets are left on the legal page

**Checked by a person**

- [ ] The app release with proactive actions is published, and the owner confirms it counts as the official one (Q1)
- [ ] The download button, size and SHA-256 match that release, and the app installs from it
- [ ] `/appcast.xml` is identical to the release's file
- [ ] `/client-metadata.json` answers with the committed file
- [ ] Facts, platform numbers and competitor facts were checked in the last 30 days
- [ ] Every Polish page was read by a native speaker
- [ ] The trademark note and the llama.cpp credit are on the legal page
- [ ] Review `docs/` for publication before the repository becomes public (scope, estimates, vendor and logo risk notes; git history included)
- [ ] Lighthouse passes on the deployed preview for one page per template
- [ ] The manual pass of step 5.3 has no open blocker

**Right after switching it on**

- [ ] `/en/` and `/pl/` have no `noindex` in the header or the page
- [ ] `robots.txt`, `sitemap.xml` (66 addresses) and `llms.txt` answer
- [ ] `/pl/legal/` redirects and an unknown address answers 404
- [ ] Exactly one CSP per page and no violations in the browser console
- [ ] `/appcast.xml` still answers with the same file

## Decisions in play

Owner decisions, final on 2026-12-12:

1. v7 is the accepted design.
2. Polish pages use Polish slugs.
3. The theme control stays, with the system theme as the default.
4. A published beta counts as a release for claims: a claim is `shipped` when its feature is in it **and** it was checked there (`verifiedIn`, ADR 0005).
5. The site stays `noindex` until the official app release with proactive actions.
6. The owner adopted stage 1 and B1 in Q1 and Q2 (2026-12-15). Every name shows its route. `SITE_LIVE` waits for the stage 1 names and routes. Later stages carry Coming badges.
7. The logo guideline risk is accepted, with a trademark note and the llama.cpp credit on the legal page.
8. Hum is the mascot and is used widely. The Lintel logo does not change.
9. The Lighthouse target is 100, at least 95 is acceptable, layout shift is 0.

### Older lines this spec overrides

| Older line                                                                             | Overridden by                                                                                                       |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| SHAPE §2 and Q13: the same English slugs in both languages                             | Decision 2                                                                                                          |
| SHAPE §2: 29 pages                                                                     | The v7 sitemap with 33                                                                                              |
| SHAPE §5: `pagePaths`, `app/[locale]/vs/[slug]`, a helper named `isLive(page)`         | The page registry. `isLive` already exists with another meaning (`lib/site.ts:6`)                                   |
| SHAPE A6 and §9: remove the theme control                                              | Decision 3                                                                                                          |
| SHAPE §6 and Q10, BRIEF A2: whether a beta counts is open                              | Decision 4. `no-bot`, `speakers` and the rest still need checking in the release                                    |
| SHAPE §6: status `gated`, one claim per connector family                               | `shipped-at-launch`, one claim per name                                                                             |
| SHAPE §6.1, research H and `catalog.mjs`: Notion through Zapier, n8n through a webhook | Stage 1 uses Zapier for Notion and a webhook for n8n (Q1, Q5 and Q6)                                                |
| SHAPE §7: no Hum in the hero, at most 20 shapes, 5 seconds                             | Decisions 1 and 8. Its rules on accessibility, inline SVG, no SMIL and no `style` stay                              |
| SHAPE §8: launch without actions                                                       | **No longer possible.** Decision 5 ties the launch to actions, so there is no second hero and no second set of copy |
| `docs/brand/hum/HUM.md`, "Motion": Hum's CSS animation still runs without JavaScript   | WCAG 2.2.2: a loop needs a Pause button, and that button needs JavaScript. Here Hum is still without it             |
| SHAPE Q12: order of dictation and notes                                                | v7 puts dictation first                                                                                             |
| `AGENTS.md`: Performance at least 0.99                                                 | Decision 9, with the thresholds above                                                                               |
| BC §2: "non-prerelease"                                                                | Decision 4                                                                                                          |
| The old spec: pages, design, copy, phasing, dark by default                            | This spec                                                                                                           |

## Resolved assumptions (autonomous defaults)

### Open questions

Each has a default that can be changed later, so steps start on the default and do not wait. **⚠ NEEDS HUMAN CONFIRMATION** marks the five the owner must answer; "Needed by" is the last step that can still take a different answer cheaply.

| #   | Question                                                                                                                                                                                                                                                                                      | Default used here                                                           | Needed by |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------- |
| Q1  | **⚠ NEEDS HUMAN CONFIRMATION.** Does the "official release" of decision 5 have to be a stable one? Decision 4 says a beta counts as a release for claims                                                                                                                                      | A beta counts for claims. `SITE_LIVE` is switched by the owner alone        | 5.5       |
| Q2  | **⚠ NEEDS HUMAN CONFIRMATION.** "Beta" on the download: none (owner, 2026-12-19). And once a stable release exists, offer the newest stable one or the newest of any kind? "Newest stable" also means changing the protected rule in BC §2, or letting the button and the update feed differ. | Beta hidden. Offer the newest of any kind, the same rule as the update feed | 0.10      |
| Q3  | Stage 1 names and routes hold the launch. Later names carry Coming badges. Changing a name’s stage or removing it requires an owner decision                                                                                                                                                  | Apply the B1 launch gate                                                    | 5.5       |
| Q4  | Should the group "Your account" say "Your account or API key"? Most of those services use a key (app scope Q2)                                                                                                                                                                                | "Your account or API key", from step 0.7                                    | 0.7       |
| Q5  | Is an LCP limit of 1.8 s fine? Today's is 1.2 s, and v7 measures 1.3 s                                                                                                                                                                                                                        | Yes, with a warning at 1.5 s                                                | 0.11      |
| Q6  | May Hum appear on comparison, privacy and legal pages? Decision 8 says "widely", SHAPE §7 says not there                                                                                                                                                                                      | Only in the back-to-top button                                              | 3.1       |
| Q7  | Are the ten competitors, and a required "Where X is stronger" section, right?                                                                                                                                                                                                                 | Yes, as in v7 and SHAPE                                                     | 4.1       |
| Q8  | May crawlers that train models read the site after launch?                                                                                                                                                                                                                                    | Yes, as `robots.txt` allows everyone today                                  | 5.1       |
| Q9  | **⚠ NEEDS HUMAN CONFIRMATION.** Does the app really send no telemetry? None was found in its code                                                                                                                                                                                             | Said only in the FAQ, and it blocks launch until confirmed                  | 5.4       |
| Q10 | **⚠ NEEDS HUMAN CONFIRMATION.** Publisher name, address, contact and hosting details for the legal page                                                                                                                                                                                       | In brackets, which block launch                                             | 5.4       |
| Q11 | **⚠ NEEDS HUMAN CONFIRMATION.** Who reviews the Polish copy? Only home has a separate author                                                                                                                                                                                                  | Each page step writes both languages; one native review in 5.4              | 5.4       |
| Q12 | Should the site icon become Hum? The brand sheet recommends option B, Hum on a dark tile, for the site only                                                                                                                                                                                   | Option B, Hum on a dark tile (owner, 2026-12-13).                           | 5.2       |
| Q13 | Is it fine that pull requests get a public, `noindex` preview address?                                                                                                                                                                                                                        | Yes, for branches of this repository only                                   | 0.4       |
| Q14 | Are English release notes fine on the Polish changelog page?                                                                                                                                                                                                                                  | No: summaries in Polish (2026-12-23)                                        | 3.3       |
| Q15 | May the site launch before all 33 pages exist, for example without the 19 comparison pages? They are the largest part that could ship separately                                                                                                                                              | No. The launch gate wants all 33                                            | 5.5       |
| Q16 | Some pages show Hum in their content, and every page has Hum in the back-to-top button. One Hum or two?                                                                                                                                                                                       | One: the place in the content is a fourth seat for the same Hum             | 1.6       |
| Q17 | Should the sharing images show Hum?                                                                                                                                                                                                                                                           | Yes. Step 5.2 replaces today's images, which show the old design            | 5.2       |
| Q18 | Is `https://lintelapp.com/client-metadata.json` the right address for the app's sign-in document? It cannot move once an app release uses it                                                                                                                                                  | Yes, the file name from the app's actions spec                              | 0.2b      |

### Assumptions

Made without asking, as this spec was written unattended. Any of them can be changed before its step.

- The two open branches are merged and not rewritten. Only the two text corrections in step 0.2 are added.
- Page copy lives in one file per page, because one file for 33 pages cannot be reviewed.
- `/alternatives/` and `/best/` answer 404.
- The notes demo has two tabs, as v7 does, and shows topics, decisions and next steps, as the copy deck does, and the dictation page names only the levels the release offers.
- The old design stays online until its pages are replaced. No half-finished page is published.
- Docs is one page. It can be split later without losing addresses if its anchors stay.
- No new runtime dependency is needed. Any step that wants one must justify it in its pull request.
- The data model has no diagram, because there are no database entities or relations.

## Changelog

- 2026-12-12: first version.
- 2026-12-12: corrected after the pre-implementation audit. The findings and fixes are in `docs/redesign/PRE-IMPLEMENT-spec.md`.
- 2026-12-12: corrected after the independent review (F1 to F25): the update feed merges first, steps 0.2b and 2.7b are new, R25 is new, Q16 to Q18 are new. See the "Resolution" table in `docs/redesign/REVIEW-phase4.md`.
- 2026-12-13: steps 0.2 (PR #8) and 0.3 (PR #9) merged; the status line, the "Today on `main`" rows and the order are updated.
- 2026-12-13: the motion control is in the footer only, not in the header (owner decision, step 1.4).
