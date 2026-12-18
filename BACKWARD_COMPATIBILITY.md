# BACKWARD_COMPATIBILITY.md

Protected contract surfaces of `lintel-web`. A change to any of them is deliberate, noted in the PR body, and follows the path below. Review skills check changes against this file; implementation skills warn when a change violates it. Source: `docs/specs/2026-11-06-landing-page.md` and `docs/specs/2026-12-12-site-redesign.md`. Sections 1 to 5 describe what is protected today; section 7 lists decided changes that are not built yet.

## 1. Public URLs and discovery

- **Surface:** `/en/`, `/pl/`, `/en/legal/`, `/pl/informacje-prawne/`, their canonical URLs on `https://lintelapp.com`, the `hreflang` set (`en`, `pl`, `x-default` to `/en/`), `sitemap.xml` entries, `robots.txt`, the localized 404, `/.well-known/security.txt`, OG and Twitter image URLs.
- **Localised paths ([ADR 0004](docs/decisions/0004-localised-paths.md)):** `content/pages.ts` names every page and its English and Polish path; only pages with `published: true` exist. `/pl/legal/` moved to `/pl/informacje-prawne/` in step 0.6 of the redesign. The old address answers with a permanent redirect (301), with and without the final slash, and in the two `index` forms (`/pl/legal/index` and `/pl/legal/index.html`). The slug of a page that is not published yet can still change before `SITE_LIVE`, with one exception: `/en/`, `/pl/`, `/en/privacy/` and `/pl/prywatnosc/` are fixed from the first vendor submission.
- **Update feed:** `/appcast.xml` is the app's signed update feed. `scripts/postbuild.mjs` copies the uploaded `appcast.xml` asset byte for byte, following the release window in §2. If the download release has no uploaded feed, an older signed feed can preserve updates for installed apps. With no eligible feed the URL is a 404. Once the app ships with this URL it is never renamed or removed.
- **Breaking:** removing or renaming a published URL, changing a canonical, dropping a locale, changing trailing-slash behavior, changing an OG image path that was already shared.
- **Path:** add a redirect (`_redirects`), keep the old URL for at least one release cycle, update sitemap and hreflang in the same PR, and say so in the PR body. `/` answers with a 302 to `/en/` on purpose (a 301 would be hard to reverse); do not change it to 301 without a decision.

## 2. Release asset contract (consumed from the app repository)

- **Surface:** the download button points at the newest **published** GitHub release (by `published_at`) that has a `.dmg` asset (state `uploaded`, and the same for the `.dmg.sha256`): drafts are excluded and **pre-releases are included**. The release is expected to carry one asset ending in `.dmg` and one ending in `.dmg.sha256` (`shasum -a 256` format); names are matched by pattern, not hard-coded (today `Lintel.dmg`, `Lintel.dmg.sha256`). GitHub's `releases/latest` is never used (it skips pre-releases).
- **Protected rule (owner decision of 2026-11-21):** `scripts/lib/releases.mjs` sorts releases by `published_at` across up to five GitHub API pages. The feed starts at the release selected for the download and can fall back to an older release. A newer release carrying only the feed cannot advance the feed past the download. Changing this relationship needs an owner decision.
- **Release notes:** the download labels pre-releases “Beta” in both locales (Q2 default). The changelog reads the uploaded `CHANGELOG.md` of the selected download release. A missing or unreadable changelog yields an empty state and a warning, including with `RELEASE_STRICT=1`.
- **Breaking (for the app repo):** publishing a release without either asset, changing the checksum format, renaming the repository without updating `GITHUB_REPO`.
- **Path:** an app-repo change to the release workflow is announced in the app repo's `BACKWARD_COMPATIBILITY.md` and here; the site degrades (snapshot fallback, SHA line hidden) instead of failing, with one exception: with `RELEASE_STRICT=1` (set by `deploy.yml`) an API, network or format error while reading the releases fails the build, so production does not substitute the committed snapshot on a release-data error. "No published release has a `.dmg` yet" still uses the snapshot in strict mode.

## 3. Build-time configuration

