# Redesign v6: shape (sitemap, templates, IA, gating, mascot)

Date: 2026-12-11. Status: Phase 2 direction, for gate G1. This is shape mode (om-ux-shape), run without an owner present: assumptions are labelled **An** and continue the numbering from `BRIEF.md`. Visual rules: `DIRECTION.md`. Homepage composition: `COMPOSITIONS.md`.

## 1. Recommendation

Ship about 29 pages per locale (58 URLs), all with the same English slugs under `/en/` and `/pl/`:

- 10 core pages, led by a new `/meeting-actions/` feature page.
- A comparison cluster of 1 hub, 10 `vs` pages, 5 `alternatives` pages and 3 `best` pages. Each template answers a different search intent, so none is a thin duplicate of another.

Gate everything about post-meeting actions behind a new claim status, `gated`. Until the app release with actions exists, the launch audit cannot pass. Build the homepage hero so that its proof block can swap from the action card to the Notes window inside the same fixed box. If actions slip, the hero changes without a redesign.

**The main obstacle** is that the headline feature is not built yet: the actions spec is in design (`lintel/.ai/specs/2026-12-09-post-meeting-actions.md`, status line). The site has to be designed around it and still be honest on every preview build.

## 2. Sitemap (EN and PL, identical slugs)

Every row exists as `/en/{path}/` and `/pl/{path}/`, with trailing slashes. **Every row becomes a protected URL** (`BACKWARD_COMPATIBILITY.md` §1) when `SITE_LIVE` is set. The slugs are chosen once here.

| #     | Path                                                     | Template          | Primary intent (inferred, not measured)                                            | Gate                                         | Status                   |
| ----- | -------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------ |
| 1     | `` (home)                                                | Home              | "Lintel", "meeting follow-up app Mac", "local meeting notes"                       | `gated` (actions)                            | exists, redesigned       |
| 2     | `meeting-actions`                                        | Feature           | "send follow-up email after meeting automatically", "meeting action items to Jira" | `gated`                                      | new                      |
| 3     | `meeting-notes`                                          | Feature           | "meeting notes app Mac no bot", "transkrypcja spotkań Mac"                         | `unreleased` until A2 is confirmed (Q10)     | new                      |
| 4     | `dictation`                                              | Feature           | "dictation app Mac", "voice typing Mac offline"                                    | shipped                                      | new                      |
| 5     | `launcher`                                               | Feature           | "Raycast alternative", "clipboard history Mac"                                     | shipped                                      | new                      |
| 6     | `privacy`                                                | Privacy           | "is Lintel safe", "does Lintel upload my meetings"                                 | mixed per row                                | new                      |
| 7     | `download`                                               | Download          | "Lintel download"                                                                  | `lib/release.ts` change (§9)                 | new                      |
| 8     | `about`                                                  | About             | "who makes Lintel"                                                                 | none                                         | new                      |
| 9     | `changelog`                                              | Changelog         | "Lintel changelog", "what’s new"                                                   | release-notes fetch (§9)                     | new                      |
| 10    | `legal`                                                  | Legal             | none                                                                               | `legal-placeholder` (exists)                 | exists                   |
| 11    | `vs`                                                     | Compare hub       | "Lintel vs", "Lintel alternatives"                                                 | none                                         | new                      |
| 12–21 | `vs/{slug}` × 10                                         | vs leaf           | "Lintel vs Granola", "Granola vs Lintel"                                           | Lintel side: per claim; their side: registry | new                      |
| 22–26 | `alternatives/{slug}` × 5                                | Alternatives leaf | "Granola alternative", "Wispr Flow alternative Mac"                                | same                                         | new                      |
| 27–29 | `best/{slug}` × 3                                        | Best-of leaf      | "best meeting notes app for Mac"                                                   | same                                         | new                      |
| –     | 404 (shared, bilingual, exists)                          | Error             | –                                                                                  | none                                         | exists, mascot added     |
| –     | `/llms.txt`, `sitemap.xml`, `robots.txt`, `security.txt` | Crawl layer       | –                                                                                  | `SITE_LIVE`                                  | `llms.txt` new (Phase 5) |

**Comparison slugs** (candidates from A §2, E §3 and §8; final list in Q7):

| Group                        | `vs/{slug}`                                                                 | `alternatives/{slug}`           | Notes                                                                                                                                                                                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Meeting notes and follow-ups | `granola`, `otter`, `fireflies`, `circleback`                               | `granola`, `otter`, `fireflies` | Now in scope, because the hero leads with meetings. Unverified internal note: Circleback and Fireflies push action items by rule [source: app actions spec, not their sites; no check date]. Verify into `content/competitors.ts` before any copy uses it |
| Dictation                    | `wispr-flow`, `superwhisper`, `macwhisper`, `aqua-voice`, `apple-dictation` | `wispr-flow`, `superwhisper`    | `apple-dictation` answers "why not the built-in one". MacWhisper led with file transcription on its homepage [A §2.9, captured 2026-12-11]; re-check before its "when to choose" says so                                                                  |
| Launcher                     | `raycast`                                                                   | –                               | Launcher is secondary. `alfred` and `spotlight` wait for Phase 2                                                                                                                                                                                          |

Best-of slugs are evergreen, with no year in the URL and a visible "Updated {date}": `best/meeting-notes-apps-mac`, `best/dictation-apps-mac`, `best/meeting-follow-up-apps-mac` (all three end in `-mac`, matching the H1 "Best {category} for Mac").

**Why `vs` and `alternatives` are separate URLs** (E §7.8 warns about thin twins):

- `vs/{x}` is one-to-one and deep. It has a side-by-side table, "where {x} is stronger", and "when to choose each".
- `alternatives/{x}` is one-to-many. It starts from "you use {x} and want something else" and lists 4 to 6 options, Lintel among them, each with a "best for" label.

They share the fact registry, not the prose. `alternatives/` exists only where the search intent clearly exists: the five most-named tools in A and E.

**No index pages at `/alternatives/` or `/best/`** (A8). They return the shared bilingual 404 (§3.11), which links to `/vs/`. The hub `/vs/` lists all three kinds. This keeps the protected surface to the pages we really maintain. A redirect can be added later; removing a URL cannot be undone.

## 3. Page templates

Each template lists its sections in order. Components are named as in `DIRECTION.md` §7. "Gate" names the claims that must be `shipped` before the section can go live.

### 3.1 Home `/`

**Purpose:** say what Lintel does after a meeting, prove it with the product, get the download. Section order follows the recommended composition (v6a in `COMPOSITIONS.md`); the other compositions reorder sections 1 to 3 only.

