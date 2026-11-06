# Launch prep: content without model names, legal draft, launch docs

Source doc: docs/specs/2026-11-06-landing-page.md (Phase 3.1 preparation; no cutover)

## Goal
Owner decisions 2026-11-06: site stays noindex (SITE_LIVE unset); fictional model names removed everywhere; legal draft with publisher fields; docs for the claims audit and the Cloudflare setup.

## Scope
- Remove Qwen3 4B / Parakeet Ultra from demos, claims note; test forbids any model name.
- Legal page: fuller EN/PL draft, publisher fields marked, claim `legal-placeholder` stays until the owner accepts.
- `docs/launch/claims-audit.md`, `docs/launch/cloudflare-setup.md`.

## Non-goals
SITE_LIVE=1, domain, Cloudflare account actions, app-repo changes (C1/C2).

## Risks
Legal text is a draft, not legal advice; the telemetry statement stays an `assumption` claim.

## Progress

PR: #6

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: content

- [x] 1.1 Remove model names from demos and tests — b023d63
- [x] 1.2 Legal draft EN/PL with publisher fields — 01eb84d

### Phase 2: launch docs

- [x] 2.1 claims-audit.md — d055f50
- [x] 2.2 cloudflare-setup.md — d055f50
