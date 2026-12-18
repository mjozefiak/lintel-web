# ADR 0003: One CSP per page

Status: accepted, 2026-12-13; the deployed check below **passed**. Basis: requirement R5 and "Inline scripts and the per-page CSP" in the [redesign spec](../specs/2026-12-12-site-redesign.md), step 0.5. It supersedes item 1 ("One CSP rule for the whole site") of "Update 2026-11-06" in [ADR 0001](0001-stack-and-budgets.md): that decision held because a second rule adds a policy, and `!` removes the first one.

## Context

A page has three short inline scripts shared by all pages, plus its own React payload. The payload's hash differs on every page. One `/*` rule with the hashes of all pages therefore grows with each page: the spec's scratch build passed Cloudflare's limit of 2,000 characters per line at the 30th of 68 HTML files. It also allows every page the scripts of all others.

Cloudflare Pages sends the same root `404.html` for any unknown path, so its policy cannot be tied to a path. It also joins the values when several matching rules set one header, and a browser enforces every policy in a joined CSP.

## Decision

`scripts/postbuild.mjs` generates `_headers` like this:

- `/*` comes first. It holds the policy of `404.html` and all other security headers.
- Each page, and `/`, has one rule after it. The rule removes the policy with `! Content-Security-Policy`, sets one with only that page's script hashes, and sets `Cache-Control`.
- The directives do not change, only the list of hashes. There is no `'unsafe-inline'`, no `'unsafe-eval'` and no new origin. This is a tightening under `BACKWARD_COMPATIBILITY.md` §4.
- The build fails above 100 rules or above 2,000 characters in a line, and warns from 90 rules. Cloudflare itself skips what is over the limit without failing the deploy.
- The build fails on an HTML file that is neither an `index.html` nor the root `404.html`. Cloudflare serves `x.html` at `/x`, where no page rule would match.
- The build fails when the export lacks `404.html`, the root `index.html` or a published page of the registry (`content/pages.ts`, read with plain Node), and when it holds any other HTML file than those and the stub of a moved page (ADR 0004). Without the root `index.html`, `/` would get the 404 policy and no cache rule. A page that is not published must not reach production by accident: it would otherwise get a CSP rule and go live. A page without inline scripts is still valid.
- The build fails on a page below a static folder that has its own `Cache-Control` rule (`/_next/static/`, `/icons/`, `/og/`; the list is `STATIC_FOLDERS` in `scripts/lib/headers.mjs`). Such a page would match its page rule and the folder's rule, and Cloudflare would join two `max-age` values.

`parseHeaders` and `headersFor` (`scripts/lib/headers.mjs`) model the `!` rule, so `scripts/serve.mjs` and the tests see the same headers.

## What is known about Cloudflare (checked 2026-12-13)

