# H. AI providers, integrations and automations: what competitors offer

Date: 2026-12-12. Research only, no code changed. Extends [A-competitors.md](A-competitors.md) (homepages) and [E-competitor-sitemaps-ia.md](E-competitor-sitemaps-ia.md) (site structure). Competitors: Wispr Flow (WF), Circleback (CB), Fireflies (FF), Granola (GR), superwhisper (SW), Raycast (RC), Otter (OT), MacWhisper (MW), Aqua Voice (AQ), Jan (JAN), Msty (MSTY), OpenWhispr (OW).

## 0. Read this before using the lists

1. **The app supports far less than the lists below.** [FACTS-app.md](../../redesign/FACTS-app.md) (b) and (c): for **meeting notes** only the built-in models (llama.cpp) and Claude Code ship, and **no connector exists in code**. One correction to FACTS-app (c), found while writing this report: **dictation cleanup** also has "My server", an OpenAI-compatible server **on this Mac only** (loopback; Ollama, LM Studio and llama-server are auto-detected): `Sources/DictationPlugin/EndpointProbe.swift`, `TextFormatter.swift`, `CHANGELOG.md` 0.1.0-beta.2 in the app repo. The v7 prototype shows everything as "Available" on the owner's instruction (`prototypes/v7/NOTES.md` §2). Section 5 therefore carries an **app status** per item. Each item needs a `shipped` claim, or the owner's written acceptance of the risk, before `SITE_LIVE`.
2. **Evidence quality.** Pages were read on 2026-12-12 through an automated fetch tool that converts HTML to text, delegated to sub-agents. Quotes are as those agents reported them and were not re-checked by hand, except the Zapier and n8n counts (section 4). A dot means **not found on the pages read**, never "no".
3. Competitors market many of these as plan-gated (Pro, Business, Enterprise). Plan gates are noted only where they matter.

## 1. How to read the matrices

**Providers:** `Y` the user can select or bring it (picker, API key, account, local runtime). `b` built-in local engine. `M` on-device model of that family only. `s` speech-to-text only. `w` weak evidence (mention or example only). `i` the vendor uses it internally; not user support. `·` not found. **Count** = `Y` + `b` (language-model support, out of 12).

**Integrations:** `N` native. `E` official Raycast Store extension (by Raycast or the vendor). `Ec` community extension. `Z` only via Zapier/Make. `S` share/export action. `c` records that app's calls from system audio or a bot (capture, not a data integration). `w` weak. `·` not found. **Count** excludes `w`; in the Calls table it counts only `c` (Raycast's Zoom extension manages meetings and records nothing). "Dictate into app X" pages are not counted.

## 2. AI providers and models

| Provider                              | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| ------------------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| OpenAI / ChatGPT                      | ·   | ·   | ·   | i   | Y   | Y   | ·   | Y   | ·   | Y   | Y    | Y   |     6 |
| Anthropic / Claude                    | ·   | ·   | ·   | Y   | Y   | Y   | ·   | Y   | ·   | Y   | Y    | Y   |     7 |
| Google Gemini                         | ·   | ·   | ·   | ·   | Y   | Y   | ·   | Y   | i   | Y   | Y    | Y   |     6 |
| Mistral                               | ·   | ·   | ·   | ·   | M   | Y   | ·   | ·   | ·   | Y   | Y    | s   |     3 |
| xAI Grok                              | ·   | ·   | ·   | ·   | Y   | Y   | ·   | Y   | ·   | ·   | ·    | s   |     3 |
| DeepSeek                              | ·   | ·   | ·   | ·   | M   | Y   | ·   | Y   | ·   | w   | ·    | w   |     2 |
| Groq                                  | ·   | ·   | ·   | ·   | Y   | Y   | ·   | Y   | i   | Y   | Y    | Y   |     6 |
| OpenRouter                            | ·   | ·   | ·   | ·   | ·   | Y   | ·   | Y   | i   | Y   | Y    | Y   |     5 |
| Perplexity                            | ·   | ·   | ·   | ·   | ·   | Y   | ·   | ·   | ·   | ·   | Y    | ·   |     2 |
| Azure OpenAI                          | ·   | ·   | ·   | ·   | Y   | ·   | ·   | Y   | ·   | Y   | Y    | Y   |     5 |
| AWS Bedrock                           | ·   | ·   | ·   | ·   | Y   | w   | ·   | ·   | ·   | w   | Y    | Y   |     3 |
| Ollama                                | ·   | ·   | ·   | ·   | w   | Y   | ·   | Y   | ·   | Y   | Y    | ·   |     4 |
| LM Studio                             | ·   | ·   | ·   | ·   | ·   | w   | ·   | Y   | ·   | ·   | Y    | ·   |     2 |
| llama.cpp                             | ·   | ·   | ·   | ·   | b   | ·   | ·   | ·   | ·   | b   | b    | b   |     4 |
| MLX                                   | ·   | ·   | ·   | ·   | s   | ·   | ·   | ·   | ·   | b   | b    | ·   |     2 |
| OpenCode (as a model provider)        | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     0 |
| OpenAI-compatible endpoint            | ·   | ·   | ·   | ·   | Y   | Y   | ·   | Y   | ·   | Y   | Y    | s   |     5 |
| Claude / ChatGPT subscription sign-in | ·   | ·   | ·   | ·   | ·   | Y   | ·   | ·   | ·   | ·   | w    | ·   |     1 |
| Cerebras                              | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     0 |
| Together                              | ·   | ·   | ·   | ·   | w   | ·   | ·   | ·   | ·   | w   | ·    | ·   |     0 |
| Cohere                                | ·   | ·   | ·   | ·   | s   | ·   | ·   | ·   | ·   | w   | ·    | s   |     0 |
| Hugging Face (cloud inference)        | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | ·   | Y   | ·    | ·   |     1 |
| Vercel AI Gateway                     | ·   | ·   | ·   | ·   | ·   | Y   | ·   | ·   | ·   | ·   | ·    | ·   |     1 |

