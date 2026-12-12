# 🔍 Pre-implementation analysis: Site redesign (v7)

**Readiness: conditional.** Implementation can start once the owner has set two secrets and one variable (below). Steps 5.4 and 5.5 (the launch) cannot finish until the owner answers five questions and the app ships what the page promises.

Spec: `docs/specs/2026-12-12-site-redesign.md` · audited 2026-12-12 against `BACKWARD_COMPATIBILITY.md`, using the section list built into `om-pre-implement-spec` (the repository has no spec template of its own).

**How strict this verdict is.** Read literally, readiness item R2 fails while any ⚠ question is unanswered, and one failed item means no-go. I graded it conditional because the task allows open questions with safe defaults, and because steps 0.1 to 5.3 use defaults that are cheap to change. Some of them show up early: the Beta label, for example, ships in step 0.10. I did not answer any ⚠ question on the owner's behalf.

The same agent wrote the spec, declared its status "Ready" and wrote this audit, so this is not an independent review.

## What the owner has to do first

| Before step     | Action                                                                                                                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.2             | Set the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and the variable `RELEASE_REPO=mjozefiak/lintel`. With the secrets but without the variable, every production deploy fails |
| 0.4             | Check that the token may create preview deploys. Step 0.5 cannot pass its exit test without them                                                                                               |
| 2.7, 4.1 to 4.6 | Approve the new home, and the tone of the comparison pages                                                                                                                                     |

I did not check whether the secrets and the variable are already set.

## ⚠️ Decisions for the spec owner

| Question in the spec                                                    | Recommended answer                                                              | What it costs                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| ⚠ Q1: does the "official release" have to be a stable one?              | Let a beta count, and switch `SITE_LIVE` on by hand                             | A public launch on beta software                                                |
| ⚠ Q2: show "Beta", and which release to offer once a stable one exists? | Show "Beta" and keep one rule for download and update feed                      | New visitors may get a beta after the first stable release                      |
| Q3 (closed): a name that cannot ship                                    | Decision 6: it holds the launch                                                 | The launch waits for the slowest name                                           |
| ⚠ Q9: is "no telemetry" true?                                           | Confirm it; none was found in the code                                          | Until then it blocks launch                                                     |
| ⚠ Q10: publisher details for the legal page                             | Supply them                                                                     | Until then it blocks launch                                                     |
| ⚠ Q11: who reviews the Polish copy?                                     | Name one native reviewer                                                        | 32 of the 33 pages have no separate copy author                                 |
| Q15: must all 33 pages exist at launch?                                 | Yes by default. The 19 comparison pages are the part that could ship separately | Waiting for them may delay the launch; leaving them out leaves gaps in the menu |

**Scope:** the spec bundles the redesign with 19 comparison pages that would work on their own. I recommend keeping one spec, because they share the registry, the shell and the launch gate, and phase 4 can be dropped without changing phases 0 to 3.

## 📋 Readiness gate

| #   | Item                       | Result                 | Evidence                                                                                                                                                                       |
| --- | -------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Declared status            | ✅                     | "Status: Ready". The design and nine decisions are accepted                                                                                                                    |
| R2  | No blocking open questions | ⚠ for 5.4 and 5.5 only | 15 questions, each with a default and the step that needs it. Five wait for the owner                                                                                          |
| R3  | Traceability               | ✅                     | 24 requirements. Each has a step and a test, checked by script                                                                                                                 |
| R4  | Contracts defined          | ✅                     | Pages, claims, catalog, competitors, release data, headers, JSON-LD. The interface refers to the accepted prototype and names its components and states                        |
| R5  | Phases are deliverable     | ✅                     | 46 steps. Every dependency points to an earlier step, checked by script. Whether each step passes its own gate was judged by reading and searching the code, not by running it |
| R6  | Grounded in the codebase   | ✅                     | All file and line references were opened. The routing and CSP design was built in a scratch copy                                                                               |

## 💥 Backward compatibility

| #   | Surface             | Step          | Change                                                                | Severity | Migration path                                                          |
| --- | ------------------- | ------------- | --------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------- |
| 1   | §1 Public addresses | 0.6           | `/pl/legal/` moves                                                    | Warning  | 301 in the same pull request as the sitemap and alternates              |
| 2   | §1 Update feed      | 0.2           | `/appcast.xml` is added. Every shipped app build already points to it | Warning  | Merged first; guarded by the deploy                                     |
| 3   | §2 Release assets   | 0.2, 0.10     | Pre-releases count; `CHANGELOG.md` is read too                        | Warning  | Document updated in the same steps. The app already publishes both      |
| 4   | §3 Build variables  | 0.2, 0.8, 2.7 | `RELEASE_STRICT` added, `NOTARIZED` removed, a gate on `SITE_LIVE`    | Warning  | Meaning of `SITE_LIVE` unchanged; `NOTARIZED` is ignored before it goes |
| 5   | §4 Headers and CSP  | 0.3, 0.5      | One CSP per page; COOP dropped                                        | Warning  | The CSP gets tighter. Must be proven on a deployed preview before merge |
| 6   | §5 Facts and claims | 0.7, 2.7      | A fifth status; four claims and one fact retired                      | Warning  | Everything that is not `shipped` still blocks launch                    |

Nothing here is Critical, because each change has a migration path in the spec.

## ⚠️ Risks

| Risk                                                                                            | Level  | Impact                                              | Mitigation                                                          |
| ----------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------- | ------------------------------------------------------------------- |
| The app work behind the page is large: 270 to 526 engineer-days by the app scope's own estimate | High   | The launch date is unknown                          | The site can be finished and stay `noindex`; a name can be removed  |
| Cloudflare's handling of a removed and re-set CSP is documented but untested here               | High   | Pages without working scripts, or with two policies | Exit gate of step 0.5, with a fallback                              |
| The launch gate and the update feed share one deploy                                            | High   | A blocked site deploy would hold back app updates   | The gate runs on pull requests first, and dates never stop a deploy |
| Home's HTML may pass 80 KB, because Next repeats the markup in its payload                      | Medium | A failed budget late in the work                    | Measured in step 1.5, with a sprite file as the fallback            |

