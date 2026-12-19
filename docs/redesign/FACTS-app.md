# FACTS-app: what the macOS app really does (for SHAPE-v6 §11 Q1, Q3, Q10, Q11 and the privacy copy)

Date: 2026-12-11. Read-only research in the app repository `lintel` (`main`, latest tag `v0.1.0-beta.2`). Nothing in the app repo was changed. Paths are relative to the app repo. Owner decisions at G1 are taken as final: beta counts as shipped; Claude may be named as an optional notes/actions model; OpenCode and ChatGPT are "next".

## Summary table

| #   | Question                                    | Verdict                                                                                                                                                                                                                           |
| --- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a   | Audio retention                             | **Both are partly wrong.** Default: encrypted audio exists on disk only while a meeting is processed, then is deleted. Opt-in "Keep recordings" keeps it encrypted for 30 days.                                                   |
| b   | Actions connectors at first release         | **None exist in code.** Actions are a design spec only. No connector, no mail/calendar/Jira code in `Sources/`. Nothing can be listed as shipped.                                                                                 |
| c   | LLM providers                               | **Shipped: built-in local models and Claude Code (CLI).** OpenCode and ChatGPT/Codex are **not built and not committed** (a "direction"). **Corrected 2026-12-12:** dictation also supports your own server on this Mac, see (c). |
| d   | `no-bot`, `speakers`                        | **`no-bot` verified** (system-audio tap, no joining). **`speakers` verified** with two caveats (labels are Polish strings in the data, names are suggested and need Yes/No).                                                      |
| e   | "Nothing is sent anywhere" vs actions       | **Contradiction is real**, but only once actions ship. Today the sentence is true for Local, and the second half already says Claude is optional. Site must not reuse it.                                                         |
| f   | Zapier, Make, n8n counts (added 2026-12-12) | Platform figures only; see (f). No such connector exists in the app.                                                                                                                                                              |

## (a) Audio retention

**Verdict.** The two statements are not contradictory once scoped, but each is incomplete.

- Onboarding says: "Recordings, notes and dictations are saved on this Mac, encrypted." (`Sources/LintelUI/Onboarding/OnboardingPrivacyPage.swift:44`, also in the `v0.1.0-beta.2` tag). That is true for notes and dictations (SQLCipher stores). For **recordings** it is true only while the meeting is processed, or if the user switches on "Keep recordings".
- Claim `record-audio-deleted` ("deletes temporary audio after processing", registry `content/claims.ts:43`, source meeting-notes spec Q7) is true for the **default**.

**Evidence.**

- Default behaviour: `MeetingSession.markReady` keeps audio only `if keepAudio()`, otherwise `spoolStorage.removeSpools(...)` then `audio_state = .deleted` (`Sources/MeetingsPlugin/Recording/MeetingSession.swift:1366-1388`). The audio is deleted only after the status is really `ready`. The same rule applies to a recovered meeting (`Recording/MeetingResumer.swift:537`).
- `keepAudio` defaults to **false** (`Sources/MeetingsPlugin/MeetingsSettings.swift:246`, `settings.bool(Key.keepAudio, default: false)`).
- Spec Q7: temporary audio deleted after a successful run; changed by MEET-1.1 (decision M-Q3): `plugins.meetings.keepAudio`, default off, keeps the **encrypted** spool for 30 days, `audio_state = kept` (`.ai/specs/2026-11-03-meeting-notes.md:15`).
- While it exists the audio is an **encrypted spool** with frames encrypted, excluded from Time Machine and, best effort, Spotlight (`Sources/MeetingsPlugin/Spool/SpoolStorage.swift:5`; spec risk row `.ai/specs/2026-11-03-meeting-notes.md:304`: up to about 700 MB on disk until processing is done, interrupted meetings kept up to 7 days for recovery).
- Setting copy: "Keeps the encrypted audio of the voices in your meetings for %lld days, on this Mac only." (`Resources/Localizable.xcstrings:11092`); "Delete Kept Recordings…", "Delete Temporary Recordings…".
- Residual risk the spec names: SSD blocks after deletion (`.ai/specs/2026-11-03-meeting-notes.md:304`). So do not claim "securely erased".

**Recommended site copy (EN).**

- Privacy / meeting-notes: "Lintel records the call on your Mac, turns it into a transcript, then deletes the recording. The audio is encrypted while it waits, and you can choose to keep it for 30 days."
- Short: "Recordings are encrypted on your Mac and deleted after the transcript is ready, unless you choose to keep them."
- Claim `record-audio-deleted`: keep, and **reword to the scoped sentence** above. Never "no audio is ever stored" (it is stored, encrypted, until processing ends) and never "recordings are saved" without the default.
- **App-repo fix to raise:** onboarding line 1 should read "Notes and dictations are saved on this Mac, encrypted. Meeting audio is deleted once the transcript is ready." so site and app agree.

