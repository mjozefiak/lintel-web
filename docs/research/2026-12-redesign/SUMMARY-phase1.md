# Redesign lintelapp.com: podsumowanie fazy 1

Data: 2026-12-11. Źródła: raporty `0`, `A`–`E` w tym katalogu i `screens/`. Punkty oznaczone **[spr.]** sprawdziłem sam w repozytoriach. Oznaczenie ⚠ to sprzeczność między raportami albo słaby dowód.

## 1. Najważniejsze wnioski

**Konkurencja**

- Żadna z 9 stron nie ma 100 we wszystkich kategoriach Lighthouse. Mobile Performance ma medianę 61, strony ważą 1–8 MB przy TBT 0,3–3,8 s, więc statyczna strona z prawie zerowym JS wygra technicznie (A §1.1). ⚠ To pojedyncze przebiegi Lighthouse.
- Powtarzalny układ: jedno główne CTA z nazwą platformy, produkt w pierwszym ekranie, prywatność jako osobna sekcja i FAQ w JSON-LD (A §3–4). Maskotkę ma tylko Fireflies: „Fred”, robot 3D, który jest zarazem personą agenta (`screens/fireflies-desktop-fold.png`). Mac-owi rywale nie mają postaci, ⚠ ale wiadomo to tylko ze stron głównych (Aqua ma niesprawdzoną stronę `/pet`, E §3).
- Dwa modele struktury: maszyny treści (Fireflies ok. 2000 URL-i) i małe strony produktowe (MacWhisper 7, Superwhisper 108). Lintelowi bliżej do Superwhisper i Circleback. Typowe szablony to `vs`/alternatywy, „best X”, „czy X jest bezpieczny” i changelog. Żadna strona nie ma wersji polskiej (E §0, §3, §5).

**Rozpoznawalność dla AI**

- Do premiery nic nie może zostać zacytowane: build ma `noindex` i `Disallow: /` (celowo, bez `SITE_LIVE`) (B TL;DR).
- Najmocniejsze, choć korelacyjne i pochodzące od dostawców narzędzi, dane wskazują na wzmianki zewnętrzne (recenzje, Reddit, YouTube, katalogi). Drugi sygnał to konkretne fakty ze źródłem, a te daje rejestr `Claim`/`Fact`. **Sama strona nie wystarczy**, żeby asystenci polecali Lintel. Potrzebna jest dystrybucja (B §2.2, rek. 7–8).
- `llms.txt` i JSON-LD są tanie, ale nie ma dowodu, że coś zmieniają. Google ich nie używa (B §2.2).
- ⚠ E chce bliźniaków `.md` i `llms-full.txt` w MVP, a B każe je pominąć. Dowody B są mocniejsze. ⚠ E stawia strony `vs` i „best” na czele według tego, jak często występują u rywali. B ocenia ich wpływ na cytowanie przez AI jako niepotwierdzony.

**Język wizualny aplikacji**

- Kolory strony są już 1:1 z `BrandPalette` (D §2). „Jak aplikacja” oznacza więc nie nową paletę, tylko:
  - font systemowy w normalnej grubości (strona ma dziś 300 przy 18 px, `app/globals.css:55` **[spr.]**),
  - płaskie, ciepłe powierzchnie z liniami 1 px,
  - zaokrąglenia 6/8/10/12/16,
  - wiersze 40 px z paskiem akcentu i klawisze `kbd`,
  - szkło tylko na makiecie launchera (D §3).
- Aplikacja jest domyślnie ciemna. Ma jeden płaski akcent, minimalny ruch zgodny z Reduce Motion i dosłowne copy bez „AI” i bez emoji (D §3.7–3.8).
- ⚠ D nie oglądał żadnych zrzutów. **[spr.]** W `lintel/Tests/*/Gallery/Goldens/` jest 479 golden PNG (jasny i ciemny motyw, rozmiary M i XL, EN i PL), lokalnie tylko jako wskaźniki Git LFS. Pokrywają 16 scen komponentów (dyktowanie, spotkania, notatki, onboarding, pierścień), bez launchera. To prawdopodobnie najlepsze źródło komponentów. Launcher trzeba wziąć z prototypu HTML aplikacji.

