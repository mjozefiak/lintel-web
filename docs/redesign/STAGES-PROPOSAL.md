# Propozycja: start etapami i PR-y etapowe strony

Data: 2026-12-13. Analiza tylko do odczytu. `lintel-web` czytałem na `feat/redesign-prep`. **Nota z 2026-12-13:** PR #8 (krok 0.2, update feed) został zmergowany 2026-12-13; analiza poniżej opisuje stan przed tym merge'em. W trakcie analizy doszły trzy commity z dokumentami (`f28bdba`, `02c3282`, `667ffc9`, 10:03–10:09), więc wszystkie numery linii sprawdziłem ponownie na `667ffc9`. Repozytorium aplikacji czytałem na commicie `15c7768d`. Krok 0.3 jest już zmergowany jako PR #9 (`fcb3f2e` na `origin/main`, BL:8).

Skróty używane w cytatach:

- **ALS** = `docs/redesign/APP-LAUNCH-SCOPE.md`
- **SPEC** = `docs/specs/2026-12-12-site-redesign.md`
- **BL** = `docs/redesign/BACKLOG.md`
- **ADR10** = `docs/decisions/0010-shown-as-available-and-launch-gate.md`
- **EN / PL** = `docs/redesign/copy/home.en.md` / `docs/redesign/copy/home.pl.md`
- **AS** = spec akcji aplikacji `.ai/specs/2026-12-09-post-meeting-actions.md` (repozytorium `lintel`)

## Podsumowanie

1. **Etap 1 (start):** 35 pozycji natywnie (rdzeń akcji P1–P4, fundamenty bez F7, Zapier, endpoint, Webhooks, llama.cpp, Ollama, LM Studio, Claude, Gmail, Google Calendar, Apple Calendar, Apple Mail, Apple Reminders, Linear, Jira, Zoom, Teams). To **154–290 dni** według progów S/M/L z ALS.
2. Na starcie działa 39 z 49 nazw: 17 natywnie, 5 przez endpoint, 17 przez Zapier lub webhook. Pozostałe 10 ma plakietkę „W planach”. Etap 2 to 24 pozycje (60–132 dni), etap 3 to 10 pozycji (52–96 dni). Nie proponuję usuwania żadnej nazwy. Suma 266–518 się zgadza.
3. Ścieżka krytyczna etapu 1 jest ta sama co w ALS: F2 → F3 → F5 → F6 → Zapier → F11, 49–83 dni robocze (ok. 10–17 tygodni przy 4 torach). Po drodze są cztery warunki zewnętrzne: właścicielska część kroku 0.3 aplikacji (Zapier), plik 0.2b na żywo przed wydaniem F5, weryfikacja Google (ok. 4 tygodnie, wymaga żywej strony głównej i strony prywatności) oraz odpowiedź Anthropic (zapasowo klucz API). **Zmiana (2026-12-15, 2026-12-18):** odpowiedź Anthropic nie jest już warunkiem, patrz Q7 niżej; strona prywatności wychodzi wcześniej, zaraz po ALT-03 (Q3).
4. Z drogi etapu 1 schodzą weryfikacja Microsoftu, listing Slacka, Salesforce i odpowiedź OpenAI w sprawie konta.
5. **Statusy na stronie: rekomenduję B1.** Każda nazwa ma swoją plakietkę: Natywnie, Przez Zapier, Przez webhook, Przez endpoint albo W planach. Potrzebny jest nowy status `coming`, który nie blokuje `SITE_LIVE`. To zmiana BC §5 i ADR 0010.
6. Zdanie „nic nie wychodzi, dopóki nie klikniesz” nie jest prawdą dla połączenia „Zapier suggestions”: nazwy aplikacji i akcji trafiają do Zapiera przed kliknięciem (AS:344, :362). Dlatego w etapie 1 proponuję tylko tryb managed.
7. **Strona: 24 PR-y etapowe zamiast 46.** Każdy krok risk-high (0.2b, 0.5, 0.6, 0.8, 2.7b, 5.5) dostaje własny PR. Wariant alternatywny ma 13 większych PR-ów. **Zmiana (2026-12-15):** właściciel wybrał wariant z 13 PR-ami (ALT-01…ALT-13), patrz Q10.
8. Na A/B nie czekają PR-01 do PR-05, PR-09 i PR-10, czyli faza 0 bez 0.7 i 0.8 oraz powłoka bez 1.5. Idą w kolejności zależności od mergu #8 (0.2). PR-06 (0.2b) rusza, gdy aplikacja poda adresy przekierowań. Decyzja A/B jest potrzebna przed PR-07 (krok 0.7), bo od 0.7 zależy 2.1, a od 2.1 wszystkie strony.
9. Zależności między repozytoriami: PR-14 (2.7) i PR-16 (3.1) muszą być na żywo przed zgłoszeniem do Google, a PR-06 (0.2b) przed wydaniem aplikacji z F5.

## A. Etapy aplikacji

### A.1 Zasady podziału

- **Etap 1 = oficjalne wydanie z proaktywnymi akcjami.** Ta decyzja nadal obowiązuje (ADR10:14, ADR10:17). Natywnie wchodzi tu: rdzeń akcji, Zapier i endpoint (decyzja z 2026-12-13), cele bez konta i lokalne na Macu (bez recenzji dostawcy, ALS:525) oraz nazwy, które pokazuje hero. Hero pokazuje Google Calendar i Jira (EN:181, EN:185, EN:192) i pigułkę „Ready · 3 actions” (EN:152). Do tego dochodzą tanie modele lokalne nazwane przez właściciela.
- **„Przez Zapier/automatyzację” i „przez endpoint”** znaczą, że nazwa działa od startu przez trasę z etapu 1. Jej natywna budowa przechodzi do etapu 2 albo 3, a nakład jest liczony tam.
- **Etap 2** to pierwsze wydanie po starcie. Trafiają tu pozycje bez ciężkich bramek albo te, które tanio korzystają z fundamentów etapu 1 (F5, F6, F8, F9).
- **Etap 3:** pozycje drogie (L) albo z bramkami poza naszą kontrolą (admin w każdej organizacji, tylko konta firmowe, zatwierdzenie przez admina).
- **Drop: żadna pozycja.** Usunięcie nazwy to wyłączna decyzja właściciela (ALS:547, Q10).
- **Przeliczenie** jest takie jak w ALS: **S = 1–3, M = 4–8, L = 9–15 skupionych dni inżynierskich** (ALS:11, ALS:608). Każdą pozycję liczę raz, w etapie jej natywnej budowy. F10 i F11 liczę w całości w etapie 1, bo ALS wycenia je dla wszystkich nazw (ALS:96–106). Nie dzielę ich, żeby nie dodawać własnych szacunków. Ta tabela nie zawiera żadnego nowego szacunku.

### A.2 Wszystkie 69 pozycji

Kolumna „Natywnie w” podaje etap, w którym liczony jest nakład.

