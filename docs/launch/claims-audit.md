# Claims audit (spec step 3.1, the launch gate)

Status: **open**. The site may go indexable (`SITE_LIVE=1`) only when `launchBlockers()` in `content/claims.ts` returns an empty list. Today it returns 9 claims, listed below. The unit test `tests/unit/content.test.ts` prints the current list.

How a claim is flipped:

1. Collect the evidence named in "Needed" (a shipped release, a measurement, an owner statement).
2. Change `status` to `'shipped'` in `content/claims.ts` and fill `source` with the evidence (release tag, file, date). Remove `note` text that no longer applies.
3. `pnpm test` (claims, copy and JSON-LD tests) and open a PR. The PR body states the evidence.
4. A claim that will not become true at launch is not flipped: the sentence is rewritten or removed from `content/en.ts` and `content/pl.ts`, and the claim entry is deleted in the same PR.

## Blocking claims

| Claim id (`status`)                 | Where it appears                      | Needed to flip                                                                                                                                                                                                                                                                                                                                                                                                                   | Decides |
| ----------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `hero-notes` (unreleased)           | Hero lead, hero Notes window          | The Notes workspace (PR #56) is in a published release, and the window in the hero matches its UI. Demos name no models (owner decision 2026-11-06).                                                                                                                                                                                                                                                                             | Owner   |
| `manifesto` (unreleased)            | Manifesto paragraph                   | Authorship per block (speech recognition, model, you) ships in that release.                                                                                                                                                                                                                                                                                                                                                     | Owner   |
| `record` (unreleased)               | Record feature text, Record demo      | Meetings plugin registered (spec step 1.10) and a release contains it; microphone plus system audio recording works on the release build.                                                                                                                                                                                                                                                                                        | Owner   |
| `record-audio-deleted` (unreleased) | Record bullets                        | The release deletes temporary audio after processing as described (meeting-notes spec Q7); verified on the release build.                                                                                                                                                                                                                                                                                                        | Owner   |
| `correct` (unreleased)              | Correct feature text, Correct demo    | Commented-block revision, History and Compare ship in the release (PR #56 decisions N4, N5, N10).                                                                                                                                                                                                                                                                                                                                | Owner   |
| `cloud-models` (unreleased)         | FAQ items 1 and 4 (indexes 0 and 3)   | Someone chooses a real cloud model for the notes and for tidying up dictation in the running app, on a separate Mac or account with invented content, and confirms that only text reaches the provider (never audio) and that nothing is sent without the choice. The code and tests on v0.1.0-beta.2 exist (see the claim's `source`); the check is on the list of manual checks before launch. The sentences stay on the page. | Owner   |
| `plugin-catalog` (planned)          | FAQ item 9 (index 8)                  | Cannot become shipped before the feature exists. For launch: rewrite the answer so it promises nothing about the plugin catalog, then delete the claim. Reinstate the sentence when the catalog ships.                                                                                                                                                                                                                           | Owner   |
| `no-telemetry` (assumption)         | Privacy section (`privacy.telemetry`) | Owner confirms the app sends no telemetry (checked in the app code: no analytics SDK, no network calls except model downloads and update/release checks), then flip. If any call exists, rewrite the sentence to say exactly what is sent.                                                                                                                                                                                       | Owner   |
| `legal-placeholder` (unreleased)    | Legal page                            | Publisher name, address, contact e-mail and hosting provider filled in (bracketed fields in `content/en.ts` and `content/pl.ts`), text accepted by the owner (ideally reviewed by counsel). `tests/unit/legal.test.ts` fails if brackets remain on a shipped claim.                                                                                                                                                              | Owner   |

## Shipped but conditional

| Claim id      | Condition                                                                                                                                                                                                                                |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gatekeeper`  | Says the build is self-signed and not notarized. Remove the sentence when the release is notarized and set `NOTARIZED=1` in the production build environment (the Install section then drops the note). Until then the claim stays true. |
| `local-first` | True by default: nothing leaves the Mac unless the user chooses a cloud model for notes or dictation tidying (then text, never audio; see `cloud-models`). Rewrite it when the set of choices changes.                                   |

## Facts to re-measure or soften (not claims, but the audit covers them)

Every fact in `content/facts.ts` has a source and a `measuredOn` date. The performance numbers come from one Mac (app repo `docs/perf.md`, 2026-11-02): panel open 16 ms, file search p95 7 ms, memory 36 MB. Before launch either re-measure on the release build (and update `measuredOn`) or soften the wording ("about", "on an M-series Mac"). Meeting-length (3 hours), the speaker-separation cap (`speaker-split-limit`, 90 minutes, an unmeasured cap in the app: re-read it against the release), audio sources and retention (90 days) must match the Meetings defaults in the release.

## Other items that must be true at launch

- Release data: `GITHUB_REPO` points at the app repository and the latest release has exactly one `.dmg` and one `.dmg.sha256` asset; the production build shows the real version, size and SHA-256 (not `release.snapshot.json`).
- `security.txt` contact decided (e-mail or the GitHub advisory form).
- Rich Results Test passes for `/en/` and `/pl/` (FAQPage, SoftwareApplication, Organization, WebSite, BreadcrumbList).
- Lighthouse CI is green on the production build (`pnpm lhci`).

## Sign-off

When the list is empty: record the date and the PR that emptied it here, then proceed to `cloudflare-setup.md`, section "Cutover".

- Audit cleared on: _not yet_
- Cleared by PR: _not yet_
