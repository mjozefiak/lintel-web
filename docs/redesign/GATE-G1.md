# Bramka G1: kierunek wizualny (faza 2)

Gałąź `feat/redesign-prep`, 3 commity lokalne, bez pushu i bez PR. Data: 2026-12-11.

## Co zrobiono

- **Przygotowanie:** 74 skille Open Mercato w `.claude/skills` i `.agents/skills` oraz `skills-lock.json` (commit `7c861837`). Poprawki `AGENTS.md` (v5.1 i stary spec oznaczone jako zastąpione, link do badań), `SDLC.md` (`github.md`) i `BACKWARD_COMPATIBILITY.md` (`Lintel.dmg`). Lint, typecheck, test i build przeszły według agenta, nie powtarzałem ich.
- **Gołdeny aplikacji:** w repozytorium `lintel` zainstalowałem `git-lfs` (brew) i włączyłem go lokalnie (`git lfs install --local --skip-smudge`). Pobrało się 479 prawdziwych PNG. W `lintel` nic nie zostało zacommitowane.
- **Dokumenty kierunku** w `docs/redesign/`: [BRIEF.md](BRIEF.md), [DIRECTION.md](DIRECTION.md), [tokens.dtcg.json](tokens.dtcg.json), [SHAPE-v6.md](SHAPE-v6.md), [COMPOSITIONS.md](COMPOSITIONS.md). Zawierają też mapę strony EN+PL (29 stron na język, z klastrem `vs`/`alternatives`/`best`) i ograniczenia maskotki.
- **Recenzja** (osobny agent): 1 blokada i 11 uwag, wszystkie poprawione albo zapisane jako pytania. Tabela rozstrzygnięć jest w SHAPE-v6 §16. Paleta w tokenach zgadza się 1:1 z `BrandPalette`, a JSON jest poprawny.

## Trzy kierunki kompozycji (ta sama paleta i tokeny)

- **v6a: okno aplikacji jest hero.** Po lewej H1 i CTA, po prawej stałej wielkości makieta zakładki Actions z kartą maila po spotkaniu. LCP to H1, makieta jest statyczna w stanie końcowym, a animacja odtwarza się tylko na Replay.
- **v6b: edytorialna oś czasu jednego spotkania.** Hero tylko z tekstem, niżej krok po kroku od końca spotkania do zatwierdzenia maila, z jednym komponentem aplikacji na krok. Najlżejszy, ale pierwszy ekran nie pokazuje produktu.
- **v6c: kolejne pełne okna produktu.** Krótkie hero i duże okno na całą szerokość, potem pasy z jednym ekranem aplikacji każdy (akcje, notatki, dyktowanie, launcher). Najbliżej Circleback, ale najcięższy i najtrudniejszy na mobile.

**Rekomendacja: v6a.** Pokazuje dowód na pierwszym ekranie, nie psuje budżetu LCP i pozwala wrócić do hero z notatkami, gdyby akcje się opóźniły. Oś czasu z v6b może zostać sekcją 2, a zakładkowe okno z v6c dowodem na stronach funkcji. Prototypy v6a/b/c w fazie 3 i tak zmierzą wydajność.

## Pytania do Ciebie (pełna lista: SHAPE-v6 §11)

1. **Beta jako „wydane” (Q10).** Domyślnie claimy z bety zostają `unreleased` i blokują premierę, dopóki tego nie potwierdzisz. Wymaga ADR 0003 dla `lib/release.ts`.
2. **Które konektory akcji są w wydaniu premierowym** (Q1–2) i czy premiera czeka na całe v1.
3. **Retencja audio (Q11).** Onboarding mówi „nagrania zapisane i zaszyfrowane”, claim mówi „audio usuwane po przetworzeniu”. Co jest prawdą?
4. **Polskie slugi (Q13).** Zostają angielskie w obu językach (domyślnie), czy robimy polskie (ADR i mapa ścieżek)?
5. **Dyktowanie na stronie głównej (Q12).** Zostaje w sekcji 4 z linkiem w hero, czy awansuje do sekcji 3?
6. **Nazwa Claude (Q3), usunięcie przełącznika motywu (A6), scope Lighthouse CI (Q8).**
7. Dwie sprawy dla repozytorium aplikacji: ekran prywatności „Nothing is sent anywhere” koliduje z akcjami, a golden `mixed-suggestion` w EN pokazuje „Mówca”.

Następny krok po wyborze: faza 3, czyli prototypy HTML i 4 koncepty maskotki.