| #   | Section       | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Key components                                   | Gate                                                                  |
| --- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| 1   | Hero          | H1 (draft) "The meeting ends. The follow-ups are ready." / „Spotkanie się kończy. Dalsze kroki są już gotowe.” Sub-line: the mechanism in one sentence. CTA "Download for Mac", with a "Beta" label. Requirements line. Dictation line: "It also types what you say into any app." with a "See Dictation" link (review S10; section order in Q12). Proof: the Actions tab mock (one open mail card, two collapsed rows) and the pill "Ready · 3 actions · Open" | Primary button, action card, pill, ring          | `actions-prepare`, `actions-evidence`, `actions-approve`              |
| 2   | How it works  | Four steps: Record → Notes → Actions → You approve. Each step has one sentence and a mascot pose                                                                                                                                                                                                                                                                                                                                                                | Step rail, mascot (4 poses)                      | `record`, `hero-notes`, `actions-*`                                   |
| 3   | Meeting notes | H2, two sentences, Notes window mock (Notes / Transcript tabs, action items with owner and due date), speakers row, "Polish and English" (claim `languages`)                                                                                                                                                                                                                                                                                                    | Window mock, segmented tabs, timestamp chip      | `record`, `hero-notes`, `speakers`, `languages`                       |
| 4   | Dictation     | H2, the pill, the tidy-up before and after, and the existing `Dictate` demo (reused)                                                                                                                                                                                                                                                                                                                                                                            | Pill, card, kbd                                  | `dictate`, `tidy-up`                                                  |
| 5   | Local first   | H2 "Local first, your call" / „Najpierw lokalnie. Decydujesz Ty.” Four icon lines: saved on this Mac, encrypted; you choose who writes the notes; every send needs your click; no account. Link to `/privacy/`                                                                                                                                                                                                                                                  | Icon list (from `onboarding.privacy`), text link | `encrypted-at-rest`, `writer-choice`, `actions-approve`, `no-account` |
| 6   | Launcher      | A compact row: launcher mock (glass, below the fold) and 3 facts (`panel-open`, `file-search`, `memory`)                                                                                                                                                                                                                                                                                                                                                        | Launcher mock, fact                              | `files`, `clipboard`                                                  |
| 7   | Compare       | Three link rows: Lintel vs Granola, vs Wispr Flow, vs Raycast, plus "All comparisons"                                                                                                                                                                                                                                                                                                                                                                           | Grouped rows                                     | none                                                                  |
| 8   | FAQ           | 6 to 8 questions: free? offline? where is audio processed? does a bot join? which Macs? what leaves the Mac? Mirrored in `FAQPage` JSON-LD                                                                                                                                                                                                                                                                                                                      | FAQ item                                         | `planned` and `assumption` allowed here                               |
| 9   | Closing CTA   | CTA again, plus the release line: version, date, SHA-256 (mono), "Beta"                                                                                                                                                                                                                                                                                                                                                                                         | Primary button, mono                             | release data                                                          |

### 3.2 Feature template: `/meeting-actions/`, `/meeting-notes/`, `/dictation/`, `/launcher/`

| #   | Section              | Content                                                                     | Key components                       |
| --- | -------------------- | --------------------------------------------------------------------------- | ------------------------------------ |
| 1   | H1 and direct answer | H1, then two quotable sentences that answer "what does it do", then the CTA | Primary button                       |
| 2   | Proof                | One prerendered mock or demo in its final state, fixed box                  | Window mock or demo                  |
| 3   | How it works         | 3 to 5 steps                                                                | Step rail, mascot where §7 places it |
| 4   | Details              | Grouped rows of specifics (below)                                           | Grouped rows, kbd, facts             |
| 5   | What leaves the Mac  | One short block for this feature, linking to `/privacy/`                    | Icon list                            |
| 6   | Compare              | Links to the relevant `vs/` and `best/` pages                               | Grouped rows                         |
| 7   | FAQ                  | 4 to 6 questions, `FAQPage` JSON-LD                                         | FAQ item                             |
| 8   | CTA                  | Download                                                                    | Primary button                       |

Details per page:

- **`/meeting-actions/`** (all `gated`):
  - **What a card shows:** who said it with the quote, the exact fields, the account it sends from, and Show in Transcript.
  - **Card types:** email, calendar event (just you, or with guests), ticket (Jira), CRM task (HubSpot, Salesforce), Slack message, Linear and Asana issues, and Zapier and Make actions as standard forms.
  - **Holds and Undo:** mail and Slack wait 10 s; tickets and events with guests wait 6 s; an event just for you is created at once and Undo deletes it. Source: spec D6, D21, I21.
  - **"Who will do it?"** when the speaker is unclear.
  - **Who finds the actions:** the same writer as the notes, either this Mac with a large enough model or the provider you chose. Naming the provider needs Q3.
  - **Connected apps:** one row per connector, each its own claim (A3).
  - **Copy anchors** from `actions.js`: "Check each one, then approve it." / „Sprawdź każdą i zatwierdź.” and "Nothing is sent, booked or created until you click." / „Nic nie zostanie wysłane, umówione ani założone, dopóki nie klikniesz.”
- **`/meeting-notes/`:**
  - Record from any call app, with no bot (permission "Hear other people in a call", `onboarding.access/every-state@dark-m-en.png`).
  - Speakers and names.
  - Notes / My notes / Transcript.
  - Polish and English (claim `languages`).
  - What happens to the audio (fact `retention-days`, claim `record-audio-deleted`). **Verify first:** the app's onboarding says recordings are saved on this Mac, encrypted, while the claim says temporary audio is deleted after processing (Q11).
  - Who writes the notes.
- **`/dictation/`:**
  - Hold a key and talk, and the text lands where your cursor is.
  - Tidy-up levels (Off, Light, Standard, Full, from `dictation.tidy-up/*`).
  - Works in any app, needing the Accessibility permission.
  - The HUD states, as a short list of pill states.
- **`/launcher/`:**
  - Apps, files with its own index, and an encrypted clipboard history.
  - The facts `panel-open`, `file-search` and `memory`, with `measuredOn`.
  - The kbd shortcuts.

### 3.3 `/privacy/`

**Components:** H1 and lead, icon list, a semantic `<table>` for "what can leave", grouped rows, FAQ item. **Gate:** per row; the actions and webhook rows are `gated`, the notes-provider row needs Q3, telemetry stays in the FAQ while `no-telemetry` is an `assumption`.

**Purpose:** the trust page instead of a trust-center subdomain (E §4.6). It answers "what leaves my Mac, when, and who decides". It has no mascot.

1. **H1 and the direct answer:** "Local first, your call."
2. **What stays on this Mac:** recordings, notes and dictations, encrypted. What happens to the audio, and retention (verify against the app first, Q11).
3. **What can leave, and when**, as a table with columns: what · where it goes · when · who decides. Each row is a claim:
   - Notes written by a provider you choose: only after you choose it, and Lintel asks first.
   - Actions: the fields shown on the card, sent to the app you connected, after your click.
   - Webhooks: the card fields, the meeting title and date, the quote and the speaker. Never the transcript or the notes (spec D20).
   - Model downloads and the update check: what they send.