Notes:

- **Meeting tools barely let users choose a model.** WF, CB, FF, OT: nothing found. GR has a chat model picker (Auto on the free tier, selection on Business/Enterprise) and names Anthropic's Fable. AQ picks its own models and names Groq, OpenRouter and Google only as subprocessors.
- **Do not read CB/FF/GR/OT "Claude" or "ChatGPT" connectors as model support.** Those are MCP connectors: the assistant reads the meeting data (section 3.7, MCP row).
- **No competitor read offers OpenCode as a model provider.** SW and others integrate with it as an agent (voice control), which is a different thing.
- SW's and RC's cloud models are mostly vendor-hosted picker entries; BYOK is a paid feature in both. RC also allows Claude or ChatGPT subscription sign-in.
- MSTY provider names mostly come from its **v1.x** docs; the current Studio 3.x page names only Azure OpenAI, Amazon Bedrock and OpenAI-compatible providers, plus local Ollama, llama.cpp, MLX and LM Studio.
- OW's Mistral, xAI, Cohere and compatible-server support is speech-only. SW's Mistral and DeepSeek are on-device models run by its built-in llama.cpp.

### 2.1 Source URLs for provider cells

| Competitor | Cells                                                                                              | Source                                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GR         | Claude `Y`, picker                                                                                 | https://docs.granola.ai/help-center/getting-more-from-your-notes/understanding-model-selection-in-granola-chat.md ("Fable is Anthropic's model."); https://granola.ai/pricing |
| GR         | OpenAI `i`                                                                                         | https://granola.ai/pricing                                                                                                                                                    |
| SW         | OpenAI, Claude, Gemini `Y` (picker and BYOK)                                                       | https://superwhisper.com/docs/models/language ; https://superwhisper.com/blog/byok ("Connect OpenAI, Anthropic (Claude), Gemini, Grok or any OpenAI-compatible endpoint.")    |
| SW         | Grok, compatible endpoint `Y`                                                                      | https://superwhisper.com/blog/byok                                                                                                                                            |
| SW         | Groq `Y`                                                                                           | https://superwhisper.com/docs/models/language                                                                                                                                 |
| SW         | Azure OpenAI, Bedrock `Y` (Enterprise)                                                             | https://superwhisper.com/blog/byok ; https://superwhisper.com/docs/llms.txt                                                                                                   |
| SW         | llama.cpp `b`, Mistral and DeepSeek `M`                                                            | https://superwhisper.com/models ("These run locally through llama.cpp")                                                                                                       |
| SW         | MLX `s`, Cohere `s`                                                                                | https://superwhisper.com/docs/models/voice                                                                                                                                    |
| SW         | Ollama `w`, Together `w`                                                                           | https://superwhisper.com/blog/cli-mcp ; https://superwhisper.com/docs/enterprise/models                                                                                       |
| RC         | OpenAI, Claude, Gemini, OpenRouter `Y` (BYOK)                                                      | https://manual.raycast.com/ai/bring-your-own-key                                                                                                                              |
| RC         | Mistral, Grok, DeepSeek, Groq, Perplexity `Y` (picker)                                             | https://raycast.com/core-features/ai/models                                                                                                                                   |
| RC         | Ollama `Y`                                                                                         | https://manual.raycast.com/ai/local-models                                                                                                                                    |
| RC         | compatible endpoint, Vercel `Y`; LM Studio, Bedrock `w`                                            | https://manual.raycast.com/ai/custom-providers                                                                                                                                |
| RC         | subscription sign-in `Y`                                                                           | https://manual.raycast.com/ai/bring-your-own-subscription                                                                                                                     |
| MW         | OpenAI, Claude, Gemini, Grok, DeepSeek, Groq, OpenRouter, Azure, Ollama, LM Studio, compatible `Y` | https://macwhisper.com/ ("Support for custom OpenAI compatible endpoints")                                                                                                    |
| AQ         | Groq, OpenRouter, Gemini `i`                                                                       | https://aquavoice.com/docs/api                                                                                                                                                |
| JAN        | OpenAI, Claude, Gemini, Mistral, Groq, OpenRouter `Y`                                              | https://docs.jan.ai/desktop/manage-models ; https://docs.jan.ai/desktop/remote-models/openai                                                                                  |
| JAN        | Azure `Y`; Hugging Face `Y`                                                                        | https://docs.jan.ai/desktop/remote-models/azure ; https://docs.jan.ai/desktop/remote-models/huggingface                                                                       |
| JAN        | compatible endpoint, Ollama `Y`; Bedrock `w`                                                       | https://docs.jan.ai/desktop/remote-models/custom-endpoint                                                                                                                     |
| JAN        | llama.cpp, MLX `b`                                                                                 | https://docs.jan.ai/desktop/local-engine/llama-cpp ; https://docs.jan.ai/desktop/local-engine/mlx                                                                             |
| JAN        | DeepSeek, Together, Cohere `w`                                                                     | https://docs.jan.ai/desktop/remote-models/openai ; https://docs.jan.ai/desktop/remote-models/huggingface                                                                      |
| MSTY       | OpenAI, Claude, Gemini, Mistral, Groq, OpenRouter, Perplexity `Y` (v1.x)                           | https://docs.msty.app/                                                                                                                                                        |
| MSTY       | Azure, Bedrock, compatible `Y`                                                                     | https://docs.msty.ai/studio/v3/managing-models/online-providers                                                                                                               |
| MSTY       | Ollama, LM Studio `Y`                                                                              | https://docs.msty.ai/studio/v3/managing-models/external-servers                                                                                                               |
| MSTY       | llama.cpp, MLX `b`                                                                                 | https://docs.msty.ai/studio/v3/managing-models/local-models                                                                                                                   |
| MSTY       | subscription sign-in `w`                                                                           | https://docs.msty.ai/studio/v3/managing-models/vibe-cli-proxy                                                                                                                 |
| OW         | all cells                                                                                          | https://docs.openwhispr.com/guides/cloud-vs-local.md ; llama.cpp: https://docs.openwhispr.com/guides/local-models.md                                                          |

