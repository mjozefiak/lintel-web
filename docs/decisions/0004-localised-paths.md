# ADR 0004: Polish slugs with a per-locale path map

Status: accepted (owner decision of 2026-12-12). **Not implemented yet:** step 0.6 of the [redesign spec](../specs/2026-12-12-site-redesign.md) delivers it. Today both languages share the same paths (`lib/seo.ts:8`, `lib/seo.ts:13`).

## Context

The redesign grows the site to 33 pages per language. Every slug becomes a protected URL once `SITE_LIVE` is set, so the choice has to be made before launch. SHAPE proposed English slugs in both languages (`docs/redesign/SHAPE-v6.md:7`, `:16`, `:524` (Q13, review N4) and `:547`). This decision overrides those lines.

## Decision

- Polish pages use Polish slugs, for example `/pl/porownania/dyktowanie-macos/` for `/en/vs/apple-dictation/`.
- The canonical list of pages and both slugs is `docs/redesign/prototypes/v7/tools/sitemap-table.md` (source: `prototypes/v7/src/sitemap.mjs`). The planned registry `content/pages.ts` is compared with it by a test.
- A page is identified by its id, not its path. The planned `pathFor(locale, pageId)` is the only function that builds a page URL; canonical, `hreflang`, sitemap, breadcrumbs, the language link and `llms.txt` use it.
- Routes are thin files in `app/en/` and `app/pl/` over shared templates, in place of `app/[locale]/`.

## Why

Polish search queries get a keyword in the URL. The spec's scratch build (2026-12-12) showed that separate per-locale folders give each page only its own CSS and JavaScript, with the right `lang`, canonical and `hreflang`. One catch-all route sent every template's CSS and JavaScript to every page.

## Consequences

- `/pl/legal/` is the only published URL that moves. It gets a 301 to `/pl/informacje-prawne/`, with and without the final slash (step 0.6, `BACKWARD_COMPATIBILITY.md` §1).
- `/en/`, `/pl/`, `/en/legal/` and the `/` redirect stay.
- A path of the other language (`/pl/vs/`, `/en/porownania/`) answers 404.
- Slugs can still change until `SITE_LIVE`. After that, each is protected by `BACKWARD_COMPATIBILITY.md` §1.
- **Exception:** `/en/`, `/pl/`, `/en/privacy/` and `/pl/prywatnosc/` are fixed from the first vendor submission. Google checks the home page and the privacy policy before launch (`docs/redesign/APP-LAUNCH-SCOPE.md` §9), so changing one of them during or after the review could invalidate it.
