# App launch scope: what the macOS app must ship natively before `SITE_LIVE`

Date: 2026-12-12. App evidence: app repo at commit `15c7768d` (latest tag `v0.1.0-beta.2`), read-only. App paths are relative to that repo; `web:` paths are relative to this one. "Actions spec" = `.ai/specs/2026-12-09-post-meeting-actions.md`; "providers spec" = `.ai/specs/2026-11-10-external-ai-providers.md`.

**Rule (owner decision 6):** every name on the v7 page ships natively, or `SITE_LIVE` stays off. No named app may be covered "via Zapier" or "via a webhook".

**Result:** only 2 of 49 names, Zoom and Microsoft Teams as call capture, already have all the code they need, and both still need a release check. No model is complete, because the page also promises that each one finds follow-ups. The app has no connector, OAuth, MCP, EventKit or remote-API code: a search of `Sources/` for `EKEventStore`, `MCPClient`, `OAuthPKCE` and `LintelConnectors` returns nothing.

## 1. How to read this

- **Effort** is focused engineer-days including tests, gallery scenes, EN/PL strings, docs and review: **S = 1–3 days, M = 4–8 days, L = 9–15 days.** These are planning estimates, not measurements. Shared work is counted once, in section 3; an item's effort assumes its dependencies exist.
- **Web sources** carry a label. **[read]** = a tool read the vendor page on 2026-12-12 and reported the passage. **[search]** = summary of a search restricted to the vendor's site, 2026-12-12. **[app research]** = the app repo's own research, with its date. **[unverified]** = my knowledge or an inference; check before building. A vendor fact without a label is unverified. Re-read the page before any commitment.
- **"Native" here means** that Lintel ships the connector itself: its own Connect row, its own card and a direct connection to the named vendor. Using that vendor's own MCP server counts (Q11). Going through Zapier, Make or a server the user adds does not.
- **Cards:** Linear and Asana get native layouts. ClickUp, Monday and Todoist use the dynamic form of F6. Notion uses the document card of F7.
- **Catalog markers:** each name from `web:docs/redesign/prototypes/v7/src/catalog.mjs` has exactly one `###` heading with the exact name. Foundations are `### F…`, product claims `### P…`.

**Coverage check: 49 of 49 catalog names have exactly one `###` heading (models 17, call capture 3, cards 12, automations 5, "Also" row 12); 0 missing, 0 duplicated, 0 extra.** The check script is in section 12.

## 2. Conflicts to settle first

Decision 6 (2026-12-12) is newer than the actions spec's decisions (2026-12-09/10) and overrides them. The app spec still says the opposite, and its rule is that agents make no product or UX decision and build the UI 1:1 from an accepted prototype (Actions spec:10). So every row needs a spec amendment, and most need a prototype iteration (F1).

| App spec today                                                                                                                                                    | Blocks                                                                                                                          | Needed amendment                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **D18 = C**, "nothing local": no Reminders, URL schemes or AppleScript (Actions spec:44, :147)                                                                    | Apple Reminders, Things, Obsidian                                                                                               | Allow these three local targets by name                            |
| **D22 = A**, "My server" on this Mac only (Actions spec:48); `LoopbackPolicy` accepts only `http` loopback (`Sources/DictationPlugin/LoopbackPolicy.swift:12-25`) | OpenAI-compatible endpoint, every API-key provider                                                                              | A second, HTTPS transport. `LoopbackPolicy` itself stays unchanged |
| **Q13 and "Not doing"**: no tools from servers outside the curated list (Actions spec:125, :147)                                                                  | MCP ("Uses your MCP servers"), n8n                                                                                              | User-added remote servers with their own consent text              |
| **D2**: n8n only through the webhook (Actions spec:28)                                                                                                            | n8n                                                                                                                             | Native n8n connector through its MCP server                        |
| **Z1**: Notion reachable only as a Zapier suggestion (Actions spec:64; no Notion connector in the phases)                                                         | Notion and the nine "Also" apps that are not local                                                                              | Native connectors for all ten                                      |
| **D8**: the 4B model never finds actions (Actions spec, D8 row)                                                                                                   | "Built-in model … Also finds the follow-ups" on a Mac under 48 GB (the page says 48 GB until a 32 GB Mac is tested, 2026-12-18) | Keep D8; fix the page copy (Q3)                                    |
| Further providers are "a direction, not a commitment" (`docs/decisions/0011-external-providers.md:364`)                                                           | 11 of the 12 "Your account" models                                                                                              | ADR 0011 amendment per recipient                                   |

Older documents in this repo overridden by the same decision:

- `web:docs/redesign/SHAPE-v6.md` §6.1: the status lines "planned only as a Zapier suggestion" (Notion, line 405), "planned only through the webhook" (n8n, line 408) and "remote endpoints: none" (endpoint, line 390). They remain true as status, not as the plan.
- `web:docs/research/2026-12-redesign/H-providers-integrations.md` §5a–5c: the same three rows, and its advice to limit the endpoint copy to this Mac.

**Structural constraint: Lintel has no server, so it cannot keep a client secret.** Atlassian 3LO and Pipedrive require a secret [read]; Asana's MCP app issues an ID and a secret [search]; HubSpot's token endpoint takes a secret [search]. A secret shipped in an open-source app is public. Each item below therefore names a route that works without one: a public PKCE client, dynamic registration per install, device flow, or a token the user pastes.

## 3. Shared foundations

### F1. Spec amendments and prototype iteration 6

- **Status:** none. Iteration 5 is accepted, but covers only the app spec's own connectors (Actions spec:9).
- **Build:** amend the actions spec for section 2, amend ADR 0011, and draw the missing screens: the document card, the new local-app and chat cards, provider key sheets, adding an MCP server, remote endpoint consent.
- **Effort: M.** Depends on owner answers. **Risk:** everything outside the old spec waits for it.

### F2. Connector protocol, registry and Connected apps page

- **Status:** design only (Actions spec:217-269, steps 2.3 and 2.9).
- **Build:** target `LintelConnectors`, `Connector`, `ConnectorRegistry`, `ConnectorHub`, closed errors, hold policy, QA hub, the Settings page.
- **Effort: L.** Depends on F1 only for the new connectors. **Risk:** its contract in `LintelKit` is protected after release.

### F3. Transport and OAuth

- **Status:** none (step 3.1). The app's only two `URLSession` uses are `Sources/LintelSpeech/ModelDownloader.swift:49` and `Sources/DictationPlugin/LoopbackTransport.swift:26`.
- **Build:** one ephemeral HTTPS transport with a host allowlist and no redirects; OAuth code flow with PKCE S256, `state`, the system browser and a single-use loopback listener; device flow for GitHub; a fixed port where a vendor needs an exact redirect.
- **Effort: M.** Depends on F2. **Risk:** a write that times out may have happened; keep the spec's `unknownOutcome` rule.

