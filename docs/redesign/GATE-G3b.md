# Gate G3b: v7 z pasmem „Hum śpiewa widmo" i pełną mapą serwisu (Faza 3f)

**Plik:** `docs/redesign/prototypes/v7/index.html` (jeden plik, 258 KB raw / 64 KB gzip, zero zapytań w runtime). Źródła w `src/`, build: `node tools/build.mjs`. Archiwum pasm: `bands.html` (bez zmian).

## Co się zmieniło

- **Pasmo:** opcja 2 jest domyślna i jedyna. Dodano żywą ścieżkę dźwięku (`src/bands/band2s.*`): wstęga + linia + echo wychodzą z Huma po obu stronach, amplituda zsynchronizowana z jego śpiewem (opóźnienie zależne od odległości), przyspieszają przy scrollu, uginają się ku kursorowi. Jeden runner 30 fps, start po load, pauza poza ekranem i przy ukrytej karcie. Reduced motion / brak JS = ten sam statyczny kadr. CLS 0, brak `style=""` w źródle, same tokeny.
- **Nawigacja:** mega-menu na desktopie (Product, Compare, Resources + link Privacy), menu mobilne (akordeony, pełny ekran, `inert` na reszcie strony), pełna stopka z mapą serwisu (35 stron + `llms.txt`). Przełącznik EN/PL zmienia etykiety i slugi PL (linki to `#`, docelowe ścieżki w `data-href-en/pl` i `title`). Przełącznik motywu zachowany. Tabela stron: `tools/sitemap-table.md`.

## Pliki

- Zrzuty i wideo (37 plików): `docs/redesign/prototypes/v7/screens/final/` (desktop 1440 jasny/ciemny z otwartym mega-menu, mobile 390 z menu, stopka EN/PL, `band-desktop-{light,dark}.webm`, kadry reduced-motion).
- Review: `prototypes/v7/REVIEW-3f.md` (**PASS, 0 blokerów**). Szczegóły: `NOTES.md`, sekcja „Phase 3f".

## Lighthouse (mobile, mediana z 3, Lighthouse 13.6)

Performance / A11y / BP / SEO = **100 / 100 / 100 / 100**, FCP=LCP 1088 ms, TBT 0, **CLS 0** (także w przejściu przez całą stronę). PL: 100 w każdej kategorii. Review potwierdził te same wartości niezależnie.

## Grupy menu

Product (funkcje: akcje po spotkaniu itd., modele, integracje, download, changelog) · Compare (hub vs, 10× vs, 5× alternatywy, 3× najlepsze) · Resources (docs, FAQ, about, security, legal) · Privacy (link bezpośredni) · stopka: wszystkie strony.

## Otwarte pytania

1. **Polskie slugi** (`/pl/porownania/`, `/pl/alternatywy/`, `/pl/najlepsze/`, `/pl/prywatnosc/`…) to propozycja z NOTES; SHAPE-v6 (Q13, N4) nadal mówi o angielskich slugach w obu językach. Potrzebna decyzja właściciela + ADR + mapa ścieżek w `lib/seo.ts` przed `SITE_LIVE` (19 URL-i z klastra compare to największa część).
2. Po załadowaniu w DOM są 3 `style` ustawiane z JS (zmienne CSS Huma oraz `animation-play-state` marquee). Marquee do zamiany na klasę; zmienne Huma jako zaakceptowany wyjątek (CSSOM przechodzi CSP bez `unsafe-inline`)?
3. Reakcja ścieżki na kursor potwierdzona tylko w kodzie, nie testem empirycznym; warto obejrzeć wideo i ocenić „na oko".
4. Linki to placeholdery `#`; produkcja wymaga prawdziwych `href`.
