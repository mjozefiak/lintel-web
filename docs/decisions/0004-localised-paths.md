# ADR 0004: Polish slugs with a per-locale path map

Status: accepted (owner decision of 2026-12-12). Implemented by step 0.6 of the [redesign spec](../specs/2026-12-12-site-redesign.md): the registry holds all 33 pages, of which home and legal are published. Each later page step publishes its own page.

## Context

The redesign grows the site to 33 pages per language. Every slug becomes a protected URL once `SITE_LIVE` is set, so the choice has to be made before launch. SHAPE proposed English slugs in both languages (`docs/redesign/SHAPE-v6.md:7`, `:16`, `:524` (Q13, review N4) and `:547`). This decision overrides those lines.

## Decision

- Polish pages use Polish slugs, for example `/pl/porownania/dyktowanie-macos/` for `/en/vs/apple-dictation/`.
- The canonical list of pages and both slugs is `docs/redesign/prototypes/v7/tools/sitemap-table.md` (source: `prototypes/v7/src/sitemap.mjs`). `tests/unit/pages.test.ts` compares the registry `content/pages.ts` with it, and the route folders with the registry.
- A page is identified by its id, not its path. `pathFor(locale, pageId)` (`content/pages.ts`, re-exported by `lib/seo.ts`) is the only function that builds a page URL; canonical, `hreflang`, sitemap, breadcrumbs and the language link use it, and `llms.txt` will (step 5.1).
- Routes are thin files in `app/en/` and `app/pl/` over shared templates, in place of `app/[locale]/`.

## Why

Polish search queries get a keyword in the URL. The spec's scratch build (2026-12-12) showed that separate per-locale folders give each page only its own CSS and JavaScript, with the right `lang`, canonical and `hreflang`. One catch-all route sent every template's CSS and JavaScript to every page.

## Consequences

- `/pl/legal/` is the only published URL that moves. It answers with a 301 to `/pl/informacje-prawne/`, with and without the final slash, and in the two `index` forms (`/pl/legal/index` and `/pl/legal/index.html`) (`buildRedirects` in `scripts/lib/headers.mjs`, `BACKWARD_COMPATIBILITY.md` §1). Cloudflare matches each form separately, so each has its own line. An encoded form (`/p%6C/legal/`, `/pl%2Flegal/`, `/pl/legal%2F`) matches no rule, since Cloudflare decodes a path to find a file but not to match a rule (ADR 0003, "Known limit"). Without a file it answered 404, which the old page never did, so `scripts/postbuild.mjs` writes a stub at `pl/legal/index.html`: no script, no `style` attribute, a canonical and a `meta refresh` to the new address. It has no rule of its own and is served under the `/*` policy, which its markup fits. It is the only HTML file in the export that is not a page of the registry, and the build names it (`MOVED_PAGES`). The query string is lost on that hop; the four ordinary forms keep it.
- `/en/`, `/pl/`, `/en/legal/` and the `/` redirect stay.
- A path of the other language (`/pl/vs/`, `/en/porownania/`) answers 404.
- Slugs can still change until `SITE_LIVE`. After that, each is protected by `BACKWARD_COMPATIBILITY.md` §1.
- **Exception:** `/en/`, `/pl/`, `/en/privacy/` and `/pl/prywatnosc/` are fixed from the first vendor submission. Google checks the home page and the privacy policy before launch (`docs/redesign/APP-LAUNCH-SCOPE.md` §9), so changing one of them during or after the review could invalidate it.

## Checked on the deployed preview (2026-12-13)

- Cloudflare Pages keeps the query string on `_redirects` redirects (confirmed on the preview 2026-12-13 with `/pl/legal/?theme=light`); `scripts/serve.mjs` matches this behavior.
