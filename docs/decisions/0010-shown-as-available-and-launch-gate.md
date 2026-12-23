# ADR 0010: Each name shows its route. The launch gate holds `SITE_LIVE`

Status: accepted on 2026-12-12, partially superseded by the [stage and badge decisions](../redesign/STAGES-PROPOSAL.md) of 2026-12-15 and the Google timing update of 2026-12-18. Steps 0.7 and 0.8 of the [redesign spec](../specs/2026-12-12-site-redesign.md) implement B1 and the launch gate.

**Since 2026-12-23 the catalogue has 43 names, not 49:** DeepSeek, MLX, OpenCode, Perplexity, Azure OpenAI and AWS Bedrock left it (owner decision). The numbers below are from before that.

## Context

The owner wanted to keep all 49 models, call apps, integrations and automations in v7. Staged delivery gives each name a route or an indication that it is planned.

## Decision

- **One claim and one route badge per name.** B1 replaces the prototype’s group-level Available badge (`catalog.mjs`, lines 4–5). The five badges are Native, Via Zapier, Via webhook, Via endpoint and Coming. They give no dates. The previous “no Coming badges” decision is superseded (Q1 and Q2).
- Native stage 1 claims start as `shipped-at-launch` unless the feature already ships. A native claim becomes `shipped` when someone verifies the feature in a published release, betas included ([ADR 0005](0005-betas-and-changelog.md)). Routed claims become `shipped` when the route has shipped and the name has a dated fact for that route. `coming` is allowed anywhere with its badge and stays out of JSON-LD and `llms.txt`.
- **The site stays `noindex` until the official app release that ships proactive actions.** `SITE_LIVE` is a manual switch that only the owner sets. There is no launch without actions. The fallback hero in `SHAPE-v6.md` §8 is superseded.
- The launch gate lists missing stage 1 claims, routes and evidence, missing badge text, unpublished pages and legal placeholders. Valid `coming` names pass. Moving a catalog name between stages or removing it requires an owner decision.
- For Gmail and Google Calendar, select the shared Zapier route if Google verification misses launch. Google has received no submission. Privacy moves directly after ALT-03, with owner review of its copy. The agent prepares submission instructions and the owner submits when the required pages are online (Q3).
- Jira Cloud is native in stage 1. Jira Data Center and native Slack are in stage 2. Slack and Notion use Zapier in stage 1, in managed mode only. Make and n8n use the webhook route (Q4–Q6).
- Claude uses the user’s existing signed-in `claude` CLI and an Anthropic API key in stage 1, with no vendor response required. Google Meet capture already works and the recording suggestion remains a stage 1 requirement (#264, Q7 and Q8).
- For launch, Zapier needs an app listing with a check date for each named product and one recorded managed run. An endpoint provider needs its API documentation and one recorded run of its own. Make and n8n have dated webhook documentation (Q9).
- Dates alone never stop a deploy. A separate workflow reports overdue dates because `/appcast.xml` ships in the same production upload.
- The web project follows ALT-01 to ALT-13 (Q10). ALT-05 covers steps 0.7 and 0.8.

## Consequences

- Stage 1 is estimated at 154 to 290 engineer-days. Later native implementations can ship after launch.
- Anyone with a preview link can read it. Previews use the existing `noindex` header, meta tag and `robots.txt`.
- A stopped live deploy delays a new update feed until the gate clears. The last deploy stays online.

## Open questions

- **Q1 (needed by step 5.5).** Does the "official release" have to be a stable one, or may it be a beta, given that a beta counts as shipped? **Not decided.** Until it is: a beta counts for claim status, and `SITE_LIVE` is switched by the owner alone.