### 2.2 Extra candidates: verdicts

| Candidate         | Verdict                   | Reason                                                                                                 |
| ----------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| Cerebras          | **Exclude**               | Not found at any of the 12.                                                                            |
| Together          | **Exclude**               | Only an example URL (SW) and a routed provider (JAN). Covered by "OpenAI-compatible endpoint".         |
| Cohere            | **Exclude**               | Speech-to-text only (SW, OW); no language-model picker.                                                |
| Hugging Face      | **Exclude** as a provider | Only JAN as cloud inference. (The app downloads its built-in models from there.)                       |
| Vercel AI Gateway | **Exclude**               | Only RC; covered by the compatible endpoint.                                                           |
| Claude Code       | **Include**               | It is the app's one shipped cloud path (FACTS-app (c)). Label "Claude (through your own Claude Code)". |

## 3. Integrations and automations

All 12 have at least one (Jan and Msty essentially only MCP), so none are dropped.

### 3.1 CRM

| Integration | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| ----------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| HubSpot     | ·   | N   | N   | N   | ·   | ·   | N   | ·   | ·   | ·   | ·    | ·   |     4 |
| Salesforce  | ·   | N   | N   | N   | ·   | ·   | N   | ·   | ·   | ·   | ·    | N   |     5 |
| Pipedrive   | ·   | Z   | N   | N   | ·   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     3 |
| Attio       | ·   | N   | ·   | N   | ·   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     2 |
| Zoho CRM    | ·   | N   | ·   | ·   | ·   | ·   | N   | ·   | ·   | ·   | ·    | ·   |     2 |