- **Surface:** environment variable names and meanings: `SITE_URL`, `SITE_LIVE`, `GITHUB_REPO`, `GITHUB_TOKEN`, `NOTARIZED`, `RELEASE_STRICT`, `NEXT_PUBLIC_SITE_DESIGN`; the dispatch token secret name `LINTEL_WEB_DISPATCH_TOKEN` (stored in the app repo: a fine-grained personal access token limited to `lintel-web` that sends the `repository_dispatch` event `release-published`; direct upload projects have no deploy hook, [ADR 0002](docs/decisions/0002-hosting.md)).
- **`NEXT_PUBLIC_SITE_DESIGN`** (ALT-06a): `v7` builds the redesign; unset or any other value builds the look that production has today (a dark page, one `theme-color` tag, `color-scheme: dark`, the old theme button, a 404 page without a script). It is read in one place, `lib/design.ts`. Default: the old look. `preview.yml` and the test jobs of `ci.yml` set `v7`; `deploy.yml` never does. It says nothing about indexing, which stays `SITE_LIVE`. It is temporary: step 5.5 removes it with the old look.
- **Breaking:** renaming or changing the meaning of a variable; making `SITE_LIVE` default to on; making `NEXT_PUBLIC_SITE_DESIGN` default to `v7`, or setting it in `deploy.yml`, before the launch (step 5.5).
- **Path:** document the change in the PR body and in `AGENTS.md`, keep reading the old name for one release cycle, update the Cloudflare project settings in the same rollout. Switching production to the new look is part of the launch (step 5.5), not a side effect of another change.

## 4. Security headers and CSP

- **Surface:** the generated `_headers` (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, cache rules; `Cross-Origin-Opener-Policy` is left out on purpose, ADR 0001 update 2026-11-23) and the rule that there are no inline `style` attributes and no third-party origins.
- **One CSP per page ([ADR 0003](docs/decisions/0003-csp-per-page.md)):** every response carries exactly one policy, and a page's policy allows the hashes of that page's inline scripts and no others. The `/*` rule holds the policy of the 404 page, which answers any unknown URL; each page's rule removes it with `!` and sets its own. The build fails above 100 rules or 2,000 characters in a line (Cloudflare's limits) and warns from 90 rules. One exception: a percent-encoded page URL such as `/%65n/` serves the page under the 404 policy, which blocks its scripts (see "Known limit" in [ADR 0003](docs/decisions/0003-csp-per-page.md)).
- **Breaking:** loosening the CSP (`'unsafe-inline'`, new origins, a page that allows another page's scripts), two policies on one response, enabling HSTS preload (hard to reverse), adding a cookie.
- **Path:** needs an ADR and an explicit owner decision; tightening is always allowed.

## 5. Content facts and claims

- **Surface:** `Fact` and `Claim` registries and the product statements they back (local first, encrypted at rest, what the agent does and does not change).
- **Breaking:** a statement that becomes false after a product change; promoting a `planned` claim to a normal section before it ships.
- **Path:** product changes that affect a claim update the registry in the same rollout; the launch audit must pass before launch (step 5.4 of the redesign spec; Phase 3.1 of the old spec).

## 6. Not protected

Internal component APIs, CSS class names, file layout under `components/` and `lib/`, demo fixtures. Change them freely inside the gate.

## 7. Decided changes, not built yet

From `docs/specs/2026-12-12-site-redesign.md`. Each step updates the section above that it changes, in the same pull request.

| Section | Change                                                                                                                                                                     | Step      | Decision                                                              |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------- |
| §1      | `/client-metadata.json`, the app's OAuth Client ID Metadata Document, is added. Never moved or removed once an app release uses it (address: open question Q18)            | 0.2b      | Spec R25                                                              |
| §3      | `NOTARIZED` is removed, and a launch gate runs when `SITE_LIVE` is on. `SITE_LIVE` keeps its meaning, stays off by default and is set only by the owner                    | 0.8, 2.7b | [ADR 0010](docs/decisions/0010-shown-as-available-and-launch-gate.md) |
| §3      | `NEXT_PUBLIC_SITE_DESIGN` is added (default: the old look) and is removed again when the redesign launches                                                                 | 5.5       | ALT-06a, decided 2026-12-18                                           |
| §4      | Clarification of the "no inline `style` attributes" rule: a DOM-only exception for Hum's custom properties. Served HTML stays at zero `style=` and the CSP does not change | 1.6       | [ADR 0008](docs/decisions/0008-cssom-custom-properties.md)            |
| §5      | Status `shipped-at-launch`, one claim per named product; the fact `uploads` and four old claims are retired                                                                | 0.7, 2.7b | [ADR 0010](docs/decisions/0010-shown-as-available-and-launch-gate.md) |
