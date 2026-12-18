# ADR 0005: Beta releases are the release source; changelog from the release

Status: accepted (owner decision of 2026-12-12: a beta pre-release counts as shipped). **Step 0.2 (PR #8, 2026-12-13) delivered the selection rule and the update feed:** `lib/release.ts:104-116` reads the newest published release, pre-releases included, and the feed follows the same rule (`scripts/lib/releases.mjs`). Still open: the "Beta" label and the changelog data (step 0.10 of the [redesign spec](../specs/2026-12-12-site-redesign.md)) and the changelog page (step 3.3).

## Context

The public builds are betas. `BACKWARD_COMPATIBILITY.md` §2 says the site reads the latest "non-prerelease" release, and SHAPE and BRIEF left open whether a beta counts for claims (`docs/redesign/BRIEF.md:96`, `docs/redesign/SHAPE-v6.md:521`). Owner decision 4 settles both.

## Decision

- The download is the newest **published** GitHub release that has a `.dmg`: drafts excluded, pre-releases included. The update feed uses the same selection rule, so a download is never older than what the feed offers. The rule lives in `scripts/lib/releases.mjs`; step 0.2 (PR #8, 2026-12-13) merged it with the feed.
- A claim can be `shipped` when its feature is in a published release, betas included, **and** someone has checked it there (`verifiedIn`). Claims such as `no-bot` and `speakers` still need that check. Until `content/claims.ts` has the `verifiedIn` field (it comes with the claims rework in PR #26), the claim's `source` starts with the release tag and commit and says whether the check was a reading of the code and tests or a run of the app.
- A pre-release is labelled "Beta" (step 0.10). This is a default, not an owner decision (spec open question Q2).
- The changelog page is built from the release's `CHANGELOG.md` asset, without rendering raw HTML. A changelog that cannot be read gives an empty state and never fails a build (step 0.10 for the data, step 3.3 for the page).

## Consequences

- `BACKWARD_COMPATIBILITY.md` §2 changes. The asset contract (one `*.dmg`, one `*.dmg.sha256`, matched by pattern; a missing checksum hides the SHA line) does not.
- The site also reads `CHANGELOG.md`, which is additive.
- This replaces the ADR number "0003" that `SHAPE-v6.md:489` gave this decision.

## Open questions

- **Q2 (needed by step 0.10, which ships the label).** Show "Beta"? The `feat/appcast-feed` branch (merged in step 0.2, PR #8) recorded an owner decision of 2026-11-21 that pre-releases get **no** label; the spec labels them because v7, which shows "Beta", was accepted later. Step 0.10 starts with the label. Step 0.2 removed the branch's words about "no beta label" from `BACKWARD_COMPATIBILITY.md` §2, so that the protected text does not settle the question. Also open: once a stable release exists, offer the newest stable one or the newest of any kind (default: any kind, as the feed). The app's decision D17 wants the newest stable one. That would break the protected rule that the button and the feed choose releases the same way, so it needs an owner decision to change the rule or to let the two differ.
- **Q1** (does the "official release" of the launch have to be stable?) is in [ADR 0010](0010-shown-as-available-and-launch-gate.md).