### F4. Keychain token store and pasted-token sheet

- **Status:** a `KeychainClient` port exists (`Sources/LintelKit/Ports.swift:21`); no token store.
- **Build:** versioned items under `com.lintelapp.connectors`, refresh and rotation, masked display, revoke on Disconnect, per-install client IDs from dynamic registration.
- **Effort: S.** Depends on F2. **Risk:** losing a rotated refresh token signs the user out.

### F5. MCP client and MCP authorization

- **Status:** none (steps 5.1, 5.2).
- **Build:** Streamable HTTP, `tools/list` and `tools/call` only; discovery; registration in the order pre-registered, Client ID Metadata Document, dynamic. The metadata document is a static file on `lintelapp.com`: web step 0.2b, by default `https://lintelapp.com/client-metadata.json`. It must be live before F5 is released, F5 supplies its redirect addresses, and its address cannot move once a release uses it.
- **Effort: L.** Depends on F3, F4. **Risk:** protocol versions and vendor servers still change.

### F6. Dynamic cards from tool schemas

- **Status:** none (steps 5.3–5.5).
- **Build:** schema reducer, argument validator, dynamic layout, schema re-check after the hold, the prompt's tool section.
- **Effort: L.** Depends on F5, P2, P3. **Risk:** server text enters the prompt (injection).

### F7. New card kinds and pickers

- **Status:** none. The planned kinds are mail, event, task, record, message and tool (Actions spec, `ConnectorDescriptor.kinds`); there is no **document** kind.
- **Build:** a document card (Notion, Google Docs, Obsidian), plus shared project, channel and person pickers.
- **Effort: M.** Depends on F1, P3. **Risk:** "Notes as a page" sends the notes, which the spec otherwise never sends except to a CRM.

### F8. Provider API transport, key store and chat client

- **Status:** designed as providers spec Phase 2 (line 720), not built. Only a CLI provider exists: `knownProviders = [.claudeCode]` (`Sources/MeetingsPlugin/MeetingsSettings.swift:133`).
- **Build:** HTTPS transport with hosts compiled into each descriptor, keys in the Keychain under `com.lintelapp.providers`, one OpenAI-style chat-completions client, closed error classes, zero requests unless the provider is chosen.
- **Effort: M.** Depends on F1. **Risk:** `LintelProviders` gets its first network code (`risk-high`).

### F9. One writer choice for notes, follow-ups and dictation

- **Status:** partial. Meetings offer the built-in model or Claude; dictation also offers a local server (`Sources/DictationPlugin/DictationSettings.swift:60-67`).
- **Build:** move the loopback code to `LintelSpeech` (step 1.0), add server and API writers behind `NotesGenerating` (`Sources/MeetingsPlugin/Notes/NotesGenerating.swift:22`), a model list, per-model input budgets and a recipient notice per provider. The page promises all three jobs for each model (`web:docs/redesign/prototypes/v7/src/body.html:283-294`).
- **Effort: L.** Depends on F8. **Risk:** small-context models cannot take a whole transcript.

### F10. Provider quality gate

- **Status:** partial. Claude's gate was measured on Sonnet only (`Sources/LintelProviders/ProviderDescriptor.swift:134-139`).
- **Build:** one repeatable run per provider for notes, actions (`scripts/actions-eval`) and dictation latency (a 6 s release limit, `Sources/DictationPlugin/ProviderLevels.swift:24-25`), with a default model each and a rule for models that fail.
- **Effort: M.** Depends on F9, P2. **Risk:** some providers may fail a gate. Under decision 6 that holds the launch until it is fixed or the owner removes the name.

### F11. Live-account QA and launch evidence

- **Status:** none. Agents may not use the owner's real accounts (Actions spec, QA plan).
- **Build:** a test account per vendor, one recorded end-to-end run per name on the release build, revoke and expiry checks, the ticked §6.1 checklist.
- **Effort: L.** Depends on every item. **Risk:** paid tiers may be needed (Salesforce, Teams work tenant, Make).

## 4. AI models

Every model must do three jobs: write notes, find follow-ups, tidy dictation. "API key" items reuse F8 and F9, so their own work is a descriptor, an error map, the recipient notice and a gate run.

### llama.cpp

- **Status:** shipped for notes and dictation, in-process (`Package.swift:40-44`; `Sources/LintelSpeech/LLMModelCatalog.swift:75-77`). Follow-ups: none.
- **Build:** measure and pick the local actions model (Actions spec step 0.2), add it to the catalog, offer the download.
- **Effort: M.** Depends on P2. **Risk:** the large model needs 32 GB (`LLMModelCatalog.swift:73`), so smaller Macs get no local follow-ups under D8. The page says 48 GB, not 32 GB, until a test on a 32 GB Mac passes (owner decision of 2026-12-18); the 32 GB here describes the code only.

### Ollama

- **Status:** dictation only, found on port 11434 (`Sources/DictationPlugin/EndpointProbe.swift:18`).
- **Build:** the first loopback writer for notes and follow-ups over `/v1/chat/completions`, with a model picker from `/v1/models` and a context-length check.
- **Effort: M.** Depends on F9. **Risk:** [unverified] Ollama's default context may silently cut a long transcript; test it and refuse rather than truncate.

### LM Studio

- **Status:** dictation only, port 1234 (`EndpointProbe.swift:19`).
- **Build:** the same writer as Ollama, plus its own "not running" and "no model loaded" states.
- **Effort: S.** Depends on Ollama. **Risk:** the same context limit.

### MLX

- **Status:** none. ADR 0005 chose llama.cpp and kept MLX Swift as a candidate (`docs/decisions/0005-builtin-llm.md:21, 34`).
- **Build:** a second in-process runtime behind `LLMRuntime` (`Sources/LintelSpeech/LlamaRuntime.swift:42`) using the official `ml-explore/mlx-swift-lm` package [search], with pinned, hashed models and the same single-model lease. Pointing at an external MLX server would be the endpoint item, not this one.
- **Effort: L.** Depends on F9, an ADR. **Risk:** a large dependency, shader packaging under notarization, duplicate model downloads.

### Claude

- **Status:** shipped for notes (`MeetingsSettings.swift:133`) and dictation (`ProviderLevels.swift:16`) through the user's own Claude Code. Follow-ups: none.
- **Build:** the `meetings.actions` feature ID, plus the API-key descriptor already designed as a fallback (providers spec:720-740).
- **Effort: M.** Depends on F8, P2. **Risk: high.** Anthropic's page says it does not permit third-party developers "to offer Claude.ai login into their own applications" or to route requests through Free, Pro, Max or Ultra plan credentials on behalf of users [read: code.claude.com legal-and-compliance]. It does not address running the user's own `claude -p`. The app accepted this as an open risk (providers spec, Research); get a written answer before launch.