4. **What Lintel does not do:** no account, no bot in the call, no automatic sending, no telemetry. Telemetry stays in the FAQ until the `no-telemetry` claim is upgraded from `assumption`.
5. **Telling the other people:** the consent reminder, from the app's onboarding string.
6. **Security contact:** `security.txt`.
7. **FAQ.**

### 3.4 `/download/`

**Purpose:** a direct answer to "download Lintel", with everything needed to trust the file. **Components:** primary button, release card, mono block, grouped rows with status glyph plus word, mascot `done`, FAQ item. **Gate:** the `lib/release.ts` pre-release change (§9), the `gatekeeper` claim, a disk-space `Fact`.

1. H1 "Download Lintel for Mac", with a **Beta** label.
2. The release card: version, date, a **Download** button, and the SHA-256 in mono. The SHA line is hidden when the checksum is missing (AGENTS.md).
3. Requirements as grouped rows: macOS 26, Apple silicon, free disk space for models (needs a `Fact`).
4. Install steps: open the DMG, drag to Applications, open Lintel.
5. **What Lintel will ask for:** Microphone, Type into other apps, Hear other people in a call. This is the `onboarding.access` anatomy, with a status word next to each glyph.
6. **Check the download:** `shasum -a 256 Lintel.dmg` in a mono block.
7. Gatekeeper note (`gatekeeper` claim).
8. The guide mascot in its **done** pose, with "Open Lintel. It asks for each permission when it needs it."
9. FAQ.

### 3.5 `/about/`

**Purpose:** entity facts for people and assistants: who builds it, the licence, contact. **Components:** text, grouped rows, mascot `guide`. **Gate:** none (the MIT licence is in `lintel/LICENSE`).

- Who builds Lintel and where. The MIT licence and a source link. Contact.
- How it is built: a native Swift app, with no account and no server of ours.
- The mascot, idle and small.

### 3.6 `/changelog/`

**Purpose:** a dated record of what shipped, for "does Lintel do X" questions. **Components:** H2 per version, a "Beta" chip, text, mascot `guide` in the empty state. **Gate:** the release-notes fetch (§9). Release notes are not claims, but the page links to feature pages only for `shipped` claims.

- One page, newest first, with a dated H2 per version and a "Beta" label on pre-releases. It is built from GitHub release notes at build time (§9).
- The Polish page has Polish chrome around the English notes, which are marked `lang="en"` (A9).
- **Empty state:** if the fetch fails and there is no snapshot, the guide mascot shows with "Release notes appear here after the next release."

### 3.7 `/vs/` hub

**Purpose:** the single entry point to every comparison. **Components:** grouped rows (link lists), FAQ item. **Gate:** none for the hub itself; each linked leaf has its own.

1. H1 "Compare Lintel".
2. A short method note: how facts are sourced and how often they are checked.
3. Three groups, each a list of `vs/` links: meeting notes and follow-ups, dictation, launcher.
4. Lists of the "alternatives" and "best" pages.
5. FAQ.

There is no mascot on this page or on any comparison page. A character on a comparison reads as marketing.

### 3.8 `vs/{slug}` leaf

**Purpose:** answer "Lintel vs {X}" and "{X} vs Lintel" honestly, one to one. **Components:** comparison table, grouped rows, FAQ item, numbered sources, sibling links, primary button. **Gate:** each Lintel cell is a claim (a `gated` cell shows on previews only); each competitor cell comes from `content/competitors.ts` with `checkedOn`.

1. H1 "Lintel vs {X}", then the direct answer: 2 to 3 sentences on who should pick which.
2. **At a glance:** a `<table>`. Rows: where recording and processing happen; whether a bot joins; follow-up actions and whether each needs approval; dictation; launcher; platforms; price model; licence; Polish support. The caption reads "As of {checkedOn}", and every competitor cell carries a numbered source.
3. **Where {X} is stronger.** This section is required, and it must be honest.
4. When to choose {X}.
5. When to choose Lintel.
6. How to try both. Optional.
7. FAQ.
8. Sources: a numbered list with links and check dates.
9. Other comparisons: 3 to 5 siblings.
10. CTA.

JSON-LD: `BreadcrumbList`, `FAQPage`, and `SoftwareApplication` for Lintel only. Never a rating.

### 3.9 `alternatives/{slug}` leaf

**Purpose:** answer "{X} alternative", one to many. **Components:** criteria list, comparison table, H3 per option with a "Best for" chip, FAQ item, sources. **Gate:** as the `vs` leaf.

1. H1 "{X} alternatives for Mac".
2. The direct answer.
3. What to look for: a criteria list. It is not "why users leave {X}" unless that is sourced.
4. A table of 4 to 6 options, Lintel included.
5. One H3 per option, each with a "Best for" label and a "When to choose it".
6. FAQ, sources, and links to `vs/{X}` and the matching `best/` page.

### 3.10 `best/{slug}` leaf

**Purpose:** answer "best {category} for Mac" with a dated, disclosed ranking. **Components:** comparison table (`ItemList`), checklist, H2 per app with a "Best for" chip, FAQ item, sources. **Gate:** as the `vs` leaf; the ranking itself is labelled as our opinion, not a claim.

1. H1 "Best {category} for Mac".
2. "Updated {date}" and the disclosure "We make Lintel".
3. The direct answer.
4. An at-a-glance table, as `ItemList` JSON-LD.
5. **What IT and security teams should check** (E §4.2).
6. One H2 per app with a "Best for" label.
7. How we chose: the criteria.
8. FAQ, sources.

### 3.11 404 (exists, `app/global-not-found.tsx`)

**Purpose:** recover a lost visitor in one click. **Components:** mascot `guide-error`, one sentence per language, text links. **Gate:** none (the sentence states no product behaviour).

Cloudflare Pages serves **one root `404.html` for every unknown path and cannot tell the locale** (`app/global-not-found.tsx`). So this is one bilingual page, not two:

- The H1 carries both lines: "This page isn’t here." and, marked `lang="pl"`, „Tej strony tu nie ma.”
- The guide mascot in its **error** pose (the 120° cut, after `ui.ring/error@dark-m-en.png`), decorative (`aria-hidden`), visually above the H1 but after it in DOM order (§7, constraints 7 and 8).
- Links in both languages: `/en/` and `/pl/` (home), `/en/download/` and `/pl/download/`, `/en/vs/` and `/pl/vs/`.
- No search box (the site is static). The page's current `data-theme="dark"` goes away with A6; it follows the system theme like every other page.

## 4. Navigation and footer

