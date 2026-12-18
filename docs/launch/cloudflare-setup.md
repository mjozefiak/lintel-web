# Cloudflare setup (spec step 0.5) and cutover (step 3.2)

## Status (2026-11-06)

Done: Pages project `lintel-web` (direct upload), custom domains `lintelapp.com` and `www` (301 to the apex), proxied DNS records, first deploy, header and noindex verification. Everything is recorded in [ADR 0002](../decisions/0002-hosting.md). The site is public and `noindex`.

Previews: `.github/workflows/preview.yml` uploads every pull request from this repository (not from forks) to a preview deployment, with the same two secrets and `RELEASE_REPO`. The address is in the run summary, `curl -sSI <preview>/en/` shows `x-robots-tag: noindex`, and `SITE_LIVE` is never passed to it. Details: ADR 0002, "Preview deploys for pull requests".

Remaining, owner side:

1. Secrets `CLOUDFLARE_API_TOKEN` (Account > Cloudflare Pages > Edit) and `CLOUDFLARE_ACCOUNT_ID` so `.github/workflows/deploy.yml` can deploy; repository variables `RELEASE_REPO`, `NOTARIZED`.
2. In the app repository: secret `LINTEL_WEB_DISPATCH_TOKEN` so a release rebuilds the site.
3. Cutover (section 5): clear `claims-audit.md`, set `SITE_LIVE=1`, Search Console and Bing.

Sections 1 to 4 below are the original instructions for a Git-integrated project. The project was created as direct upload instead (reasons in the ADR), so skip the Git, build-command and deploy-hook parts; section 4 (verification) was done and passed.

Everything here needs the owner's Cloudflare account. The site builds to `out/` (static files plus the generated `_headers` and `_redirects`), so it runs on Cloudflare Pages or on Workers Static Assets unchanged. The site stays `noindex` until the cutover section.

## 1. Pages or Workers Static Assets

Cloudflare steers new projects to Workers Static Assets; Pages is still supported. Check on the day:

1. Cloudflare dashboard, Workers & Pages, Create. If "Pages" is offered and "Connect to Git" works, use Pages (simplest: `_headers` and `_redirects` are native).
2. If only Workers is offered, use Workers Static Assets with the same `out/` directory and the same two files (both are supported there). Record the choice and the reason in `docs/decisions/0002-hosting.md` (new ADR).
3. Confirm the current `_headers` limits in the official docs for the chosen product. The build enforces 100 rules and 2000 characters per line (`HEADERS_LIMITS` in `scripts/lib/headers.mjs`). If the docs say otherwise, change that constant and rebuild.

## 2. Create the project

- Source: GitHub repository `mjozefiak/lintel-web`, production branch `main`, preview deployments for pull requests on.
- Build command: `pnpm build`
- Output directory: `out`
- Node version: 24 (build variable `NODE_VERSION=24`). pnpm is provided via corepack: add build variable `ENABLE_EXPERIMENTAL_COREPACK=1` or set the install command to `corepack enable && pnpm install --frozen-lockfile`.
- Environment variables (Production and Preview):

| Variable       | Value                                                                     | Note                                                                                                                                                                                                                                                    |
| -------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`     | `https://lintelapp.com`                                                   | Canonical origin, used for canonical, hreflang, sitemap, OG.                                                                                                                                                                                            |
| `GITHUB_REPO`  | `<owner>/<app repo>` (repository variable `RELEASE_REPO` in `deploy.yml`) | The app repository whose releases carry the DMG and `appcast.xml` (`mjozefiak/lintel`). Unset: placeholder download data and no `/appcast.xml`; the deploy workflow refuses an empty `RELEASE_REPO`, and a manual deploy must set `GITHUB_REPO` itself. |
| `GITHUB_TOKEN` | read-only token (public repo: no scopes)                                  | Optional; raises the API rate limit. Secret, never in the repo.                                                                                                                                                                                         |
| `NOTARIZED`    | unset until the app is notarized, then `1`                                | Drops the Gatekeeper note.                                                                                                                                                                                                                              |
| `SITE_LIVE`    | **unset**                                                                 | Set to `1` only at the cutover. Unset means `noindex` everywhere and no `sitemap.xml`.                                                                                                                                                                  |