### ChatGPT

- **Status:** none; "not ready" (providers spec:200).
- **Build:** a Codex CLI descriptor using the user's own sign-in: `codex exec --ephemeral`, read-only sandbox, answer from stdout. `codex exec` reuses saved CLI sign-in and is read-only by default [read: learn.chatgpt.com]. Run the isolation canary first. Add an OpenAI API key as the second route.
- **Effort: M.** Depends on F8, F9. **Risk:** OpenAI recommends API keys for automation [read] and says nothing found about third-party apps; shell access must be proven off.

### OpenCode

- **Status:** none; no descriptor in `Sources/`.
- **Build:** a CLI descriptor over `opencode run` [read], empty working directory, all tools denied by a config Lintel supplies, then the canary.
- **Effort: M.** Depends on F9. **Risk:** OpenCode forwards to whichever provider the user set up, so Lintel cannot name the recipient; its consent text must say that. How to switch tools off was not on the pages read.

### Google Gemini

- **Status:** none (providers spec:201 lists the CLI as unverified).
- **Build:** a Gemini API key against `generativelanguage.googleapis.com/v1beta/openai/` [read].
- **Effort: S.** Depends on F8, F9. **Risk: copy is wrong.** The page says "Through your own Google account". Gemini CLI's docs call third-party use of its OAuth login a terms violation [search], so account sign-in must not be built. Change the copy to an API key (Q2).

### Mistral

- **Status:** none.
- **Build:** API-key descriptor for `api.mistral.ai` [unverified host].
- **Effort: S.** Depends on F8, F9. **Risk:** compatibility details unchecked.

### xAI Grok

- **Status:** none; Grok's CLI is listed as unverified (providers spec:201).
- **Build:** API-key descriptor for `api.x.ai` [unverified host]; no CLI.
- **Effort: S.** Depends on F8, F9. **Risk:** as Mistral.

### DeepSeek

- **Status:** none.
- **Build:** API-key descriptor for `https://api.deepseek.com` [search].
- **Effort: S.** Depends on F8, F9. **Risk:** where data is processed needs plain words in the notice [unverified]; reasoning output must be stripped.

### Groq

- **Status:** none.
- **Build:** API-key descriptor for `https://api.groq.com/openai/v1` [search].
- **Effort: S.** Depends on F8, F9. **Risk:** rate limits on long transcripts [unverified].

### OpenRouter

- **Status:** none.
- **Build:** API-key descriptor for `https://openrouter.ai/api/v1` [search]. Its PKCE sign-in is optional and unconfirmed.
- **Effort: S.** Depends on F8, F9. **Risk:** the final recipient depends on routing; say so and show the model.

### Perplexity

- **Status:** none.
- **Build:** API-key descriptor for `https://api.perplexity.ai/orchestrator/v1` [read].
- **Effort: S.** Depends on F8, F9. **Risk:** a search-backed model can add outside facts to notes; web search must be off, or it fails the gate.

### Azure OpenAI

- **Status:** none.
- **Build:** the user enters a resource, deployment and key; `https://<resource>.openai.azure.com/openai/v1/` with an `api-key` header [read]. Validate the host suffix. Entra sign-in is out of scope.
- **Effort: S.** Depends on F8, F9. **Risk:** deployment names are not model names, so budgets need a manual choice.

### AWS Bedrock

- **Status:** none.
- **Build:** a Bedrock API key and region against `https://bedrock-runtime.<region>.amazonaws.com/openai/v1` [search]. IAM or SSO signing (SigV4) is out of scope; adding it makes this M.
- **Effort: S.** Depends on F8, F9. **Risk:** model access and IDs differ by region.

### OpenAI-compatible endpoint

- **Status:** dictation only, and only on this Mac: other hosts and `https` are refused (`LoopbackPolicy.swift:12-25`).
- **Build:** keep the loopback path. Add a separate remote path: `https` only, the exact host the user typed, redirects refused, key in the Keychain, a test call to `/v1/models`, and a notice naming the host. Plain `http` on a local network stays refused by default.
- **Effort: M.** Depends on F8, F9. **Risk:** home servers without TLS will not work; this is the widest data exit among the models.

## 5. Call capture (not integrations)

Zoom, Google Meet and Microsoft Teams are **call capture**. Lintel hears the Mac's audio through a Core Audio process tap (`Sources/MeetingsPlugin/Capture/CoreAudioProcessTapBackend.swift:138-145`) and joins nothing. They need no API, account, OAuth app or vendor review, and must never be called integrations.

### Zoom

- **Status:** shipped in beta.2 as system-audio capture; known to call suggestions (`Sources/MeetingsPlugin/Suggestions/SuggestionPolicy.swift:11`).
- **Build:** no new code; a recorded check on the release build.
- **Effort: S.** Depends on F11. **Risk:** suggestions are off by default (`MeetingsSettings.swift:199`).

### Google Meet

- **Status:** capture shipped. **Suggestions do not cover it:** browsers are left out on purpose (`SuggestionPolicy.swift:8-9`), while the page says "let Lintel suggest one when a call starts".
- **Build:** recognise a Meet tab without false alarms (browser using the microphone plus a Meet window title through Accessibility, building on `docs/meeting-window-ax-recon.md`), or narrow the copy.
- **Effort: M.** Depends on an owner choice (Q6). **Risk:** titles change by browser and language.

### Microsoft Teams

- **Status:** shipped as capture; both bundle IDs known (`SuggestionPolicy.swift:12-13`).
- **Build:** no new code; a recorded check. Sending a Teams message is the separate Teams chat item.
- **Effort: S.** Depends on F11. **Risk:** Teams in a browser behaves like Meet.

## 6. Integrations

Common evidence for "none" here: no connector code exists in `Sources/`, and `CHANGELOG.md` names no actions feature up to 0.1.0-beta.2. "Planned" refers to the actions spec's phases.

### 6.1 The 12 cards

### Gmail

- **Status:** none; planned, Phase 4.
- **Build:** `users.messages.send` with a message built in code. Public desktop client, PKCE, loopback. Scopes `gmail.send`, `openid`, `email`. `gmail.send` is **sensitive**; `gmail.compose` is **restricted** [read], so never use it for drafts.
- **Effort: M.** Depends on F3, F4, P3. **Risk:** Google verification; 100 new users for life until verified.

### Google Calendar

- **Status:** none; planned, Phase 4.
- **Build:** `events.insert` with `sendUpdates=all`, scope `calendar.events.owned`; one Google sign-in with Gmail.
- **Effort: S.** Depends on Gmail. **Risk:** the scope's class and the calendar-list scope are unconfirmed; check in Google's console.

### Outlook

