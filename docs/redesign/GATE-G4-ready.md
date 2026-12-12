# Gate G4: v7 gotowe do akceptacji (Faza 3h)

**Plik:** `docs/redesign/prototypes/v7/index.html`. **Review:** `prototypes/v7/REVIEW-3h.md`: pierwszy przebieg FAIL (3 drobne blokery), po poprawkach **PASS**. Zrzuty `prototypes/v7/screens/g3h/` są sprzed tych poprawek.

## Co się zmieniło
- **Marquee** monochromatyczne, bez widocznego przycisku Pause. Staje po hoverze, fokusie i poza ekranem; przy reduced motion stoi. Ukryty do fokusu przycisk „Pause animation / Wstrzymaj animację". Na dotyku pauzuje globalny przełącznik ruchu. Sterowanie demem w hero działa jak dotąd.
- **Modele:** 17 pozycji w grupach „On this Mac" / „Your account" / „Any OpenAI-compatible endpoint".
- **Integracje:** 3 aplikacje do rozmów (nagrywanie, bez bota), 12 kart, 5 automatyzacji, rząd „Also" (12 nazw), „See all integrations" (link-zaślepka).
- Atrybucja llama.cpp w stopce. Przycisk Hum na mobile zawsze widoczny.
- Poprawki po review: ucięty „Skip" na 390 px, kontrast logo Zoom/Make/Linear w ciemnym motywie, polskie nazwy dostępności w nagłówku.

## Pokrycie vs konkurencja (ilu z 12 obsługuje; dolne granice, `research/2026-12-redesign/H-providers-integrations.md`)
- **Modele:** Claude 7; ChatGPT, Gemini, Groq 6; OpenRouter, Azure, endpoint zgodny z OpenAI 5; Ollama, llama.cpp 4; Mistral, Grok, Bedrock 3; DeepSeek, Perplexity, LM Studio, MLX 2; OpenCode 0.
- **Integracje:** MCP 11; Zoom/Teams 9, Meet 7; Gmail, Slack, Notion 8; Outlook, Google Calendar 7; Salesforce, Asana, ClickUp, Jira, Linear, Drive, Zapier, Webhooks 5; HubSpot, Trello, Monday 4; Pipedrive, Todoist, Obsidian, GitHub, Apple Calendar 3; Make 2; n8n, Apple Mail, Reminders, Discord, Teams chat 1; Things 0.
- **Zapier: „10,000+ apps"** („AI-powered automation across 10,000+ apps.", https://zapier.com/, 2026-12-12). Make 3,500+ (make.com pokazuje też 3,000+), n8n 2,000+ (n8n.io pokazuje też 3182). To liczby platform, nie Lintela.

**Lighthouse** (mobile, mediana z 3): 100 / 100 / 100 / 100, LCP ≈1,3 s, TBT 0, CLS 0.

## Blokery startu: aplikacja musi to dostarczyć przed `SITE_LIVE` (albo nazwa znika)
Checklista: `SHAPE-v6.md` §6.1. Status wg researchu H; strona pokazuje wszystko jako dostępne (decyzja właściciela).
- **Jest:** llama.cpp, Claude. **Tylko dyktowanie:** Ollama, LM Studio, endpoint zgodny z OpenAI (i tylko serwer na tym Macu; zdalnych aplikacja odmawia). **Tylko przechwyt dźwięku:** Zoom, Google Meet, Microsoft Teams.
- **Zapowiedziane, niezbudowane:** ChatGPT, OpenCode.
- **Planowane w specu akcji:** Gmail, Google Calendar, Outlook, Apple Calendar, Apple Mail, Linear, Jira, Asana, HubSpot, Salesforce, Slack, Notion (tylko przez Zapier), Zapier, Make, n8n (tylko przez webhook), Webhooks, MCP.
- **Niepotwierdzone:** Google Gemini, xAI Grok.
- **Brak w specach i kodzie:** MLX, Mistral, DeepSeek, Groq, OpenRouter, Perplexity, Azure OpenAI, AWS Bedrock, ClickUp, Google Drive and Docs, Trello, Monday, Todoist, Apple Reminders, Things, Obsidian, Discord, Teams chat, Pipedrive, GitHub.
- **Pozostałe claimy (§6):** akcje (przygotowanie, cytat źródłowy, akceptacja, undo), wybór „kto pisze notatki", szyfrowanie, brak bota, rozpoznawanie mówców, PL/EN, porządkowanie dyktowania i reszta claimów `unreleased`/`assumption`.

## Do decyzji / przed startem
1. **Wytyczne marek:** monochrom (m.in. Google, Microsoft, Slack) i rozjaśnienia w ciemnym motywie (np. Zoom zakazuje modyfikacji) są z nimi sprzeczne. Akceptacja ryzyka, zgoda albo sam tekst.
2. **Treść strony jest tylko po angielsku.** PL ma nagłówek, menu, stopkę i nowy przycisk; nowe polskie teksty do sprawdzenia.
3. Strona prawna: atrybucja llama.cpp (CC BY-NC 4.0) i nota o znakach towarowych. Liczby Zapier/Make/n8n zmierzyć ponownie.
4. Nietestowane: Safari, Firefox, realne urządzenia, VoiceOver. Drobne uwagi z review (nity) zostają otwarte.
