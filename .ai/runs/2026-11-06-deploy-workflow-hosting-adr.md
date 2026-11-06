# Deploy workflow, hosting ADR and form-field names

Source doc: docs/specs/2026-11-06-landing-page.md (steps 0.5 and 3.2, hosting)

## Goal

Make the live Cloudflare Pages project (`lintel-web`, direct upload, noindex) redeploy itself on every push to `main` and on a release dispatch from the app repo, and record how hosting was set up.

## Scope

`.github/workflows/deploy.yml`; `docs/decisions/0002-hosting.md`; `docs/launch/cloudflare-setup.md` brought in line with reality; two demo inputs get a `name` (Chrome "form field needs an id or name" issue).

## Non-goals

`SITE_LIVE` cutover, Search Console/Bing, creating the Cloudflare API token (owner action), the app-repo side (separate PR).

## Risks

The deploy job cannot be exercised before the owner adds the two secrets, so it must skip cleanly without them; the first real run happens after merge.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Deploy and docs

- [ ] 1.1 Name the two demo inputs
- [ ] 1.2 deploy.yml with clean skip, concurrency, pinned actions
- [ ] 1.3 ADR 0002 and cloudflare-setup.md update