**Workflow i skille OM**

- W lintel-web nie ma skilli OM (brak `.claude/`, `.agents/`, `skills-lock.json` **[spr.]**). Lintel ma 74 skille przypięte do commita `7c861837`. ⚠ Komenda instalacji jest wywnioskowana, niezweryfikowana (C §4).
- Rdzeń pipeline'u: `om-brainstorm` → `om-ux-shape` → `om-ux-design` (3 kierunki w HTML) → `om-spec-writing` + `om-pre-implement-spec` → `om-auto-create-pr-loop` → `om-ux-review-pr` / `om-auto-qa-pr`. Kontrakt `.uxproof/` trzeba napisać ręcznie na bazie `lintel/.uxproof/`. Nie uruchamiać `om-ux-setup` na starej stronie (C §1, §3).

**Stan repo**

- Build przechodzi, a fazy 0–2 starego specu są zmergowane (0-repo-state). Mimo to `AGENTS.md:9` mówi „Phase 0 done” i każe trzymać się v5.1 „1:1” **[spr.]**. Trzeba to poprawić w pierwszym PR redesignu (C rek. 3).
- Przycisk Download prowadzi do zastępczego `mjozefiak/Pounce` (`release.snapshot.json`). Jedyne wydanie aplikacji to pre-release `v0.1.0-beta.1` z zasobami `Lintel.dmg` i `Lintel.dmg.sha256`, a `lib/release.ts` czyta tylko wydania nie-pre-release **[spr.]**. „Pounce.dmg” zostało już tylko w nieaktualnym `BACKWARD_COMPATIBILITY.md:13`.
- ⚠ **Status notatek i spotkań.** `claims.ts` oznacza je jako `unreleased`, czyli „zbudowane, nie w wydanej wersji”. Publiczna beta.1 (pre-release) zawiera już jednak nagrywanie spotkań i przestrzeń notatek (`lintel/CHANGELOG.md`). Beta.2 ma tylko wpis w changelogu, bez wydania **[spr.]**. To, czy pre-release liczy się jako „wydane”, rozstrzyga decyzja 6. Od niej zależą bramki MVP w E.
- Drobne rozbieżności:
  - A twierdzi, że rywale nie mają stron porównań. Patrzył tylko na strony główne, sitemapy z E przeczą temu.
  - E chce zachować nawigację w monospace, co przeczy decyzji „jak aplikacja”.
  - E pyta o licencję, a to już ustalone: MIT (`lintel/LICENSE`) i `price: 0` w `lib/jsonld.ts` **[spr.]**.
  - `SDLC.md` wskazuje `GitHub.md`, a plik nazywa się `github.md`.

## 2. Mapa strony (`/{en,pl}/…`, te same angielskie slugi)

| Etap                            | Strony                                                                                                                                                                                                                              | Warunek                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **MVP** (ok. 10 na język)       | `/` · `/download` (wymagania, wersja, SHA-256) · `/meeting-notes` · `/dictation` · `/launcher` · `/privacy` · `/vs/` (hub, jedna uczciwa tabela z datą) · `/about` (twórca, MIT, kontakt) · `/changelog` · `/legal` · `llms.txt`    | decyzja 6 o statusach, rejestr `content/competitors.ts`, pobieranie release notes |
| **Faza 2** (ok. 30–40 na język) | `/vs/{superwhisper,macwhisper,raycast,wispr-flow,granola…}` · `/best/*` (2) · `/use-cases/*` (ok. 10) · `/launcher/{clipboard-history,file-search}` · `/docs` · `/benchmarks/launcher` · `/faq` · `/press` · `/changelog/{version}` | tylko claimy `shipped`, fakty o rywalach ze źródłem                               |
| **Później**                     | `/integrations`, `/mcp` (po akcjach po spotkaniu) · blog · `/models` · enterprise · strony tylko PL                                                                                                                                 | funkcje, dane albo zmiana `pagePaths` i ADR                                       |