**Header (every page):** logo (unchanged) · **Features** · **Compare** (`/vs/`) · **Privacy** · language switch (a real `<a href>` to the same path in the other locale) · **Download** (primary, compact).

- Features is a `<details>` disclosure listing Meeting actions, Meeting notes, Dictation and Launcher. No JS.
- The current page is marked with tint plus `accent.text` (`notes.sidebar/selected-meetings@light-m-en.png`) and `aria-current="page"`.
- On mobile below 640 px: logo, Download, and a `<details>` "Menu" with the same items plus the language switch.

**Footer (3 columns plus a bottom line):**

| Product                                                                       | Compare                                                                                        | Trust and company                                                 |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Meeting actions · Meeting notes · Dictation · Launcher · Download · Changelog | All comparisons (`/vs/`) · Best meeting notes apps · Best dictation apps · Best follow-up apps | Privacy · Legal · About · Source code (GitHub) · Security contact |

- **Bottom line:** © year · "No cookies. No trackers. No third-party requests." (a site fact, true by construction) · language switch · `llms.txt`.
- **Links:** the footer links hubs and best-of pages, not individual `vs/` leaves. Every leaf links to its hub, 3 to 5 siblings, `/download/` and the related feature page. Every feature page links to its `vs/` pages and to `/privacy/` (E §9). `BreadcrumbList` JSON-LD goes on every page except the home page.

## 5. Effect on `lib/seo.ts` `pagePaths`

`pathFor` already handles nested paths (`/${locale}/${page}/`). `languageAlternates` and the sitemap need no logic change. Move the slug lists into content so that pages, routes and the sitemap come from one source. `pagePaths` stays a **static `as const` list** (its `PagePath` union is used by `pathFor`, `languageAlternates` and the tests); gating never filters it:

```ts
// content/pages.ts (new)
export const competitorSlugs = [
  'granola',
  'otter',
  'fireflies',
  'circleback',
  'wispr-flow',
  'superwhisper',
  'macwhisper',
  'aqua-voice',
  'apple-dictation',
  'raycast',
] as const;
export const alternativeSlugs = [
  'granola',
  'otter',
  'fireflies',
  'wispr-flow',
  'superwhisper',
] as const;
export const bestSlugs = [
  'meeting-notes-apps-mac',
  'dictation-apps-mac',
  'meeting-follow-up-apps-mac',
] as const;

// lib/seo.ts
export const pagePaths = [
  '',
  'meeting-actions',
  'meeting-notes',
  'dictation',
  'launcher',
  'privacy',
  'download',
  'about',
  'changelog',
  'legal',
  'vs',
  ...competitorSlugs.map((s) => `vs/${s}` as const),
  ...alternativeSlugs.map((s) => `alternatives/${s}` as const),
  ...bestSlugs.map((s) => `best/${s}` as const),
] as const;
```

- Routes: `app/[locale]/vs/[slug]/page.tsx`, `alternatives/[slug]` and `best/[slug]`, each with `generateStaticParams` from these arrays and `dynamicParams = false`.
- **Gating** goes through one helper, `isLive(page: PagePath): boolean` (true unless the page is gated and the build is a launch build in fallback mode, §8). `generateStaticParams`, the sitemap (`lib/crawl.ts`) and internal links call it; `pagePaths` and `PagePath` stay unchanged.
- A Vitest test asserts that every live `pagePaths` entry has a built `index.html` in both locales, and that no other HTML page exists outside `pagePaths`, except the shared root `404.html`.
- Lighthouse CI should cover one URL per template, at least `/en/`, `/en/meeting-actions/`, `/en/vs/granola/`, `/en/best/meeting-notes-apps-mac/` and `/pl/`, not only the home page (Q8).

## 6. Claims, facts and the competitor registry

**New status `gated`** (BC §5 surface change; it needs a note in the PR body):

```ts
export type ClaimStatus = 'shipped' | 'unreleased' | 'gated' | 'planned' | 'assumption';
// gated: not in any release yet, but required for launch; may appear anywhere on preview builds;
// blocks the launch audit; `gate` names the app release or feature that unblocks it.
export type Claim = { /* …existing… */ gate?: 'actions-v1' };
```

`launchBlockers` already returns every claim that is not `shipped` (`content/claims.ts`), so it covers `gated` with no change. `allowedInStructuredData` today excludes only `planned` and `assumption`; it **must be changed** to exclude `gated` too (listed under registry changes below). I chose a new status over widening `unreleased`, which today means "built, not released". Actions are not built yet, and the audit should say what it is waiting for.

**Registry changes** (rows marked A2 show the **safe default**, `unreleased`, until the owner confirms A2 in Q10; such a claim becomes `shipped` only then, and only if the feature is in the beta that is the latest release):

| Change                                                                                                                        | Status                                                                                                                                                                                                                                  | Source                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `actions-prepare`: after the notes, Lintel prepares each follow-up as a card                                                  | `gated`                                                                                                                                                                                                                                 | Actions spec, Proposed Solution 1–2                                                                                                        |
| `actions-evidence`: each card shows who said it and the quote                                                                 | `gated`                                                                                                                                                                                                                                 | Spec UI/UX, "evidence"                                                                                                                     |
| `actions-approve`: nothing is sent, booked or created until you click                                                         | `gated`                                                                                                                                                                                                                                 | `actions.js` `trust`. Spec Scope, "Not doing: automatic sending"                                                                           |
| `actions-undo`: mail and Slack 10 s, tickets and events with guests 6 s, with Undo                                            | `gated`                                                                                                                                                                                                                                 | Spec D6, D21, I21                                                                                                                          |
| `actions-connector-{google, microsoft, calendar-mac, jira, slack, hubspot, salesforce, linear, asana, zapier, make, webhook}` | `gated`, one each                                                                                                                                                                                                                       | Spec Phasing (phases 2–11 differ), so each goes live separately (Q1)                                                                       |
| `writer-choice`: notes (and actions) are written on this Mac, or by a provider you choose; Lintel asks first                  | `unreleased` (A2), needs Q3 to name Claude                                                                                                                                                                                              | `onboarding.privacy/with-consent@light-m-en.png`                                                                                           |
| `encrypted-at-rest`: recordings, notes and dictations are saved on this Mac, encrypted                                        | `unreleased` (A2)                                                                                                                                                                                                                       | Same golden                                                                                                                                |
| `no-account`: no account and no sign-up                                                                                       | `shipped`                                                                                                                                                                                                                               | Same golden                                                                                                                                |
| `no-bot`: no bot joins the call                                                                                               | `unreleased` (A2), **verify before G1 closes** (hard gate)                                                                                                                                                                              | Meeting-notes spec; `onboarding.access` "Hear other people in a call"                                                                      |
| `tidy-up`: removes false starts and keeps your corrections                                                                    | `unreleased` (A2)                                                                                                                                                                                                                       | `dictation.tidy-up/standard@dark-m-en.png`                                                                                                 |
| `speakers`: tells speakers apart and names them                                                                               | `unreleased` (A2), **verify before G1 closes** (hard gate)                                                                                                                                                                              | `meetings.speakers/*`, speaker-names spec                                                                                                  |
| `languages`: transcription and notes in Polish and English                                                                    | `unreleased` (A2), **verify**                                                                                                                                                                                                           | Meeting-notes spec, language detection spec (`lintel/.ai/specs/2026-11-23-automatic-language-detection.md`)                                |
| `hero-notes`, `record`, `record-audio-deleted`, `correct`, `manifesto`: today `unreleased`                                    | stay `unreleased`; → `shipped` only if A2 is confirmed and the feature is in the beta; `manifesto` and `correct` are retired if the new copy drops them; `record-audio-deleted` **verify** against "saved on this Mac, encrypted" (Q11) | `lintel/CHANGELOG.md` beta.1                                                                                                               |
| `no-telemetry` (today `assumption`)                                                                                           | candidate for `shipped`                                                                                                                                                                                                                 | The actions spec states "never sent (no telemetry)". The owner confirms                                                                    |
| **Fact `uploads = 0`**                                                                                                        | **retire when actions ship**                                                                                                                                                                                                            | It becomes false: actions send card fields to connected apps after a click. Replace it with the claim `actions-approve`, not with a number |