| Question                                           | Answer                                                                                                                                                                        | Source                                                                                                                                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| May one rule remove a header and set it again?     | Yes. Rules apply in file order, so the narrower rule must come after the broader one                                                                                          | [Headers documentation](https://developers.cloudflare.com/pages/configuration/headers/#detach-a-header)                                                                                            |
| What are the limits?                               | 100 rules, 2,000 characters per line including spaces                                                                                                                         | Same page, and [Limits](https://developers.cloudflare.com/pages/platform/limits/)                                                                                                                  |
| Does order inside a rule matter?                   | No. A rule's removals run before its own values are set                                                                                                                       | `attachHeaders` in [`pages-shared/asset-server/handler.ts`](https://github.com/cloudflare/workers-sdk/blob/4bdaacb4b8dd9ed85df1b3b2ff3653758be82178/packages/pages-shared/asset-server/handler.ts) |
| Does a redirect (`/`) get the headers of its path? | By the source, yes: headers are added to every response below status 500. The documentation says only that "the redirect takes priority". The browser runs nothing from a 302 | Same file                                                                                                                                                                                          |
| Does a 404 get them?                               | By the source, yes, by the requested path, and its `Cache-Control` becomes `no-store`. The local server does the same                                                         | Same file                                                                                                                                                                                          |

The source is the public code, not proof of what production runs.

## Deployed check (passed 2026-12-13)

The deployed preview of step 0.5 met all of the conditions above; the fallback below was not needed. The [branch alias](https://feat-redesign-stage-3.lintel-web.pages.dev) and the [commit preview](https://71f8a797.lintel-web.pages.dev) gave identical results, and CI run 49099427717 and Preview run 49099427702 both succeeded on `bc684ae`. On every path checked, a page and an unknown URL alike answered with exactly one **policy** (not merely one header line), the browser reported no violation anywhere, and `/` answered 302 to `/en/`. The table is a sample of the gate report's 14 rows; the remaining rows agree.

| Path                    | Status | Location     | Policies | Equals `out/_headers` | Cache-Control                        |
| ----------------------- | ------ | ------------ | -------- | --------------------- | ------------------------------------ |
| `/`                     | 302    | `/en/`       | 1        | yes                   | `public, max-age=0, must-revalidate` |
| `/en/`                  | 200    |              | 1        | yes                   | `public, max-age=0, must-revalidate` |
| `/pl/legal/`            | 200    |              | 1        | yes                   | `public, max-age=0, must-revalidate` |
| `/en`                   | 308    | `/en/`       | 1        | yes                   | none                                 |
| `/pl/legal`             | 308    | `/pl/legal/` | 1        | yes                   | none                                 |
| `/en/index.html`        | 308    | `/en/`       | 1        | yes                   | none                                 |
| `/404`                  | 200    |              | 1        | yes (404 policy)      | `public, max-age=0, must-revalidate` |
| `/no-such-page/`        | 404    |              | 1        | yes (404 policy)      | `no-store`                           |
| `/_next/static/nope.js` | 404    |              | 1        | yes (404 policy)      | `no-store`                           |

"Equals" was checked against a local rebuild with CI's build inputs (`GITHUB_REPO`, `NOTARIZED`, `SITE_URL`); it differs from the deployed HTML only in the build ID, which was substituted before comparing.

Found on the preview, worth recording:

- `/404` answers 200 on Cloudflare, while the local server answers 404. The served policy is the 404 page's, so the result is correct.
- Cloudflare adds `access-control-allow-origin: *`, `report-to` and `nel` on its own, also on production `lintelapp.com` today. They do not come from this decision.
- `/en` and `/pl/legal` answer 308 to the slash form and `/en/index.html` answers 308 to `/en/`, as `scripts/serve.mjs` does.
- Repeated slashes do not redirect. Cloudflare joins them first, so `//en/` and `/pl//legal/` answer 200 with the page's own policy, and `/pl//legal` answers 308 to `/pl/legal/`. Checked on the commit preview `71f8a797`; production `lintelapp.com` answers 200 as well. `scripts/serve.mjs` does the same.
- Percent-encoded page URLs (`/%65n/`, `/pl%2Flegal/`, `/pl/legal%2F`) answered 200 with the 404 page's policy, so the browser blocked the page's scripts. See the known limit below.

**Fallback if it fails:** after the build, move each page's payload script into a same-origin file. Every page then shares the same few hashes, and one `/*` rule is enough.

## Known limit: percent-encoded page URLs

A page URL with an encoded letter and a trailing slash, such as `/%65n/`, answers 200 with the 404 page's policy, so the browser blocks the page's inline scripts. The same holds for the encoded forms of the old `/pl/legal/` (`/p%6C/legal/`, `/pl%2Flegal/`, `/pl/legal%2F`), which would be 404s once the page moved; a stub file at `pl/legal/index.html` (ADR 0004) answers them, and it has no scripts to block. Nothing on the site links to such a URL, and the policy there is too strict, never too loose. With one policy for the whole site, as before this decision, `/%65n/` worked.

Cloudflare decodes a path to find the file, but matches `_headers` and `_redirects` against the path as sent. No probed pattern matches only the encoded form of a letter (probed on a preview, commit `f96ff35`, 2026-12-13):

- An encoded letter in a rule is decoded first: the rule `/q7/%6C` matched a request for `/q7/l` and not one for `/q7/%6C`.
- A rule with a bare `%` before a placeholder or a splat matched nothing. `wrangler pages dev` does apply such rules, so it is no proof here.
- A whole-segment placeholder does match an encoded segment: the rule `/q8/:x/` answered a request for `/q8/%6C/` with a 302. It also matches the page's plain address, so it cannot be used without an exemption for every real page.

**Consequence.** What the visitor loses is interactivity, not only the scripts: the theme control does not respond, a saved light theme is not applied (the page stays dark), and React cannot hydrate (error #412 in Chromium). The page text is shown. Measured on the deployed preview of `b7de44f` against production, which still had one policy: `/en/` had no violation and the theme switched, while `/%65n/` had 7 violations, `/pl%2Flegal/` and `/pl/legal%2F` 4 each, and the theme did not switch.

**Decision (2026-12-18).** The limit is accepted by the orchestrator (technical decision, 2026-12-18; the owner can reverse it). It is a tightening, not a loosening: the policy is too strict there, never too loose. The two other ways, the fallback (option 2) and a Pages Function or a zone rule (option 3), are not done. The limit is measured, not hidden: `tests/e2e/seo.spec.ts` (`@deployed`) checks that these URLs answer 200 with exactly one policy, equal to the 404 page's and without `'unsafe-inline'`, show the page's `h1` and report violations. If someone lifts the limit, that test fails and is rewritten to "no violation". Reversing the decision means doing option 2 or 3 and writing a new ADR.

A broader header rule would have to allow the scripts of several pages, which loosens the CSP. Considered and not tried: a `200` self-rewrite for each real page, then a redirect for every other slashed path; if an exemption did not apply, that page would redirect in a loop. What could work, each needing its own decision: the fallback above (no inline payload, so one policy fits all pages), or a Pages Function or a zone rule that redirects to the decoded URL.

## Deployed regression test

The `csp` job of `preview.yml` repeats this check for every pull request. After the upload it runs the tests tagged `@deployed` in `tests/e2e/seo.spec.ts` against the preview of that commit (`E2E_BASE_URL`): every page of the registry in both locales, an unknown URL, the redirects, repeated slashes and the percent-encoded page URLs of the known limit. It compares each served policy with the hashes in the uploaded export and fails on any violation in the browser, with one exception: the percent-encoded page URLs of the known limit. For each of them (`/%65n/`, `/%65n/legal/`, `/p%6C/`, `/p%6C/informacje-prawne/`) it requires 200 with no redirect, the 404 page's policy, the canonical and the h1 of the page it decodes to, a reported violation of the inline script (`script-src-elem inline`) and a theme button that does nothing, so a wrong page or a loosened policy fails it. The three encoded forms of the old `/pl/legal/` must answer with the stub (canonical `/pl/informacje-prawne/`, no script) and reach the new page with no violation. It has no secrets. When nothing was uploaded (no Cloudflare secrets), it is skipped.

## Consequences

- Rules today: `/*`, `/`, four pages and three static folders, so 9, or 10 with `/appcast.xml`. With 66 pages it is 71, and 73 with `/appcast.xml` and `/client-metadata.json` (step 0.2b). That leaves room for 27 more pages.
- A static file, such as an image, carries the policy of the 404 page. It runs no scripts, so this has no effect.
- A URL that serves a page without a rule of its own would get the 404 page's policy, and the browser would block that page's payload. `tests/e2e/seo.spec.ts` compares the served policy of every built page with the hashes in its own HTML.