Każdy nowy URL staje się chronioną powierzchnią, więc slugi wybieramy raz. Nawigacja: Funkcje · Porównanie · Prywatność · Pobierz + język (E §9). Uwaga do E: jego „~12 stron MVP” to w rzeczywistości 14, bo wiersz `/vs` zawiera 4 strony.

## 3. Ograniczenia techniczne dla designu i maskotki

- **Platforma:**
  - `output: 'export'`, bez zapytań do zewnętrznych serwisów, cookies i webfontów z CDN.
  - CSP `style-src 'self'`: nie wolno używać `style=""` ani `<style>`, także w SVG.
  - Bramka CI to wynik 1.0/1.0/1.0/≥0.99 **i** budżety LCP ≤ 1200 ms, TBT ≤ 150 ms, CLS = 0 (mediana z 5, `lighthouserc.mobile.cjs` **[spr.]**).
- **Zapas wydajności:** LCP ok. 1,05 s, czyli ok. 150 ms do budżetu. Strona ma 121 KB HTML i 34 inline SVG (B §4). Font systemowy nic nie kosztuje, każdy webfont zjada zapas.
- **Maskotka:**
  - Inline SVG (nie jest kandydatem na LCP), kolory marki przez zmienne, oba motywy.
  - Bez gradientów, filtrów, `<image>`, SMIL, Lottie i Rive.
  - Animacja tylko CSS przez `transform` i `opacity`. Przy `prefers-reduced-motion` pokazuje klatkę końcową, pętla dłuższa niż 5 s wymaga pauzy.
  - `aria-hidden` albo `role="img"`, unikalne `id`, żadnego tekstu na tle maskotki.
  - ⚠ Budżety w raportach się różnią: D ok. 2 KB, B ≤ 10 KB gzip, C ≤ 20 ścieżek. **Proponuję:** ≤ 20 nazwanych ścieżek i ≤ 4 KB gzip na pozę, a powtórzenia przez `<symbol>`/`<use>`. Pilnuje tego test Vitest.
- **Marka i treść:**
  - Logo zostaje bez zmian, maskotka nie jest logo. Mały tekst akcentu w jasnym motywie ma `#036152`. Nie dodajemy kolorów.
  - Podpis maskotki to także `Claim`. Nigdy „nothing is ever uploaded”.

## 4. Pipeline faz 2–6 (modele to moja propozycja, raporty ich nie wskazują)

| Faza                 | Zakres                                                                                                                                              | Skille i narzędzia                                                                     | Model                               | Bramka                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------- |
| **Przed 2**          | instalacja skilli (pin `7c861837`), `git lfs pull` goldenów, poprawki `AGENTS.md`/`SDLC.md`/BC                                                      | `npx skills`, `om-apply-upgrade-notes`                                                 | Sonnet 5.5                          | PR zielony                                                          |
| **2. Kierunek**      | brief; `tokens.dtcg.json` + `DIRECTION.md` z goldenów i `BrandPalette`; `SHAPE-v6.md`                                                               | `om-brainstorm`, `om-ux-shape`                                                         | Opus 5.5                            | G1: język wizualny                                                  |
| **3. Projekty**      | 3 prototypy HTML v6a/b/c (to samo copy i tokeny, różna kompozycja i ruch); 3–4 koncepty maskotki na jednym arkuszu                                  | `om-ux-design`, Figma `generate_vector_illustration`, opcjonalnie `om-synthetic-users` | Opus 5.5, Fable 5.2 do krytyki      | G2: kierunek; G3: koncept → arkusz → pozy (C zakładał jedną postać) |
| **4. Spec**          | spec v6 z `Prototype:`, `.uxproof/` + `guards.json`, backlog                                                                                        | `om-spec-writing`, `om-pre-implement-spec`, `om-backlog`                               | Opus 5.5                            | G4: _go_                                                            |
| **5. Implementacja** | tokeny → shell → hero → sekcje → maskotka (pętla „renderuj i oglądaj”) → dema → nowe strony → `llms.txt`/JSON-LD                                    | `om-auto-create-pr-loop`; hero, shell i maskotka przez `om-implement-feature-multi`    | Sonnet 5.5; Opus 5.5 dla hero i SVG | pełny gate                                                          |
| **6. QA i premiera** | testy wizualne na CI, `SITE_LIVE=1`, Search Console i Bing, ADR crawlerów AI, comiesięczny test promptów, dystrybucja (Show HN, r/macapps, YouTube) | `om-auto-review-pr`, `om-ux-review-pr --guard`, `om-auto-qa-pr`                        | Sonnet 5.5, Haiku 5.5               | G5: `qa-approved`                                                   |