- **Status:** none; planned, Phase 3.
- **Build:** Microsoft Graph `POST /me/sendMail` and `/me/events`. Multitenant public client, PKCE, `http://localhost`. Delegated `Mail.Send`, `Calendars.ReadWrite`, `User.Read`, `offline_access`; no admin consent needed [app research 2026-11-26].
- **Effort: M.** Depends on F3, F4, P3. **Risk:** publisher verification (section 9).

### Apple Calendar

- **Status:** none; planned, Phase 2. No calendar usage text in `Resources/Info.plist` and no entitlement in `Resources/Lintel.entitlements`.
- **Build:** EventKit write-only access for events without guests; full access, opt-in, to read the current invite's guests; `.ics` through a draft when guests are needed and no account is connected.
- **Effort: M.** Depends on F2, P3. **Risk:** new entitlements; Apple Calendar cannot send invites for Lintel.

### Apple Mail

- **Status:** none; planned as Open as Draft, Phase 2; no claim ID yet.
- **Build:** `mailto:` opened explicitly in Mail, `NSSharingService(.composeEmail)` for `.ics` or long text. No AppleScript.
- **Effort: S.** Depends on F2, P3. **Risk:** the sharing service uses the default mail app, which may not be Apple Mail.

### Linear

- **Status:** none; planned, Phase 5.
- **Build:** Linear's MCP server `https://mcp.linear.app/mcp`, OAuth 2.1 with dynamic registration [read]; only the create-issue tool; a native card layout.
- **Effort: M.** Depends on F5, F6. **Risk:** tool names may change.

### Jira

- **Status:** none; planned, Phases 7 and 8.
- **Build:** Cloud: site, email and API token, `POST /rest/api/3/issue`. Data Center: personal access token, REST v2. Not OAuth: Atlassian 3LO requires a client secret [read].
- **Effort: L.** Depends on F3, F4, P3. **Risk:** Atlassian tells Marketplace apps not to collect API tokens [search]; Lintel is not one, but the direction is clear. Keep Atlassian's MCP server as plan B.

### Asana

- **Status:** none; planned, Phase 5.
- **Build:** default: REST `POST /tasks` with a pasted personal access token. Preferred if Asana confirms it: a pre-registered MCP app on `mcp.asana.com/v2` without a shipped secret.
- **Effort: M.** Depends on F3, F4, P3 (F5 for MCP). **Risk:** V2 has no dynamic registration and issues a client ID and secret [search], so the app spec's Phase 5 plan may not work as written.

### HubSpot

- **Status:** none; planned, Phase 10, as OAuth with PKCE.
- **Build:** CRM notes and tasks associated with a contact, company or deal. Default route: an access token from the customer's own HubSpot private app, pasted. Pasting a token avoids the listing. The OAuth route needs either HubSpot's confirmation that PKCE works without a secret or a server.
- **Effort: L.** Depends on F3, F4, P3. **Risk:** only an account admin can usually create that token [unverified]; OAuth apps stop at 25 installs before listing [search].

### Salesforce

- **Status:** none; planned, Phase 10, as a connected app.
- **Build:** an **External Client App**, since new connected apps can no longer be created from Spring '26 [search]. PKCE, system browser, the org's own host only; REST `Task` linked to Contact, Account or Opportunity. Other orgs probably need the **packaged** kind of app, not a local one [unverified]; registering and packaging it is an owner prerequisite.
- **Effort: L.** Depends on F3, F4, P3. **Risk: an admin in each customer org must install or approve the app;** new users cannot authorise an uninstalled app [search]. Whether the app can run without a secret is [unverified].

### Slack

- **Status:** none; planned, Phase 9.
- **Build:** a PKCE public client with **user** scopes only (`chat:write`, `channels:read`, `users:read`), `chat.postMessage`, 10 s hold. PKCE is generally available; desktop redirects cannot ask for bot scopes [search].
- **Effort: M.** Depends on F3, F4, P3. **Risk:** refresh tokens expire after 30 days [search], so a user idle for a month signs in again; admins can block unlisted apps.

### Notion

- **Status:** none; only reachable as a Zapier suggestion today, which decision 6 rejects.
- **Build:** Notion's hosted MCP server; PKCE required, dynamic registration or metadata document, public clients allowed [search]. One page from the notes after the user picks a parent.
- **Effort: M.** Depends on F5, F7. **Risk:** the page-create tool and its limits are [unverified].

### 6.2 The "Also" row

### ClickUp

- **Status:** none, and in no spec.
- **Build:** ClickUp's MCP server; OAuth 2.1 with PKCE, metadata document preferred, dynamic registration available [search]. Create task only.
- **Effort: M.** Depends on F5, F6. **Risk:** the create tool's name is [unverified].

### Google Drive and Docs

- **Status:** none, and in no spec.
- **Build:** `documents.create` then `batchUpdate` with scope `drive.file`, which that method accepts [read] and which is non-sensitive [search]. Writes only to files Lintel made. Incremental consent on the same Google client.
- **Effort: M.** Depends on Gmail, F7. **Risk:** any broader Drive scope is restricted and brings CASA; "pick an existing folder" may need Google's Picker.

### Trello

- **Status:** none, and in no spec.
- **Build:** Trello's token authorisation with a public API key (`read,write`), then create a card on a chosen list. The OAuth 2.0 guide describes only confidential clients [read].
- **Effort: M.** Depends on F3, F4, P3. **Risk:** tokens cannot be limited to one board [search]; the token arrives in a URL fragment, so paste is the fallback.

### Monday

- **Status:** none, and in no spec.
- **Build:** `https://mcp.monday.com/mcp` with dynamic registration and PKCE, `create_item` [search]; fallback: a pasted personal token as bearer.
- **Effort: M.** Depends on F5, F6. **Risk:** an account admin must approve the connection first [search]; columns differ per board.

### Todoist

- **Status:** none, and in no spec.
- **Build:** `https://ai.todoist.net/mcp` with dynamic registration [search]. If it issues a secret, that secret is per install and stays in the Keychain, which is fine.
- **Effort: S.** Depends on F5, F6. **Risk:** tool names unchecked; REST with a pasted token is the fallback.

### Apple Reminders

- **Status:** none; excluded by D18.
- **Build:** EventKit `EKReminder` in a list the user picks, full Reminders access, `NSRemindersFullAccessUsageDescription`. Undo removes the reminder Lintel just made.
- **Effort: S.** Depends on F2, P3, Apple Calendar's permission work. **Risk:** there is no write-only level for Reminders [unverified], so the prompt asks for more than Lintel needs.

### Things

- **Status:** none; excluded by D18.
- **Build:** `things:///add` with `title`, `notes`, `when`, `deadline`, `list`; `x-success` returns `x-things-id` [read]. Register a callback URL scheme in `Info.plist` (none exists). Adding needs no auth token.
- **Effort: S.** Depends on F2, P3. **Risk:** Things must be installed with its URL scheme enabled; no undo through the URL, so use the 6 s hold.