### 3.2 Tasks

| Integration     | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| --------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Asana           | ·   | N   | N   | Z   | ·   | E   | N   | ·   | ·   | ·   | ·    | ·   |     5 |
| ClickUp         | ·   | Z   | N   | Z   | ·   | Ec  | N   | ·   | ·   | ·   | ·    | ·   |     5 |
| Trello          | ·   | Z   | N   | Z   | ·   | Ec  | ·   | ·   | ·   | ·   | ·    | ·   |     4 |
| Monday          | ·   | N   | N   | Z   | ·   | ·   | N   | ·   | ·   | ·   | ·    | ·   |     4 |
| Jira            | ·   | Z   | N   | Z   | ·   | E   | N   | ·   | ·   | ·   | ·    | ·   |     5 |
| Linear          | ·   | N   | N   | Z   | ·   | E   | ·   | ·   | ·   | ·   | ·    | N   |     5 |
| Todoist         | ·   | Z   | N   | ·   | ·   | E   | ·   | ·   | ·   | ·   | ·    | ·   |     3 |
| Apple Reminders | ·   | ·   | ·   | ·   | ·   | N   | ·   | ·   | ·   | ·   | ·    | ·   |     1 |
| Things          | ·   | ·   | ·   | ·   | ·   | w   | ·   | ·   | ·   | ·   | ·    | ·   |     0 |
| GitHub          | ·   | ·   | ·   | Z   | ·   | E   | ·   | ·   | ·   | w   | ·    | N   |     3 |
| Airtable        | ·   | Z   | N   | ·   | ·   | Ec  | N   | ·   | ·   | ·   | ·    | ·   |     4 |

### 3.3 Notes and docs

| Integration         | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| ------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Notion              | N   | N   | N   | N   | S   | E   | N   | N   | ·   | w   | ·    | ·   |     8 |
| Obsidian            | ·   | ·   | ·   | ·   | S   | Ec  | ·   | N   | ·   | ·   | ·    | ·   |     3 |
| Apple Notes         | ·   | ·   | ·   | ·   | S   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     1 |
| Google Docs / Drive | ·   | Z   | N   | Z   | ·   | E   | N   | ·   | ·   | w   | ·    | ·   |     5 |

### 3.4 Chat

| Integration          | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| -------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Slack                | N   | N   | N   | N   | S   | Ec  | N   | ·   | ·   | w   | ·    | N   |     8 |
| Microsoft Teams chat | ·   | ·   | ·   | ·   | S   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     1 |
| Discord              | ·   | ·   | N   | ·   | ·   | ·   | ·   | ·   | ·   | w   | ·    | ·   |     1 |

### 3.5 Mail and calendar

| Integration                | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| -------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Gmail                      | N   | N   | N   | N   | S   | Ec  | N   | ·   | ·   | ·   | ·    | N   |     8 |
| Outlook (mail or calendar) | N   | N   | N   | N   | ·   | ·   | N   | ·   | N   | ·   | ·    | N   |     7 |
| Google Calendar            | N   | N   | ·   | N   | N   | ·   | N   | ·   | N   | ·   | ·    | N   |     7 |
| Apple Calendar             | ·   | ·   | ·   | ·   | N   | N   | ·   | ·   | ·   | ·   | ·    | N   |     3 |
| Apple Mail                 | ·   | ·   | ·   | ·   | S   | ·   | ·   | ·   | ·   | ·   | ·    | ·   |     1 |

### 3.6 Calls

| Integration           | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| --------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Zoom                  | c   | c   | c   | c   | c   | E   | c   | c   | c   | ·   | ·    | c   |     9 |
| Google Meet           | c   | c   | c   | c   | c   | ·   | c   | ·   | c   | ·   | ·    | ·   |     7 |
| Microsoft Teams calls | c   | c   | c   | c   | c   | ·   | c   | c   | c   | ·   | ·    | c   |     9 |

