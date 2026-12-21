# Software delivery process

## Purpose

This file documents how work flows from ticket to merged PR in this repository. The agent skills configured in `.ai/agentic.config.json` enforce the process; humans read it here. New PRs default to `main`; existing PRs use their own current target branch (`baseRefName`) for base updates, reviews, required checks, and merging; issues live in Linear (team `LIN`) and PRs, reviews and CI live in GitHub, with every tracker operation the skills run defined in `.ai/trackers/linear.md` (issues) and its companion `.ai/trackers/github.md` (PRs, reviews, CI, PR labels); edit those files to extend or override tracker behavior.

Work enters through two paths: a free-form task brief handed to an agent, or a filed ticket. Both converge on the same review loop, the same validation gate, and the same merge gates.

Before intake, the work is shaped: `om-brainstorm` turns a single idea or question into a routing decision and a brief, and the spec skills (`om-spec-writing`, `om-auto-write-spec`) turn a feature into a design document before anything is built. Those steps feed the table below; they are not the ticket flow itself.

<!-- discovery:start -->

Before any of that, `om-discover` establishes the product context every later decision reads: `docs/specs/product-brief.md` — who the users are, what hurts, what the product is not, which rules and decisions bind the work. The Definition of Ready below is the contract between that context and Intake.
<!-- discovery:end -->

## Roles

- **Author** — the human or agent who writes the change. Owns the ticket from claim to a merge-ready PR and prepares the QA evidence. An author agent may merge its own PR once the three approvals hold (see "Merging by an agent").
- **Reviewer** — reads the diff and approves or requests changes. May be a human or the `om-auto-review-pr` skill; the `om-code-review` checklist applies either way. The reviewer is also the second person a `risk-high` change needs, checks the findings of the second review by Codex on such a change, and signs off the spec when a feature requires one; a team that names a tech lead or an architect puts them here.
- **Designer** — owns the flow and its states before the code exists, and the design contract the UI review reads back. May be a human, `om-ux-shape` for shaping, `om-ux-design` for detailed screens from a specification, or `om-ux-review-pr` for the pass over a PR's screens.
- **QA reviewer** — exercises user-facing changes before they merge, with `om-prepare-test-env` to boot the app once and `om-auto-qa-pr` to walk it in a real browser. May be a human or a QA agent that neither wrote nor reviewed the change (owner decision of 2026-12-13); whoever it is judges the result and owns `qa-approved`. Always referenced by role, never by name or handle: assignments change.
- **Product owner** — owns the why and the value: the product brief, the scope split (now, later, not doing), the success criteria, and the ticket-level tier of the Definition of Ready. Confirms the brief before it is written and the backlog tree before it is filed; owns every product decision in the brief that names no other owner. Referenced by role, never by name. <!-- discovery -->
- **Maintainer** — owns branch protection, the label taxonomy, the config, this document, and the installed skills with their repo-local overrides under `.ai/skills/`; arbitrates when gates conflict. Acts as the release manager unless the team names one.

## Ticket lifecycle