## 5. Decyzje przed fazą 2

1. **Co prowadzi hero?**
   - (a) notatki ze spotkań, jak dziś
   - (b) dyktowanie i notatki ze spotkań na Macu, lokalnie, z launcherem jako dodatkiem
   - (c) samo dyktowanie

   **Rekomendacja: (b).** To rdzeń aplikacji: Dictation i Meetings są domyślnie włączone.

2. **Jak dosłownie „jak aplikacja” i jaki motyw domyślny?**
   - (a) cała strona jako okno aplikacji
   - (b) tokeny, typografia i komponenty aplikacji w marketingowej skali, a okna tylko jako dowód produktu
   - (c) tylko paleta, czyli prawie stan obecny

   Motyw: ciemny, jasny albo systemowy. **Rekomendacja: (b) i motyw systemowy z ciemnym jako domyślnym.**

3. **Maskotka: rola i rozpiętość konceptów.**
   - Rola: (i) persona stanów, jak pierścień; (ii) ozdoba hero; (iii) przewodnik w pustych stanach i 404.
   - Koncepty: (a) 4 wywiedzione z pierścienia; (b) 2 z pierścienia, 1 „nadproże/próg”, 1 geometryczne stworzenie w palecie marki; (c) swobodna postać jak Fred.

   **Rekomendacja: role (i) i (iii), koncepty (b), płasko, bez 3D.**

4. **Bramka Lighthouse.**
   - (a) bez zmian
   - (b) A11y, BP i SEO = 1.0, Performance ≥ 0.95 jako błąd i poniżej 0.99 jako ostrzeżenie, budżety LCP, TBT i CLS bez zmian
   - (c) jak (b), plus luźniejsze budżety: LCP 1500 ms, TBT 200 ms, CLS 0

   **Rekomendacja: (b).** Wariant (c) tylko wtedy, gdy pomiar pokaże, że maskotka tego wymaga. Samo obniżenie progu wyniku nie daje zapasu, bo ten dają dopiero budżety.

5. **Porównania z konkurencją.**
   - (a) brak, tylko strony kategorii jak Granola
   - (b) hub `/vs/` w MVP, podstrony w fazie 2
   - (c) pełny klaster `vs`/`best` od razu

   **Rekomendacja: (b)**, z faktami ze źródłem, datą i sekcją „kiedy wybrać X”. Wpływ na AI jest niepotwierdzony, a wartość dla ludzi jest pewna.

6. **Premiera a beta.**
   - (a) czekać na 1.0
   - (b) `lib/release.ts` dopuszcza pre-release z etykietą „beta”, a funkcje z bety liczą się jako wydane (zmiana chronionej powierzchni, ADR)
   - (c) start bez pobierania

   **Rekomendacja: (b).** Odblokowuje `/meeting-notes` i aktualne copy.
