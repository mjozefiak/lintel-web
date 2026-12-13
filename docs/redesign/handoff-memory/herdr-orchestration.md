---
name: herdr-orchestration
description: User wants me to act only as orchestrator, delegating via herdr hc CLI with per-agent model/effort/advisor
metadata:
  type: feedback
---

Act only as orchestrator: delegate all work to herdr agents (`hc run`), choosing model, effort and advisor per agent to save tokens while keeping quality; nested orchestrators are fine.
Verified 2026-12-11: `hc run --bg --name X claude -p "..." --model M --effort E --settings '{"advisorModel":"A"}'` works (advisor is a settings key; the global default is fable, so set it explicitly).
ALWAYS prefix agent commands with `env CLAUDE_CONFIG_DIR=/Users/mikolaj/.claude-private` (the user's private account). The hc server does not inherit it, and without it agents ran on the org account and hit its spend limit (2026-12-11). Tell nested orchestrators to do the same.
**Why:** the user's explicit working style.
**How to apply:** do not use the built-in Agent tool for project work; use hc.
