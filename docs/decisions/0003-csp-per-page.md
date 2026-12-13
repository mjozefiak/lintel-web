# ADR 0003: One CSP per page

Status: accepted, 2026-12-13, **on condition of the deployed check below**. Basis: requirement R5 and "Inline scripts and the per-page CSP" in the [redesign spec](../specs/2026-12-12-site-redesign.md), step 0.5. It supersedes item 1 ("One CSP rule for the whole site") of "Update 2026-11-06" in [ADR 0001](0001-stack-and-budgets.md): that decision held because a second rule adds a policy, and `!` removes the first one.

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

## Deployed check (open)

Step 0.5 merges only after a deployed preview shows all of this:

- A page and an unknown URL each answer with exactly one CSP. Count the **policies**, not only the header lines: a failed removal may arrive as one line with two policies joined by a comma, so `default-src` must appear once.
- The browser reports no violation on any page or on an unknown URL.
- `/` answers 302 to `/en/`.
- `/en` and `/en/index.html` answer 308 to `/en/`, and `/pl/legal` likewise. `scripts/serve.mjs` assumes this: the [Serving Pages documentation](https://developers.cloudflare.com/pages/configuration/serving-pages/) names the `index.html` redirect but no status code, and does not describe the URL without the slash.

**Fallback if it fails:** after the build, move each page's payload script into a same-origin file. Every page then shares the same few hashes, and one `/*` rule is enough.

## Consequences

- Rules today: `/*`, `/`, four pages and three static folders, so 9, or 10 with `/appcast.xml`. With 66 pages it is 71, and 73 with `/appcast.xml` and `/client-metadata.json` (step 0.2b). That leaves room for 27 more pages.
- A static file, such as an image, carries the policy of the 404 page. It runs no scripts, so this has no effect.
- A URL that serves a page without a rule of its own would get the 404 page's policy, and the browser would block that page's payload. `tests/e2e/seo.spec.ts` compares the served policy of every built page with the hashes in its own HTML.