| #   | Pozycja                           | Rozmiar | Decyzja                              | Natywnie w | Uzasadnienie (źródło)                                                                                                                                         |
| --- | --------------------------------- | ------- | ------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | F1 Poprawki specu, prototyp 6     | M       | Etap 1 natywnie                      | 1          | Nowe ekrany wymagają poprawki specu i prototypu (ALS:21, ALS:42–46). W etapie 1 potrzebne są D22 (zdalny endpoint, ALS:26) i D18 (Reminders, ALS:25)          |
| 2   | F2 Protokół konektorów            | L       | Etap 1 natywnie                      | 1          | Podstawa kart i Zapiera (ALS:48–52)                                                                                                                           |
| 3   | F3 Transport i OAuth              | M       | Etap 1 natywnie                      | 1          | Potrzebny dla F5, Gmail, Jira i Webhooks (ALS:54–58)                                                                                                          |
| 4   | F4 Magazyn tokenów                | S       | Etap 1 natywnie                      | 1          | ALS:60–64                                                                                                                                                     |
| 5   | F5 Klient MCP                     | L       | Etap 1 natywnie                      | 1          | Potrzebny dla Zapiera i Linear. Web 0.2b musi być na żywo przed wydaniem F5 (ALS:69)                                                                          |
| 6   | F6 Karty dynamiczne               | L       | Etap 1 natywnie                      | 1          | Tryb managed Zapiera to właśnie karty dynamiczne (ALS:395, ALS:72–76)                                                                                         |
| 7   | F7 Nowe rodzaje kart              | M       | Etap 2                               | 2          | Potrzebują go tylko Notion, Google Drive, Obsidian i Teams chat (ALS:312, ALS:326, ALS:362, ALS:374)                                                          |
| 8   | F8 Transport API dostawców        | M       | Etap 1 natywnie                      | 1          | Potrzebny dla endpointu i kluczy API (ALS:84–88)                                                                                                              |
| 9   | F9 Wspólny wybór autora           | L       | Etap 1 natywnie                      | 1          | Endpoint i Ollama od niego zależą (ALS:212, ALS:122)                                                                                                          |
| 10  | F10 Bramka jakości                | M       | Etap 1 natywnie                      | 1          | Pomiar dla dostawców etapu 1, w tym nazw „przez endpoint” (ALS:96–100)                                                                                        |
| 11  | F11 Testy na kontach              | L       | Etap 1 natywnie                      | 1          | Policzony w całości tutaj (ALS:102–106)                                                                                                                       |
| 12  | llama.cpp                         | M       | Etap 1 natywnie                      | 1          | Lokalny model akcji (ALS:112–116). Mac poniżej 32 GB nie dostaje akcji lokalnie (ALS:116)                                                                     |
| 13  | Ollama                            | M       | Etap 1 natywnie                      | 1          | Nazwany przez właściciela, lokalny, bez bramki (ALS:118–122)                                                                                                  |
| 14  | LM Studio                         | S       | Etap 1 natywnie                      | 1          | ALS:124–128                                                                                                                                                   |
| 15  | MLX                               | L       | Etap 3                               | 3          | Drugi runtime i ADR (ALS:130–134). Zewnętrzny serwer MLX to sprawa endpointu (ALS:133), ale zgodności nie sprawdzono                                          |
| 16  | Claude                            | M       | Etap 1 natywnie                      | 1          | Trasa przez Claude Code czeka na odpowiedź Anthropic (ALS:140). Klucz API z tej samej pozycji zdejmuje bramkę (ALS:524)                                       |
| 17  | ChatGPT                           | M       | Etap 1 przez endpoint                | 2          | Druga trasa to klucz API OpenAI (ALS:145), a OpenAI zaleca klucze API do automatyzacji (ALS:146). Konto przez Codex CLI w etapie 2                            |
| 18  | OpenCode                          | M       | Etap 2                               | 2          | Trasa CLI, endpoint jej nie pokrywa (ALS:148–152)                                                                                                             |
| 19  | Google Gemini                     | S       | Etap 1 przez endpoint                | 2          | ALS podaje adres zgodny z OpenAI `/v1beta/openai/` [read] (ALS:157). Logowania kontem Google nie wolno budować (ALS:158)                                      |
| 20  | Mistral                           | S       | Etap 2                               | 2          | Host i zgodność niesprawdzone (ALS:163–164)                                                                                                                   |
| 21  | xAI Grok                          | S       | Etap 2                               | 2          | Host niesprawdzony (ALS:169)                                                                                                                                  |
| 22  | DeepSeek                          | S       | Etap 2                               | 2          | Trzeba wycinać tekst rozumowania, a ogólny endpoint tego nie robi (ALS:176)                                                                                   |
| 23  | Groq                              | S       | Etap 1 przez endpoint                | 2          | Adres `/openai/v1` [search] (ALS:181)                                                                                                                         |
| 24  | OpenRouter                        | S       | Etap 1 przez endpoint                | 2          | Adres `/api/v1` [search] (ALS:187). Ostateczny odbiorca zależy od routingu (ALS:188)                                                                          |
| 25  | Perplexity                        | S       | Etap 3                               | 3          | Wyszukiwanie w sieci musi być wyłączone, inaczej model oblewa bramkę (ALS:194)                                                                                |
| 26  | Azure OpenAI                      | S       | Etap 2                               | 2          | Nagłówek `api-key`, nazwy wdrożeń różne od nazw modeli (ALS:199–200)                                                                                          |
| 27  | AWS Bedrock                       | S       | Etap 1 przez endpoint                | 2          | Adres `/openai/v1` z kluczem Bedrock [search] (ALS:205)                                                                                                       |
| 28  | Endpoint zgodny z OpenAI          | M       | Etap 1 natywnie                      | 1          | Decyzja właściciela. ALS:208–212. Wymaga poprawki D22 (ALS:26)                                                                                                |
| 29  | Zoom                              | S       | Etap 1 natywnie                      | 1          | Wystarczy kontrola wydania (ALS:218–222)                                                                                                                      |
| 30  | Google Meet                       | M       | Etap 2 (budowa podpowiedzi)          | 2          | Przechwytywanie już działa (ALS:226), więc na stronie od etapu 1 jako „Natywnie”, z zawężonym tekstem (Q6). Rozpoznawanie karty Meet w etapie 2 (ALS:227–228) |
| 31  | Microsoft Teams                   | S       | Etap 1 natywnie                      | 1          | ALS:230–234                                                                                                                                                   |
| 32  | Gmail                             | M       | Etap 1 natywnie                      | 1          | Wymaga weryfikacji Google (ALS:515). Jeśli nie zdąży przed startem: plakietka „Przez Zapier”                                                                  |
| 33  | Google Calendar                   | S       | Etap 1 natywnie                      | 1          | Pokazany w hero (EN:181). To samo logowanie i ta sama weryfikacja co Gmail (ALS:251)                                                                          |
| 34  | Outlook                           | M       | Etap 1 przez Zapier                  | 2          | Weryfikacja wydawcy w Microsofcie wymaga konta organizacji, czas nieznany (ALS:517, ALS:529, Q8)                                                              |
| 35  | Apple Calendar                    | M       | Etap 1 natywnie                      | 1          | Bez konta i bez recenzji (ALS:260–264, ALS:525)                                                                                                               |
| 36  | Apple Mail                        | S       | Etap 1 natywnie                      | 1          | Otwiera się jako szkic (ALS:266–270)                                                                                                                          |
| 37  | Linear                            | M       | Etap 1 natywnie                      | 1          | Po F5 i F6, bez recenzji, natywny cel dla ticketów (ALS:272–276, ALS:522)                                                                                     |
| 38  | Jira                              | L       | Etap 1 natywnie                      | 1          | Pokazana w hero (EN:185, EN:192). Wklejany token, bez recenzji (ALS:278–282)                                                                                  |
| 39  | Asana                             | M       | Etap 1 przez Zapier                  | 2          | Trasa MCP niepewna (ALS:288)                                                                                                                                  |
| 40  | HubSpot                           | L       | Etap 1 przez Zapier                  | 3          | Rozmiar L (ALS:290–294)                                                                                                                                       |
| 41  | Salesforce                        | L       | Etap 1 przez Zapier                  | 3          | Admin każdej organizacji musi zatwierdzić aplikację (ALS:300, ALS:519)                                                                                        |
| 42  | Slack                             | M       | Etap 1 przez Zapier                  | 2          | Listing do ok. 12 tygodni, jeśli wymagany (ALS:518, ALS:618). Admin może zablokować aplikację (ALS:306)                                                       |
| 43  | Notion                            | M       | Etap 1 przez Zapier                  | 2          | Prototyp v7 planował Notion tylko jako podpowiedź Zapiera (SPEC:601, AS:594). Wersja natywna wymaga F7 (ALS:312)                                              |
| 44  | ClickUp                           | M       | Etap 1 przez Zapier                  | 2          | Przez MCP, tanio po F5 i F6 (ALS:316–320)                                                                                                                     |
| 45  | Google Drive i Docs               | M       | Etap 1 przez Zapier                  | 2          | Wymaga Gmail i F7 (ALS:326)                                                                                                                                   |
| 46  | Trello                            | M       | Etap 1 przez Zapier                  | 3          | ALS:328–332                                                                                                                                                   |
| 47  | Monday                            | M       | Etap 1 przez Zapier                  | 3          | Admin musi zatwierdzić połączenie (ALS:338)                                                                                                                   |
| 48  | Todoist                           | S       | Etap 1 przez Zapier                  | 2          | ALS:340–344                                                                                                                                                   |
| 49  | Apple Reminders                   | S       | Etap 1 natywnie                      | 1          | Lokalne, poza zasięgiem Zapiera. Wymaga zmiany D18 (ALS:25, ALS:346–350)                                                                                      |
| 50  | Things                            | S       | Etap 2                               | 2          | Lokalny URL scheme, ani Zapier, ani endpoint go nie pokryje (ALS:352–356)                                                                                     |
| 51  | Obsidian                          | S       | Etap 2                               | 2          | Lokalne pliki, wymaga F7 (ALS:358–362)                                                                                                                        |
| 52  | Discord                           | M       | Etap 1 przez Zapier                  | 3          | ALS:364–368                                                                                                                                                   |
| 53  | Teams chat                        | M       | Etap 1 przez Zapier                  | 3          | Tylko konta firmowe. Zależy od Outlook i weryfikacji Microsoftu (ALS:374, ALS:517)                                                                            |
| 54  | Pipedrive                         | M       | Etap 1 przez Zapier                  | 3          | ALS:376–380                                                                                                                                                   |
| 55  | GitHub                            | M       | Etap 1 przez Zapier                  | 3          | Właściciel organizacji może musieć zatwierdzić (ALS:386)                                                                                                      |
| 56  | Zapier                            | L       | Etap 1 natywnie                      | 1          | Decyzja właściciela (ALS:392–396). Budowa dopiero po właścicielskiej części kroku 0.3 aplikacji (AS:857)                                                      |
| 57  | Make                              | M       | Etap 1 przez automatyzację (webhook) | 2          | Pierwotne D2 przewiduje webhook dla Zapiera, Make i n8n (AS:28, AS:887). Toolbox natywnie w etapie 2                                                          |
| 58  | n8n                               | S       | Etap 1 przez automatyzację (webhook) | 2          | Jak Make. MCP instancji w etapie 2 (ALS:404–408)                                                                                                              |
| 59  | Webhooks                          | M       | Etap 1 natywnie                      | 1          | Daje trasę dla Make i n8n (ALS:410–414)                                                                                                                       |
| 60  | MCP                               | M       | Etap 2                               | 2          | Ryzyko wysokie, wymaga poprawki Q13 (ALS:27, ALS:416–420)                                                                                                     |
| 61  | P1 Dane wykrywania                | L       | Etap 1 natywnie                      | 1          | Rdzeń akcji (ALS:424–429)                                                                                                                                     |
| 62  | P2 Wykrywanie                     | L       | Etap 1 natywnie                      | 1          | Rdzeń akcji, z bramką jakości D7 (ALS:431–436)                                                                                                                |
| 63  | P3 Karty, zatwierdzanie, cofanie  | L       | Etap 1 natywnie                      | 1          | Rdzeń akcji (ALS:438–443)                                                                                                                                     |
| 64  | P4 Skrzynka i pigułka             | M       | Etap 1 natywnie                      | 1          | Pigułka jest w hero (EN:152). Wymaga wcześniejszej fazy 3 minimal-HUD (ALS:449)                                                                               |
| 65  | P5 Podsumowanie                   | S       | Etap 1 natywnie                      | 1          | ALS:451–455                                                                                                                                                   |
| 66  | P6 Mówcy po angielsku             | S       | Etap 1 natywnie                      | 1          | ALS:457–461                                                                                                                                                   |
| 67  | P7 Teksty prywatności w aplikacji | S       | Etap 1 natywnie                      | 1          | Po wydaniu akcji obecny tekst stanie się nieprawdziwy (ALS:467)                                                                                               |
| 68  | P9 Skrót dyktowania               | S       | Etap 1 natywnie                      | 1          | ALS:477–481                                                                                                                                                   |
| 69  | P10 Kontrola wydania              | S       | Etap 1 natywnie                      | 1          | ALS:483–487                                                                                                                                                   |