**Copy rules** enforced by existing tests: both locales have every key; `planned` and `assumption` claims appear only in the FAQ or privacy. **Model names:** `tests/unit/demos-content.test.ts:73` forbids "Claude". Naming the provider needs a claim plus a scoped exception (only `privacy.*`, `meetingActions.writer.*` and `faq.*` keys), per Q3.

**New registry `content/competitors.ts`** (E §7.6):

```ts
export type CompetitorFact = {
  id: string; // 'granola.bot-free'
  competitor: CompetitorSlug;
  field:
    | 'processing'
    | 'bot'
    | 'actions'
    | 'dictation'
    | 'launcher'
    | 'platforms'
    | 'price'
    | 'licence'
    | 'polish';
  value: { en: string; pl: string };
  sourceUrl: string; // https, the competitor's own page preferred
  checkedOn: string; // ISO date
};
```

Tests:

- Every cell in a `vs`, `alternatives` or `best` table comes from this registry.
- `checkedOn` is within 120 days at a production build, with a warning at 90.
- `sourceUrl` is https.
- No competitor fact appears in free text in `messages`.

Facts are collected in Phase 4 or 5, never from memory (A and E list what to check, not values).

### 6.1 Launch checklist: names shown on the v7 page (added 2026-12-12, Phase 3h)

**Owner decision (2026-12-12):** the v7 prototype shows every provider, integration and automation below as available. That is an exception to the copy rules above and to `FACTS-app.md` (b), (c) and (f). It holds for the prototype and `noindex` previews only. **Every line must be ticked before `SITE_LIVE` is set:** the item ships in the app and has a `shipped` claim, or its name comes off the page.

The names match the page exactly. The lines are generated by `prototypes/v7/tools/build.mjs` from `prototypes/v7/src/catalog.mjs` (copy: `prototypes/v7/tools/launch-checklist.md`), and `node tools/phase3h.mjs checks` fails if one is missing here. "App status" is from `docs/research/2026-12-redesign/H-providers-integrations.md` §5: `next` = named by the owner, not built; `planned` = in the actions spec, not built; `unverified` = in no confirmed plan; `none` = not in the app's specs or code.

