# Gate G3: v7 z pasmami dźwiękowymi, logotypami i Hum

Decyzje G2b zastosowane: maskotka = Hum (A), strona główna = v7. Pasmo „pikselowe” (podobne do GitHuba) zastąpiono pięcioma wariantami opartymi na dźwięku. Review: `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/REVIEW-G3.md` (**PASS**, po poprawce kontrastu w ciemnym motywie).

## Strona i warianty pasma

Plik: `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/index.html` (jeden plik, zero żądań zewnętrznych; działa z `file://`). Parametr `?band=N` wybiera pasmo pod hero; na dole jest pływający przełącznik „Dev only” (`?dev=0` go ukrywa).

- `?band=1`: żywa fala głosu zamienia się w słowa transkrypcji, potem w chipy akcji (Ticket, Invite, Email).
- `?band=2`: **domyślne.** Hum „śpiewa” spektrum: słupki reagują na kursor i scroll, Hum słucha i się porusza.
- `?band=3`: dwa głosy (spotkanie) zlewają się w jedną linię, z której powstaje karta podsumowania.
- `?band=4`: oscyloskopowy pierścień wokół Huma pulsuje mową i wypuszcza karty akcji.
- `?band=5`: wildcard: cztery linie-struny pulsują i „dzwonią” po dotknięciu kursorem. W domyślnym widoku to drugie pasmo przed Download.

**Rekomendacja:** pasmo 2 pod hero + pasmo 5 przed Download (to domyślna konfiguracja). Pasmo 4 jest drugim wyborem, ale powtarza efekt kart z hero. Przy `?band=5` drugie pasmo to 2, żeby nie dublować.

## Pliki

- Podgląd wszystkich pasm obok siebie (jasny/ciemny, EN/PL): `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/bands.html`; moduły i opisy w `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/src/bands/README.md`.
- Wideo i zrzuty (desktop 1440 jasny/ciemny, mobile 390, wersje reduced-motion): `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/screens/bands/band<N>-<desktop|mobile>-<dark|light>.webm|png`.
- Notatki integracji, pomiary: `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/NOTES.md` (sekcja „G3 integration”).

## Lighthouse (mobile, mediana z 3)

Domyślne (pasma 2+5) i `?band=4`: **100 / 100 / 100 / 100**, CLS 0, TBT 0, LCP 1,1 s, 66 KB gzip (wszystkie 5 pasm w pliku, więc produkcja będzie lżejsza). Recenzent: pasmo 1 = 99, 3 i 5 = 100. CLS 0 we wszystkich 24 przebiegach, reduced-motion = statyczna klatka końcowa.

## Logotypy: uwagi licencyjne

Źródła i licencje: `/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v7/assets/logos/LOGOS.md`. Głównie Simple Icons (CC0), ale znaki pozostają własnością firm.

- **Brak oficjalnych SVG:** Apple Calendar, Apple Mail (Apple zabrania przerysowywania ikon) i llama.cpp. Na stronie neutralne kafelki z nazwą tekstową („AC”, „AM”, „Lc”). Do decyzji: tekst, czy własna ogólna ikona.
- ChatGPT to znak OpenAI, nie ChatGPT. Outlook, Teams i Slack pochodzą z Simple Icons v11 (sprzed odświeżeń marek), przed startem trzeba je podmienić na oficjalne zestawy.
- Wytyczne Google, Microsoft i Slack ograniczają przekolorowanie: wersja monochromatyczna (currentColor) wymaga Waszej akceptacji lub ADR. Kolory marek pojawiają się tylko na hover; w ciemnym motywie 8 marek zostaje w kolorze tekstu ze względu na kontrast.
- Zoom, Meet, Teams i Slack jako „dostępne” wymagają claimów `shipped`; nowe teksty (grupa „Your calls”, „No bot joins”) nie są zweryfikowane z aplikacją.
- Pełny PL nieweryfikowalny w prototypie (index.html jest po angielsku; pasma mają PL w `bands.html`).