### Obsidian

- **Status:** none; excluded by D18.
- **Build:** write a Markdown file into a vault folder the user picks (valid only if it contains `.obsidian`), atomically, never overwriting; open it with `obsidian://open`. The `obsidian://new` URL [read] is only a fallback, because long notes do not fit a URL well.
- **Effort: S.** Depends on F7. **Risk:** folder permissions and iCloud vaults; the file is **not encrypted**, so say so.

### Discord

- **Status:** none. Discord appears only as a call app for suggestions (`SuggestionPolicy.swift:18`).
- **Build:** OAuth `webhook.incoming` with PKCE and no secret; the user picks one server channel and Discord returns a webhook for it [read, search]. This is Discord's own sign-in, not the generic Webhooks item. Mentions disabled in every message. A bot is ruled out: its token cannot ship in the app.
- **Effort: M.** Depends on F3, F4, P3. **Risk:** messages come from a Lintel webhook, not the user; one channel per connection; no direct messages.

### Teams chat

- **Status:** none, and in no spec.
- **Build:** Graph `POST /teams/{id}/channels/{id}/messages` with `ChannelMessage.Send` and `POST /chats/{id}/messages` with `ChatMessage.Send`; lists through `Channel.ReadBasic.All`, `Team.ReadBasic.All`, `Chat.ReadBasic`. Admin consent is not required for these [read], except `Team.ReadBasic.All`, not confirmed. Avoid `Chat.ReadWrite`, which a default policy excludes from user consent [search].
- **Effort: M.** Depends on Outlook, F7. **Risk:** work or school accounts only [search]; unverified publishers are blocked in strict tenants.

### Pipedrive

- **Status:** none, and in no spec.
- **Build:** REST with the user's pasted API token; a note and an activity on a person, organisation or deal. Not OAuth: the token call must use a client secret [read].
- **Effort: M.** Depends on F3, F4, P3. **Risk:** [unverified] admins can switch API tokens off; tokens carry the user's full rights.

### GitHub

- **Status:** none, and in no spec.
- **Build:** a GitHub App with device flow, which lists no client secret [read]; "Issues: write" only on the repositories the user selects; `POST /repos/{owner}/{repo}/issues`.
- **Effort: M.** Depends on F3, F4, P3. **Risk:** organisation owners may have to approve the app; refreshing without a secret is [unverified].

## 7. Automations

These are items in their own right. They do not cover any name in section 6.

### Zapier

- **Status:** none; planned, Phase 6.
- **Build:** managed mode at `mcp.zapier.com` as dynamic cards, plus the separate "Zapier suggestions" connector (Z1) with its no-delete rule.
- **Effort: L.** Depends on F5, F6. **Risk:** the owner's real `tools/list` (step 0.3) is open; checks cost the user Zapier tasks from 2027-01-05 [app research 2026-12-10].

### Make

- **Status:** none; planned, Phase 6.
- **Build:** a Make toolbox with its token pasted (Z2, Z3).
- **Effort: M.** Depends on F5, F6. **Risk:** a scenario can continue for up to 40 minutes after a timeout [app research 2026-12-10], so "failed" must read "unknown".

### n8n

- **Status:** none; only the generic webhook is planned (D2).
- **Build:** connect to the user's instance-level MCP server by OAuth or token; only workflows the user enabled are runnable [search].
- **Effort: S.** Depends on MCP, F6. **Risk:** an instance owner or admin must switch it on [search]; self-hosted instances without TLS are refused.

### Webhooks

- **Status:** none; planned, Phase 11.
- **Build:** named HTTPS webhooks in the Keychain, "Send to…" on each card, signed JSON with the card, quote and speaker, never the transcript.
- **Effort: M.** Depends on F3, F4, P3. **Risk:** Lintel cannot see what happens next.

### MCP

- **Status:** none; a curated client is planned (Phase 5). The page says "Uses **your** MCP servers".
- **Build:** let the user add a remote HTTPS server: OAuth or token, a tool list where each write tool is off until chosen, dynamic cards, the 10 s hold. No local stdio servers.
- **Effort: M.** Depends on F5, F6 and the section 2 amendment. **Risk: high:** unreviewed tool text reaches the model; the click is the main control.

## 8. Product claims

### P1. Detection data and guard

- **Claims:** `actions-evidence`; "Each promise in the call becomes a card … linked to the sentence it came from".
- **Status:** none (Phase 1, steps 1.0–1.3).
- **Build:** contracts, the `v6-actions` migration, date resolver, guard, merger.
- **Effort: L.** Depends on nothing; start now. **Risk:** protected contract and database migration.

### P2. Detection by the notes writer

- **Claims:** `actions-prepare`; "Finding actions…"; "Also finds the follow-ups".
- **Status:** none (steps 1.4–1.7).
- **Build:** prompt, parser, service, writer policy, release gate, the D7 quality gate.
- **Effort: L.** Depends on P1. **Risk:** the detection evidence is a synthetic set of 16 meetings (Actions spec, Problem Statement).

### P3. Cards, approval, hold and undo

- **Claims:** `actions-approve` ("Nothing is sent, booked or created until you click"), `actions-undo`, "⌘↩ Approve", "change anything".
- **Status:** none (steps 2.1–2.4).
- **Build:** Actions tab, card renderer and field editors, 10 s and 6 s holds, error and unknown-outcome states.
- **Effort: L.** Depends on P1, F2. **Risk:** a double send after an unknown outcome.

### P4. Inbox, hover card and the "Ready · 3 actions" pill

- **Status:** none (steps 2.5, 2.7, 2.8).
- **Build:** as specified.
- **Effort: M.** Depends on P3. **Risk:** needs the minimal-HUD Phase 3 pill first.

### P5. "A summary, the decisions and the action items"

- **Status:** partial. Notes have topics, Decisions, Next steps and Open questions, but **notes written on this Mac have no intro** by design (`Sources/MeetingsPlugin/Notes/NotesComposer.swift:10, 98`; `CHANGELOG.md:33`). The page shows a Summary as the default, local result.
- **Build:** change the page and its demo to the real layout (default), or add a local summary that passes the fact guard.
- **Effort: S.** Depends on Q5. **Risk:** a small model's summary invents facts; that is why it was removed.

### P6. "Speakers by name" in English

- **Status:** shipped, with a defect: default labels are Polish in every language (`Sources/MeetingsPlugin/Diarization/SpeakerAssigner.swift:29-31`).
- **Build:** show localised labels while stored data stays unchanged.
- **Effort: S.** Depends on nothing. **Risk:** a migration freezes the stored strings (`Sources/MeetingsPlugin/Storage/MeetingsStore.swift:304-312`), so change display only.

