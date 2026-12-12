# Gate G4: specyfikacja redesignu gotowa do akceptacji (Faza 4)

Wszystko jest lokalnie na `feat/redesign-prep`: bez pusha, PR i issues. To same dokumenty, więc bramka walidacji nie była uruchamiana. Niezależny review: **1 bloker, 10 dużych, 14 drobnych**; fixer oznaczył wszystkie jako rozwiązane (część jako instrukcje dla kroków), bez drugiego przebiegu review.

## ⚠ Pilne

Opublikowana beta pyta o `lintelapp.com/appcast.xml` i dostaje **404** (stan z 2026-12-12). Krok 0.2 wchodzi do `main` jako pierwszy. Potrzebne wcześniej: sekrety `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` i zmienna `RELEASE_REPO=mjozefiak/lintel`.

## Dokumenty

- [Specyfikacja](../specs/2026-12-12-site-redesign.md), [audyt autora](PRE-IMPLEMENT-spec.md), [niezależny review](REVIEW-phase4.md)
- ADR: [0004 slugi PL](../decisions/0004-localised-paths.md), [0005 bety](../decisions/0005-betas-and-changelog.md), [0007 design v7](../decisions/0007-design-v7.md), [0008 wyjątek dla Huma](../decisions/0008-cssom-custom-properties.md), [0009 loga](../decisions/0009-third-party-logos.md), [0010 bramka startu](../decisions/0010-shown-as-available-and-launch-gate.md)
- [Księga marki Huma](../brand/hum/HUM.md), [arkusz wizualny](../brand/hum/sheet.html)
- Teksty strony głównej: [PL](copy/home.pl.md), [EN](copy/home.en.md) (469 kluczy; PL bez korekty drugiej osoby)
- [Zakres aplikacji przed startem](APP-LAUNCH-SCOPE.md): 69 pozycji (25 S, 31 M, 13 L), **266–518 dni inżynierskich**, przy 4 równych torach co najmniej ok. 13–26 tygodni, plus weryfikacje dostawców (Google ok. 4 tyg., Microsoft nieznane, Slack ok. 12 tyg., jeśli wymagany będzie listing). To szacunki, nie pomiary.
- [Backlog](BACKLOG.md): **48 PR** w `lintel-web`. Najdłuższy łańcuch 18 kroków.

## Sugerowane tory

- **Strona:** 2–3 agentów i zasada „bez wspólnych plików” (41 fal, prawie szeregowo). Wariant z małymi konfliktami i rebase: 24 fale, do 13 agentów; bardziej ryzykowny.
- **Aplikacja:** 5 torów: rdzeń i karty; OAuth/REST; MCP; modele; integracje lokalne na Macu i poprawki.

## Decyzje właściciela (w nawiasie domyślne)

1. **Ikona strony** (domyślnie zostaje A): A logo Lintel; **B Hum na ciemnym kafelku (rekomendacja: favicon i avatary)**; C Hum w pierścieniu; D zbliżenie Huma.
2. Czy „oficjalne wydanie” z akcjami musi być stabilne? (beta liczy się dla claimów; `SITE_LIVE` włącza tylko właściciel)
3. Etykieta „Beta” i które wydanie po pierwszym stabilnym? (pokazywać; najnowsze dowolne). Potrzebne już przy kroku 0.10; gałąź appcast zapisuje wcześniejszą decyzję „bez etykiety”.
4. Czy aplikacja naprawdę nie wysyła telemetrii? Dane wydawcy do strony prawnej. Kto sprawdza polski tekst? (wszystkie trzy blokują start)
5. Jeden Hum na stronie czy dwa? (jeden) Hum na obrazkach OG? (tak) Jasny tint logo Claude, poza zaakceptowanym ryzykiem dla ciemnego? (zostaje jak w v7)
6. Grupa „Your account” jako „Your account or API key”? (tak)

Pozostałe pytania z domyślnymi odpowiedziami: [BACKLOG.md](BACKLOG.md), sekcja „Questions”.

## Ryzyka dla decyzji „wszystko natywnie”

- Wg researchu Anthropic nie pozwala aplikacjom trzecim korzystać z danych logowania planu użytkownika (uruchamiania `claude -p` użytkownika strona dostawcy nie rozstrzyga); Gemini wymaga klucza API zamiast konta Google.
- Microsoft wymaga do weryfikacji wydawcy konta organizacji; bez niej część firm zablokuje Outlook i Teams.
- Spec aplikacji wyklucza dziś m.in. Reminders, Things, Obsidian i zdalne endpointy: potrzebne poprawki specu i prototypu.
