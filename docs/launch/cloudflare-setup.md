# Cloudflare setup (spec step 0.5) and cutover (step 3.2)

## Status (2026-11-06)

Done: Pages project `lintel-web` (direct upload), custom domains `lintelapp.com` and `www` (301 to the apex), proxied DNS records, first deploy, header and noindex verification. Everything is recorded in [ADR 0002](../decisions/0002-hosting.md). The site is public and `noindex`.

Previews: `.github/workflows/preview.yml` uploads every pull request from this repository (not from forks) to a preview deployment, with the same two secrets and `RELEASE_REPO`. The address is in the run summary, `curl -sSI <preview>/en/` shows `x-robots-tag: noindex`, and `SITE_LIVE` is never passed to it. Details: ADR 0002, "Preview deploys for pull requests".

Remaining, owner side:

1. Secrets `CLOUDFLARE_API_TOKEN` (Account > Cloudflare Pages > Edit) and `CLOUDFLARE_ACCOUNT_ID` so `.github/workflows/deploy.yml` can deploy; repository variables `RELEASE_REPO`, `NOTARIZED`.
2. In the app repository: secret `LINTEL_WEB_DISPATCH_TOKEN` so a release rebuilds the site.
3. Cutover (section 5): clear `claims-audit.md`, set `SITE_LIVE=1`, Search Console and Bing.

The GitHub workflow builds the static site into `out/` and uploads it to the existing Pages project. Section 4 records the checks for that deployment.

## 1. Pages project

Use the Cloudflare dashboard to manage the direct-upload project `lintel-web` and its custom domains. GitHub Actions handles uploads.

## 2. Configure GitHub Actions

Set the deploy secrets and repository variables in `mjozefiak/lintel-web`. The workflow uses Node 24, runs `pnpm build`, and uploads `out/` to Cloudflare Pages.

| Setting                                         | Value                                                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions secrets for uploading to the Pages project.                                                |
| `RELEASE_REPO`                                  | Set to `mjozefiak/lintel`. The workflow passes it as `GITHUB_REPO` to read the installer and update feed. |
| `NOTARIZED`                                     | Set to `1` to hide the Gatekeeper note once the app is notarized.                                         |
| `SITE_LIVE`                                     | Leave unset until cutover. The site is then `noindex` and omits the sitemap.                              |
| `SITE_DESIGN`                                   | Leave unset: the new look. `legacy` brings the old look back (section 5); any value but `v7` does.        |

## 3. Deploy trigger (companion change C1)

Direct upload projects have no deploy hook. The app repository sends a `repository_dispatch` event `release-published` to this repository, which runs `deploy.yml`.

1. In the app repository add secret `LINTEL_WEB_DISPATCH_TOKEN`, a fine-grained personal access token limited to `lintel-web` with Contents: read and write (needed for `repository_dispatch`). The `release.yml` step that uses it sends the `release-published` event (a missing token or a failed dispatch is a warning, never fails the release).
2. For a manual upload, open GitHub Actions → Deploy → Run workflow, choose `main`, and run it (`deploy.yml` via `workflow_dispatch`). A push to `main` also triggers the workflow.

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
3. Set the GitHub repository variable `SITE_LIVE` to `1` and run the Deploy workflow on `main`. Verify: `robots` is `index, follow`, `robots.txt` allows and lists the sitemap, `sitemap.xml` returns all four URLs with hreflang alternates, and Preview deployments are still `noindex`.
4. Rich Results Test on `/en/` and `/pl/`; URL Inspection live test.
5. Google Search Console: add the domain property (DNS TXT), submit `https://lintelapp.com/sitemap.xml`. Bing Webmaster Tools: import from Search Console or verify by DNS, submit the sitemap.
6. App repo: C2 PR retires the old landing (`docs/index.html`, `pages.yml`, GitHub Pages off, AGENTS.md row), merged only after steps 1 to 4 pass.

Rollback: unset the GitHub repository variable `SITE_LIVE` and run the Deploy workflow on `main` (pages go `noindex` again; ask Search Console to remove URLs if they were already indexed).

### Back to the old look

Production has the new look since 2026-12-24, still `noindex`. The old look comes back without a commit, in about two minutes:

```sh
gh variable set SITE_DESIGN --repo mjozefiak/lintel-web --body legacy && gh workflow run deploy.yml --repo mjozefiak/lintel-web --ref main
```

Every later deploy keeps the old look while the variable is set. To return to the new look: `gh variable delete SITE_DESIGN --repo mjozefiak/lintel-web`, then run the same workflow. The pages that only the new look has (features, comparisons, Docs and others) answer 404 in the old one; `/en/`, `/pl/`, both legal pages and `/appcast.xml` exist in both. If GitHub Actions is down or the deploy stops at a check, use "Rollback" in the Pages project ([ADR 0002](../decisions/0002-hosting.md)), but the update feed then comes from that older deployment.

## 6. A week after launch

Search Console coverage and Core Web Vitals (field data when available), a broken-link check, and publish a test release to verify that the app’s `release-published` dispatch runs `deploy.yml` and uploads a fresh build to Cloudflare Pages.
