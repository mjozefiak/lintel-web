# ADR 0002: Hosting on Cloudflare Pages (direct upload)

Status: accepted, 2026-11-06. Live (noindex) at https://lintelapp.com.

## Decision

Host the static export (`out/`, with the generated `_headers` and `_redirects`) on **Cloudflare Pages**, in a **direct upload** project named `lintel-web` (account `3d380414c43e2b8add8dff9263cba141`, production branch `main`), deployed by `.github/workflows/deploy.yml`.

## Why Pages and not Workers Static Assets

`cf pages projects create` still works on a new account, `_headers` and `_redirects` are native to Pages, and the export needs no Worker code. Workers Static Assets would take the same files, so this stays reversible; revisit if Cloudflare retires Pages.

## Why direct upload and not Git integration

Git integration needs the Cloudflare GitHub app authorized in the dashboard, which the CLI cannot do, and it builds on Cloudflare's image where the build needs a pinned Node/pnpm and a release-data token. Building in GitHub Actions keeps one build environment (the same as CI), lets the app repo trigger a rebuild with `repository_dispatch` (no deploy hook exists for direct upload projects), and keeps `SITE_LIVE`, `RELEASE_REPO` and `NOTARIZED` as GitHub repository variables.

## What is set up

- Pages project `lintel-web`, `lintel-web.pages.dev`; custom domains `lintelapp.com` and `www.lintelapp.com`.
- DNS (zone `lintelapp.com`, active): proxied `CNAME` records `lintelapp.com` and `www` pointing to `lintel-web.pages.dev`.
- Zone redirect rule (phase `http_request_dynamic_redirect`): `www.lintelapp.com` to `https://lintelapp.com` with 301, path and query kept. Plain `http` is redirected to https by Cloudflare.
- `/` redirects to `/en/` through `_redirects` (302).
- First deploy done by hand: `wrangler pages deploy out --project-name lintel-web --branch main`.
- `SITE_LIVE` is unset, so every page is `noindex`.

## Verification (2026-11-06, production and `*.pages.dev`)

- `/en/`, `/pl/`, `/en/legal/`, `/pl/legal/` return 200; `/nope` returns 404 with the bilingual page; `/sitemap.xml` returns 404; `robots.txt` is `Disallow: /`.
- Exactly one `content-security-policy` header on a page (the per-page rules are not merged), plus `strict-transport-security`, `x-content-type-options`, `referrer-policy`, `permissions-policy`, `cross-origin-opener-policy` (COOP was removed later, on 2026-11-23, see ADR 0001); `x-robots-tag: noindex, nofollow` and the robots meta tag.
- No CSP violation in the browser console.
- Lighthouse mobile: accessibility 100, best practices 100, SEO 66. The only failing SEO audit is "page is not blocked from indexing", expected until `SITE_LIVE=1`.
- `www` returns 301 to the apex with path and query.

## Deploys

`deploy.yml` runs on push to `main`, on `repository_dispatch` of type `release-published` (sent by the app repository's release workflow) and by hand. It runs lint, typecheck and unit tests, builds with `SITE_URL=https://lintelapp.com`, checks the byte budgets and uploads with a pinned `wrangler`. It needs two repository secrets; without them it prints a notice and ends green, so merging this change is safe before they exist. The full e2e and Lighthouse gates stay in `ci.yml` on pull requests.

## Preview deploys for pull requests

`preview.yml` runs on `pull_request` (never `pull_request_target`) for branches of this repository; pull requests from forks are skipped. It builds with `GITHUB_REPO` from `RELEASE_REPO` and uploads with `wrangler pages deploy --branch <head branch>`, never `main`, the production branch. The address is in the run summary: one URL per commit, and `<branch>.lintel-web.pages.dev` (Cloudflare shortens and normalizes the branch name) for the latest one.

- The build never gets `SITE_LIVE`, so a preview is always `noindex`. Previews are public to anyone who has the address.
- `RELEASE_STRICT` is not set. Production sets it so that a deploy never replaces the live site with the placeholder download next to a newer update feed; a preview replaces nothing and no installed app reads its feed. When the download data cannot be read, the preview shows the snapshot and the build log says so (the update feed step still fails the build on a GitHub error).
- The upload job uses the same two Cloudflare secrets as the deploy, and the token permission **Cloudflare Pages > Edit** covers both. The pull request's code is built in a separate job that has neither; the upload job takes the built `out/` as a run artifact and runs no repository code. The secrets reach only the upload step, but anyone who can push a branch here can change the workflow, so push access means access to the token. Dependabot runs get no secrets and end green without a preview.
- Nothing deletes old previews; remove them in the Pages project, Deployments.

## Update feed and deploy guards

`/appcast.xml` is the `appcast.xml` asset of the release chosen for the download, the newest published one; it never comes from another release, and a newest release without an uploaded feed stops a strict build (a rule proposed, awaiting the owner (by the orchestrating agent, L0, on 2026-12-18), stricter than the owner decision of 2026-11-21 that let the feed fall back and stays the protected rule until the owner answers; `BACKWARD_COMPATIBILITY.md` §2). It is written byte for byte by `scripts/postbuild.mjs` (see `BACKWARD_COMPATIBILITY.md` §2 and [ADR 0005](0005-betas-and-changelog.md)). `deploy.yml` guards it: it runs only from `main` (a manual run from another branch does not deploy), fails when `RELEASE_REPO` is empty, and before the upload probes `https://lintelapp.com/appcast.xml`: with no `out/appcast.xml` in the build, a 200 with XML fails the deploy so a live feed is never dropped, and so does a probe that cannot tell (a network error, a timeout, or a status other than 200 or 404): retry the deploy, or run it by hand with `allow_feed_removal` if the feed must disappear. With a feed in the build, or with `allow_feed_removal`, an inconclusive probe only warns. A manual build or `wrangler` deploy outside the workflow must set `GITHUB_REPO=mjozefiak/lintel` itself, or the build has no feed.

## Owner actions

1. Create a Cloudflare API token: My Profile, API Tokens, Create Custom Token, permission **Account > Cloudflare Pages > Edit**, account resources limited to this account. Add it as repository secret `CLOUDFLARE_API_TOKEN` and the account id above as `CLOUDFLARE_ACCOUNT_ID`.
2. Repository variables (Settings, Variables): `RELEASE_REPO=mjozefiak/lintel` (`owner/name` of the app repository; **required**: the deploy fails with an error while it is empty, because without it the build has no download data and no update feed; the agent that wrote this did not set it), `NOTARIZED=1` once the app is notarized. `SITE_LIVE=1` only at the launch cutover.
3. In the app repository: secret `LINTEL_WEB_DISPATCH_TOKEN`, a fine-grained personal access token limited to `lintel-web` with Contents: read and write (needed for `repository_dispatch`).

## Rollback

Redeploy a previous build: Pages project, Deployments, choose an earlier deployment, "Rollback". To take the site down: remove the custom domains from the project and delete the two proxied `CNAME` records. To make the site noindex again after launch: unset the `SITE_LIVE` variable and rerun the deploy workflow.

## Consequences

- Direct upload has no Git integration, so preview deployments come from `preview.yml` (above). The PR checks stay in `ci.yml`.
- The Cloudflare token lives in GitHub secrets; rotate it from the Cloudflare dashboard.
