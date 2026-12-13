# BACKWARD_COMPATIBILITY.md

Protected contract surfaces of `lintel-web`. A change to any of them is deliberate, noted in the PR body, and follows the path below. Review skills check changes against this file; implementation skills warn when a change violates it. Source: `docs/specs/2026-11-06-landing-page.md` and `docs/specs/2026-12-12-site-redesign.md`. Sections 1 to 5 describe what is protected today; section 7 lists decided changes that are not built yet.

## 1. Public URLs and discovery

- **Surface:** `/en/`, `/pl/`, their canonical URLs on `https://lintelapp.com`, the `hreflang` set (`en`, `pl`, `x-default` to `/en/`), `sitemap.xml` entries, `robots.txt`, the localized 404, `/.well-known/security.txt`, OG and Twitter image URLs.
- **Breaking:** removing or renaming a published URL, changing a canonical, dropping a locale, changing trailing-slash behavior, changing an OG image path that was already shared.
- **Path:** add a redirect (`_redirects`), keep the old URL for at least one release cycle, update sitemap and hreflang in the same PR, and say so in the PR body. `/` answers with a 302 to `/en/` on purpose (a 301 would be hard to reverse); do not change it to 301 without a decision.

## 2. Release asset contract (consumed from the app repository)

- **Surface:** the site reads the latest non-draft, non-prerelease GitHub release and expects exactly one asset ending in `.dmg` and one ending in `.dmg.sha256` (`shasum -a 256` format). Names are matched by pattern, not hard-coded (today `Lintel.dmg`, `Lintel.dmg.sha256`). Decided change, not built yet: pre-releases will count (steps 0.2 and 0.10, [ADR 0005](docs/decisions/0005-betas-and-changelog.md); see §7).
- **Breaking (for the app repo):** publishing a release without either asset, changing the checksum format, renaming the repository without updating `GITHUB_REPO`.
- **Path:** an app-repo change to the release workflow is announced in the app repo's `BACKWARD_COMPATIBILITY.md` and here; the site degrades (snapshot fallback, SHA line hidden) instead of failing, except in the production build when the snapshot is older than the last tag by more than one release.

## 3. Build-time configuration

- **Surface:** environment variable names and meanings: `SITE_URL`, `SITE_LIVE`, `GITHUB_REPO`, `GITHUB_TOKEN`, `NOTARIZED`; the secret name `LINTEL_WEB_DISPATCH_TOKEN` (stored in the app repo; its release workflow uses it to ask this repository for a rebuild, [ADR 0002](docs/decisions/0002-hosting.md)).
- **Breaking:** renaming or changing the meaning of a variable; making `SITE_LIVE` default to on.
- **Path:** document the change in the PR body and in `AGENTS.md`, keep reading the old name for one release cycle, update the Cloudflare project settings in the same rollout.

## 4. Security headers and CSP

- **Surface:** the generated `_headers` (CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, cache rules) and the rule that there are no inline `style` attributes and no third-party origins. Decided clarification, not built yet: the style rule will allow Hum's script-set custom properties in the live DOM only (step 1.6, [ADR 0008](docs/decisions/0008-cssom-custom-properties.md); see §7).
- **Breaking:** loosening the CSP (`'unsafe-inline'`, new origins), enabling HSTS preload (hard to reverse), adding a cookie.
- **Path:** needs an ADR and an explicit owner decision; tightening is always allowed.

## 5. Content facts and claims

- **Surface:** `Fact` and `Claim` registries and the product statements they back (local first, encrypted at rest, what the agent does and does not change).
- **Breaking:** a statement that becomes false after a product change; promoting a `planned` claim to a normal section before it ships.
- **Path:** product changes that affect a claim update the registry in the same rollout; the launch audit must pass before launch (step 5.4 of the redesign spec; Phase 3.1 of the old spec).

## 6. Not protected

Internal component APIs, CSS class names, file layout under `components/` and `lib/`, demo fixtures. Change them freely inside the gate.

## 7. Decided changes, not built yet

From `docs/specs/2026-12-12-site-redesign.md`. Each step updates the section above that it changes, in the same pull request.

| Section | Change                                                                                                                                                                                                                                                                                        | Step           | Decision                                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------- |
| §1      | `/appcast.xml`, the app's update feed, is added and never renamed. **Merges next:** the published beta already asks for it                                                                                                                                                                    | 0.2            | Spec R12                                                              |
| §1      | `/client-metadata.json`, the app's OAuth Client ID Metadata Document, is added. Never moved or removed once an app release uses it (address: open question Q18)                                                                                                                               | 0.2b           | Spec R25                                                              |
| §1      | Polish pages get Polish slugs. `/pl/legal/` moves to `/pl/informacje-prawne/` with a 301. The home and privacy addresses are fixed from the first vendor submission, before `SITE_LIVE`                                                                                                       | 0.6            | [ADR 0004](docs/decisions/0004-localised-paths.md)                    |
| §2      | "Non-prerelease" goes: the newest published release with a `.dmg` counts, betas included. The button and the update feed choose releases by the same rule. `CHANGELOG.md` is read too. Step 0.2 does not say whether a beta is labelled; step 0.10 adds the label (default, open question Q2) | 0.2, 0.10      | [ADR 0005](docs/decisions/0005-betas-and-changelog.md)                |
| §3      | `RELEASE_STRICT` is added, `NOTARIZED` is removed, and a launch gate runs when `SITE_LIVE` is on. `SITE_LIVE` keeps its meaning, stays off by default and is set only by the owner                                                                                                            | 0.2, 0.8, 2.7b | [ADR 0010](docs/decisions/0010-shown-as-available-and-launch-gate.md) |
| §4      | `Cross-Origin-Opener-Policy` is dropped (owner, 2026-11-23; done in PR #9, 2026-12-13). One CSP per page, each allowing only that page's scripts                                                                                                                                              | 0.3, 0.5       | Spec R5                                                               |
| §4      | Clarification of the "no inline `style` attributes" rule: a DOM-only exception for Hum's custom properties. Served HTML stays at zero `style=` and the CSP does not change                                                                                                                    | 1.6            | [ADR 0008](docs/decisions/0008-cssom-custom-properties.md)            |
| §5      | Status `shipped-at-launch`, one claim per named product; the fact `uploads` and four old claims are retired                                                                                                                                                                                   | 0.7, 2.7b      | [ADR 0010](docs/decisions/0010-shown-as-available-and-launch-gate.md) |