## 3. Deploy trigger (companion change C1)

Direct upload projects have no deploy hook. The app repository sends a `repository_dispatch` event `release-published` to this repository, which runs `deploy.yml`.

1. In the app repository add secret `LINTEL_WEB_DISPATCH_TOKEN`, a fine-grained personal access token limited to `lintel-web` with Contents: read and write (needed for `repository_dispatch`). The `release.yml` step that uses it sends the `release-published` event (a missing token or a failed dispatch is a warning, never fails the release).
2. Manual path: run a deploy from the dashboard or push to `main`.

## 4. Verify the preview (before any domain)

Use the `*.pages.dev` URL.

- Both languages: `/en/`, `/pl/`, `/en/legal/`, `/pl/informacje-prawne/`; an unknown path shows the bilingual 404 with status 404.
- Redirects: `curl -sI https://<preview>/pl/legal/` and the same without the final slash answer 301 with `location: /pl/informacje-prawne/`; `/` answers 302 with `location: /en/`; `/pl/vs/` is a 404.
- `curl -sI https://<preview>/en/`: one `content-security-policy` header (not summed from several rules), `strict-transport-security`, `x-content-type-options`, `referrer-policy`, `permissions-policy` (no `cross-origin-opener-policy`, on purpose, ADR 0001), `x-robots-tag: noindex, nofollow` (preview only), long `cache-control` on `/_next/static/*`, short on HTML.
- Browser console on every page: no CSP violations (the policy has no `unsafe-inline`; the inline scripts are allowed by hash). Locally the same check runs against `out/_headers` served by `node scripts/serve.mjs`; in CI `tests/e2e/seo.spec.ts` fails on any `securitypolicyviolation`.
- Noindex: the `x-robots-tag` header above and every page has `<meta name="robots" content="noindex, nofollow">` and the response has no `sitemap.xml` (404); `robots.txt` disallows all. `curl -s https://<preview>/robots.txt`.
- Release data: the Install section shows the real version, size and SHA-256 once `GITHUB_REPO` is set.
- Lighthouse on the preview URL (mobile and desktop): 100/100/100/100 expected; LCP at or under 1.2 s.

If a header differs from `out/_headers` (merged, truncated, or ignored), fix `scripts/postbuild.mjs` and record the finding in the ADR.

## 5. Cutover (only after `claims-audit.md` is cleared)

1. Pages project, Custom domains: add `lintelapp.com` (Cloudflare manages the DNS record when the zone is on Cloudflare). Add `www.lintelapp.com` and redirect it to the apex (Redirect Rule, 301, preserve path and query); `_redirects` already sends `/` to `/en/`.
2. Check HTTPS is active. HSTS is already sent by `_headers` (`max-age=31536000; includeSubDomains`, no preload); confirm no other subdomain of `lintelapp.com` needs plain HTTP before relying on `includeSubDomains`.
3. Set `SITE_LIVE=1` in Production variables only (never in Preview) and redeploy. Verify: `robots` is `index, follow`, `robots.txt` allows and lists the sitemap, `sitemap.xml` returns all four URLs with hreflang alternates, and Preview deployments are still `noindex`.
4. Rich Results Test on `/en/` and `/pl/`; URL Inspection live test.
5. Google Search Console: add the domain property (DNS TXT), submit `https://lintelapp.com/sitemap.xml`. Bing Webmaster Tools: import from Search Console or verify by DNS, submit the sitemap.
6. App repo: C2 PR retires the old landing (`docs/index.html`, `pages.yml`, GitHub Pages off, AGENTS.md row), merged only after steps 1 to 4 pass.

Rollback: unset `SITE_LIVE` and redeploy (pages go `noindex` again; ask Search Console to remove URLs if they were already indexed).

## 6. A week after launch

Search Console coverage and Core Web Vitals (field data when available), a broken-link check, and publish a test release to confirm the deploy hook rebuilds the site end to end.