## Findings fixed in the spec

| #   | Finding                                                                                                                                | Severity     | Fix                                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------- |
| 1   | Claim ids did not match the copy deck, which arrived while I was writing (`writer-*`, `actions-connector-*`)                           | Critical     | The catalog uses the deck's ids. Gmail and Google Calendar shared one id and now have one each |
| 2   | Step 3.4 depended on the later step 3.8                                                                                                | Critical     | The two were swapped: 404 is 3.4 and legal is 3.8                                              |
| 3   | The design assumed one CSP rule and one catch-all route could serve 66 pages                                                           | Critical     | A test build showed both fail. The spec uses one rule per page and one folder per language     |
| 4   | Hum's loops are plain CSS in v7, so they run without JavaScript, when Pause cannot work (WCAG 2.2.2)                                   | Important    | Loops run only when the head script allows them                                                |
| 5   | The privacy table said update checks happen regularly, and left out dictated text sent to a chosen provider                            | Important    | Both rows corrected from the app's changelog: the app asks before it checks for updates        |
| 6   | A fact or claim past its date could have stopped a deploy, and the update feed with it                                                 | Important    | Requirement R8: dates report, and never block                                                  |
| 7   | llama.cpp and Claude would have started as `shipped`, though neither finds follow-ups yet                                              | Important    | All 17 models start as `shipped-at-launch`                                                     |
| 8   | Eight product claims used by the copy were missing                                                                                     | Important    | Added, and checked by script against the deck                                                  |
| 9   | Changing the icon to Hum would have put Hum in the structured data as the company logo (`lib/jsonld.ts:55`)                            | Important    | Step 5.2 gives the logo its own file first                                                     |
| 10  | The launcher facts carry a different date than their source                                                                            | Nice to have | Corrected in step 0.7                                                                          |
| 11  | The count of new addresses was wrong (62, not 63); step 5.6 named no files                                                             | Nice to have | Corrected                                                                                      |
| 12  | Step 0.6 moved `/pl/legal/` but not the byte budget, Lighthouse and browser test lists that name it, so its own gate would have failed | Critical     | Those files are part of 0.6                                                                    |
| 13  | Step 0.7 would have failed today's test that every claim points to existing copy                                                       | Critical     | A claim may list no keys until a page uses it                                                  |
| 14  | Claims were retired while the old home still showed them, and some had no step at all                                                  | Critical     | All four go in step 2.7, with the old home                                                     |
| 15  | The comparison hub came after the pages that link to it                                                                                | Important    | Published first, in step 4.1                                                                   |
| 16  | Product claims had no starting status, so step 0.7 was guesswork                                                                       | Important    | A table with a status and a reason for each                                                    |
| 17  | New pages would have linked to a download page that did not exist yet                                                                  | Important    | Buttons lead to the `.dmg` until step 3.2                                                      |
| 18  | What the owner has to do before step 0.2 was not listed                                                                                | Important    | Table added to the spec                                                                        |
| 19  | The longest chain was written by hand and wrong                                                                                        | Nice to have | Derived from the dependencies: 17 steps                                                        |

## 📋 Remediation plan

1. **Before implementation:** nothing is left to change in the spec.
2. **During implementation:** prove the CSP on a deployed preview (0.5); record the size of a page with all logos (1.5); check task time of the sound band on a slow CPU (1.7); settle the copy deck's wording notes U1 to U14 (2.7).
3. **Before launch, by the owner:** answer Q1, Q2, Q9, Q10 and Q11.

## 🧪 Audit limits

- **Checked by script:** 35 of 35 sitemap rows equal to `tools/sitemap-table.md`; 33 pages each published by exactly one step; 49 of 49 catalog names with a unique claim id; every file in `prototypes/v7/src` present in the mapping; 24 of 24 requirements with a step and a test; dependencies; file references; every claim id in the copy deck; formatting.
- **Built in a scratch copy, since deleted:** Polish slugs, separate CSS and JavaScript per page, header size for 66 pages.
- **Not tested:** anything on Cloudflare; the v7 components inside Next; Lighthouse with the new design in Next; Safari, Firefox, real phones, VoiceOver.
- **Taken from other documents and not checked again:** app effort estimates, vendor rules, platform counts, the blocking-time measurements on `feat/mobile-tbt-coop`.
- The two remote branches were read and not run.
- `paths.specs` in the config points to `.ai/specs`. I followed the task and the repository's habit, `docs/specs/`.

Readiness: conditional
Report: docs/redesign/PRE-IMPLEMENT-spec.md
Spec: docs/specs/2026-12-12-site-redesign.md

**Orchestrator correction (2026-12-12):** the spec had defaulted Q3 to "the name leaves the site", which contradicts owner decision 6. It now holds the launch (step 5.5, risk table, Q3).

**After the independent review (2026-12-12):** [REVIEW-phase4.md](REVIEW-phase4.md) found 25 problems that this audit missed. All are settled in the spec and the documents it names; its "Resolution" table says where. This audit describes the spec before those fixes. What changed most: step 0.2 (the update feed) now merges first and 0.1 second; the spec has 48 steps (0.2b and 2.7b are new) and 25 requirements; Q2 is needed by step 0.10 and Q4 by 0.7; Q16 to Q18 are new; the app estimate is 266 to 518 engineer-days. The sentence "nothing is left to change in the spec" no longer holds for the audited version.