P8 nie jest jedną z 69 pozycji i nie jest liczony (ALS:471, ALS:608).

**Zmiany po odpowiedziach właściciela (2026-12-15, 2026-12-18), do pozycji w tabeli powyżej:**

- **12 llama.cpp:** strona mówi „48 GB”, nie „32 GB”, dopóki nie ma udanego testu na Macu z 32 GB (2026-12-18). Zdanie „Mac poniżej 32 GB nie dostaje akcji lokalnie” opisuje próg w kodzie (`LLMModelCatalog.swift`) i się nie zmienia; zmienia się to, co obiecuje strona.
- **16 Claude:** bez pytania do Anthropic. Trasa przez `claude` CLI użytkownika (jego własne konto) i trasa klucza API wychodzą razem; „czeka na odpowiedź Anthropic” nie obowiązuje (Q7).
- **30 Google Meet:** podpowiedź nagrywania (#264) wchodzi do etapu 1, nie do etapu 2 (Q8). Tekst na stronie nie musi być zawężony.
- **38 Jira:** tylko Jira Cloud. Data Center jest w etapie 2 (Q4).

**Liczba nazw na stronie w dniu startu (49):** 17 natywnie, w tym Google Meet jako przechwytywanie, 5 przez endpoint, 17 przez Zapier lub webhook, 10 z plakietką „W planach”. Te 10 to MLX, OpenCode, Mistral, xAI Grok, DeepSeek, Perplexity, Azure OpenAI, Things, Obsidian i MCP.

### A.3 Co naprawdę pokrywa endpoint, a co Zapier

**Endpoint zgodny z OpenAI** (ALS:208–212) to droga do modelu: tylko `https`, dokładnie wpisany host, bez przekierowań, klucz w Keychain, próbne wywołanie `/v1/models` (ALS:211). Zastępuje tylko rolę modelu, czyli pisanie notatek, szukanie dalszych kroków i porządkowanie dyktowania (ALS:110).

- **Naprawdę pokrywa** te nazwy, dla których ALS podaje adres zgodny z OpenAI: Gemini (ALS:157, [read]), Groq (ALS:181), OpenRouter (ALS:187), AWS Bedrock (ALS:205). Pokrywa też trasę klucza API OpenAI dla ChatGPT (ALS:145). F8 to „one OpenAI-style chat-completions client” (ALS:87). Serwery na tym Macu (Ollama, LM Studio, zewnętrzny serwer MLX) obsługuje zachowana ścieżka loopback (ALS:211, ALS:133). Ollama i LM Studio i tak budujemy natywnie w etapie 1.
- **Nie pokrywa żadnej integracji, automatyzacji ani przechwytywania rozmów.** Endpoint wysyła transkrypt do modelu, nie tworzy maili, wydarzeń ani ticketów. Kalendarze z OAuth (Gmail i Google Calendar przez PKCE, ALS:245 i ALS:251, Outlook przez Graph, ALS:257), EventKit (ALS:263, ALS:349) i przechwytywanie (ALS:216) są poza jego zasięgiem.
- **Nie pokrywa też tych modeli:** llama.cpp i MLX działają w procesie (ALS:114, ALS:133). Claude przez Claude Code (ALS:138), konto ChatGPT przez Codex CLI (ALS:145) i OpenCode (ALS:151) to trasy CLI. Logowania kontem Gemini nie wolno budować (ALS:158). Azure ma nagłówek `api-key` i nazwy wdrożeń (ALS:199). Perplexity wymaga wyłączenia wyszukiwania (ALS:194). DeepSeek wymaga wycinania rozumowania (ALS:176). Hosty Mistral i xAI są niesprawdzone (ALS:163, ALS:169). Serwery domowe bez TLS i zwykły `http` w sieci lokalnej są odrzucane (ALS:211–212).
- **Słabsze niż natywnie:** zamiast komunikatu o odbiorcy dla każdego dostawcy (F9, ALS:93) jest tylko komunikat z nazwą hosta (ALS:211). Jakość dla danego dostawcy jest zmierzona tylko wtedy, gdy F10 zrobi dla niego przebieg.

**Zapier** (ALS:392–396) ma dwa tryby. W trybie managed Lintel pokazuje karty dynamiczne z akcji, które użytkownik sam włączył w Zapierze (AS:860, `.userConfigured`). W trybie „suggestions” model proponuje akcję w aplikacji, którą użytkownik połączył w Zapierze (AS:337–347).

- **Pokrywa** aplikacje w chmurze, które użytkownik połączył w Zapierze. Tak oznaczam 15 nazw w chmurze z tabeli. Czy Zapier ma dla każdej z nich odpowiednią akcję, dokumenty nie mówią. Mają tylko liczbę 10 000+ aplikacji (SPEC:607).
- **Nie pokrywa celów lokalnych na Macu:** Apple Calendar, Apple Mail, Apple Reminders, Things i Obsidian działają przez EventKit, `mailto:`, URL scheme albo pliki (ALS:263, ALS:269, ALS:349, ALS:355, ALS:361). To mój wniosek z architektury: usługa w chmurze nie zapisze niczego do EventKit ani do sejfu Obsidiana na Macu. Zapier nie pokrywa też przechwytywania rozmów (ALS:216) ani roli modelu.
- **Słabsze niż natywnie:** nie ma natywnego układu karty, a schemat zależy od użytkownika (AS:376–379). Zapier może podmienić zablokowane pole i wybiera domyślne konto aplikacji, więc karta nie zawsze pokazuje to, co pójdzie (AS:379). Od 2027-01-05 każde wywołanie kosztuje użytkownika zadanie w Zapierze (ALS:396, AS:362). **W trybie suggestions** Lintel przed kliknięciem odczytuje z Zapiera listę połączonych aplikacji, bez treści spotkania (AS:342). Potem wysyła do Zapiera nazwę aplikacji i akcji, którą model wybrał na podstawie spotkania (AS:344). Te wywołania kosztują zadania nawet dla propozycji, których użytkownik nie otworzy (AS:362).
- ALS:390 („They do not cover any name in section 6”) opisywało zasadę z decyzji 6. Właśnie to zmienia decyzja z 2026-12-13.

**Webhooks** (ALS:410–414) wysyłają podpisany JSON z kartą, cytatem i mówcą, nigdy z transkryptem. Lintel nie widzi, co dzieje się dalej (ALS:414). To pierwotna trasa dla Make i n8n (AS:28, AS:887).

### A.4 Nakład na etap

| Etap                    |      S |      M |      L | Pozycje | Dni (min–max) | Środek |
| ----------------------- | -----: | -----: | -----: | ------: | ------------: | -----: |
| Etap 1 (start)          |     12 |     13 |     10 |      35 |       154–290 |    222 |
| Etap 2                  |     12 |     12 |      0 |      24 |        60–132 |     96 |
| Etap 3                  |      1 |      6 |      3 |      10 |         52–96 |     74 |
| Drop                    |      0 |      0 |      0 |       0 |             0 |      0 |
| **Razem (jak ALS:606)** | **25** | **31** | **13** |  **69** |   **266–518** |    392 |

- **Etap 1 według grup:** fundamenty bez F7 to 10 pozycji, 62–110 dni. Twierdzenia P1–P7, P9 i P10 to 9 pozycji, 36–68 dni. Nazwy z katalogu to 16 pozycji, 56–112 dni. Trasy „przez endpoint” i „przez Zapier” nie mają osobnego nakładu: zawierają się w pozycjach Endpoint, Zapier, Webhooks i F11.
- **Etap 2 według grup:** F7: 4–8 dni. Modele (ChatGPT, OpenCode, 8 dostawców z kluczem API): 16–40 dni. Google Meet: 4–8 dni. Outlook, Asana, Slack, Notion: 16–32 dni. ClickUp, Drive, Todoist, Things, Obsidian: 11–25 dni. Make, n8n, MCP: 9–19 dni.
- **Etap 3:** MLX, Perplexity, HubSpot, Salesforce, Trello, Monday, Discord, Teams chat, Pipedrive, GitHub.
- **Czas.** Etap 1 na jednym torze to 154–290 dni roboczych, czyli ok. 31–58 tygodni. Na czterech równych torach minimum z samej pojemności to ok. 39–73 dni, ale łańcuch zależności jest dłuższy (A.5), więc to on wyznacza czas: ok. 10–17 tygodni. Etap 2 na czterech torach to co najmniej ok. 15–33 dni. Etap 3 to ok. 13–24 dni. Do tego dochodzą terminy dostawców.
- **Oszczędność wobec planu „wszystko natywnie”:** na jednym torze 112–228 dni. Na czterech torach łańcuch jest ten sam (49–83 dni), a oszczędność to różnica pojemności: minimum 67–130 dni (ALS:611) zastępuje 49–83 dni łańcucha.

### A.5 Ścieżka krytyczna etapu 1

**Łańcuch:** F2 (9–15) → F3 (4–8) → F5 (9–15) → F6 (9–15) → Zapier (9–15) → F11 (9–15) = **49–83 dni robocze** (ALS:612). F4 biegnie obok F3. F6 zależy też od P2 i P3, ale łańcuch P1 → P3 (18–30 dni) jest krótszy niż F2 → F3 → F5 (22–38 dni). Tor modeli F1 → F8 → F9 → endpoint (21–39 dni) i tor Gmail/Jira (po F3, F4 i P3, ok. 22–45 dni) mieszczą się w tym łańcuchu.

**Warunki zewnętrzne etapu 1, w kolejności, w jakiej mogą wstrzymać pracę:**

| Warunek                                                                                                              | Dla                    | Czas                                                             | Kiedy najpóźniej                                                                                                                                  | Bez niego                                                                                                                 |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Właścicielska część kroku 0.3 aplikacji: prawdziwy `tools/list` na kontach testowych Zapiera i Make (AS:805, AS:776) | Zapier                 | Nieznany, zależy od właściciela                                  | Przed startem budowy Zapiera (AS:857), czyli po F6, ok. 31–53 dnia                                                                                | Blokuje start (ALS:523). Każdy dzień opóźnienia przedłuża ścieżkę o dzień                                                 |
| Web 0.2b `/client-metadata.json` na żywo i adresy przekierowań od aplikacji (ALS:69, BL:704)                         | F5                     | Jeden PR strony (PR-06)                                          | Przed wydaniem aplikacji z F5                                                                                                                     | F5 nie ma dokumentu klienta                                                                                               |
| Weryfikacja Google dla zakresu wrażliwego (ALS:515, ALS:621)                                                         | Gmail, Google Calendar | Ok. 4 tygodnie z jednym ponownym zgłoszeniem (to szacunek z ALS) | Start po nagraniu działającego Gmaila (ok. 22–38 dnia) i gdy strona główna i strona prywatności działają i są prawdziwe (ALS:532, BL:600, BL:702) | Ekran ostrzeżenia i limit 100 użytkowników na zawsze. **Plan awaryjny: plakietka „Przez Zapier”, bez wstrzymania startu** |
| Pisemna odpowiedź Anthropic w sprawie `claude -p` (ALS:140, ALS:524)                                                 | Claude                 | Brak opublikowanego terminu                                      | Przed startem                                                                                                                                     | Wydanie tylko z kluczem API (ta sama pozycja) i zmiana tekstu „Through your own Claude account”                           |
| Bramka jakości D7 dla akcji (P2, AS:816)                                                                             | Rdzeń akcji            | Liczba iteracji nieznana                                         | Przed włączeniem akcji                                                                                                                            | Nie ma startu bez akcji (ADR10:17)                                                                                        |
| Faza 3 minimal-HUD z pigułką (ALS:449)                                                                               | P4                     | Poza ALS                                                         | Przed P4                                                                                                                                          | Hero pokazuje pigułkę, której nie ma                                                                                      |
| Apple: tylko notaryzacja (ALS:525)                                                                                   | EventKit               | Brak                                                             | Brak                                                                                                                                              | Brak                                                                                                                      |

**Poza ścieżką etapu 1:** weryfikacja wydawcy w Microsofcie (Outlook w etapie 2, Teams chat w etapie 3; czas nieznany, może wymagać zarejestrowanej firmy, ALS:529), listing Slacka (ok. 12 tygodni, jeśli wymagany, ALS:618, w etapie 2), recenzja Salesforce (4–5 tygodni, ok. 11 z poprawką, tylko przy listingu, ALS:619, w etapie 3), listing HubSpot (tylko dla OAuth, ALS:620) i odpowiedź OpenAI w sprawie Codex CLI (ALS:524, w etapie 2).

## B. Statusy na stronie

Przy starcie etapami zdanie „wszystkie nazwy są dostępne” przestaje być prawdą. Dziś są dodatkowo dwie przeszkody dla każdej plakietki typu „W planach”. Claim `planned` wolno pokazać tylko w FAQ i w sekcji prywatności (`AGENTS.md:17`). Przeniesienie takiego claimu do zwykłej sekcji przed wydaniem to zmiana łamiąca w BC §5 (`BACKWARD_COMPATIBILITY.md:32`).

### B.1 Warianty

**B1. Plakietka trasy przy każdej nazwie (rekomendacja)**

- Pięć wariantów jednego komponentu: **Natywnie**, **Przez Zapier**, **Przez webhook** (Make, n8n), **Przez endpoint**, **W planach**. Po polsku: „Natywnie”, „Przez Zapier”, „Przez webhook”, „Przez endpoint”, „W planach”. Bez dat, bo „Next release” byłoby obietnicą terminu, którego nikt nie ustalił.
- Dane: każdy wpis w `content/catalog.ts` dostaje pola `route` (`native` | `zapier` | `webhook` | `endpoint` | `coming`) i `stage`.
  - Nazwa natywna ma własny claim `shipped-at-launch`, który blokuje start, dopóki nie stanie się `shipped`.
  - Nazwa „przez trasę” ma claim pochodny. Jest `shipped`, gdy claim trasy (`actions-connector-zapier`, `actions-connector-webhook` albo `writer-endpoint`) jest `shipped` **i** istnieje źródłowy fakt z datą `measuredOn`. Dla Zapiera to strona aplikacji w katalogu Zapiera, dla endpointu strona dostawcy o zgodności z OpenAI. To ten sam model co dzisiejsze fakty platform (SPEC:607).
  - Nazwa późniejsza dostaje nowy status `coming`. Wolno go renderować tylko z plakietką „W planach”. Nie trafia do JSON-LD ani do `llms.txt` i nie blokuje `SITE_LIVE`.
- Bramka 0.8 blokuje start, jeśli: natywna nazwa etapu 1 nie jest `shipped`, claim trasy nie jest `shipped`, nazwie „przez trasę” brakuje faktu albo claim `coming` renderuje się bez plakietki. Zasada, że daty nie zatrzymują wdrożenia (R8), zostaje.
- Zalety: każda nazwa jest opisana uczciwie. Pasuje do pierwotnej prośby właściciela o „honest Available/Coming badges” (G2, `docs/redesign/handoff-memory/web-redesign-decisions.md:26`). Kłóci się z późniejszym „no "Coming" badges” z tego samego dnia (`:27`), które traktuję jako część zastąpionej decyzji (patrz pytanie 2). Wszystkie nazwy zostają na stronie, zgodnie z obowiązującą decyzją. Zmiana trasy jednej nazwy to zmiana jednego pola, na przykład Gmail przechodzi na „Przez Zapier”, jeśli Google nie zdąży.
- Wady: więcej znaczników niż w v7, gdzie „Available” jest raz na grupę (EN:337, `docs/redesign/prototypes/v7/src/catalog.mjs:79`). Wymaga zmiany BC §5 i zgody właściciela na odstępstwo od v7.

**B2. Grupy według trasy, jedna plakietka na grupę**

- Modele i integracje są przegrupowane na: „Działa teraz”, „Przez Zapier / webhook”, „Przez Twój endpoint” i „W planach”. Każda grupa ma jedną plakietkę, jak w v7.
- Zalety: mniej szumu, zachowany wzorzec v7 „raz na grupę”, ten sam status `coming`.
- Wady: znika podział według znaczenia dla prywatności („Na tym Macu” / „Twoje konto” / „Endpoint”, `models.where.*`, EN:377–379). Nazwy przechodzą między grupami przy każdym wydaniu, więc układ ciągle się zmienia. Odstępstwo od v7 jest większe niż w B1.

**B3. Tylko to, co działa, plus „i więcej przez Zapier”**

- Strona pokazuje tylko nazwy z etapu 1: natywne i te przez trasy, z oznaczeniem trasy. Nazwy z etapów 2 i 3 znikają do czasu ich wydania.
- Zalety: nie trzeba nowego statusu ani zmiany BC §5, a bramka jest najprostsza.
- Wady: **narusza obowiązujące decyzje.** Strona ma pokazywać OpenCode wśród modeli, a kartę automatyzacji z MCP. Obie nazwy są w etapie 2. B3 wymagałoby przeniesienia OpenCode i MCP do etapu 1 natywnie (+2 × M = 8–16 dni) albo nowej decyzji.

### B.2 Rekomendacja

**B1.** Pozwala uczciwie pokazać wszystkie 49 nazw bez łamania obowiązujących decyzji. Plan awaryjny dla Gmaila i Google Calendar to zmiana jednego pola. Nowe reguły (`route`, `stage`, `coming`) pasują do kroku 0.7, który i tak definiuje statusy. Dwa warunki:

1. Właściciel zgadza się na zmianę BC §5 i na odstępstwo od v7 (plakietka przy nazwie zamiast „Available” raz na grupę).
2. Teksty, które obiecują więcej, niż daje Zapier, zostają osłabione: `int.lead` „Each card shows exactly what will be sent, and nothing goes out until you click” (EN:387) wobec AS:344, AS:362 i AS:379. Rekomenduję w etapie 1 tylko tryb managed Zapiera (patrz pytania).

### B.3 Miejsca do zmiany

**ADR10** (`docs/decisions/0010-shown-as-available-and-launch-gate.md`). Rekomenduję nowy ADR, który częściowo zastępuje 0010, albo poprawkę w 0010:

| Linia    | Co się zmienia                                                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| :1       | Tytuł „Names are shown as available” zmienia się na „każda nazwa pokazuje swoją trasę; bramka trzyma `SITE_LIVE`”                                    |
| :3       | Status „accepted (2026-12-12)” dostaje dopisek „częściowo zastąpiony 2026-12-13”                                                                     |
| :11      | Zamiast „all shown as available… natively… Zapier, webhook or endpoint does not count”: Zapier, webhook i endpoint to trasy, każda opisana plakietką |
| :12      | `shipped-at-launch` dotyczy tylko natywnych nazw etapu 1. Dochodzi status `coming` i claimy pochodne od tras                                         |
| :15      | „A name that has not shipped holds the launch” dotyczy tylko nazw etapu 1. Przeniesienie nazwy między etapami to decyzja właściciela                 |
| :21      | Liczba „266 to 518 engineer-days” zmienia się na etap 1: 154–290                                                                                     |
| :14, :17 | Bez zmian: `noindex` do oficjalnego wydania z akcjami i brak startu bez akcji (decyzje w mocy)                                                       |

**SPEC** (`docs/specs/2026-12-12-site-redesign.md`):

| Linia              | Co się zmienia                                                                                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| :15                | TLDR: `SITE_LIVE` blokuje się tylko na natywnych nazwach etapu 1 i na trasach                                                                                                                      |
| :18, :26           | „266 to 518” zmienia się na etap 1: 154–290. „must not be able to launch with them” dotyczy nazw etapu 1                                                                                           |
| :99                | Wiersz „Keeping unshipped names off the previews / decision 6” odsyła do decyzji z 2026-12-13 i modelu B1                                                                                          |
| :162–166           | R7 zostaje, dochodzi nowe wymaganie (np. R26): jedna plakietka trasy na nazwę; `coming` nie blokuje i nie trafia do JSON-LD ani `llms.txt`                                                         |
| :489               | `### Claims`: `ClaimStatus` dostaje `coming`, a typ `Claim` (:491–497) pole `route`                                                                                                                |
| :500–506           | Tabela statusów dostaje wiersz `coming`: wszędzie z plakietką; nie w JSON-LD; nie blokuje                                                                                                          |
| :508               | Zasada „anything not `shipped` blocks” dostaje wyjątek dla `coming`                                                                                                                                |
| :528–530           | `### Product claims`: `actions-*` i `writer-choice` bez zmian (etap 1). `suggest-recording` przechodzi na `shipped` po zawężeniu tekstu o Meet albo zostaje do etapu 2                             |
| :538, :540         | `### Catalog: 49 names, 49 claims`: statusy według tabeli A zamiast „follow the app scope”. Tabela dostaje kolumny „Etap” i „Trasa”                                                                |
| :542–590           | Każdy wiersz katalogu: natywne z etapu 1 `shipped-at-launch`, nazwy przez trasę pochodne od claimu trasy i faktu, etapy 2 i 3 `coming`. `capture-google-meet` (:560) `shipped` dla przechwytywania |
| :596–597           | Gemini: „With your own Gemini API key, through your endpoint”. Grupa „Your account or API key” zostaje                                                                                             |
| :601               | „Notion and n8n both now need a native connector” zmienia się na: Notion przez Zapier, n8n przez webhook w etapie 1, natywnie w etapie 2                                                           |
| :607               | Dochodzą fakty dla każdej nazwy „przez Zapier” i „przez endpoint” (źródło, `measuredOn`)                                                                                                           |
| :796–804, :806–817 | UI modeli i integracji: plakietka przy każdej nazwie. W automatyzacjach Make i n8n „przez webhook”, MCP „W planach”                                                                                |
| :825–834           | Tabela „what can leave” dostaje wiersz Zapiera (pola karty; w trybie suggestions także nazwa aplikacji i akcji przed kliknięciem) i wiersz endpointu (transkrypt na podany adres)                  |
| :1063, :1066       | Krok 0.7: statusy według A. „47 unshipped names” zmienia się na 14 natywnych nazw etapu 1 plus nazwy zależne od trzech claimów tras                                                                |
| :1071              | Krok 0.8: reguła blokady według B1                                                                                                                                                                 |
| :1193              | Krok 2.5: 17 nazw, każda z plakietką                                                                                                                                                               |
| :1199              | Krok 2.6: 32 nazwy, każda z plakietką                                                                                                                                                              |
| :1204              | Krok 2.7: hero tylko z nazwami natywnymi z etapu 1                                                                                                                                                 |
| :1313              | Krok 5.4: audyt wobec zestawu etapu 1                                                                                                                                                              |
| :1318              | Krok 5.5: zamiast „Every catalog name must have shipped (decision 6)”: każda natywna nazwa etapu 1 i każda trasa                                                                                   |
| :1338              | BC §5 „The launch rule is not weaker” przestaje być prawdą dla `coming`; potrzebna decyzja                                                                                                         |
| :1347              | Ryzyko „The gate stays closed until every name ships” dotyczy etapu 1                                                                                                                              |
| :1396              | Lista kontrolna: nazwy etapu 1 `shipped`, trasy `shipped` i fakty sprawdzone, pozostałe nazwy z plakietką „W planach”                                                                              |
| :1430              | Decyzja 6 zastąpiona decyzją z 2026-12-13                                                                                                                                                          |
| :1445              | „Notion through Zapier, n8n through a webhook / Decision 6” wraca jako trasa etapu 1                                                                                                               |
| :1464              | Q3 („closed by decision 6”) otwiera się ponownie i dotyczy tylko nazw etapu 1                                                                                                                      |

**BL** (`docs/redesign/BACKLOG.md`):

| Linia                    | Co się zmienia                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| :8                       | „The stage grouping is not decided yet” zastępuje odesłanie do tabeli C (to samo w SPEC:16 i SPEC:995)                    |
| :12                      | Risk-high: własny PR etapowy albo osobny przegląd w PR etapowym                                                           |
| :21–22                   | Decyzja wiążąca „Every name ships natively” zmienia się na start etapami i model B1                                       |
| :41–90, :92              | Tabela kolejności dostaje kolumnę „PR etapowy”; notka z :92 o przeliczeniu fal i ścieżki krytycznej znika po przeliczeniu |
| :89, :484–485            | Krok 5.5 oznacza jako `shipped` tylko claimy etapu 1                                                                      |
| :161–163                 | Krok 0.7: zamiast „47 unshipped names” nowa liczba; statusy według A; w plikach dochodzą poprawki dokumentów z B          |
| :170–171                 | Krok 0.8: reguła blokady według B1                                                                                        |
| :286                     | Krok 2.3: hero z nazwami natywnymi etapu 1                                                                                |
| :303                     | Krok 2.5: „exactly the 17 catalog names” plus plakietki                                                                   |
| :311                     | Krok 2.6: „all 32 names” plus plakietki                                                                                   |
| :498–575                 | Tory zastępuje tabela PR-ów etapowych                                                                                     |
| :581, :584               | „5.5 its release” to wydanie etapu 1                                                                                      |
| :614, :639               | Q3 otwarte ponownie. App Q7 (Slack i Salesforce) nie dotyczy etapu 1                                                      |
| :660–671, :687–696, :709 | Fale aplikacji i sumy według etapów A. „49 of 49 ticked” zmienia się na wyjście etapu 1                                   |

**Teksty strony** (`docs/redesign/copy/home.en.md` / `home.pl.md`):

| EN / PL                             | Co się zmienia                                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| :14 / :12                           | Znacznik GATE („stay shown as available, decision 6”) obejmuje natywne nazwy etapu 1. Dochodzą znaczniki ROUTE i COMING |
| :15 / :13                           | `actions-…` jako `shipped-at-launch` dotyczy tylko rdzenia akcji i natywnych konektorów etapu 1                         |
| :337 / :335                         | `common.available` („once per group”) zastępuje pięć kluczy plakietek przy nazwach, EN i PL                             |
| :348 / :346                         | `models.account.title`: „Your account or API key” / „Twoje konto lub klucz API”                                         |
| :351 / :349                         | Opis Claude zależy od odpowiedzi Anthropic (Claude Code albo klucz API)                                                 |
| :353 / :351                         | ChatGPT w etapie 1: „With your OpenAI API key, through your endpoint.”                                                  |
| :355 / :353                         | OpenCode dostaje plakietkę „W planach”                                                                                  |
| :357 / :355                         | Gemini: klucz API, przez endpoint                                                                                       |
| :378 / :376                         | `models.where.cloud`: „through your own account or key”                                                                 |
| :181, :185, :192 / :179, :183, :190 | Hero: Google Calendar i Jira zostają, jeśli są natywne w etapie 1. W przeciwnym razie Apple Calendar i Linear           |
| :232–234 / :230–232                 | GATE w `how.step3.chip.*` obejmuje tylko natywne nazwy etapu 1                                                          |
| :387 / :385                         | `int.lead`: osłabić „exactly what will be sent” i „nothing goes out until you click” dla kart Zapiera                   |
| :420 / :418                         | Notatka przy Notion (G2): przez Zapier w etapie 1                                                                       |
| :429–431 / :427–429                 | Make i n8n w etapie 1: „through a webhook”                                                                              |
| :435 / :433                         | MCP: „W planach”                                                                                                        |
| :460 / :458                         | `privacy.item.writer`: ChatGPT przez klucz API, nie „through your own account”                                          |
| :536 / :534                         | `faq.models.a`: rozdzielić „dziś” i „w planach”                                                                         |
| :538 / :536                         | `faq.apps.a`: rozdzielić natywne, przez Zapier i w planach (MCP)                                                        |
| :629, :632, :636 / :641, :644, :648 | Sekcja „Shown as available…” (decyzja 6, G2, G6) przepisana na etapy                                                    |
| :638–688 / :650–700                 | Tabela nazw dostaje kolumnę „Etap / trasa”                                                                              |

**Inne:**

| Miejsce                                                                  | Co się zmienia                                                                                                                                        |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md:17`                                                           | Wiersz o `shipped-at-launch` dostaje `coming` i trasy                                                                                                 |
| `BACKWARD_COMPATIBILITY.md:32`                                           | „Promoting a `planned` claim to a normal section” dostaje wyjątek dla `coming` z plakietką (zmiana powierzchni §5)                                    |
| `BACKWARD_COMPATIBILITY.md:52`                                           | Wiersz §7 dla §5: dopisać `coming` i trasy                                                                                                            |
| `docs/redesign/APP-LAUNCH-SCOPE.md:5`, `:13`, `:390`, `:575`, `:599–625` | Reguła „every name ships natively”, definicja „native”, „automations do not cover”, wyjście fali 5 i sumy dostają notkę o zastąpieniu i tabelę etapów |
| `docs/redesign/prototypes/v7/src/catalog.mjs:4–5`, `:79`                 | „status is never printed… everything is shown as available” i znacznik `avail` zmieniają się na plakietki (odstępstwo od zaakceptowanego v7)          |

## C. PR-y etapowe strony

### C.1 Zasady

- 46 kroków w PR-ach etapowych. Kroki 0.2 i 0.3 są poza grupowaniem: 0.3 zmergowano jako PR #9 2026-12-13 (BL:8, SPEC:1032), a 0.2 to otwarty PR #8, który idzie następny (BL:9).
- Każdy etap to jedna gałąź i jeden PR. Każdy krok to osobny commit z numerem kroku. Numery kroków się nie zmieniają.
- Zależność między etapami oznacza, że etap zależny startuje po mergu etapu, od którego zależy. Kroki zależne od siebie w obrębie jednego etapu idą kolejnymi commitami.
- Wszystkie krawędzie „Depends on” z BL:41–90 są zachowane.
- **Risk-high** (BL:12: opus, niezależny przegląd innej osoby, bez self-QA). W wariancie rekomendowanym każdy z kroków 0.2b, 0.5, 0.6, 0.8, 2.7b i 5.5 to osobny PR.
- **Rozmiar:** liczba plików policzona ze szkiców PR (BL:94–496), w przybliżeniu. Katalog liczę jako „≥ 1”. Liczby linii są tylko dla 0.1, zmierzone `git diff --shortstat origin/main...HEAD`. Szkice nie podają linii.
- **Poprawki dokumentów z części B** wchodzą do PR-07 (krok 0.7), bo to on wdraża statusy. PR-01 (0.1) wprowadza dokumenty bez zmian i nie czeka na A/B. Rekomenduję tylko dopisać do ADR 0010 jednolinijkową notkę „częściowo zastąpiony 2026-12-13”, z odesłaniem do PR-07.

### C.2 Wariant rekomendowany: 24 PR-y

> **Zmiana (2026-12-15):** właściciel wybrał wariant alternatywny z C.4 (13 PR-ów, ALT-01…ALT-13). Ta lista zostaje jako opis kroków. Strona prywatności (krok 3.1) wychodzi zaraz po ALT-03 (2026-12-18).

| PR    | Nazwa                                     | Kroki                   | Zależy od                                       | Ryzyko                                                          | Rozmiar (pliki)                                             | Blokada A/B                                          | Równolegle z                                                                   |
| ----- | ----------------------------------------- | ----------------------- | ----------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| PR-01 | Dokumenty v7                              | 0.1                     | #8 (0.2)                                        | Niskie, ale ogromny diff (przegląd po katalogach, BL:653)       | 1730 plików, +104 082 / −19 linii (`origin/main...667ffc9`) | Nie                                                  | Brak                                                                           |
| PR-02 | Podglądy i tokeny                         | 0.4, 0.9                | PR-01, #8                                       | Średnie (nowy workflow z sekretami)                             | ~9                                                          | Nie                                                  | PR-06, PR-07                                                                   |
| PR-03 | CSP na stronę (RH)                        | 0.5                     | PR-02                                           | Wysokie: test na wdrożonym podglądzie                           | ~8                                                          | Nie                                                  | PR-06, PR-07                                                                   |
| PR-04 | Rejestr stron i polskie slugi (RH)        | 0.6                     | PR-03                                           | Wysokie: publiczne adresy; bardzo duży (BL:652)                 | ≥ 25 plus `app/**`                                          | Nie                                                  | PR-06, PR-07 (wspólne `lib/jsonld.ts`: rebase)                                 |
| PR-05 | Dane wydań i bramki jakości               | 0.10, 0.11              | PR-02, PR-04                                    | Średnie (0.10 parsuje obcy tekst)                               | ~20                                                         | Nie (Q2 ma wartość domyślną „Beta”)                  | PR-06–PR-10 (z PR-09 wspólne `AGENTS.md` i `CODE_REVIEW.md`, z PR-08 `ci.yml`) |
| PR-06 | Dokument OAuth aplikacji (RH)             | 0.2b                    | PR-01, #8, adresy przekierowań od aplikacji     | Wysokie: adres, którego nie można zmienić                       | ~6                                                          | Nie (czeka na dane z aplikacji)                      | PR-02–PR-21 (wspólne skrypty nagłówków: rebase po PR-04)                       |
| PR-07 | Katalog, claimy i statusy etapów          | 0.7 i poprawki z B      | PR-01                                           | Średnio-wysokie (BC §5, steruje bramką, BL:162)                 | ~20                                                         | **Tak**                                              | PR-02–PR-06, PR-09, PR-10 (wspólne `app/globals.css`, `lib/jsonld.ts`)         |
| PR-08 | Bramka startu (RH)                        | 0.8                     | PR-04, PR-07, #8                                | Wysokie: może zatrzymać każde wdrożenie                         | ~8                                                          | **Tak (B)**                                          | PR-09–PR-21 (z PR-05 wspólne `ci.yml`)                                         |
| PR-09 | Motyw i bloki UI                          | 1.1, 1.2                | PR-04, PR-02                                    | Średnie (skrypt w `head`)                                       | ≥ 27                                                        | Nie                                                  | PR-05–PR-08                                                                    |
| PR-10 | Nagłówek, stopka, Hum i pasmo             | 1.3, 1.4, 1.6, 1.7, 1.8 | PR-09                                           | Średnie (fokus, CSP i ADR 0008, koszt wątku głównego)           | ≥ 14                                                        | Nie                                                  | PR-05–PR-08                                                                    |
| PR-11 | Szablon funkcji i Dyktowanie              | 2.1                     | PR-05, PR-07, PR-10                             | Średnio-wysokie (wzorzec dla kolejnych stron)                   | ~14                                                         | Pośrednio, przez 0.7                                 | PR-06, PR-08                                                                   |
| PR-12 | Notatki, akcje, launcher                  | 2.2, 2.3, 2.4           | PR-11                                           | Średnie                                                         | ~20                                                         | Częściowo (2.3: nazwy w hero)                        | PR-13, PR-16, PR-18 (`content/pages.ts`: rebase)                               |
| PR-13 | Logotypy, modele, integracje              | 1.5, 2.5, 2.6           | PR-07, PR-09, PR-11                             | Średnie                                                         | ~19 plus pliki logotypów                                    | **Tak (plakietki)**                                  | PR-12, PR-16, PR-18                                                            |
| PR-14 | Strona główna v7                          | 2.7                     | PR-12, PR-13                                    | Średnio-wysokie (największa strona, QA właściciela)             | ~12                                                         | **Tak (sekcje 6, 7, hero)**                          | PR-16, PR-18–PR-20                                                             |
| PR-15 | Usunięcie kodu starej strony głównej (RH) | 2.7b                    | PR-14                                           | Wysokie: BC §3 i `deploy.yml`                                   | Usunięcia (~12 ścieżek) i ~10 edycji                        | Nie                                                  | PR-16, PR-18–PR-20                                                             |
| PR-16 | Prywatność, pobieranie, changelog, 404    | 3.1, 3.2, 3.3, 3.4      | PR-11, PR-05                                    | Średnie (wiążące teksty prywatności)                            | ~21                                                         | Częściowo (3.1: wiersze Zapiera i endpointu)         | PR-12–PR-15, PR-18–PR-20                                                       |
| PR-17 | O nas, dokumentacja, FAQ, strona prawna   | 3.5, 3.6, 3.7, 3.8      | PR-11, PR-15, PR-16                             | Średnie (3.8 usuwa stare style)                                 | ~32                                                         | Częściowo (3.6, 3.7: treść o modelach i aplikacjach) | PR-18–PR-20                                                                    |
| PR-18 | Porównania: hub i Granola                 | 4.1                     | PR-11                                           | Średnie (ryzyko prawne, wzorzec, ton czyta właściciel)          | ~12                                                         | Nie                                                  | PR-12–PR-17                                                                    |
| PR-19 | Porównania 1:1                            | 4.2, 4.3, 4.4           | PR-18                                           | Średnie (9 stron, ton czyta właściciel)                         | ~20                                                         | Nie                                                  | PR-12–PR-17 (z PR-20 wspólne `content/competitors.ts`: po kolei)               |
| PR-20 | Alternatywy i rankingi                    | 4.5, 4.6                | PR-18                                           | Średnie (8 stron)                                               | ~24                                                         | Nie                                                  | Jak PR-19                                                                      |
| PR-21 | Dane strukturalne, obrazy, przegląd       | 5.1, 5.2, 5.3           | PR-11–PR-20                                     | Średnie (5.3 bez z góry ustalonego zakresu; potrzebny człowiek) | ~10 plus obrazy OG i poprawki                               | Nie                                                  | PR-06, PR-08, jeśli otwarte                                                    |
| PR-22 | Audyt startowy                            | 5.4                     | PR-06, PR-08, PR-21, kandydat wydania aplikacji | Średnie                                                         | ~5–10                                                       | **Tak (A: zestaw etapu 1)**                          | Brak                                                                           |
| PR-23 | Start (RH)                                | 5.5                     | PR-22, wydanie etapu 1 aplikacji                | Wysokie: otwiera indeksowanie                                   | ~1–3                                                        | **Tak**                                              | Brak                                                                           |
| PR-24 | Archiwum delty                            | 5.6                     | PR-23                                           | Niskie (same dokumenty)                                         | ~9                                                          | Nie                                                  | Brak                                                                           |

**Kroki risk-high:** 0.2b (PR-06), 0.5 (PR-03), 0.6 (PR-04), 0.8 (PR-08), 2.7b (PR-15) i 5.5 (PR-23) są w osobnych PR-ach. Każdy dostaje niezależny przegląd i tabelę dowodów, bez self-QA. Trzy PR-y spoza tej listy dostają zalecany niezależny przegląd z BL:651: PR-02 (0.4), PR-05 (0.10) i PR-07 (0.7).

### C.3 Co może ruszyć teraz, co czeka na A/B, co idzie równolegle

- **Nie czekają na A/B** (idą w kolejności zależności od mergu #8): PR-01, PR-02, PR-03, PR-04, PR-05, PR-09, PR-10. PR-06 czeka tylko na adresy przekierowań od aplikacji. To cała faza 0 bez 0.7 i 0.8 oraz powłoka bez 1.5.
- **Czekają na A/B wprost:** PR-07 (statusy, trasy, poprawki dokumentów), PR-08 (reguła blokady), PR-13 (plakietki), PR-14 (sekcje modeli i integracji, hero), PR-22 (zestaw etapu 1) i PR-23. **Częściowo** (tylko treść): PR-12 (hero w 2.3), PR-16 (tabela prywatności) i PR-17 (dokumentacja, FAQ).
- **Pośrednio czekają** PR-11–PR-21, bo 2.1 zależy od 0.7. Decyzja A/B ma jednak zapas. Musi zapaść przed startem PR-07, a PR-07 musi się zmergować przed PR-11. Ten zapas to łańcuch PR-02 → PR-03 → PR-04 → PR-09 → PR-10.
- **Ścieżka krytyczna strony w PR-ach:** #8 → PR-01 → PR-02 → PR-03 → PR-04 → PR-09 → PR-10 → PR-11 → PR-12 (lub PR-13) → PR-14 → PR-15 → PR-17 → PR-21 → PR-22 → PR-23 → PR-24, czyli 15 PR-ów etapowych po #8. Spec nie podaje czasu trwania kroków strony (BL:579). BL:92 zapowiada przeliczenie fal i ścieżki krytycznej po wybraniu podziału na etapy; ta tabela jest tą propozycją.
- **Równoległość:** po PR-04 równolegle mogą iść PR-05, PR-07, PR-08 (gdy PR-07 gotowy) i PR-09–PR-10. Po PR-11 równolegle idą PR-12, PR-13, PR-16 i PR-18, a po PR-18 kolejno PR-19 i PR-20. PR-06 może iść równolegle z prawie wszystkim. Konflikty w małych wspólnych plikach (`content/pages.ts`, `claims.ts`, `answers.ts`) rozwiązuje rebase przy mergowaniu po kolei (BL:548).
- **Zależności z aplikacją:** PR-14 (2.7) i PR-16 (3.1) muszą być wdrożone przed zgłoszeniem do Google (ALS:532, BL:702). Wystarczy wersja `noindex`. Weryfikacja Google jest na torze Gmaila w etapie 1, więc te dwa PR-y warto dać wcześnie, gdy tylko PR-11 jest gotowy. PR-06 musi być wdrożony przed wydaniem aplikacji z F5 (ALS:69).

### C.4 Wariant alternatywny: 13 większych PR-ów

> **Wybrany przez właściciela (2026-12-15, Q10).** Zmiana z 2026-12-18: strona prywatności (krok 3.1, w tabeli w ALT-09) wychodzi wcześniej, zaraz po ALT-03, jako osobny PR, bo weryfikacja Google potrzebuje jej adresu.

Tu kroki risk-high są w środku większych PR-ów, każdy jako osobny commit z osobnym niezależnym przeglądem. Wyjątek to 0.2b, które zostaje osobno ze względu na czas zależny od aplikacji.

| PR     | Nazwa                                     | Kroki                             | Zależy od                                | Ryzyko                                                                                                 | Rozmiar (pliki)             | Blokada A/B | Równolegle z   |
| ------ | ----------------------------------------- | --------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------- | ----------- | -------------- |
| ALT-01 | Dokumenty v7                              | 0.1                               | #8                                       | Niskie, ogromny diff                                                                                   | 1730 plików, +104 082 linii | Nie         | Brak           |
| ALT-02 | Podglądy, tokeny, CSP                     | 0.4, 0.9, 0.5 (RH)                | ALT-01, #8                               | Wysokie (osobny przegląd 0.5)                                                                          | ~25                         | Nie         | ALT-04, ALT-05 |
| ALT-03 | Rejestr, slugi, bramki jakości, wydania   | 0.6 (RH), 0.11, 0.10              | ALT-02                                   | Wysokie. 0.6 i 0.11 dzielą `lighthouserc.mobile.cjs` i `scripts/size.mjs`, więc razem nie ma konfliktu | ≥ 45 plus `app/**`          | Nie         | ALT-04, ALT-05 |
| ALT-04 | Dokument OAuth (RH)                       | 0.2b                              | ALT-01, adresy od aplikacji              | Wysokie                                                                                                | ~6                          | Nie         | ALT-02–ALT-10  |
| ALT-05 | Katalog, claimy, bramka startu            | 0.7, 0.8 (RH)                     | ALT-01, ALT-03                           | Wysokie (osobny przegląd 0.8; wspólny `claims-audit.md`)                                               | ~28                         | **Tak**     | ALT-03, ALT-06 |
| ALT-06 | Powłoka v7                                | 1.1, 1.2, 1.3, 1.4, 1.6, 1.7, 1.8 | ALT-03                                   | Średnie                                                                                                | ≥ 40                        | Nie         | ALT-04, ALT-05 |
| ALT-07 | Strony produktowe i katalog               | 2.1, 2.2, 2.3, 2.4, 1.5, 2.5, 2.6 | ALT-05, ALT-06                           | Średnio-wysokie                                                                                        | ~55 plus logotypy           | **Tak**     | ALT-04         |
| ALT-08 | Strona główna i usunięcie starego designu | 2.7, 2.7b (RH), 3.4, 3.8          | ALT-07                                   | Wysokie (osobny przegląd 2.7b)                                                                         | ~45 plus usunięcia          | **Tak**     | ALT-09, ALT-10 |
| ALT-09 | Zaufanie i pomoc                          | 3.1, 3.2, 3.3, 3.5, 3.6, 3.7      | ALT-07                                   | Średnie                                                                                                | ~38                         | Częściowo   | ALT-08, ALT-10 |
| ALT-10 | Porównania                                | 4.1–4.6                           | ALT-07                                   | Średnie (19 stron, ton czyta właściciel)                                                               | ~56                         | Nie         | ALT-08, ALT-09 |
| ALT-11 | Przed startem                             | 5.1, 5.2, 5.3                     | ALT-07–ALT-10                            | Średnie                                                                                                | ~10 plus obrazy i poprawki  | Nie         | ALT-04         |
| ALT-12 | Audyt startowy                            | 5.4                               | ALT-04, ALT-05, ALT-11, kandydat wydania | Średnie                                                                                                | ~5–10                       | **Tak (A)** | Brak           |
| ALT-13 | Start i archiwum                          | 5.5 (RH), 5.6                     | ALT-12, wydanie etapu 1                  | Wysokie (osobny przegląd 5.5)                                                                          | ~10                         | **Tak**     | Brak           |

- **Ścieżka:** #8 → ALT-01 → ALT-02 → ALT-03 → ALT-06 → ALT-07 → ALT-08 → ALT-11 → ALT-12 → ALT-13, czyli 9 PR-ów po #8.
- **Zalety:** mniej przeglądów, mniej przebiegów CI i brak konfliktów we wspólnych plikach w obrębie PR-a.
- **Wady:** jeden kłopotliwy krok wstrzymuje cały PR. Kroki risk-high dzielą PR z innymi. ALT-07 czeka na A/B w całości, łącznie z 2.1–2.4 (to samo jest w wariancie rekomendowanym, przez 0.7). Właściciel czyta ton 19 stron porównań w jednym PR.

## Pytania do właściciela

1. **Czy przyjmujesz podział A?** Etap 1 to 35 pozycji natywnie, 22 nazwy przez trasy (Make i n8n przez webhook) i 10 z plakietką „W planach”. Etap 2 to 24 pozycje, etap 3 to 10. Bez usuwania nazw. _Domyślnie: tak._
2. **Czy przyjmujesz model plakietek B1 i nowy status `coming`?** Taki claim można pokazać w zwykłych sekcjach i nie blokuje `SITE_LIVE`. To zmiana BC §5 (`BACKWARD_COMPATIBILITY.md:32`) i odstępstwo od v7 (`catalog.mjs:4–5`). Plakietki nie podają dat. Plakietka „W planach” jest sprzeczna z zapisem „no "Coming" badges” z 2026-12-11 (`docs/redesign/handoff-memory/web-redesign-decisions.md:27`), który traktuję jako część zastąpionej decyzji. _Domyślnie: tak, B1, a zapis z :27 nie obowiązuje._ Jeśli nadal obowiązuje, 10 nazw z „W planach” musiałoby wejść natywnie do etapu 1: +28–60 dni (S 7, M 3 z F7, L 1), czyli etap 1 = 182–350 dni. Wtedy B1 działa bez plakietki „W planach”.
3. **Gmail i Google Calendar:** jeśli weryfikacja Google nie skończy się przed startem, startujemy z plakietką „Przez Zapier” zamiast wstrzymywać start? Druga sprawa: co dokładnie znaczy „rozpoczęta 2026-11-26” (AS:771)? Czy zgłoszenie już wysłano i z jakimi adresami strony głównej i prywatności? _Domyślnie: nie wstrzymywać; zgłosić dopiero po wdrożeniu PR-14 i PR-16._
4. **Jira w etapie 1 natywnie?** Rozmiar L, 9–15 dni; hero pokazuje Jira. _Domyślnie: tak._ Alternatywa: Jira przez Zapier i Linear w hero, czyli 9–15 dni mniej.
5. **Slack natywnie dopiero w etapie 2,** a w etapie 1 przez Zapier? _Domyślnie: tak._ Slack natywnie w etapie 1 to dodatkowo M, 4–8 dni.
6. **Zapier w etapie 1 tylko w trybie managed,** a „Zapier suggestions” w etapie 2? Tryb suggestions wysyła do Zapiera nazwę aplikacji i akcji przed kliknięciem (AS:344, :362). _Domyślnie: tak._ Alternatywa: oba tryby od startu i zmiana `int.lead` (EN:387 / PL:385) oraz tabeli prywatności.
7. **Claude:** jeśli do startu nie będzie pisemnej odpowiedzi Anthropic, wydajemy tylko trasę klucza API i zmieniamy tekst „Through your own Claude account” (EN:351)? _Domyślnie: tak._
8. **Google Meet:** w etapie 1 zawężamy tekst o podpowiedzi nagrywania, a jej budowę przesuwamy do etapu 2? To zmienia domyślną odpowiedź na Q6 (ALS:543). _Domyślnie: tak._
9. **Dowody dla tras.** Czy dla nazwy „Przez Zapier” wystarczy źródłowy fakt (strona aplikacji w katalogu Zapiera, data sprawdzenia) i jeden nagrany przebieg samego Zapiera, bez kont testowych u 15 dostawców? Czy dla „Przez endpoint” wystarczy jeden nagrany przebieg na dostawcę (5 kluczy API)? _Domyślnie: tak i tak._
10. **PR-y strony:** wariant rekomendowany (24 PR-y) czy alternatywny (13)? _Domyślnie: rekomendowany._

### Odpowiedzi właściciela (2026-12-15, ze zmianami do 2026-12-18)

„Domyślnie” w pytaniach wyżej to była propozycja. Decyzje są takie:

1. **Q1:** tak, podział A.
2. **Q2:** tak, model plakietek B1 i nowy status `coming`.
3. **Q3:** tak, nie wstrzymujemy startu: jeśli weryfikacja Google się spóźni, Gmail i Google Calendar idą z plakietką „Przez Zapier”. Do Google nic jeszcze nie wysłano. Instrukcję zgłoszenia przygotowuje agent, a wysyła właściciel, gdy strona działa. Strona prywatności wychodzi wcześniej, zaraz po ALT-03 (2026-12-18); jej treść właściciel zobaczy przed publikacją.
4. **Q4:** tak, Jira natywnie w etapie 1, **tylko Jira Cloud**; Jira Data Center w etapie 2.
5. **Q5:** tak, Slack natywnie dopiero w etapie 2.
6. **Q6:** tak, w etapie 1 Zapier tylko w trybie managed.
7. **Q7:** **inaczej niż w pytaniu.** Claude działa przez `claude` CLI użytkownika (jego własne konto) oraz przez klucz API; trasa klucza API powstaje i tak. Nie zadajemy pytania do Anthropic i nie czekamy na odpowiedź, więc tekst „Through your own Claude account” zostaje.
8. **Q8:** **inaczej niż w pytaniu.** Podpowiedź nagrywania dla Google Meet (#264) jest w etapie 1, nie przesuwamy jej do etapu 2. Domyślna odpowiedź na Q6 w ALS (ALS:543) zostaje.
9. **Q9:** tak, minimalne dowody dla tras (jeden nagrany przebieg Zapiera i po jednym na dostawcę endpointu).
10. **Q10:** **inaczej niż w domyślnej odpowiedzi.** Wariant z 13 PR-ami (ALT-01…ALT-13), nie 24.

Inne decyzje z 2026-12-18, które dotyczą tego dokumentu:

- **Model na Macu:** strona mówi „48 GB”, nie „32 GB”, dopóki nie ma udanego testu na Macu z 32 GB. Poprawione w `APP-LAUNCH-SCOPE.md` (zdania o tym, co obiecuje strona); opis działania kodu (`LLMModelCatalog.swift`) bez zmian. W `docs/specs/2026-12-12-site-redesign.md` (linie 599 i 1191) i `docs/redesign/BACKLOG.md` (linia 636) nadal stoi „32 GB”; nie zmieniałem ich w tym PR-ze.
- **Kolejność:** strona prywatności zaraz po ALT-03 (Q3).

## Czego nie sprawdziłem

- Czy Zapier ma akcje dla każdej z 15 aplikacji, które oznaczam „Przez Zapier”. W dokumentach jest tylko liczba 10 000+ (SPEC:607). Nie sprawdzałem, bo nie wolno było używać sieci.
- Zgodność z endpointem dla ChatGPT. Opieram się na ALS:145–146 (klucz API OpenAI) i ALS:87 (klient w stylu OpenAI). Adresu API OpenAI ani testu nie ma w dokumentach. Nie sprawdzałem też, czy serwer MLX albo API Anthropic są zgodne z OpenAI.
- Czy pozycja endpointu potrafi wysłać nagłówek `api-key` dla Azure. Dlatego Azure jest w etapie 2.
- Stan właścicielskiej części kroku 0.3 **aplikacji** (Zapier i Make, AS:805; to nie jest krok 0.3 strony) oraz stan weryfikacji Google. Stanu PR #8 na GitHubie też nie sprawdzałem (bez sieci). #9 widzę na `origin/main` jako `fcb3f2e`.
- Czy Jira potrzebuje próbników z F7. ALS:282 mówi, że zależy tylko od F3, F4 i P3. Przyjąłem to.
- Czy F9 („server and API writers”, ALS:93) i Ollama („the first loopback writer”, ALS:121) nie liczą tej samej pracy dwa razy. Jeśli tak, etap 1 jest przeszacowany o najwyżej M.
- Czy sam tryb managed Zapiera jest tańszy niż L. ALS:395 wycenia oba tryby razem, a ja nie dodawałem nowego szacunku.
- Czy faza 3 minimal-HUD (potrzebna dla P4) jest już w aplikacji.
- Spec akcji aplikacji (AS) czytałem tylko w częściach: decyzje (:28–67), Zapier i Make (:337–379), warunki właściciela, fazy i kroki (:768–888). Nie czytałem: ADR 0011 w repozytorium aplikacji, researchu o Zapierze i Make (`2026-12-10-actions-zapier-make-mcp.md`) ani `content/claims.ts` na `main`.
- Czasu kroków strony: spec go nie podaje. Linii kodu w szkicach PR też nie ma, zmierzyłem tylko 0.1.
- Żadnej polityki dostawców poza tym, co piszą dokumenty.

### Sprzeczności i niejasności w dokumentach

Sprzeczność z poprzedniej wersji tej listy (kolejność 0.2 i 0.3) usunął commit `667ffc9`: SPEC:1032 i BL:45 zgadzają się teraz z decyzją właściciela.

1. **Weryfikacja Google.** ALS:515 i AS:771 mówią, że weryfikacja jest „started 2026-11-26”. BL:600 każe zgłaszać do Google dopiero wtedy, gdy adresy strony głównej i prywatności są ostateczne. SPEC:444 mówi, że te adresy są stałe od pierwszego zgłoszenia, a ALS:532 i BL:702 wymagają, żeby obie strony działały i były prawdziwe przed zgłoszeniem. Jeśli coś poszło do Google 2026-11-26, przed stroną v7, to te zasady się kłócą. Nie wiem, co dokładnie wysłano.
2. **„Nic nie wychodzi przed kliknięciem” i „karta pokazuje dokładnie, co pójdzie”** (`int.lead`, EN:387 / PL:385). Po drugiej stronie są AS:342–344 i AS:362 (wywołania do Zapiera przed kliknięciem w trybie suggestions) oraz AS:379 (Zapier może podmienić zablokowane pole i wybiera domyślne konto, także w trybie managed). EN:602 ogranicza zdanie o zaufaniu do akcji, ale `int.lead` mówi o każdej karcie. To staje się sprzecznością, gdy tylko Zapier wejdzie do etapu 1.
3. **Status llama.cpp.** EN:640 i PL:652 podają „shipped”, a SPEC:542 `shipped-at-launch`. Dalsze kroki lokalnie nie są wydane (ALS:114). Tabela w tekstach strony opisuje stan aplikacji bez dalszych kroków, więc to raczej różnica znaczeń niż błąd.
4. **Zasady sprzed 2026-12-13, które nadal stoją w tekście bez notki o zastąpieniu:**
   - ALS:5 i ALS:13 („every name ships natively”) oraz ALS:390 („They do not cover any name in section 6”)
   - ADR10:11–15
   - SPEC:15, :601, :1318, :1347, :1396, :1430 (decyzja 6), :1464 (Q3 „closed by decision 6”)
   - BL:614 (Q3) i BL:709 („49 of 49”)
   - EN:629 i PL:641 („Owner decision 6 keeps all 49 names shown as available”)

   Druga strona: `docs/redesign/GATE-G4.md:44`. Notkę o zastąpieniu mają tylko BL:22, SPEC:16 i `docs/redesign/handoff-memory/web-redesign-decisions.md` (G4 answers).

5. **Plakietki w `docs/redesign/handoff-memory/web-redesign-decisions.md`.** Linia :26 (G2, 2026-12-11) chce „honest Available/Coming badges”. Linia :27 (nadpisanie przez właściciela, ten sam dzień) mówi „as AVAILABLE, with no "Coming" badges”. Linię :27 traktuję jako źródło zastąpionej decyzji G4. To jednak moja interpretacja, nie zapis właściciela, dlatego jest pytanie 2.