## (b) Proactive-action connectors

**Verdict.** None exist. "Post-meeting actions" is a **design** (`.ai/specs/2026-12-09-post-meeting-actions.md:9`: "Status: design"). `Sources/` has no `LintelConnectors` target, no OAuth, no MCP client, no mail, Jira, Slack or CRM code; the only EventKit-like hits are unrelated Notes UI files. `CHANGELOG.md` (through `0.1.0-beta.2`) lists no actions feature. `grep` for `useCalendar`/`EKEventStore` finds nothing.

**What the spec plans (phases, `.ai/specs/2026-12-09-post-meeting-actions.md:786-885`; all decisions D1-D23, Z1-Z4, I1-I25 made 2026-12-09/10).**

| Phase | Content                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------- |
| 0     | Design and measurement; prototype v5 done (PR #389); owner part of the Zapier/Make MCP check open                         |
| 1     | Detection core (no UI)                                                                                                    |
| 2     | **Cards without accounts**: Actions tab, card renderer, Open as Draft (mail), Calendar on this Mac, `.ics`, invite guests |
| 3     | Microsoft (mail, calendar)                                                                                                |
| 4     | Google (mail, calendar)                                                                                                   |
| 5     | MCP core and dynamic cards (Linear, Asana)                                                                                |
| 6     | Zapier and Make MCP                                                                                                       |
| 7-8   | Jira Cloud; Jira Data Center/Server                                                                                       |
| 9-10  | Slack; HubSpot and Salesforce                                                                                             |
| 11    | Webhook "Send to <automation>…"                                                                                           |

"Later" (not v1): mail and calendar through an MCP connector, more catalogue entries, bulk approval, multiple accounts (spec lines 57, 145, 268).

**Design rules usable as site facts once shipped** (spec; verify each on the release build):

- Nothing is sent, booked or created until the user clicks; mail is held 10 s after the click (D21 for Slack, same pattern for mail).
- Lintel never chooses a delete by itself (spec line 317).
- Detection uses the same AI that wrote the notes (this Mac or Claude).

**Recommended handling.** The first release that sets `SITE_LIVE` decides Q1/Q2. Until the owner says which phases ship, the site must list **zero** connectors as available. Safe framing, already in `SHAPE-v6` as claim status `gated`: "Follow-ups: email, calendar invite, ticket. Coming soon." The site may name Google, Microsoft, Jira, Slack, HubSpot, Salesforce, Linear, Asana, Zapier, Make only on a "planned" surface, per phase, never as "works with". Smallest honest first release: phases 0-2 only (draft email, Mac calendar event, `.ics`), no accounts, no network writes.

## (c) LLM providers

**Verdict.** Two ways to write notes today: built-in local models (llama.cpp) and **Claude Code** through the user's own installed CLI. Nothing else.

**Correction (2026-12-12).** "Nothing else" holds for meeting notes only. **Dictation cleanup** (Settings → Dictation → "Tidy up with") also offers **"My server"**: the user's own OpenAI-compatible server **on this Mac** (loopback addresses only), with Ollama (11434), LM Studio (1234) and llama-server (9931) auto-detected (`Sources/DictationPlugin/EndpointProbe.swift`, `TextFormatter.swift`, `LoopbackPolicy.swift`; `docs/decisions/0005-builtin-llm.md:127`; `CHANGELOG.md` 0.1.0-beta.2). Remote endpoints are not supported.

**Evidence.**

- Built-in model catalog, downloaded from Hugging Face on request, SHA-256 pinned (`AGENTS.md` LintelSpeech / `LLMModelCatalog`).
- `LintelProviders`: "Claude Code only" (`ProviderDescriptor`, `AGENTS.md` LintelProviders row); `knownProviders = [.claudeCode]` (`Sources/MeetingsPlugin/MeetingsSettings.swift:21-23, 103-113`); `isolationVerified` true for `claudeCode` (`Sources/LintelProviders/ProviderDescriptor.swift:142`).
- Meetings: Settings → Meetings → "Notes are written by" lists Local and Claude Code; models Sonnet, Opus, Fable (Haiku hidden); "Add provider…" disabled. Choosing it is the consent, no window (owner decision 2026-11-20).
- Dictation: Settings → Dictation → "Tidy up with" lists Claude for Standard and Full levels (`CHANGELOG.md` beta.2: "you can now choose Claude … It uses your own Claude Code").
- Others: Codex "not ready", needs canary and a read of OpenAI's terms (`.ai/specs/2026-11-10-external-ai-providers.md:187,200,660,683`); `docs/decisions/0011-external-providers.md:364`: "Codex/ChatGPT, Pi, OpenCode are a direction, **not a commitment**". Gemini and Grok are Phase 3, unverified. No OpenCode descriptor anywhere in `Sources/`.
- Claude runs as a **child process of the user's own Claude Code CLI**, stdin only, empty working directory, environment allowlist, no network code of Lintel's own (`AGENTS.md` LintelProviders row). The user's text goes to Anthropic through that CLI.

**Recommended site copy (EN).**

- Shipped: "Notes are written on your Mac by default. You can choose Claude Code instead, using your own Claude account."
- Next: "More providers are next, including OpenCode and ChatGPT. They are not available yet."
- Do not write "supports ChatGPT/OpenCode", "works with any model" or "bring any LLM". Claim `other-models` stays `planned`. Name Claude only inside this sentence and with the "optional, your own account, you choose it" frame, which needs the scoped exception in the model-name test (Q3).
- Never claim "Claude Sonnet 5.5" etc. as the shipped default; the models offered are Sonnet, Opus, Fable by alias.

## (d) `no-bot` and `speakers`

**`no-bot`: verified.**

- Capture is local: the microphone through `MicrophoneCapture`, remote participants through a Core Audio **process tap** (`CATapDescription(stereoGlobalTapButExcludeProcesses:...)` + `AudioHardwareCreateProcessTap`, `Sources/MeetingsPlugin/Capture/CoreAudioProcessTapBackend.swift:138,145`). It never joins a call, has no meeting-platform integration and no calendar access today. Onboarding row: "Hear other people in a call" (`Resources/Localizable.xcstrings:30766`).
- Meeting detection (off by default) only watches which app uses the microphone and offers a HUD suggestion; it never joins (`AGENTS.md` Meetings row, Phase 3 `MeetingDetector`).
- Caveats for copy: remote people are not announced to others in the call, so the site must keep the consent line the app itself shows ("When you record a meeting, tell the other people. Lintel reminds you." `OnboardingPrivacyPage.swift:56-60`). Requires System Audio Recording permission (and the microphone).
- Recommended: "No bot joins your call. Lintel listens on your Mac, to your microphone and the call's audio." Add the consent reminder nearby. Do not claim "invisible" or "undetectable".

**`speakers`: verified, with limits.**

- Offline diarization with FluidAudio `OfflineDiarizerManager` (`Sources/MeetingsPlugin/Diarization/FluidDiarizer.swift:9,17`); when diarization fails or is skipped the mode falls back to `channels` (me / others) (`Diarization/SpeakerAssigner.swift:97-105`).
- Speaker names (F1, shipped in beta.2, `CHANGELOG.md:24`): names come from the conversation ("someone introduces themselves or is addressed by name") and **a suggested name asks once, "Marek?" with Yes and No**; a name the user typed or confirmed is never overwritten. Setting "From the conversation" is on by default. Names are a request to the writer model (built-in or Claude if chosen).
- Quality is not claimed as numbers: offline DER about 15 % on AMI per the spec (`.ai/specs/2026-11-03-meeting-notes.md:48`). Do not print a number on the site.
- **Bug for the app repo (matches GATE-G1 item 7):** the speaker labels the code writes are Polish strings ("Ja", "Inni", "Mówca N": `Sources/MeetingsPlugin/Storage/MeetingsStore.swift:309`, `Names/SpeakerNamePrompt.swift:19`), so an English UI can show "Mówca". Do not use app screenshots with those labels in EN prototypes; use "You", "Speaker 2" or real names in site mocks.
- Recommended: "Lintel tells speakers apart and uses the names people say out loud. You confirm a guessed name with one click." Never "knows who everyone is".

## (e) "Nothing is sent anywhere" vs actions

**Verdict.** The sentence is currently defensible only for the Local setting and is already hedged in onboarding; it will be **false** the day actions send mail or create tickets.

**Evidence.**

- Onboarding: "Nothing is sent anywhere. Later you can choose Claude to write notes; Lintel asks first." (`OnboardingPrivacyPage.swift:51`). Problem 1: "Later you can choose Claude" already contradicts "Nothing is sent anywhere" for users who choose Claude. Problem 2: "Lintel asks first" is not true today for Claude, because **choosing the provider in settings is the consent, no window** (`AGENTS.md` Meetings row, owner decision 2026-11-20). Problem 3: once actions ship, a click on Send moves data to Google, Microsoft, Jira, Slack and so on, which the spec itself calls "the first outward network writes" (`.ai/specs/2026-12-09-post-meeting-actions.md:137`).
- Local-setting variant: "Notes are written on this Mac. Nothing is sent anywhere." (`Sources/MeetingsPlugin/MeetingsPlugin+Status.swift:167`) is true for that status only.
- Today's real network traffic: model downloads (HTTPS, Hugging Face allow list), the Sparkle update feed, and the Claude CLI's own traffic when the user chose Claude (`AGENTS.md` LintelProviders and Dictation rows; spec line 137).

**Recommended site copy (EN).**

- Home trust line (already in BRIEF): "Nothing is sent, booked or created until you click." Use only on actions surfaces and mark it `gated` until phase 2+ ships.
- Privacy page lead: "Local first, your call. Speech recognition and notes run on your Mac by default. Anything that leaves it, such as notes written by Claude or an email you send, happens only because you chose it."
- Never use: "Nothing leaves this Mac", "Your words stay on this Mac" as a global claim, "Nothing is sent anywhere", "Lintel never sends data". Keep claims `local-first` shipped with that wording and `no-telemetry` as `assumption` until the owner confirms (registry `content/claims.ts:90`; no telemetry or analytics code was found in `Sources/`, but the owner confirmation is still the gate).
- **App-repo fix to raise (already GATE-G1 item 7):** change onboarding point 2 to "Everything runs on this Mac by default. If you choose Claude for notes, your transcript goes to Claude through your own account." and drop "Lintel asks first" or add the real prompt.

## Registry actions this research supports (for the orchestrator)

> **Superseded on status, 2026-12-18 (PR #26).** The "Suggested status" column below is the 2026-12-11 research view. A claim is `shipped` only with a `verifiedIn` check on a published release (ADR 0005); the final evidence review of `v0.1.0-beta.2` is recorded in the [claims audit](../launch/claims-audit.md). The current statuses are in `content/claims.ts` and in the spec's "Product claims". The wording advice stays valid.

| Claim id                  | Suggested status                      | Reason                                                      |
| ------------------------- | ------------------------------------- | ----------------------------------------------------------- |
| `record-audio-deleted`    | `shipped`, reword                     | True by default, opt-in keep is encrypted 30 days (a)       |
| `no-bot`                  | `shipped`                             | Process tap, no joining (d)                                 |
| `speakers`                | `shipped`, wording above              | Diarization plus suggested names with confirmation (d)      |
| `hero-notes`, `record`    | `shipped` under A2 (beta counts)      | Meetings on by default since 2026-11-24, in `v0.1.0-beta.2` |
| actions cards, connectors | `gated`, keep                         | No code exists (b)                                          |
| `other-models`            | `planned`; add a `shipped` Claude row | Claude Code shipped, OpenCode and ChatGPT planned (c)       |
| `local-first`             | `shipped`, keep wording               | Must say "by default" and name the exceptions (e)           |
| `no-telemetry`            | `assumption`, keep                    | Owner confirmation still pending                            |

## (f) Third-party automation counts (added 2026-12-12)

**Verdict.** Zapier, Make and n8n publish their own counts. They are facts about those platforms, not about Lintel, and no Zapier, Make or webhook connector exists in the app yet (b). Do not print them before the matching claim is `shipped`. Details and second wordings: `docs/research/2026-12-redesign/H-providers-integrations.md` §4.

**Evidence** (format of `content/facts.ts` `Fact`; `source` carries the exact wording).

| id                 | value     | source (URL and exact quoted wording)                                                    | measuredOn | note                                                                                                                                                                                                            |
| ------------------ | --------- | ---------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `zapier-apps`      | `10,000+` | https://zapier.com/ : "AI-powered automation across 10,000+ apps."                       | 2026-12-12 | Checked by direct fetch. https://zapier.com/apps: the meta description says "10,000+ apps", page data has "more than 10,000 apps" and `totalApps` 10716; the fetch tool rendered "Zapier connects 10716+ apps". |
| `make-apps`        | `3,500+`  | https://www.make.com/en : "Connect 3,500+ apps out of the box"                           | 2026-12-12 | Read by fetch tool only (direct fetch of the integrations page returned 403). The same page also says "3,000+ native apps".                                                                                     |
| `n8n-integrations` | `2,000+`  | https://n8n.io/integrations/ : "Browse 2,000+ integrations for apps, services, and APIs" | 2026-12-12 | The same page shows "3182 integrations"; https://n8n.io/ says "500+ native integrations". n8n is in no app spec.                                                                                                |

**Recommended site copy (EN), once the connector ships.** "Connect to 10,000+ apps through Zapier." Never "Lintel has 10,000+ integrations".