- [ ] **llama.cpp** (model, “On this Mac”) must ship before `SITE_LIVE`. App status: shipped.
- [ ] **Ollama** (model, “On this Mac”) must ship before `SITE_LIVE`. App status: shipped for dictation only, not for meeting notes.
- [ ] **LM Studio** (model, “On this Mac”) must ship before `SITE_LIVE`. App status: shipped for dictation only, not for meeting notes.
- [ ] **MLX** (model, “On this Mac”) must ship before `SITE_LIVE`. App status: none.
- [ ] **Claude** (model, “Your account”) must ship before `SITE_LIVE`. App status: shipped (through the user’s own Claude Code).
- [ ] **ChatGPT** (model, “Your account”) must ship before `SITE_LIVE`. App status: next.
- [ ] **OpenCode** (model, “Your account”) must ship before `SITE_LIVE`. App status: next.
- [ ] **Google Gemini** (model, “Your account”) must ship before `SITE_LIVE`. App status: unverified.
- [ ] **Mistral** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **xAI Grok** (model, “Your account”) must ship before `SITE_LIVE`. App status: unverified.
- [ ] **DeepSeek** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **Groq** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **OpenRouter** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **Perplexity** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **Azure OpenAI** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **AWS Bedrock** (model, “Your account”) must ship before `SITE_LIVE`. App status: none.
- [ ] **OpenAI-compatible endpoint** (model, “Any OpenAI-compatible endpoint”) must ship before `SITE_LIVE`. App status: shipped for dictation only, and only for a server on this Mac; remote endpoints: none.
- [ ] **Zoom** (call capture) must ship before `SITE_LIVE`. App status: shipped as system-audio capture only; never call it an integration.
- [ ] **Google Meet** (call capture) must ship before `SITE_LIVE`. App status: shipped as system-audio capture only; never call it an integration.
- [ ] **Microsoft Teams** (call capture) must ship before `SITE_LIVE`. App status: shipped as system-audio capture only; never call it an integration.
- [ ] **Gmail** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-google`, phase 4).
- [ ] **Google Calendar** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-google`, phase 4).
- [ ] **Outlook** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-microsoft`, phase 3).
- [ ] **Apple Calendar** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-calendar-mac`, phase 2).
- [ ] **Apple Mail** (integration card) must ship before `SITE_LIVE`. App status: planned (Open as Draft, phase 2; no claim id yet).
- [ ] **Linear** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-linear`, phase 5).
- [ ] **Jira** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-jira`, phase 7-8).
- [ ] **Asana** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-asana`, phase 5).
- [ ] **HubSpot** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-hubspot`, phase 10).
- [ ] **Salesforce** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-salesforce`, phase 10).
- [ ] **Slack** (integration card) must ship before `SITE_LIVE`. App status: planned (`actions-connector-slack`, phase 9).
- [ ] **Notion** (integration card) must ship before `SITE_LIVE`. App status: planned only as a Zapier suggestion (phase 6); no native connector.
- [ ] **Zapier** (automation) must ship before `SITE_LIVE`. App status: planned (`actions-connector-zapier`, phase 6, through MCP).
- [ ] **Make** (automation) must ship before `SITE_LIVE`. App status: planned (`actions-connector-make`, phase 6, through MCP).
- [ ] **n8n** (automation) must ship before `SITE_LIVE`. App status: planned only through the webhook (spec D2, phase 11).
- [ ] **Webhooks** (automation) must ship before `SITE_LIVE`. App status: planned (`actions-connector-webhook`, phase 11).
- [ ] **MCP** (automation) must ship before `SITE_LIVE`. App status: planned (phase 5, the app as an MCP client).
- [ ] **ClickUp** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Google Drive and Docs** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Trello** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Monday** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Todoist** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Apple Reminders** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Things** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Obsidian** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Discord** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Teams chat** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **Pipedrive** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.
- [ ] **GitHub** (integration, “Also” row) must ship before `SITE_LIVE`. App status: none.

Also before `SITE_LIVE`:

- [ ] The counts for Zapier (10,000+ apps), Make (3,500+ apps) and n8n (2,000+ integrations) are `Fact`s, re-measured, and stand only beside a shipped connector (`FACTS-app.md` (f)). They are the platforms' own figures, never Lintel's.
- [ ] The legal page carries the attribution "llama.cpp logo: github.com/ggml-org/llama-brand" (CC BY-NC 4.0, with the `BRAND-USAGE.md` permission) and the trademark line from the footer.
- [ ] The owner has accepted the brand-guideline risk of the monochrome marquee, or the affected marks have become text (`prototypes/v7/assets/logos/LOGOS.md`, Phase 3h).

## 7. Mascot: placement and technical constraints

**Role** (owner): a state persona that mirrors the app's ring, plus a guide in empty states and the 404. The owner decided that only **constraints** are fixed now and the 4 concepts come in Phase 3. So the pose set and the placement table below are **defaults for the Phase 3 concept brief**, not decisions; the numbered technical constraints are binding. **Poses (default):** four states and two guide variants (A10).

| Pose          | Meaning (app equivalent)                                                                                    | Motion (from `tokens.dtcg.json` `motion`)                                 | Reduced motion                     |
| ------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------- |
| `listening`   | Recording a meeting (live ring plus dot, `ui.ring/listening@dark-m-en.png`); a dictation variant has no dot | Slow turn `ring-live`, dot breathe `dot-breathe`; stops at `sequence-max` | Static, dot full                   |
| `thinking`    | Writing notes (`ui.ring/processing@light-m-en.png`, ink arc on a track)                                     | Sweep `ring-sweep`, arc `sweep-arc`; stops at `sequence-max`              | Static half ring (`sweep-reduced`) |
| `acting`      | Preparing follow-ups (pill "Finding actions")                                                               | One transform sequence ≤ `sequence-max` (for example, the arc closes)     | Final frame                        |
| `done`        | Ready (pill "Ready · N actions", `ui.pill/message-done@light-m-en.png`)                                     | A single 200 ms (`base`) settle                                           | Final frame                        |
| `guide`       | Empty state companion (`notes.explorer/empty-meetings@light-m-en.png`: glyph plus one sentence)             | None                                                                      | –                                  |
| `guide-error` | 404 (`ui.ring/error@dark-m-en.png`, 120° cut)                                                               | None                                                                      | –                                  |

**Placement per page** (default for the concept brief):

| Page                                                                             | Pose(s)                                      | Size   | Where                                                                                                   |
| -------------------------------------------------------------------------------- | -------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------- |
| Home                                                                             | `listening` → `thinking` → `acting` → `done` | 56 px  | Section 2 "How it works", one per step. **Not in the hero** (v6a; v6b and v6c differ, see COMPOSITIONS) |
| `/meeting-actions/`                                                              | `thinking`, `acting`, `done`                 | 56 px  | How it works                                                                                            |
| `/meeting-notes/`                                                                | `listening`, `thinking`                      | 56 px  | How it works                                                                                            |
| `/dictation/`                                                                    | `listening` (dictation variant, no dot)      | 56 px  | How it works                                                                                            |
| `/download/`                                                                     | `done`                                       | 64 px  | After the install steps                                                                                 |
| `/about/`                                                                        | `guide`                                      | 64 px  | Beside the maker paragraph                                                                              |
| `/changelog/` empty state                                                        | `guide`                                      | 96 px  | Centred above one sentence                                                                              |
| 404                                                                              | `guide-error`                                | 120 px | Centred above "This page isn’t here."                                                                   |
| `/launcher/`, `/privacy/`, `/vs/`, `vs/*`, `alternatives/*`, `best/*`, `/legal/` | none                                         | –      | Sober pages, so no character                                                                            |

**Technical constraints** (SUMMARY §3 plus owner decisions). Each one is checked by a Vitest test over `components/mascot/poses/*.svg` or the TSX that renders it:

1. **Inline SVG** in server-rendered HTML, with `viewBox` plus `width` and `height` attributes, so there is no CLS. Never `<img>`, and never a CSS background.
2. **Forbidden** elements and attributes:
   - Elements: `<linearGradient>`, `<radialGradient>`, `<pattern>`, `<filter>`, `<mask>`, `<image>`, `<foreignObject>`, `<script>`, `<style>`, `<text>`.
   - SMIL: `<animate>`, `<animateTransform>`, `<animateMotion>`, `<set>`.
   - Attributes: `style=""` (CSP `style-src 'self'`) and any external `href`.
3. **Colour only through classes** defined in `app/globals.css` (`.m-ink { fill: var(--text-primary) }`, `.m-accent`, `.m-quiet`, `.m-error`), or `currentColor`. These are brand tokens only, both themes, and no new colours.
4. **Budget per pose:** at most **20 named shapes** (each `<path>`, `<circle>` or `<use>` carries a `class`) and at most **4 KB gzip**. Repeated parts are `<symbol>` plus `<use>` within the same document.
5. **IDs:** unique per instance, with a `m-{pose}-{useId}` prefix. No duplicate IDs when two poses are on one page.
6. **Animation:** CSS only, on `transform` and `opacity`, through classes. It starts only near the viewport (the existing hydration island adds a class) and never before LCP. It runs once for at most `sequence-max` (5 s) and ends on the final frame. A loop needs a visible Pause button (WCAG 2.2.2). Under `prefers-reduced-motion: reduce` the final frame shows at once.
7. **Accessibility:**
   - Decorative poses: `aria-hidden="true" focusable="false"`, and the step text carries the meaning.
   - The 404 pose is decorative as well (`aria-hidden`): the H1 next to it carries the meaning. No pose uses `role="img"`.
   - No text over the mascot, and no text inside the SVG (so EN and PL share one file).
   - The mascot never carries information on its own.
8. **Never the LCP element.** At most 120 px rendered. Always after the H1 in DOM order. Where the layout shows it above the H1 (the 404, the changelog empty state), it is placed visually with CSS (`order` in a flex or grid column), never by moving it earlier in the markup.
9. **Not the logo.** The mark (`lintel-symbol.svg`) is not modified. The mascot is derived from it and is a separate asset.
10. **Captions are claims.** Any sentence next to a pose that states product behaviour is registered (SUMMARY §3).

The four concepts come in Phase 3. A suggested spread for the brief, not a decision: 2 from the ring, 1 lintel/threshold, 1 geometric creature. Each concept must render the pose set within these limits, using only the four colour classes (`color.mascot.*` in the tokens).

## 8. Fallback if actions slip (A1)

- The hero proof block has one fixed box: about 560 × 420 px on desktop, and a component crop on mobile. Either the **Actions tab mock** (when `gate: actions-v1` is shipped) or the **Notes window mock** fills it.
- The H1 and sub-line switch between two message sets, both registered as claims. Section 2 "How it works" drops the last two steps.
- **In fallback mode only** (a launch build while `actions-v1` is still gated), `isLive('meeting-actions')` returns false, so `/meeting-actions/` is left out of the export, the sitemap and internal links. `pagePaths` itself is not filtered (§5). This is safe because nothing is protected before launch. Preview builds always build the page, behind `noindex`.

## 9. Other protected surfaces this redesign touches (flag, do not change in Phase 2)

| Change                                                                                                                                                 | Surface                              | Path                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `lib/release.ts` reads the latest **pre-release** too, and labels it "Beta"                                                                            | BC §2 (release asset contract)       | ADR 0003 plus a PR note. Update `BACKWARD_COMPATIBILITY.md` §2, which still says "non-prerelease" |
| Changelog needs release **notes** for every release                                                                                                    | BC §2 (new build-time data)          | Additive. Same ADR                                                                                |
| Lighthouse gate: target 100 in every category; Performance at least 0.95 as an error and 0.99 as a warning; A11y, BP and SEO at 1.0; budgets unchanged | `lighthouserc.mobile.cjs`, AGENTS.md | Owner decision exists. Change both in the first v6 implementation PR                              |
| Remove `ThemeToggle` and `[data-theme]`; theme from `prefers-color-scheme`                                                                             | Not protected (BC §6)                | A6. Note it in the PR                                                                             |
| New claim status `gated`; retire fact `uploads`                                                                                                        | BC §5                                | PR note, tests updated in the same PR                                                             |
| 54 new URLs (58 minus the 4 existing)                                                                                                                  | BC §1                                | Protected from `SITE_LIVE` on. Chosen here, once                                                  |

**App-repo hand-offs** (not website changes; to be filed in the app repository):

- `onboarding.privacy/with-consent` says "Nothing is sent anywhere", which contradicts post-meeting actions once they ship. The site never reuses it (BRIEF §5 rule 3), but the screen may be shown next to the site's claims.
- `meetings.speakers/mixed-suggestion@light-m-en.png` shows the Polish "Mówca 2/3" in the EN golden.

## 10. Assumptions (continued from BRIEF A1–A5)

- **A6.** The theme toggle is removed. The owner chose the system theme, and a toggle costs an inline script and a CSP hash.
- **A7.** `/meeting-actions/` is the slug for the headline feature. It matches the app's noun "Actions" and the search phrase "meeting action items".
- **A8.** There are no `/alternatives/` or `/best/` index pages; `/vs/` is the only hub.
- **A9.** The changelog is one page in both locales, with English release notes marked `lang="en"` on the Polish page.
- **A10.** There are six mascot poses (four states plus two guide variants), and the mascot does not appear on trust or comparison pages.
- **A11.** Competitor pages are linked from the `/vs/` hub, feature pages and siblings, not from the global nav.

## 11. Open questions (could change the direction)

1. **Connectors at launch.** Which actions connectors are in the release that sets `SITE_LIVE`? The spec phases them 2 to 11. The site lists only the shipped ones.
2. **Launch trigger.** Does the launch wait for actions v1 with mail, calendar and Jira, or for all of v1?
3. **Naming Claude.** May the site name Claude as the optional notes and actions writer? This needs a claim and a scoped exception in the model-name test.
4. **Theme toggle removal (A6).** Confirm it.
5. **Index URLs for `/alternatives/` and `/best/` (A8).** Should they 404 or redirect to `/vs/`?
6. **Changelog language (A9).** Are English notes inside the Polish page acceptable?
7. **The competitor list and tone.** Confirm the 10 `vs`, 5 `alternatives` and 3 `best` slugs above, and the required "Where {X} is stronger" section.
8. **Lighthouse CI scope.** Should CI cover one URL per template (five URLs, which adds CI time) or the home page only?
9. **`/integrations/`.** Should it wait until after launch? The connector list lives on `/meeting-actions/` for now.
10. **Beta counts as shipped (A2).** Confirm it. **Safe default in these docs until you do:** every claim marked A2 in §6 is `unreleased`, the launch audit lists it as a blocker, and `/meeting-notes/` is gated on it. `no-bot` and `speakers` are verified in the app before G1 closes either way.
11. **Audio retention.** Onboarding says recordings are saved on this Mac, encrypted; the `record-audio-deleted` claim says temporary audio is deleted after processing. Which is true in the launch release? The privacy page and the meeting-notes page depend on it.
12. **Dictation on the home page (review S10).** The owner order is "actions, then dictation + meeting notes", but the home page shows Meeting notes (section 3) before Dictation (section 4). **Safe default in these docs:** the order stays, and the hero gets a dictation line with a "See Dictation" link so the second job is visible at the fold. Should Dictation move up to section 3?
13. **Polish slugs (review N4).** Polish pages use English slugs (`/pl/meeting-notes/`, `/pl/dictation/`), so Polish queries such as "transkrypcja spotkań" or "dyktowanie Mac" get no keyword in the URL. **Safe default:** English slugs in both locales (today's `pagePaths` model). Polish slugs would need a per-locale path map, an ADR and a decision before `SITE_LIVE`, because every slug becomes a protected URL. Keep English slugs?

## 12. Riskiest belief and the smallest test

**Belief:** a first-time visitor understands "the follow-ups are ready for you to approve" within 5 seconds and does not read it as "it sends emails for me".

**Test:** in Phase 3, with the three HTML prototypes, run a 5-second test with each hero (om-synthetic-users or 5 real people, EN and PL), then ask "What does Lintel do after a meeting?" and "Does it send anything without asking you?".

**Reading the result:**

- If more than one person in five says it sends automatically, the hero proof must show the click (the Send button with its hold), and the trust line moves up next to the H1.
- If people cannot name the result at all, the sub-line names the three artefacts: email, invite, ticket.

## 13. Outcome and signals

- **Visitor outcome:** a Mac user who has follow-ups after meetings understands, within one screen, that Lintel prepares them for approval and keeps recordings on the Mac, and downloads the beta.
- **Signal we can see without analytics** (the site has no cookies or trackers): the `download_count` of each release's DMG asset on GitHub, read per release by the owner, plus the 5-second test results from §12.
- **Guardrail:** no more than 1 in 5 test participants believes Lintel sends anything without a click. Lighthouse A11y, BP and SEO stay at 1.0 with CLS 0 on every template.

## 14. Scope

- **Now (this redesign, 29 pages per locale):** the pages in §2, the mascot placements in §7, the `gated` status and the competitor registry, `llms.txt` and JSON-LD per page.
- **Later (after launch, same templates, new slugs chosen then):** `/faq/`, `/docs/` (permissions, shortcuts, data and retention), `/use-cases/*`, `/guides/*`, `/launcher/clipboard-history` and `/launcher/file-search`, `/benchmarks/launcher`, `/press/`, `/integrations/` with per-connector pages (Q9), `vs/alfred`, `vs/spotlight`, `vs/fathom`, `vs/read-ai`, per-release changelog pages.
- **Not doing:** a pricing page (A4), a blog at launch, persona or ad landing pages (Wispr's are `noindex`, E §0), Polish-only pages or Polish slugs (they need a `pagePaths` and ADR change; Q13), a theme toggle (A6), any third-party embed, video or webfont.

## 15. Evidence limits

- **Goldens:** I opened 20 of 479 PNGs, exactly the ones cited, in the three variants that exist. Component metrics are read from @2x images and the Swift sources, not measured in a running app.
- **Actions UI:** the hero feature has no goldens. Its card anatomy and copy come from the accepted prototype's CSS and `actions.js`; I did not render the prototype.
- **Competitors:** no competitor facts were collected here. Report A is one Lighthouse run per cell, and E's intents are inferred, not measured search volume.
- **Budgets:** every HTML, LCP and TBT figure in `COMPOSITIONS.md` is an estimate until the Phase 3 prototypes are measured.
- **Owner input:** this run could not ask questions. A1 to A11 and Q1 to Q13 carry everything decided or left open without the owner.

## 16. Review resolutions

Review of 2026-12-11 (`REVIEW-step2.md`, removed after this pass). "Fixed" means the docs were edited; "deferred to owner" means a safe default is written into the docs and the question is in §11.

| Finding | Topic                                                                     | Resolution                                                                                                                                                                                                           | Where                                                |
| ------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| B1      | Dark mock shadow used `#000000`, not in BrandPalette                      | Fixed: `sidebar-dark` `#141210` at 35 %; light stays `ink-light` at 16 %                                                                                                                                             | `tokens.dtcg.json` `shadow.*`, DIRECTION §6          |
| S1      | v6a/v6b motion reset painted content; Skip missing                        | Fixed: heroes and timeline are static in the final frame; story sequences play only on Replay, with Skip; "visible at first paint" wins                                                                              | COMPOSITIONS v6a, v6b; DIRECTION §8.2, §9            |
| S2      | "Your words stay on this Mac" as a home H2                                | Already fixed before this pass: home H2 is "Local first, your call"; the app string is listed as a don't                                                                                                             | BRIEF §5 rule 3, DIRECTION §11, §3.1                 |
| S3      | Unsourced, undated competitor facts                                       | Fixed: every observation tagged with report section and capture date (2026-12-11) or marked an unverified internal note; none may reach copy before `content/competitors.ts`                                         | BRIEF §2–3, DIRECTION §11, §2, COMPOSITIONS v6b, v6c |
| S4      | Hero mixed the Nordlys and Harbor stories                                 | Already fixed before this pass: the hero uses the Harbor action items only                                                                                                                                           | COMPOSITIONS v6a, DIRECTION §8.4                     |
| S5      | Mascot pre-judged; constraints contradicted each other                    | Fixed: poses and placement are concept-brief defaults; "two-tone, built from the ring" removed; DOM-order rule reworded (visual above via CSS); 404 pose decorative                                                  | §7, §3.11, DIRECTION §11                             |
| S6      | 404 is not localized                                                      | Fixed: one bilingual page, `data-theme` goes with A6, "shared 404" in §2                                                                                                                                             | §2, §3.11                                            |
| S7      | LHCI cannot assert the LCP element                                        | Fixed: Playwright `PerformanceObserver` test expects `H1`                                                                                                                                                            | DIRECTION §8.8, COMPOSITIONS v6a, v6c                |
| S8      | `pagePaths` filter, `launchBlockers`, `allowedInStructuredData`, 404 test | Fixed: static `pagePaths` plus `isLive()`; `launchBlockers` sentence corrected; `allowedInStructuredData` change listed; `404.html` exempt                                                                           | §5, §6, §8                                           |
| S9      | A2 flips claims to `shipped`                                              | Deferred to owner (Q10). Safe default: A2 claims stay `unreleased` and block launch; `no-bot`/`speakers` verified before G1                                                                                          | BRIEF A2, §2, §6, Q10                                |
| S10     | Hero never mentions dictation                                             | Fixed (hero dictation line plus "See Dictation" link); section order deferred to owner (Q12)                                                                                                                         | COMPOSITIONS header and v6a, §3.1, Q12               |
| S11     | v6b clock times imply a speed claim                                       | Fixed: steps without times; the Undo toast marked `actions-undo`, `gated`                                                                                                                                            | COMPOSITIONS v6b                                     |
| N1      | Requirements line differed                                                | Already fixed before this pass: "macOS 26 · Apple silicon · Free and open source" is canonical; wireframes abbreviate                                                                                                | COMPOSITIONS header, DIRECTION §11                   |
| N2      | `best/meeting-follow-up-apps` lacked `-mac`                               | Fixed: `best/meeting-follow-up-apps-mac`                                                                                                                                                                             | §2, §5                                               |
| N3      | PL do/don't table shorter than EN                                         | Fixed: three PL rows added                                                                                                                                                                                           | BRIEF §5                                             |
| N4      | Polish slugs are English                                                  | Deferred to owner (Q13). Safe default: English slugs in both locales                                                                                                                                                 | §11, §14                                             |
| N5      | App-side string conflicts                                                 | Fixed: listed as app-repo hand-offs                                                                                                                                                                                  | §9, DIRECTION §3                                     |
| N6      | "Lighthouse target 100" not written down                                  | Fixed                                                                                                                                                                                                                | §9                                                   |
| N7      | `message-done` check colour; explorer row lines                           | Fixed: accent check, two- or three-line rows                                                                                                                                                                         | DIRECTION §3, §6                                     |
| N8      | Tokens housekeeping                                                       | Fixed: `spacing.5` origin noted, `size.breakpoint.*` and `color.mascot.*` added, dark shadow derived. Not done: `$schema` (no confirmed schema URL for DTCG 2025.10; the format is named in the root `$description`) | `tokens.dtcg.json`, DIRECTION §6                     |