### 3.7 Automation

| Integration       | WF  | CB  | FF  | GR  | SW  | RC  | OT  | MW  | AQ  | JAN | MSTY | OW  | Count |
| ----------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---- | --- | ----: |
| Zapier            | ·   | N   | N   | N   | ·   | w   | N   | N   | ·   | ·   | ·    | ·   |     5 |
| Make              | ·   | N   | ·   | ·   | ·   | ·   | ·   | N   | ·   | ·   | ·    | ·   |     2 |
| n8n               | ·   | ·   | ·   | ·   | ·   | ·   | ·   | N   | ·   | ·   | ·    | ·   |     1 |
| Webhooks          | ·   | N   | N   | N   | ·   | ·   | N   | N   | ·   | ·   | ·    | ·   |     5 |
| MCP               | N   | N   | N   | N   | N   | N   | N   | ·   | N   | N   | N    | N   |    11 |
| Public API or CLI | ·   | N   | N   | N   | w   | ·   | N   | N   | N   | N   | ·    | N   |     8 |

### 3.8 What the MCP row means

Direction differs, and it matters for copy. **MCP server** (assistants read your data): WF, CB, FF, GR, SW, OT, AQ, OW. **MCP client/host** (the app calls other tools): JAN, MSTY. **Both:** RC. The app's planned design is the **client** direction (actions spec phases 5 and 6), so do not copy competitors' "ask Claude about your meetings" wording.

### 3.9 Source URLs for integration cells

| Competitor | Sources (cells)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WF         | https://docs.wisprflow.ai/articles/9962971864-connectors-in-wispr-flow-connect-disconnect-and-organization-blocked-connectors (Slack, Gmail, Google Calendar, Outlook) ; https://docs.wisprflow.ai/articles/9551372685-connect-an-mcp-client-to-wispr-flow-remote-mcp-server (Notion, MCP) ; https://wisprflow.ai/ (calls)                                                                                                                                                                                                                                                                                                                                   |
| CB         | https://circleback.ai/integrations (most cells) ; https://circleback.ai/integrations/zapier (`Z` cells) ; https://circleback.ai/integrations/notion ; https://circleback.ai/integrations/mcp ; https://circleback.ai/docs/support/automations/integrations (Make)                                                                                                                                                                                                                                                                                                                                                                                            |
| FF         | https://fireflies.ai/integrations (HubSpot, Salesforce, Slack, Jira, calls) ; https://fireflies.ai/integrations/project-management/asana , `/clickup`, `/trello`, `/monday`, `/linear` ; https://fireflies.ai/integrations/project-management (Todoist, Airtable) ; https://fireflies.ai/integrations/crm/pipedrive ; https://fireflies.ai/integrations/collaboration/discord ; https://fireflies.ai/integrations/storage/google-drive ; https://fireflies.ai/askfred (Notion, Gmail, Outlook) ; https://fireflies.ai/integrations/custom/zapier ; https://fireflies.ai/api (webhooks, API) ; https://docs.fireflies.ai/getting-started/mcp-configuration.md |
| GR         | https://granola.ai/integrations (all app cells and Zapier) ; https://docs.granola.ai/llms.txt (webhooks) ; https://granola.ai/mcp ; https://granola.ai/pricing (API)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| SW         | https://superwhisper.com/docs/meetings/share.md (Slack, Teams, Notion, Obsidian, Notes, Mail, Gmail) ; https://superwhisper.com/docs/meetings/overview.md (calendars, calls) ; https://superwhisper.com/blog/cli-mcp (MCP) ; https://superwhisper.com/docs/enterprise/api/overview.md (read-only usage API)                                                                                                                                                                                                                                                                                                                                                  |
| RC         | https://manual.raycast.com/ai/ai-extensions (Reminders, Calendar; Things mention) ; https://manual.raycast.com/ai/model-context-protocol (MCP) ; https://raycast.com/store/category/project-management (Notion, Linear, Todoist, Jira, GitHub, ClickUp, Airtable) ; https://raycast.com/store/category/productivity (Slack, Zapier mention) ; https://raycast.com/store/category/work-from-home (Obsidian, Gmail) ; https://raycast.com/store/category/time-management (Zoom) ; https://www.raycast.com/raycast/google-workspace ; https://www.raycast.com/raycast/asana ; https://www.raycast.com/ChrisChinchilla/trello                                    |
| OT         | https://otter.ai/integrations (most cells) ; https://otter.ai/integration/zapier ; https://otter.ai/pricing (Gmail, MCP, webhooks, API)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| MW         | https://macwhisper.com/ (Notion, Zapier, Obsidian, n8n, Make, webhooks, calls) ; https://docs.macwhisper.com/article/57-macwhisper-command-line-tool (CLI)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| AQ         | https://aquavoice.com/guide/connections-and-calendars (calendars) ; https://aquavoice.com/mcp ; https://aquavoice.com/cli ; https://aquavoice.com/api ; https://aquavoice.com/llms.txt (calls)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| JAN        | https://docs.jan.ai/desktop/mcp (MCP; `w` cells are illustrative examples) ; https://docs.jan.ai/desktop (Jan Agent, a separate product) ; https://docs.jan.ai/desktop/api-server                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| MSTY       | https://docs.msty.ai/studio/v3/toolbox/tools (MCP)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| OW         | https://docs.openwhispr.com/help/agent/chat-agent.md (Gmail, Slack, Linear, GitHub, Salesforce; paid) ; https://docs.openwhispr.com/llms.txt (calendars, API) ; https://docs.openwhispr.com/integrations/mcp ; https://github.com/OpenWhispr/openwhispr (calls)                                                                                                                                                                                                                                                                                                                                                                                              |