### P7. Privacy wording inside the app

- **Status:** wrong. Onboarding says "Recordings … are saved" and "Nothing is sent anywhere … Lintel asks first" (`Sources/LintelUI/Onboarding/OnboardingPrivacyPage.swift:44, 51`), but recordings are deleted by default (`Sources/MeetingsPlugin/Recording/MeetingSession.swift:1367-1390`) and choosing a provider is the consent.
- **Build:** new EN/PL text matching the site; update the status line at `Sources/MeetingsPlugin/MeetingsPlugin+Status.swift:167`.
- **Effort: S.** Depends on nothing. **Risk:** it becomes plainly false once actions ship.

### P8. "Standard and Full levels"

**Not needed for launch.** The page now says "Standard level" (`web:docs/redesign/copy/home.en.md`, `models.settings.tidy.help`), which is what ships. This item counts only if the owner wants the Full level on the page (Q5).

- **Status:** Standard ships; Full is built but not offered (`CHANGELOG.md:18`; `Sources/DictationPlugin/DictationSettings.swift:52-53`).
- **Build:** nothing for launch. If the owner wants Full: finish its round for the built-in model and providers and switch it on (M, 4–8 days, depends on F10), then restore "Standard and Full levels" on the page.
- **Effort: none.** Not counted in section 13. **Risk:** Full missed three targets on Claude (`ProviderLevels.swift:9-10`).

### P9. "fn · Hold to talk"

- **Status:** hold-to-talk ships (`Sources/DictationPlugin/RecordingGesture.swift:11-26`), but the default shortcut is ⌥ Space (`CHANGELOG.md`, 0.1.0-beta.2, Changed), and no code handles fn as a shortcut.
- **Build:** show ⌥ Space on the page (default); supporting fn means a key-event monitor and is M.
- **Effort: S.** Depends on Q5. **Risk:** visitors try a key that does nothing.

### P10. Release check of claims that already ship

- **Status:** shipped in code; each needs a recorded run on the release build.
- **Build:** tick the table below; settle the two owner confirmations.
- **Effort: S.** Depends on the release candidate. **Risk:** small.

| Claim (registry id or page sentence)                 | Evidence                                                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `no-bot`, "No bot joins the call"                    | Process tap, `CoreAudioProcessTapBackend.swift:138-145`                                                                |
| `record`, `hero-notes`                               | Meetings and notes on by default, `MeetingsSettings.swift:96`; `CHANGELOG.md` beta.2                                   |
| `record-audio-deleted`, 30-day opt-in                | `MeetingSession.swift:1367-1390`; `MeetingsSettings.swift:49, 246`                                                     |
| `encrypted-at-rest`                                  | SQLCipher key, `Sources/LintelPersistence/DatabaseFactory.swift:47`                                                    |
| `speakers`                                           | `Sources/MeetingsPlugin/Diarization/FluidDiarizer.swift`; names, `CHANGELOG.md:24` (see P6)                            |
| `languages`, Polish and English                      | Automatic language detection, `CHANGELOG.md` beta.2; retest both                                                       |
| "tell the other people; Lintel reminds you"          | On by default, `MeetingsSettings.swift:89`; shown by `Sources/MeetingsPlugin/Recording/MeetingController.swift:396`    |
| `dictate`, `tidy-up`                                 | `CHANGELOG.md` beta.2 (see P8, P9)                                                                                     |
| `files`, `clipboard`, launcher and its three numbers | `docs/perf.md:13-16`: 12.1–16.5 ms, 7.1 ms, 36 MB. These are add-ons, **off on a new install** (`CHANGELOG.md` beta.2) |
| `writer-choice`                                      | Built-in or Claude today; complete only with F9                                                                        |
| `no-account`, free, MIT                              | `OnboardingPrivacyPage.swift:56`; `LICENSE:1`                                                                          |
| `local-first`                                        | Keep "by default"; recheck once providers and actions ship                                                             |
| `no-telemetry`                                       | No telemetry code found in `Sources/`; **owner must confirm**                                                          |
| `manifesto`, `correct`                               | Old page copy; retire if v7 drops them                                                                                 |
| `other-models`                                       | Planned; satisfied by section 4                                                                                        |
| `gatekeeper`                                         | Outdated: beta.1 is signed and notarized (`CHANGELOG.md`, 0.1.0-beta.1). Remove                                        |
| `legal-placeholder`                                  | Owner completes the legal text; Google also needs the privacy policy                                                   |

## 9. Vendor gates and lead times

"Without it" says what users meet if Lintel ships anyway. Durations are the vendors' own estimates.

| Gate                                                                                      | Needed for                       | Lead time                                                                                                                                            | Without it                                                                              | Blocks launch?                                                           |
| ----------------------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Google brand and sensitive-scope verification**                                         | Gmail, Google Calendar           | Up to 10 days for sensitive scopes [search]; plan 4 weeks with a resubmission (estimate). Started 2026-11-26 per Actions spec, Owner prerequisites 2 | Warning screen; 100 new users over the project's lifetime [search]                      | **Yes**                                                                  |
| **Google restricted scopes and CASA**                                                     | Nothing, if scopes stay as above | Restricted review about 6 weeks, plus 2–6 weeks for CASA; renewed yearly [search]                                                                    | Not applicable                                                                          | **No. Avoid it:** no `gmail.compose`, no Gmail read, no full Drive scope |
| **Microsoft publisher verification**                                                      | Outlook, Teams chat              | Minutes once the Partner account is verified [app research 2026-11-26]; that account's own check is unknown                                          | "Unverified" label; users in stricter tenants cannot consent [search]                   | **Yes for work accounts**                                                |
| **Slack Marketplace**                                                                     | Slack in managed workspaces      | Up to 10 business days for the first review, then up to 10 weeks [search]                                                                            | Unlisted app; admins may block it. Slack says commercial apps should be listed [search] | Owner call (Q7)                                                          |
| **Salesforce**                                                                            | Salesforce                       | Security review about 4–5 weeks, up to 6 more after fixes [search]                                                                                   | Each org's admin must install or approve the app                                        | **Admin step: always.** Review: only to list                             |
| **HubSpot listing**                                                                       | HubSpot by OAuth                 | First review within 10 business days, whole process up to 60 days [search]                                                                           | 25 installs [search]                                                                    | No with a pasted token                                                   |
| **Discord**                                                                               | Discord                          | None found for `webhook.incoming`                                                                                                                    | None found                                                                              | No                                                                       |
| **Atlassian, Asana, Pipedrive, Trello, GitHub, ClickUp, Monday, Todoist, Notion, Linear** | Each item                        | No review on the chosen routes found; Trello and GitHub need a registered app                                                                        | Customer admins may have to approve Monday and GitHub                                   | No                                                                       |
| **Zapier, Make, n8n**                                                                     | Each item                        | Owner test accounts (step 0.3)                                                                                                                       | Tool shapes stay guesses                                                                | **Yes for Zapier and Make**                                              |
| **Anthropic and OpenAI terms**                                                            | Claude, ChatGPT                  | No published time; ask now                                                                                                                           | Users' accounts or the feature could be cut off                                         | **Yes** until answered or API keys ship                                  |
| **Apple**                                                                                 | Calendars and Reminders          | None beyond notarization                                                                                                                             | macOS refuses access                                                                    | No                                                                       |

