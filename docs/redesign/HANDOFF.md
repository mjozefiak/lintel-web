# Przekazanie pracy: redesign lintel-web (2026-12-13)

> **Nota z 2026-12-13 (późniejsza):** to jest zapis historyczny z 2026-12-12/13. Cztery pytania z tego pliku są już odpowiedziane (poniżej), a praca startuje z `AGENTS.md` i specu (`docs/specs/2026-12-12-site-redesign.md`) na `main`, nie z tego pliku.

Fazy 0-4 są skończone, implementacja (Faza 5) nie ruszyła. Wszystko jest na branchu `feat/redesign-prep`, bez PR-a. Żaden agent już nad tym nie pracuje.

## Od czego zacząć

1. `docs/redesign/GATE-G4.md`: stan, ryzyka i decyzje właściciela.
2. `docs/specs/2026-12-12-site-redesign.md` (spec), `docs/redesign/BACKLOG.md` (48 PR-ów), `docs/redesign/APP-LAUNCH-SCOPE.md` (zakres aplikacji).
3. Zaakceptowany design: `docs/redesign/prototypes/v7/index.html`. Maskotka Hum: `docs/brand/hum/sheet.html`.
4. Wszystkie dotychczasowe decyzje: `docs/redesign/handoff-memory/web-redesign-decisions.md`.

## Pytania z 2026-12-12 i odpowiedzi z 2026-12-13

1. **Zakres aplikacji.** Ostatnia decyzja to „wszystko natywnie”. Potem wyszedł szacunek 266-518 dni pracy, więc pytanie wróciło: premiera etapami (rekomendacja), wszystko natywnie mimo to, czy etapami plus Zapier i endpoint zgodny z OpenAI.
   **Odpowiedź (2026-12-13):** premiera etapami, plus Zapier i endpoint zgodny z OpenAI od pierwszego dnia. Zastępuje to „wszystko natywnie”. Podział na etapy jeszcze nie zapadł (propozycja w przygotowaniu).
2. **Appcast.** `https://lintelapp.com/appcast.xml` zwraca 404 (sprawdzone 2026-12-12), więc opublikowana beta nie dostaje aktualizacji. Krok 0.2 w backlogu. Czy agent może otworzyć PR? Na remote są już branche `feat/appcast-feed` i `feat/mobile-tbt-coop`: najpierw sprawdzić, co zawierają. Właściciel dodaje sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID` oraz zmienną `RELEASE_REPO=mjozefiak/lintel`.
   **Odpowiedź (2026-12-13):** najpierw review i merge PR #9 (`feat/mobile-tbt-coop`, krok 0.3), potem PR #8 (`feat/appcast-feed`, krok 0.2) po zaktualizowaniu o `main`: odwrotnie niż w specu, bo CI w #8 pada tylko na mobilnym Total Blocking Time, który usuwa #9. Sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID` oraz zmienna `RELEASE_REPO=mjozefiak/lintel` są już ustawione (od 2026-11-21), a PR #8 i #9 są otwarte.
3. **Ikona strony.** A logo Lintel, B Hum na ciemnym kafelku (rekomendacja), C Hum w pierścieniu, D zbliżenie Huma.
   **Odpowiedź (2026-12-13):** opcja B, Hum na ciemnym kafelku.
4. **Start Fazy 5.** Push i PR na każdy krok, praca lokalna, czy najpierw lektura specu.
   **Odpowiedź (2026-12-13):** push i PR na każdy etap (grupę kroków backlogu), nie na każdy krok. Podział na etapy jeszcze nie zapadł. Numery kroków bez zmian.

Pozostałe pytania mają wartości domyślne: `BACKLOG.md`, sekcja „Questions”.

## Nie zrobione

- Poprawki po review Fazy 4 nie miały drugiego przebiegu review.
- Polskich tekstów nie sprawdziła druga osoba.
- Nie testowano Safari, Firefoksa, prawdziwych urządzeń ani VoiceOvera.

## Nowy komputer

- `git clone git@github.com:mjozefiak/lintel-web.git`, `git switch feat/redesign-prep`, `pnpm install`. Repo jest prywatne, potrzebne jest konto z dostępem.
- Repo aplikacji sklonować obok jako `../lintel`. Goldeny wymagają `git-lfs`: `git lfs pull --include "Tests/**/Gallery/Goldens/**"`.
- Dokumenty i stare briefy zawierają ścieżki bezwzględne `/Users/mikolaj/Projects/lintel/...`. Przy innym układzie katalogów trzeba je przeliczyć.
- Pamięć Claude nie przenosi się sama. Pliki z `docs/redesign/handoff-memory/` skopiować do katalogu `memory/` projektu w konfiguracji Claude na nowym komputerze albo poprosić Claude o ich przeczytanie.

## Pierwsza wiadomość do Claude

> Przeczytaj docs/redesign/HANDOFF.md i docs/redesign/handoff-memory/, a potem zadaj mi cztery otwarte pytania.