**Gaps found beyond the requested rows:** Airtable, Attio, Zoho CRM, Apple Notes, public API/CLI (added above). Seen at one or two vendors and left out: Intercom, Affinity, Dropbox, OneDrive, Snowflake, Microsoft Planner / To Do, Google Tasks, TickTick, Shortcut, viaSocket (Otter's Zapier-like partner).

## 4. Automation platform counts (Facts, measured 2026-12-12)

| Platform | Exact wording                                                                                                                                                                              | URL                                  | How verified                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | -------------------------------------------------------- |
| Zapier   | "AI-powered automation across 10,000+ apps."                                                                                                                                               | https://zapier.com/                  | Direct `curl` and fetch tool                             |
| Zapier   | Fetch tool: "Zapier connects 10716+ apps so you can automate work across your stack". Raw HTML: meta description "10,000+ apps", page data "more than 10,000 apps" and `"totalApps":10716` | https://zapier.com/apps              | Fetch tool; raw HTML by `curl`                           |
| Make     | "Connect 3,500+ apps out of the box" (the same page's closing CTA says "Connect 3,000+ native apps across your stack")                                                                     | https://www.make.com/en              | Fetch tool only; `curl` got HTTP 403 on /en/integrations |
| Make     | "3,500+ Integration Apps \| Connect & Automate Software \| Make" (title)                                                                                                                   | https://www.make.com/en/integrations | Fetch tool only                                          |
| n8n      | "Browse 2,000+ integrations for apps, services, and APIs" (same page shows "3182 integrations")                                                                                            | https://n8n.io/integrations/         | Direct `curl` and fetch tool                             |
| n8n      | "500+ native integrations."                                                                                                                                                                | https://n8n.io/                      | Fetch tool only                                          |

Use the round headline figures: Zapier **10,000+**, Make **3,500+**, n8n **2,000+**. They describe the platform, not the app: print them only beside a shipped connector, for example "10,000+ apps through Zapier".

## 5. Final list

**Status** (app reality per FACTS-app): `shipped`; `next` (owner named it at G1; not built); `shipped (dictation)` (dictation cleanup only, not meeting notes); `planned` (actions spec phase, `gated` claim in SHAPE-v6); `unverified` (spec Phase 3); `none` (not found in the app repo's `.ai/specs/`, `docs/decisions/` or `Sources/` as a feature: do not publish without an owner decision). **Logo:** `yes` = already in `prototypes/v7/assets/logos/`; `need` = missing, slug is a proposal; `icon` = use a generic UI icon, not a brand mark. Availability of the missing logos in any library was not checked.

### 5a. Model providers

`card` = show prominently; `chip` = smaller, secondary row.

| Group                          | Name                                          | Slug                | Size | Logo                                 | Status                                                         | Competitors (of 12) |
| ------------------------------ | --------------------------------------------- | ------------------- | ---- | ------------------------------------ | -------------------------------------------------------------- | ------------------: |
| On this Mac                    | Built-in model (llama.cpp)                    | `llama-cpp`         | card | yes (CC BY-NC, attribution required) | shipped                                                        |                   4 |
| On this Mac                    | Ollama                                        | `ollama`            | card | yes                                  | shipped (dictation)                                            |                   4 |
| On this Mac                    | LM Studio                                     | `lm-studio`         | chip | need                                 | shipped (dictation)                                            |                   2 |
| On this Mac                    | MLX                                           | `mlx`               | chip | need (or text only)                  | none                                                           |                   2 |
| Your account                   | Claude (through your own Claude Code)         | `claude`            | card | yes                                  | shipped                                                        |                   7 |
| Your account                   | ChatGPT / OpenAI                              | `chatgpt`           | card | yes                                  | next                                                           |                   6 |
| Your account                   | OpenCode                                      | `opencode`          | card | yes                                  | next                                                           |                   0 |
| Your account                   | Google Gemini                                 | `gemini`            | card | need                                 | unverified                                                     |                   6 |
| Your account                   | Mistral                                       | `mistral`           | chip | need                                 | none                                                           |                   3 |
| Your account                   | xAI Grok                                      | `grok`              | chip | need                                 | unverified                                                     |                   3 |
| Your account                   | DeepSeek                                      | `deepseek`          | chip | need                                 | none                                                           |                   2 |
| Your account                   | Groq                                          | `groq`              | chip | need                                 | none                                                           |                   6 |
| Your account                   | OpenRouter                                    | `openrouter`        | chip | need                                 | none                                                           |                   5 |
| Your account                   | Perplexity                                    | `perplexity`        | chip | need                                 | none                                                           |                   2 |
| Your account                   | Azure OpenAI                                  | `azure-openai`      | chip | need                                 | none                                                           |                   5 |
| Your account                   | AWS Bedrock                                   | `aws-bedrock`       | chip | need                                 | none                                                           |                   3 |
| Any OpenAI-compatible endpoint | OpenAI-compatible endpoint (your URL and key) | `openai-compatible` | card | icon                                 | shipped (dictation, **loopback only**); remote endpoints: none |                   5 |

**Copy limit for the third group:** the app refuses any address that is not on this Mac, so do not write "any OpenAI-compatible endpoint" as a working feature. Safe today: "Your own server on this Mac (Ollama, LM Studio, llama-server) can tidy up dictation." The group name in the task is kept for layout; remote endpoints need an owner decision.

All 17 requested rows are covered. "OpenCode" has no competitor precedent as a provider; it is there on the owner's decision. If only shipped and next items may appear, the list is: built-in model, Ollama, LM Studio and own server (dictation only), Claude, ChatGPT, OpenCode.

### 5b. Native integration cards

Chosen on competitor counts (section 3) and the app's actions spec. 12 cards in 4 groups, then **"See all integrations"**.

| Group              | Card                | Slug                | Logo | Status (claim / phase)                                           | Competitors |
| ------------------ | ------------------- | ------------------- | ---- | ---------------------------------------------------------------- | ----------: |
| Mail and calendar  | Gmail               | `gmail`             | yes  | planned (`actions-connector-google`, ph. 4)                      |           8 |
| Mail and calendar  | Google Calendar     | `google-calendar`   | yes  | planned (`…-google`, ph. 4)                                      |           7 |
| Mail and calendar  | Outlook             | `microsoft-outlook` | yes  | planned (`…-microsoft`, ph. 3)                                   |           7 |
| Mail and calendar  | Apple Calendar      | `apple`             | yes  | planned (`…-calendar-mac`, ph. 2)                                |           3 |
| Mail and calendar  | Apple Mail (drafts) | `apple`             | yes  | planned (Open as Draft, ph. 2; no separate claim id)             |           1 |
| Tasks and tickets  | Linear              | `linear`            | yes  | planned (`…-linear`, ph. 5)                                      |           5 |
| Tasks and tickets  | Jira                | `jira`              | yes  | planned (`…-jira`, ph. 7-8)                                      |           5 |
| Tasks and tickets  | Asana               | `asana`             | need | planned (`…-asana`, ph. 5)                                       |           5 |
| CRM                | HubSpot             | `hubspot`           | need | planned (`…-hubspot`, ph. 10)                                    |           4 |
| CRM                | Salesforce          | `salesforce`        | need | planned (`…-salesforce`, ph. 10)                                 |           5 |
| Messages and notes | Slack               | `slack`             | yes  | planned (`…-slack`, ph. 9)                                       |           8 |
| Messages and notes | Notion              | `notion`            | yes  | planned only as a Zapier suggestion (ph. 6); no native connector |           8 |

Three more cards, in a separate **"Calls"** strip titled "Records your calls, no bot", not under integrations:

| Card            | Slug              | Logo | Status                                                                 | Competitors |
| --------------- | ----------------- | ---- | ---------------------------------------------------------------------- | ----------: |
| Zoom            | `zoom`            | yes  | shipped as system-audio capture only; **never "integrates with Zoom"** |           9 |
| Google Meet     | `google-meet`     | yes  | same                                                                   |           7 |
| Microsoft Teams | `microsoft-teams` | yes  | same                                                                   |           9 |

Apple Mail is kept despite one competitor because it is in the earliest phase. Behind "See all integrations", as text rows: ClickUp (5), Google Drive and Docs (5), Trello (4), Monday (4), Airtable (4), Pipedrive (3), Todoist (3), Obsidian (3), GitHub (3), Attio (2), Zoho CRM (2), Apple Reminders (1), Apple Notes (1), Discord (1), Teams chat (1), Things (0). **No app spec covers any of these natively.** Each needs its own claim before it appears outside the FAQ or privacy sections.

### 5c. Automations

| Card     | Slug      | Logo | Status                                             | Competitors |
| -------- | --------- | ---- | -------------------------------------------------- | ----------: |
| Zapier   | `zapier`  | need | planned (`…-zapier`, ph. 6, via MCP)               | 5 (+1 weak) |
| Make     | `make`    | need | planned (`…-make`, ph. 6, via MCP)                 |           2 |
| n8n      | `n8n`     | need | planned only through the webhook (spec D2, ph. 11) |           1 |
| Webhooks | `webhook` | icon | planned (`…-webhook`, ph. 11)                      |           5 |
| MCP      | `mcp`     | need | planned (ph. 5, app as MCP client)                 |          11 |

## 6. Coverage summary

| Our list                                                                 | Competitors supporting it (of 12) |
| ------------------------------------------------------------------------ | --------------------------------- |
| Claude                                                                   | 7                                 |
| ChatGPT/OpenAI, Gemini, Groq                                             | 6                                 |
| OpenRouter, Azure OpenAI, compatible endpoint                            | 5                                 |
| Ollama, llama.cpp                                                        | 4                                 |
| Mistral, Grok, Bedrock                                                   | 3                                 |
| DeepSeek, Perplexity, LM Studio, MLX                                     | 2                                 |
| OpenCode                                                                 | 0                                 |
| MCP                                                                      | 11                                |
| Zoom / Teams calls / Meet (capture)                                      | 9 / 9 / 7                         |
| Gmail, Slack, Notion                                                     | 8                                 |
| Outlook, Google Calendar                                                 | 7                                 |
| Salesforce, Asana, ClickUp, Jira, Linear, Google Drive, Zapier, Webhooks | 5                                 |
| HubSpot, Trello, Monday, Airtable                                        | 4                                 |
| Pipedrive, Todoist, Obsidian, GitHub, Apple Calendar                     | 3                                 |
| Make, Attio, Zoho CRM                                                    | 2                                 |
| n8n, Apple Mail, Apple Reminders, Apple Notes, Discord, Teams chat       | 1                                 |
| Things                                                                   | 0                                 |

Counts are floors: they reflect pages read, not everything a vendor offers.

## 7. Pages that could not be fetched, and limits

- **HTTP 403:** https://help.otter.ai/hc/en-us/articles/35287607569687-Otter-MCP-Server ; https://help.otter.ai/hc/en-us/articles/36130822688279-Otter-ai-Public-API-beta ; `curl` of https://www.make.com/en/integrations (Cloudflare challenge; the fetch tool read it).
- **No content:** https://goodsnooze.gumroad.com/l/macwhisper returned only the title.
- **Partly read:** Fireflies integrations sitemap (about 438k characters, partly summarised; category pages were read instead). Fireflies Google Calendar and Outlook calendar sync: not found as integrations on the pages read, although calendar use is implied by its scheduler. Raycast changelog (truncated, unused). Raycast Store: first category pages only of about 381 pages, so missing extensions (Things, HubSpot, Discord and so on) may well exist. Aqua API docs (end only summarised).
- **Not read:** most Jan and OpenWhispr sub-pages beyond those cited, Msty Turnstiles and Live Contexts, superwhisper community projects.