**Two traps.**

1. **The owner may not qualify as a Microsoft publisher.** Lintel is signed by an _individual_ developer account (`docs/decisions/0012-distribution-and-updates.md:22`), while Microsoft wants an organisation's partner account [search]. A Microsoft Q&A answer that looks AI-generated says an individual without a registered business probably cannot do it [search; low confidence]. Ask Microsoft this week; a registered company may be needed, and that takes longer than any review.
2. **Marketplaces want real users before launch.** Slack asks for 5 or 10 active workspaces (its own pages disagree), HubSpot for 3 unaffiliated active installs [search]. The site is `noindex` until launch, so these have to come from a beta group.

Google also checks the public home page and the privacy policy on `lintelapp.com`. `noindex` does not hide them, but they must be live and true before submission. From then on their addresses are fixed (`web:docs/decisions/0004-localised-paths.md`).

## 10. Open questions for the owner

| #   | Question                                                                                                                                                                           | Safe default used here                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | Does decision 6 override D18, D22, D2, Z1 and the curated-MCP rule as listed in section 2?                                                                                         | Yes; the app spec is amended first                                                                                             |
| Q2  | Nine providers work by API key, and Gemini may not use account sign-in. Change "Through your own Google account" and the group title "Your account"?                               | Yes: "Your account or API key"                                                                                                 |
| Q3  | Local follow-ups need a 32 GB Mac in the code (D8); the page says 48 GB until a 32 GB Mac is tested (2026-12-18). Say so on the page?                                              | Yes, one line beside "Built-in model"                                                                                          |
| Q4  | Is a small token-exchange server allowed for HubSpot, Asana, Pipedrive or Jira sign-in?                                                                                            | No; users paste a token                                                                                                        |
| Q5  | Fix the copy or the app for the local summary (P5), Full (P8) and fn (P9)?                                                                                                         | Copy for all three; the page already says topics, "Standard level" and ⌥ Space. Full can come after launch                     |
| Q6  | Must Lintel suggest recording for Google Meet in a browser?                                                                                                                        | Yes, as the page implies                                                                                                       |
| Q7  | Must Slack and Salesforce be listed before `SITE_LIVE`, or is a working unlisted app enough?                                                                                       | Working and unlisted is enough; submit early                                                                                   |
| Q8  | Is there, or will there be, a registered company for Microsoft's partner account?                                                                                                  | Unknown; treat as the top external risk                                                                                        |
| Q9  | "Beta counts as shipped" (decision 4) against "noindex until the _official_ release" (decision 5): must that release be a non-prerelease?                                          | `SITE_LIVE` stays a manual owner switch; a beta counts for claim status                                                        |
| Q10 | If a name cannot ship (terms, gate or quality), what happens?                                                                                                                      | It holds the launch (decision 6). Removing a name is the owner's call only                                                     |
| Q11 | Does a connector that uses the vendor's own MCP server (Linear, Notion, ClickUp, Monday, Todoist, n8n) or Discord's OAuth-issued webhook count as native, as defined in section 1? | Yes. If not, replacing MCP with REST for the first five adds roughly 5–15 days (estimate), and Discord needs a server-side bot |

## 11. Web sources

Accessed 2026-12-12. Pages marked [read] were read by a fetch tool that may shorten long pages.