| Stage                   | What happens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Driven by                                                                                                                                                                                                                            | Done when                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Discovery               | The product context is established before any idea is weighed — problem and who has it, stakeholders, rules, flows, success criteria, scope — from material that exists, with every claim tagged by its evidence and every decision owned by a person; the product owner confirms the brief before it is written. Then an idea, question, or itch is talked through: the problem is questioned, alternatives (including building nothing) are weighed, and the conversation ends in a routing decision.                                                                     | `om-discover` (product level, with the product owner), `om-synthetic-users` (first panel), `om-mockup-prototype` (optional low-fi flow), `om-discover --refresh`, `om-backlog --dry-run`, and `om-brainstorm` (one idea), or a human | A product brief, or a routed conversation with a brief when the work continues <!-- discovery -->     |
| Intake                  | A ticket or task brief is filed in Linear and meets the Definition of Ready below. `om-prepare-issue` and `om-backlog` file it with SDLC labels and the ready sections; `om-auto-manage-issues` reports what an existing ticket still lacks.                                                                                                                                                                                                                                                                                                                                | Anyone, `om-prepare-issue`, `om-backlog`, `om-auto-manage-issues`                                                                                                                                                                    | Ticket exists and is ready, or its gaps are named on the ticket <!-- discovery -->                    |
| Triage                  | Confirm the issue is real, still unfixed on `main`, and not already claimed or covered by an open PR. Read-only; stops the chain cleanly when there is nothing to do.                                                                                                                                                                                                                                                                                                                                                                                                       | `om-verify-in-repo` or a human                                                                                                                                                                                                       | Confirmed actionable, or closed as no-action                                                          |
| Claim                   | The author claims the ticket so concurrent agents back off. See the claim protocol below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `om-fix` / `om-auto-create-pr`, or a human                                                                                                                                                                                           | Claim visible on the ticket                                                                           |
| Design                  | For a user-facing change, the flow and its states are settled before the code exists: what the screen does when empty, loading, in error, and without permission, and what the change deliberately does not do. Detailed screens may be designed from the specification with repository components; only an accepted version becomes its `Prototype:` reference. A ticket that touches no UI skips this stage.                                                                                                                                                              | `om-ux-shape`, optionally `om-ux-design` when chosen, or a human designer                                                                                                                                                            | The flow and its states are decided, or the ticket is not user-facing                                 |
| Implement               | Locate the minimal change surface (`om-root-cause`, read-only), then implement the change with regression tests and run the validation gate. Task briefs without a ticket go through `om-auto-create-pr`, which plans, implements phase by phase in an isolated worktree, and runs the same gate.                                                                                                                                                                                                                                                                           | `om-root-cause` + `om-fix`, `om-auto-create-pr`, or a human author                                                                                                                                                                   | Change complete, validation gate green                                                                |
| PR                      | Commit, push, and open a PR against `main` with normalized labels. On a hand-worked branch, `om-check-and-commit` runs the gate, fixes obvious drift, and pushes when green.                                                                                                                                                                                                                                                                                                                                                                                                | `om-open-pr`, `om-auto-create-pr`, or `om-check-and-commit`                                                                                                                                                                          | Open, labeled PR                                                                                      |
| Review loop             | The reviewer reads the diff against the `om-code-review` checklist and approves or requests changes. Requested changes are addressed (`om-auto-continue-pr` resumes agent PRs from the tracking plan, and adopts a PR that has none by reconstructing the plan from the PR's own context) and the PR is re-reviewed until approved. A user-facing change also gets a design pass: `om-ux-review-pr` walks the changed screens and reports findings ranked by user impact. That pass is advisory — it informs the review, it does not hold the merge.                        | `om-auto-review-pr` (single PR), `om-review-prs` (sweep), `om-ux-review-pr` (design pass), or a human                                                                                                                                | Approving review submitted                                                                            |
| QA                      | A PR carrying `needs-qa` waits for QA. The QA reviewer boots the app once with `om-prepare-test-env`, walks the change in a real browser with `om-auto-qa-pr` — which attaches screenshots and a pass/fail report and touches no labels by default — and records the outcome. The author's own QA does not count for the `automerge` queue or a merge by an agent. A flow worth keeping becomes `om-integration-tests` coverage. See the QA gate below.                                                                                                                     | QA reviewer, with `om-prepare-test-env`, `om-auto-qa-pr`, `om-integration-tests`                                                                                                                                                     | `qa-approved` applied by a QA reviewer or the permitted self-QA exception; `qa-failed` routes it back |
| Merge                   | An agent squash-merges when CI, an independent review and a QA agent all approve the same final head (see "Merging by an agent"). `om-merge-buddy` reports, read-only, which PRs can merge now and which are close but blocked. `om-approve-merge-pr` re-checks every gate, approves, and squash-merges. `om-auto-merge-triage` proposes candidates for `automerge`, and labels those a human confirms. `om-auto-merge-buddy` works the PRs a human labeled `automerge` unattended until the three automerge signals hold, then sets `merge-queue`; it does not merge here. | `om-merge-buddy` + `om-approve-merge-pr`, `om-auto-merge-triage` + `om-auto-merge-buddy`, or a human                                                                                                                                 | PR squash-merged into its current target branch                                                       |
| Post-merge housekeeping | Close issues the merged PR fixes; comment on issues whose PRs were closed without merging; turn leftover asks or review comments into tracked follow-up issues.                                                                                                                                                                                                                                                                                                                                                                                                             | `om-close-fixed-issues`, `om-followup-issue-from-pr`                                                                                                                                                                                 | Tracker reconciled, follow-ups filed                                                                  |

After merge, this process stops. Deployment, smoke tests, monitoring, and rollback belong to the repository's release process, not to this document: the Maintainer — or a release manager, when the team names one — drafts the changelog with `om-auto-update-changelog` and reconciles the tracker with `om-close-fixed-issues`, and `om-pipeline-retro` reads finished runs to rank what second passes cost. Merge is where this document ends; delivering the change to users is a separate process the team owns. One exception: a merge to `main` deploys the site, so an agent that merges checks that deploy (see "Merging by an agent").

**Ticket reference in a PR.** The title starts with the ticket key in brackets, `[LIN-123] feat(area): summary` (`prTitleTemplate` `[{issue}] {prefix}({area}): {summary}`; `{issue}` is the id the run passes to `om-open-pr`, so it is upper case whatever the branch name says, and the branch name needs no key). A run without a ticket gets the title `feat(area): summary`, with no brackets and no trailing space. The key is a prefix, not a ` (LIN-123)` suffix, because `render_pr_title` removes only the space *after* an empty `({issue})`, so a suffix would leave a trailing space on every ticketless title; `om-auto-update-changelog` skips a leading bracketed reference and reads the type after it. The body names the ticket on its own line: `Part of LIN-123` for one step of a larger ticket, `Refs LIN-123` for related work, `Fixes LIN-123` only when the merge completes it.

<!-- discovery:start -->

## Definition of Ready

A ticket is ready for implementation when the answers below are on the ticket or in a spec it links. They come in two tiers, because a spec can supply the second but never the first.

**Ticket-level — only a human can supply these:**

- the problem or need, and who has it (a user or a role);
- the expected outcome, and how it will be checked;
- what is out of scope;
- open questions, each marked blocking or non-blocking — no blocking question left unanswered;
- any autonomous assumption confirmed by a human (the resolved-assumptions comment on a spec PR).

**Spec-level — a covering spec supplies these, and `om-auto-write-spec` writes them when they are missing:**

- acceptance criteria;
- business rules;
- the happy path and the main unhappy paths;
- impact on data and permissions;
- dependencies;
- a link to the prototype or mockups when the change is user-facing.

For a bug, ready means reproducible: `om-verify-in-repo` is that gate, and the list above applies only to its ticket-level items. Enforcement: `om-prepare-issue` files tickets with these sections; `om-auto-manage-issues` records `READY_STATUS` per issue and posts a not-ready comment naming what is missing; `om-auto-fix-issue`'s feature route stops on a ticket that fails the ticket-level tier instead of speccing around the gap, the way `om-verify-in-repo` stops on a bug that is not real. Spec-level gaps are not a stop — the spec is authored. A maintainer may waive an item by saying so on the ticket. This section is what those skills read: a repository whose `SDLC.md` has no Definition of Ready gets no readiness check.

## Product decisions as a protected contract

When `om-discover` has written `docs/specs/product-brief.md`, its **Non-goals**, **Business rules**, and **Decisions** tables are protected the way `BACKWARD_COMPATIBILITY.md` protects contract surfaces. Each entry carries a stable id (`N01`, `R03`, `D07`), an owner, a status (`active` or `superseded`), a review-by date, and a required path for changing it. The rules:

- A PR that builds something a non-goal excludes, or contradicts a business rule or a decision, without a superseding entry in the same PR is a **blocker** in review, quoting the entry and its id. The way out is never "delete the code": it is "change the decision explicitly" — a superseding row approved by the entry's owner, with the maintainer arbitrating a dispute, as in Roles.
- The decisions in play are surfaced where people work, not remembered: `om-auto-manage-issues` lists them in its implementation-notes comment, `om-spec-writing` carries a _Decisions in play_ section, and every PR body carries _Decisions touched_. A newcomer or a new agent reads them at the issue, the spec, or the PR, not in a chat history.
- An autonomous assumption a human confirmed on a spec PR (the resolved-assumptions comment) is recorded as a decision on the next `om-discover --refresh`, with the confirmer as owner, so the reason a thing is the way it is survives the people who decided it.
- Decisions age: an entry past its review-by date is flagged in review as due for a look, not enforced blindly. Which entries block more than they protect is a retro question.

<!-- discovery:end -->

## Label state machine

Pipeline labels are mutually exclusive: a PR carries at most one, and it names where the PR sits in the flow.

- A ready, non-draft PR carries `review`.
- The reviewer moves it: request changes → `changes-requested`; after fixes it returns to `review`; approval → `merge-queue`.
- `merge-queue` is routing, not proof of QA: a `needs-qa` PR legitimately sits there until QA signs off.
- Only a QA reviewer sets the `qa` pipeline label. They move a queued `needs-qa` PR from `merge-queue` to `qa` while testing, then back to `merge-queue` with `qa-approved` on pass, or to `qa-failed` on failure. Automated skills request QA with `needs-qa`; they never set `qa`.
- `blocked` and `do-not-merge` are set and cleared by humans and stop the flow wherever it is.

| Group    | Labels                                                                                     | Exclusivity                   | Meaning                    |
| -------- | ------------------------------------------------------------------------------------------ | ----------------------------- | -------------------------- |
| Pipeline | `review`, `changes-requested`, `qa`, `qa-failed`, `merge-queue`, `blocked`, `do-not-merge` | one at a time                 | Workflow state             |
| Category | `type:bug`, `type:feature`, `type:chore`, `security`                                       | additive                      | Kind of change             |
| Meta     | `needs-qa`, `skip-qa`, `qa-approved`, `qa-self-verified`, `in-progress`, `ci-monitoring`   | additive                      | Process signals            |
| Risk     | `risk-low`, `risk-medium`, `risk-high`                                                     | one at a time; unset = medium | Blast radius of the change |

Priority is not a label: it is Linear's native priority field on the ticket (Urgent, High, Medium, Low), and `labels.priority` in the config is empty. The tracker guards turn a `priority-*` name into a no-op, so a step that says "apply exactly one priority label" lands nothing; set the field on the Linear ticket instead. Risk is how dangerous the change is to ship, and is independent of priority: a one-line fix for an outage can be Urgent and `risk-low`; a large auth refactor that can wait can be Low and `risk-high`. A PR inherits its risk from its source issue unless the scope clearly changed. When an automated skill adds or changes a pipeline or meta label, it leaves a short comment explaining why.

When no priority is set, infer one (Linear's field; the skills' `extreme` is Linear's Urgent):

- Urgent (`extreme`) — production outage, data loss, or an active security incident.
- High — security hardening or a release-blocking regression.
- Medium — ordinary bug fixes and net-new features (also the default reading of unset).
- Low — cosmetic, docs-only, dependency bumps, follow-up cleanup.

Category labels are the repository's `type:*` set (the same in `lintel`): `type:chore` covers docs, refactors, CI, dependencies and tooling. The tracker guards map the upstream category names a skill passes (`bug`, `feature`, `refactor`, `documentation`, `dependencies`) onto `type:bug`, `type:feature` and `type:chore`.

When no risk label is set, infer one:

- `risk-high` — authentication and login sessions, data scoping, money, schema migrations, shared contract surfaces, or broad cross-cutting edits.
- `risk-medium` — an ordinary single-area change that ships with tests (also the default reading of unset).
- `risk-low` — docs-only, test-only, typo, or isolated cosmetic changes.

When signals conflict, pick the higher label and say why in the label comment. A `risk-high` PR is not merely advised to get more scrutiny; it triggers gates:

| Area behind `risk-high`     | What the PR must carry                                                                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth, sessions, permissions | an integration test for the denied path and the wrong-scope read; a second person's review                                                                                                                                         |
| Data scoping                | an isolation test proving one scope cannot read another                                                                                                                                                                            |
| Money                       | tests for the failure, retry, and idempotency paths; a second person's review                                                                                                                                                      |
| Schema migrations           | a migration test up and down, and a rollback plan in the PR body                                                                                                                                                                   |
| Shared contract surfaces    | the consuming side exercised, per `BACKWARD_COMPATIBILITY.md`                                                                                                                                                                      |
| Any `risk-high`             | `needs-qa` when user-facing; no self-QA (a QA agent that neither wrote nor reviewed the change may sign off); a second review by Codex; `om-code-review` blocks without the evidence above unless a maintainer waives it on the PR |

Two labels live outside this taxonomy, and only humans decide them (the automerge signal labels below are applied only by `om-auto-merge-buddy`):

- `do-not-close` — on issues that housekeeping skills must never auto-close. Skills only ever read it.
- `automerge` — on a PR the human wants merged without further attention. The label is for the queue only; an agent may also merge without it (see "Merging by an agent"). A human applies it directly, or `om-auto-merge-triage` applies it to the PRs a human confirms from its ranked proposal (eligibility rules: `automerge.eligibility`). Its AI judgment prioritizes important fixes close to merge, inspecting older PRs with screenshots and requested changes. Requested changes must be bounded and pass that judgment before any tier can propose the PR; review, QA and CI remain required. `om-auto-merge-buddy` works these PRs one at a time within a time window (default 2 hours). It resumes due tracked work from local `.ai/meta/merge-buddy.json`, prefers current-user assigned actionable work when tracking is nonempty, and assigns/verifies the current user at the first actionable step. Empty/reset scheduling keeps the global queue; live `in-progress` claims remain protected. Readiness is three signals, each recorded as a label that only this skill applies:
  - `automerge-signal-1-cr` — `om-auto-review-pr` approved the current head; independent native approval is additional only when the resolved policy requires it.
  - `automerge-signal-2-qa` — QA is not required (`skip-qa`, or no `needs-qa`), or `qa-approved` is pinned to the current head by its `QA head:` line. This is what the tool reads. It would also accept self-QA by `om-auto-qa-pr`, on `risk-high` only under the explicit invocation-scoped risk override below; the rule in "The QA gate" still decides who may do the QA.
  - `automerge-signal-3-ci` — every check on the current head finished green, with no conflicts.

  On its first visit to a PR, when no signal is recorded yet, the buddy derives the initial signals from the PR's real state: its labels, reviews and comments, and its CI checks on the current head. It then starts from the first signal still missing, so review, QA or CI work already done is not repeated. A missing signal is produced by `om-auto-review-pr --autofix`, `om-auto-qa-pr` (here not for a missing `qa-approved`, see `automerge.defaultToHumanQa` below), or `om-auto-fix-pr`, each run with `--orchestrated` so the buddy alone owns the claim and the labels. CI that is still running is parked under `ci-monitoring` and checked again later. A PR that cannot be fixed within the attempt limit is parked under `automerge-blocked`; remove that label to retry. A fork PR is carried forward to a credited replacement that keeps the label. In `prepare-to-merge` mode, a PR with all three signals gets `merge-queue`. In `prepare-and-merge` mode (the missing-config default) it is squash-merged when no hard stop is set (see "Merging by an agent"), because the three signals are the gate; the ruleset on `main` still applies, because nobody can bypass it. Removing `automerge` stops the automation.

Mode and independent review come from `.ai/agentic.config.json`:
`automerge.mode` defaults to `prepare-and-merge`, and
`automerge.requireIndependentReview` defaults to `false`. Explicit `--mode`,
`--require-independent-review` or `--skip-independent-review` override current
config; conflicting review flags/invalid values stop. Automatic code review and
actionable inherited objections remain required. Default mode does not wait
for native approval or a stale requested-changes state after objections are
resolved. Strict policy needs fresh nonauthor/nonautomation human native
approval on the current head before either prepare mode finishes, with no
newer standing requested-changes verdict; missing approval waits without
repeating automated stages or consuming attempts. Recheck policy/evidence at
every entrance and final guard; saved status/scheduler policy is never authority.
Standalone skills keep their existing review gates. `automerge.defaultToHumanQa`
defaults false: missing mandatory local QA approval/testable gaps schedule real
`om-auto-qa-pr --orchestrated` for coverage/legitimate self-sign-off, reusing
current covered evidence. True prefers human approval; explicit `--human-qa` or
`--auto-qa` overrides config. Only verified ineligibility/blockers or explicit
human routing wait for a human; no preference fabricates approval labels.
This repository sets `automerge.mode` to `prepare-to-merge` (owner decision of
2026-12-13): the buddy sets `merge-queue` and an agent merges (see "Merging by an
agent"); never run it with `--mode prepare-and-merge`. It sets
`automerge.defaultToHumanQa` to `true`: the buddy does not start its own QA for a
missing approval, it waits for `qa-approved` (see "The QA gate").

### Explicit automerge risk override

`om-auto-merge-buddy --force` records the operator’s explicit exception on the
PR and run for this invocation only. It waives the risk-high integration-evidence
requirement and risk-high self-QA exclusion; the QA skill must still complete
real verification, attach screenshots and pin its sign-off to the tested head.
Full review, actual correctness/security findings, the configured validation
gate, required QA, CI, conflicts and the merge head guard remain. It does not
change risk labels or authorize claim takeover. The buddy passes the separate
`--skip-risk-checks` flag to orchestrated stages. Without `--force`, even on
resume, strict gates apply and override-derived review/QA approvals cannot be
reused as ordinary approvals. Standalone skill defaults are unchanged.

The independent `--skip-pre-existing-ci-errors` flag permits only an individual
completed CI failure proved identical on the exact current target SHA, using
matching workflow/job context, unchanged relevant CI definitions and actual
matching diagnostic/root cause. Record both runs, SHAs and the proof; pending,
new, unreadable or unknown failures are not waived. The flag is invocation-only,
never enabled by `--force`; later strict runs and target advances/reruns require
fresh CI evaluation. A waived failure stays visibly failed, not green. Local
validation and all other gates remain unchanged.

For human-authorized automerge PRs, signal 2 also accepts a trusted completed
`om-auto-qa-pr` PASS on the unchanged head, independently of manual-approval
labels or self-QA eligibility, including evidence-only and risk-high reports
with disclosed coverage limitations. Trust requires same-author starter,
report and completion history from an account with write access; resolve legacy
short `Verified` SHAs uniquely to the exact current head. Keep limitations
visible, add no `qa-approved`/`qa-self-verified`, and skip duplicate QA attempts.
Newer trusted FAIL, revocation/deletion or head changes invalidate this evidence.
This automerge signal exception leaves standalone QA and other merge skills'
manual-approval gates unchanged.

This section describes what the tool accepts. The rule in "The QA gate" still
decides who may do the QA: self-QA by the author never counts in the
queue, also not with `--force` or through a completed PASS report.

## The QA gate

The one hard rule of this process: **a PR carrying `needs-qa` must not merge until it also carries `qa-approved`, even when every other check is green.** `om-merge-buddy` classifies such a PR as blocked; `om-approve-merge-pr` refuses to merge it.

- Apply `needs-qa` to UI changes, new features, and other user-facing behavior that needs manual exercise.
- For a UI change, QA covers more than "it works": the state matrix (default, empty, loading, error, no-permission, long content, narrow viewport) is part of the pass/fail, and so is conformance to the design contract in `.uxproof/` when the repository has one. A missing state fails QA. `om-ux-review-pr` remains the advisory design review; its objective checks are the ones QA runs.
- `skip-qa` is the explicit opt-out for docs-only, dependency-only, CI-only, test-only, and similarly low-risk non-user-facing changes. Never combine it with `needs-qa`.
- `qa-failed`, `do-not-merge`, and `blocked` are hard blocks regardless of every other signal. An active `qa` pipeline label means a tester is on the PR right now — never merge under an active tester.
- The gate is satisfied when a QA reviewer, human or a QA agent that neither wrote nor reviewed the change, tests the PR and applies `qa-approved`.
- **`qa-approved` is pinned to a commit.** The comment that grants it — the QA reviewer's note, or the self-QA evidence comment — carries the line `QA head: <sha>` for the head that was tested. A push after that line leaves the label in place but stales it: `om-merge-buddy` reports "QA evidence older than head", and `om-approve-merge-pr` asks for confirmation before merging. The way back is a QA reviewer re-testing, or stating on the PR that the new commits do not touch the tested scope, with a fresh `QA head:` line.
- **Self-QA exception**: when no QA reviewer has capacity in time, any engineer — or `om-auto-qa-pr --self-qa-signoff` — may sign off instead, on a `risk-low` or `risk-medium` PR only. The evidence attached to the PR names the scenario exercised, the environment, the test data, the observed result, the negative cases tried, and the `QA head:` line. Then apply both `qa-approved` (so the gate passes) and `qa-self-verified` (so the exception is auditable). No evidence, no `qa-approved`. Self-QA by the author does not count for the `automerge` queue or for a merge by an agent.
- **The `automerge` queue needs QA by someone other than the author (owner decision of 2026-12-13).** The author still prepares evidence; a QA agent that neither wrote nor reviewed the change exercises it itself and gives the verdict. `automerge.defaultToHumanQa` is `true`, so `om-auto-merge-buddy` does not start its own QA for a missing approval and waits for `qa-approved`; do not run it with `--auto-qa`, which overrides this. The buddy does not enforce the rest. It reads the `qa-approved` label with its `QA head:` line and does not check who did the QA; all agents share one account. It also accepts `skip-qa` without a confirmation and does not check for the second review by Codex. In the queue too, the reviewer and the QA agent are two different agents, neither of them the author, a `skip-qa` PR needs the QA agent's one-line confirmation with the head SHA, and a `risk-high` PR needs a Codex review of the current head. Whoever adds the `automerge` label, or proposes the PR for it, checks all three. A fix that the buddy pushes makes the review, the Codex review and the QA stale, so they are needed again; the buddy does not make sure of that, so it only prepares a PR, and the merging agent checks the approvals.
- **No self-QA on `risk-high`.** A PR labeled `risk-high`, or one whose diff touches auth, sessions, data scoping, money, schema migrations, or shared contracts (the `risk-high` inference above), needs a QA reviewer (a QA agent that neither wrote nor reviewed the change counts), or a maintainer's explicit exception stated on the PR; `om-auto-qa-pr` withholds the sign-off on such a PR and posts the evidence only, and the QA reviewer judges it and applies `qa-approved`. A change to auth or money also needs a second person's review regardless of the QA path.

## Merging by an agent (owner decision of 2026-12-13)

An agent may squash-merge a PR, also into `main`, without the `automerge` label when all three hold on the **same final head SHA**. The merging agent may be the author agent. The review and the QA come from two different agents, and neither of them is the author; an agent that pushed a fix to the PR has written part of the change.

1. **CI is green.** Every check on the head finished green, not only the required one, and the PR has no conflict. A check that the workflow skips on purpose counts as green; a pending, cancelled or failed one does not. The ruleset on `main` asks for a PR, a squash merge and the check "Lint, test, build, e2e, Lighthouse", and nobody can bypass it. Only that one check is required, so the merging agent checks every check.
2. **An independent review approves.** An agent that did not write the change reviewed it in a fresh context and its verdict is "merge" / APPROVED. "Merge after fixes" is not an approval. The review comment names the reviewed head in the line `Review head: <sha>`, like the `QA head:` line, so that the merging agent can check all three approvals on one head. A `risk-high` PR also needs the second review by Codex (next section).
3. **A QA agent approves.** A QA agent that is neither the author nor the reviewer exercises the change itself and approves it on the PR, with evidence and the line `QA head: <sha>`. Self-QA by the author is not enough for this path. On a `skip-qa` PR the QA agent confirms in one line, which names the head SHA, that the lane is right and that nothing user-visible changed.

Rules for this path:

- **A push makes the approvals stale.** After a new commit, or a change of the PR's target branch, all three must hold again.
- **Hard stops, unchanged.** No agent merges a PR with `do-not-merge`, `blocked`, `qa-failed`, `changes-requested`, an active `qa` label (a tester is on the PR) or a live `in-progress` claim of another run. The stops that `om-auto-merge-buddy` already respects hold here too: an open human QA NO-GO and `automerge-blocked` (parked until a human clears it). The app repository also stops on `state:needs-decision` and on `needs-human-qa` without the owner's `qa-approved`. These two labels do not exist here today; if they are added, the same stops apply.
- **`risk-high`.** The rule that a `risk-high` PR needs a QA reviewer is met by a QA agent that neither wrote nor reviewed the change. Self-QA by the author stays forbidden.
- **PRs from outside wait for the owner (owner decision of 2026-12-13).** When the author association of a PR is not owner, member or collaborator, no agent merges it on its own, on either path: it waits for the owner's approval. A replacement PR that carries such a change counts the same. Dependabot and the agents on the owner's account use the normal path.
- **Merge with a head guard:** `gh pr merge <number> --squash --match-head-commit <sha>`, with the SHA the three approvals name. `om-approve-merge-pr` calls **merge-pr** without naming the guard, so on this path the agent runs the guarded command itself. Stacked PRs merge in stack order, base first.
- **Check the deploy after a merge to `main`.** Every push to `main`, docs-only changes included, starts `.github/workflows/deploy.yml`. It runs lint, typecheck and unit tests, builds the site, checks the byte budgets and the update feed, and uploads the result to Cloudflare Pages, which serves lintelapp.com. It does not run e2e or Lighthouse, and nobody has to approve it. The merging agent waits for the run of the merge commit and reports the result on the PR. A green run is not enough: without the Cloudflare secrets the job is green and deploys nothing, so check that the step "Upload to Cloudflare Pages" ran. A run that waits in the queue is cancelled when a newer one arrives; then report the newer run.
- **Worker agents on OpenCode Go and Codex never merge and never set `qa-approved`.**
- Agents still never push a tag, publish a release, approve a deployment or touch secrets. The deploy that a merge starts by itself is not such an approval.
- The `automerge` queue prepares PRs, it does not merge them (`automerge.mode` is `prepare-to-merge`, owner decision of 2026-12-13). `merge-queue` on such a PR means that the buddy saw its three signals, not that the approvals above hold: the merging agent checks every point of this section first. The queue keeps its own rules and the same rules for who reviews and who does the QA, `skip-qa` and the Codex review included (see "The QA gate"). `automerge.requireIndependentReview` stays `false`: it means a native GitHub approval by another person, which one shared account cannot give.

## Second review by Codex (`risk-high`)

A `risk-high` PR gets a second, read-only review by Codex, besides the independent Claude review. It uses the model `codex-deep` of `agentHarness` in `.ai/agentic.config.json`, which is from another model family than Claude.

- The Claude reviewer checks each Codex finding against the code and writes the result in the review. A confirmed blocker or major blocks the merge like the reviewer's own finding. The reviewer does not approve before this is done.
- Codex never edits, labels or merges in this role.
- Like the first review, it covers one head: a push makes it stale.
- If Codex is unavailable, the PR waits, also when a run stops with an error (for example a usage limit) and gives no verdict, or the owner waives the second review on the PR.

Run it in a worktree checked out at the PR's head, after `git fetch origin main` (when the PR targets another branch, use that branch in both places). The command is `agentHarness.models.codex-deep.commands.review` with the model and effort from the config filled in, and without `--output-schema`, which only the harness needs. Take the command and the model from `main`, not from the PR under review, because a PR can change both:

```bash
echo "Review the changes of this branch: git diff origin/main...HEAD. Follow CODE_REVIEW.md, SDLC.md and BACKWARD_COMPATIBILITY.md. Do not change anything. List every finding with its severity (blocker, major, minor, nit), file and line, and the reason. End with the verdict: merge, or changes requested." |
  codex exec --ignore-user-config --ignore-rules --ephemeral --config model_reasoning_effort=high --sandbox read-only --cd "$PWD" --model gpt-6.3-astra -
```

The `multi` and `multi-optimized` profiles of `om-harness` do not replace this review. They are stage-only: they end at a staged diff, without a commit or a PR.

## The claim protocol

Before mutating an issue or PR, an agent claims it with all three signals: it assigns itself, adds the `in-progress` label, and posts a claim comment saying what it is doing. Any agent that finds an existing claim backs off instead of colliding. A PR carrying `in-progress` is also skipped by the merge tooling.

`in-progress` means **actively working**. Once an agent's work is finished and fully reported — labels applied, review submitted, comments posted — it swaps `in-progress` for `ci-monitoring` if it still intends to report the CI outcome. `ci-monitoring` is **not** a claim and blocks nobody: it says only that the CI-result follow-up comment is still owed, so another agent or a human may act on the PR freely. That distinction matters because CI runs long: an agent that reported its work and then died while watching a run leaves an honest, self-describing state instead of a lock nobody holds. The label comes off when the follow-up lands, or when the agent gives up waiting at `ci.maxWaitMinutes` and says so.

The claim is released when the work finishes — on success and on failure alike. A stale `in-progress` with no recent activity may be cleared by the maintainer.

### Reporting is decoupled from CI

Agents apply labels, submit reviews, and post comments **as soon as their work is done**, without waiting for CI to go green. A review submitted while checks are still running says so in its body: the ruleset on `main` plus the QA-approval gate hold the actual merge, and the approval covers the code, not a green run. The CI outcome arrives afterwards as a follow-up comment, which also corrects the pipeline label if the result changes the verdict.

The wait for that outcome is bounded by `ci.maxWaitMinutes` (default 40). When it expires with checks still running, the agent stops waiting, runs the local validation gate as its own evidence, posts that together with the still-pending check names and an explicit statement that no further follow-up is coming, drops `ci-monitoring`, and finishes.

A red signal does not short-circuit the review either. A failing required check or a conflicted head is collected as a **blocker finding** and reported together with the full code review, never instead of it: one review cycle gives the author the failing check, the conflict, and every code finding at once, rather than the cheapest red flag first and another cycle to discover the rest. Such a verdict is still `changes-requested` — completeness changed, the gate did not.

None of this touches the merge gates. Reporting early is safe; merging early is not — required checks still gate every merge, and the merge tooling refuses until they are genuinely green.

## The automation contract

The `om-auto-*` skills run this process unattended and are chainable: each accepts the artifact the previous one produced (an issue id, a spec path, or a PR number from the `PR: #<number> (link: <url>)` reference line every PR-producing skill emits), and each detects work already started — an open PR referencing the issue or plan — and continues on it rather than opening a duplicate. A completed autonomous run leaves a **ready** (non-draft), fully labeled PR — one pipeline label, category, QA meta, one risk (priority is Linear's field, not a label) — with a run-summary comment and, for user-facing changes, screenshots from the working app attached as PR evidence. Draft PRs are reserved for explicitly incomplete states: spec-only design PRs, interrupted hand-offs, or autonomous defaults flagged for human confirmation. Besides a QA agent acting as the QA reviewer, automation applies `qa-approved` only through the self-QA exception (`om-auto-qa-pr --self-qa-signoff`, always paired with `qa-self-verified`, on `risk-high` only under the explicit invocation-scoped risk override below); no authoring, review, or merge skill ever applies it.

## Validation gate

Every PR passes the full validation gate before review sign-off, in this order:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`
- `pnpm lhci`

Any non-zero exit fails the gate and blocks the PR. The implementing skills run the gate before opening a PR, and `om-check-and-commit` runs it before pushing a hand-worked branch. The command list lives in `.ai/agentic.config.json`; when it changes, update it there and in this section together.

## Amending this process

This document and `.ai/agentic.config.json` describe the same process: change them together, and re-run the `om-setup-agent-pipeline` skill when the toolchain or label taxonomy changes.

<!-- discovery:start -->

The product-layer blocks between `<!-- discovery:start -->` and `<!-- discovery:end -->` are owned by `om-setup-discovery-pipeline`: re-run it to add or refresh them, and edit everything else by hand.
<!-- discovery:end -->

The design contract the Design and Review stages read is set up once: `om-ux-setup` extracts it from the repository and is re-run when the design system changes.

Per-skill deviations — extra review rules, a different PR body template, an added gate step — belong in a repo-local skill of the same name at `.ai/skills/<skill-name>/SKILL.md`, which takes precedence over the installed skill (and can `@`-import or reference it to extend rather than replace it); local rules win, but a repo-local skill cannot grant what the installed skill's safety rules forbid.

## Human-confirmed issue autofix queue

`om-auto-issue-triage` proposes useful open issues with decided scope and bounded
work. It applies `autofix.label` (default `cez-autofix`) only to issues a human
confirms after seeing evidence. It skips active/uncertain claims, preserves
assignees, rechecks current state and verifies label read-back. The label may
trigger the repository's existing worker; this skill does not install or invoke
one. Implementation remains `om-auto-fix-issue` or the existing worker, with all
normal specification, code-review, QA and CI gates unchanged.
