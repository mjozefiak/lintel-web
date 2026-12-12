# ADR 0010: Names are shown as available; a launch gate holds `SITE_LIVE`

Status: accepted (owner decisions of 2026-12-12). **Not implemented yet:** step 0.7 of the [redesign spec](../specs/2026-12-12-site-redesign.md) adds the claim status and the per-name claims, step 0.8 the gate. Today there are four statuses (`content/claims.ts:9`) and `launchBlockers()` (`content/claims.ts:112`) is tested but stops no deploy.

## Context

v7 shows 49 models, call apps, integrations and automations as available. Most are not built: only Zoom and Microsoft Teams, as call capture, have the code they need (`docs/redesign/APP-LAUNCH-SCOPE.md`).

## Decision

- **All of them are shown as available** on previews. The app builds **all of them natively** before launch; a route through Zapier, a webhook or a generic endpoint does not count. This overrides the shortcuts in `docs/redesign/SHAPE-v6.md:405` and `:408`.
- Each name has its own claim. The new status `shipped-at-launch` (SHAPE calls it `gated`) may render anywhere on a preview, is left out of JSON-LD and `llms.txt`, and blocks `SITE_LIVE`.
- A claim becomes `shipped` when the feature is in a published release, betas included ([ADR 0005](0005-betas-and-changelog.md)), and someone has checked it there.
- **The site stays `noindex` until the official app release that ships proactive actions.** `SITE_LIVE` is a manual switch that only the owner sets.
- The planned `scripts/launch-gate.mjs` stops a live deploy while any claim blocks. It is tested by running the script with `SITE_LIVE=1` for that one command, never by switching on the repository variable. A name that has not shipped holds the launch; removing it instead needs a new owner decision.
- Dates never stop a deploy: an overdue fact fails a check, not the upload, because `/appcast.xml` ships in the same deploy.
- **There is no launch without actions.** The fallback mode of `SHAPE-v6.md` §8 (`:479-483`) is moot: no second hero and no second set of copy.

## Consequences

- The launch date depends on the app (the app scope estimates 266 to 518 engineer-days).
- Previews are public to anyone with the link and describe unbuilt features. `noindex` by header, meta tag and `robots.txt` is the protection.
- A stopped live deploy also holds back a new update feed until `main` is fixed; the last deploy stays online.

## Open questions

- **Q1 (needed by step 5.5).** Does the "official release" have to be a stable one, or may it be a beta, given that a beta counts as shipped? **Not decided.** Until it is: a beta counts for claim status, and `SITE_LIVE` is switched by the owner alone.