- **Google:** [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) [read], [documents.create](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/create) [read], [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [sensitive scopes](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification), [restricted scopes](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification), [FAQ](https://support.google.com/cloud/answer/13463817?hl=en), [unverified apps](https://support.google.com/cloud/answer/7454865?hl=en), [Gemini OpenAI compatibility](https://aistudio.google.com/docs/openai) [read], [Gemini CLI terms](https://geminicli.com/docs/tos-privacy)
- **Microsoft:** [Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference) [read in part], [publisher verification](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview), [user consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent), [consent policies](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies), [individual developers Q&A](https://learn.microsoft.com/en-us/answers/questions/6040864/can-an-individual-developer-without-a-registered-b), [send chatMessage](https://learn.microsoft.com/en-us/graph/api/chatmessage-post?view=graph-rest-beta), [Azure OpenAI v1](https://learn.microsoft.com/en-us/azure/ai-foundry/openai/api-version-lifecycle) [read]
- **Slack:** [PKCE](https://docs.slack.dev/authentication/using-pkce/), [review guide](https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/), [install requirement](https://docs.slack.dev/changelog/2026/09/01/slack-marketplace-install-requirement/), [guidelines](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements/)
- **Salesforce:** [new connected apps ended](https://help.salesforce.com/s/articleView?id=005228017&language=en_US&type=1), [uninstalled app restriction](https://help.salesforce.com/s/articleView?id=005132365&language=en_US&type=1), [security review](https://developer.salesforce.com/docs/atlas.en-us.packagingGuide.meta/packagingGuide/security_review_how_it_works.htm)
- **HubSpot:** [listing requirements](https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements), [install limits](https://developers.hubspot.com/changelog/new-marketplace-distribution-app-install-limits), [OAuth tokens](https://developers.hubspot.com/docs/api-reference/latest/authentication/manage-oauth-tokens), [MCP server](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/integrate-with-the-remote-hubspot-mcp-server) [read]
- **Work apps:** [Atlassian 3LO](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/) [read], [Atlassian security](https://developer.atlassian.com/cloud/jira/platform/security-overview/), [Trello OAuth](https://developer.atlassian.com/cloud/trello/guides/rest-api/oauth-2-confidential-client-usage/) [read], [Linear MCP](https://linear.app/docs/mcp) [read], [Asana MCP](https://developers.asana.com/docs/integrating-with-asanas-mcp-server), [Notion MCP client](https://developers.notion.com/guides/mcp/build-mcp-client), [ClickUp MCP](https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server), [Monday MCP](https://developer.monday.com/api-reference/docs/integrate-with-monday-mcp), [Todoist API](https://developer.todoist.com/api/v1/), [Pipedrive OAuth](https://pipedrive.readme.io/docs/marketplace-oauth-authorization) [read], [GitHub device flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) [read], [Discord OAuth2](https://docs.discord.com/developers/topics/oauth2) [read], [n8n MCP](https://docs.n8n.io/connect/connect-to-n8n-mcp-server)
- **Local apps:** [Things URL scheme](https://culturedcode.com/things/support/articles/2803573/) [read], [Obsidian URI](https://obsidian.md/help/uri) [read]
- **Models:** [Claude Code legal](https://code.claude.com/docs/en/legal-and-compliance) [read], [Codex non-interactive](https://learn.chatgpt.com/docs/non-interactive-mode) [read in part], [Codex auth](https://learn.chatgpt.com/docs/auth) [read], [OpenCode CLI](https://opencode.ai/docs/cli/) [read], [Perplexity](https://docs.perplexity.ai/docs/orchestrator/quickstart.md) [read], [DeepSeek](https://api-docs.deepseek.com/), [Groq](https://console.groq.com/docs/openai), [OpenRouter](https://openrouter.ai/docs/guides/features/compatibility), [Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-chat-completions.html), [mlx-swift-lm](https://github.com/ml-explore/mlx-swift-lm)
- **Not checked:** Mistral and xAI hosts, Partner Center lead time, Atlassian's MCP server, and every item marked [unverified].

## 12. Build order

**Shared foundations come first.** Waves overlap; a lane starts as soon as its own dependencies merge.

| Wave                         | Content                                                                                                                               | Exit test                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **0. Unblock** (no app code) | F1; owner answers; Google, Microsoft, Slack and Salesforce registrations; questions to Anthropic, OpenAI, Asana and HubSpot; step 0.3 | Spec amended, prototype accepted                          |
| **1. Core**                  | P1, P2, F2, P3, P4; in parallel F8, F9; small fixes P5–P7, P9                                                                         | Cards work with a fake hub; one API provider writes notes |
| **2. Connection layer**      | F3, F4, F5, F6, F7; Apple Mail, Apple Calendar, Apple Reminders, Things, Obsidian                                                     | One real OAuth and one real MCP call pass                 |
| **3. Gated vendors first**   | Gmail, Google Calendar, Outlook, Slack, Salesforce, HubSpot                                                                           | Reviews submitted                                         |
| **4. Breadth**               | All other connectors, automations and models; F10                                                                                     | Every name passes its own test                            |
| **5. Launch evidence**       | F11, P10, Zoom, Google Meet, Microsoft Teams; waiting for reviews                                                                     | 49 of 49 ticked; owner turns on `SITE_LIVE`               |

**Parallel lanes (A and D start in Wave 1, B and C once F2 is merged, E at any time):**

- **A. Core and cards:** P1 and F2 → P2 and P3 → P4 → F7. One owner: contracts and database.
- **B. OAuth and REST:** F3 → F4 → Outlook → Teams chat; Gmail → Google Calendar → Google Drive and Docs; Slack, Jira, Asana, HubSpot, Salesforce, Pipedrive, Trello, GitHub, Discord, Webhooks.
- **C. MCP:** F5 → F6 → Linear → MCP, Notion, ClickUp, Monday, Todoist, Zapier, Make, n8n.
- **D. Models:** F8 → F9 → Ollama → LM Studio, endpoint, API-key providers, ChatGPT, OpenCode, MLX → F10.
- **E. Mac-local and fixes:** Apple items, Things, Obsidian, Google Meet, P5–P7, P9.

Coverage and totals check, run from the `lintel-web` root:

```bash
node --input-type=module -e '
import fs from "fs"; const m = await import(process.cwd() + "/docs/redesign/prototypes/v7/src/catalog.mjs");
const names = [...m.MODELS.flatMap((g) => g.items), ...m.CALLS, ...m.CARDS, ...m.AUTOMATIONS, ...m.ALSO].map((x) => x.name);
const s = fs.readFileSync("docs/redesign/APP-LAUNCH-SCOPE.md", "utf8");
const secs = [...s.matchAll(/^### (.+)\n([\s\S]*?)(?=^##)/gm)].filter((x) => !/^\d/.test(x[1]));
const h = secs.map((x) => x[1]), cat = h.filter((x) => !/^[FP]\d+\. /.test(x));
console.log({ names: names.length, missing: names.filter((n) => !cat.includes(n)), extra: cat.filter((n) => !names.includes(n)), dup: h.filter((n, i) => h.indexOf(n) !== i) });
const t = {}; for (const [, n, b] of secs) { const e = [...b.matchAll(/\*\*Effort: ([SML]|none)\.\*\*/g)]; if (e.length !== 1) console.log("effort?", n);
  const g = /^F\d/.test(n) ? "F" : /^P\d/.test(n) ? "P" : "catalog"; (t[g] ??= { S: 0, M: 0, L: 0, none: 0 })[e[0][1]]++; } console.log(t);'
```

## 13. Total effort

| Group                              |      S |      M |      L |  Items | Days (low–high) |
| ---------------------------------- | -----: | -----: | -----: | -----: | --------------: |
| Shared foundations (F1–F11)        |      1 |      5 |      5 |     11 |          66–118 |
| Catalog names (49)                 |     19 |     25 |      5 |     49 |         164–332 |
| Product claims (P1–P10 without P8) |      5 |      1 |      3 |      9 |           36–68 |
| **Total**                          | **25** | **31** | **13** | **69** |     **266–518** |

Conversion: S = 1–3, M = 4–8, L = 9–15 focused engineer-days. Midpoint: **392 days**. No contingency is added. P8 is left out because launch does not need it; with it, the total is 270–526.

- **One lane:** 266–518 working days, about 53–104 weeks.
- **Four equal lanes (A–D, sharing E):** at least 67–130 working days, about 13–26 weeks. This is a floor: it assumes even splitting and ignores review and merge time.
- **Longest dependency chain:** F2 → F3 → F5 → F6 → Zapier → F11, 49–83 working days (F4 runs beside F3). More lanes cannot beat it.

**External calendar lead time (separate, runs in parallel, not in the days above):**

| Track                                      | Earliest start                              | Planning time                                    |
| ------------------------------------------ | ------------------------------------------- | ------------------------------------------------ |
| Slack listing, if required (Q7)            | Slack works and 5–10 workspaces use it      | **About 12 weeks** (10 business days + 10 weeks) |
| Salesforce review, if listing              | Salesforce works                            | 4–5 weeks; about 11 with one resubmission        |
| HubSpot listing, only for OAuth            | 3 active outside installs                   | 10 business days to 60 days                      |
| Google verification                        | Gmail flow can be filmed for the demo video | About 4 weeks with one resubmission              |
| Microsoft partner account and verification | Now                                         | Unknown; longer if a company must be registered  |
| Anthropic and OpenAI answers               | Now                                         | Unknown                                          |

With the defaults in section 10 (no listings required), the known external minimum is Google's roughly 4 weeks; the Microsoft time is unknown. If a Slack listing is required, 12 weeks start only after Slack is built and in use.
