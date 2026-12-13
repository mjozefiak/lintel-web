# Gate G3c: podróż Huma, ścieżka dźwięku w tokenach, loga w kolorach (Faza 3g)

**Plik:** `docs/redesign/prototypes/v7/index.html` (build: `node tools/build.mjs`, źródła w `src/`). Review: `prototypes/v7/REVIEW-3g.md` (**PASS, 0 blokerów**). Szczegóły: `NOTES.md`, sekcja „Phase 3g".

## Co się zmieniło (punkty właściciela)

1. **Biała linia fali usunięta.** Ścieżka używa tylko `--acc` (teal; w jasnym `#267C6C`), kreski przy opacity .28 i .60, wyśrodkowane na słupkach.
2. **Choreografia z Humem.** Pasmo jest ciche (kropki, brak ścieżki), dopóki Hum nie wyląduje. Potem ścieżka i widmo wychodzą z Huma, z opóźnieniem zależnym od odległości (0,15 s blisko, 1,2 s daleko). Gdy Hum odchodzi, pasmo się uspokaja.
3. **Podróż Huma.** Hero → skok łukiem (squash & stretch, scaleY 0,68–1,18) w środkową przerwę pasma → śpiew → skok do prawego dolnego rogu, gdzie Hum jest przyciskiem „Wróć na górę". Klik/Enter = płynny scroll na górę i Hum wraca do hero. `<button>` z `aria-label` (EN/PL), widoczny focus ring, poza kolejnością Tab, gdy ukryty; 56 px desktop / 48 px mobile; `env(safe-area-inset-*)`. Tylko transform/opacity, CLS 0. Reduced motion: Hum pojawia się w miejscu bez ruchu. Bez JS: statyczny Hum w hero + zwykły link „Wróć na górę" w stopce.
4. **Apple Calendar i Apple Mail** używają loga Apple (Simple Icons, CC0), nazwa aplikacji zostaje tekstem.
5. **llama.cpp: oficjalne logo ZNALEZIONE** w `github.com/ggml-org/llama-brand` (nie w `media/` repo llama.cpp). Użyte w karcie modelu, w dwóch wariantach motywu (`#111111` / `#FAFAFA`). Licencja **CC BY-NC 4.0** + `BRAND-USAGE.md` (zgoda na odtwarzanie, także komercyjne, do wskazywania llama.cpp; bez zmiany kształtu i bez sugerowania poparcia). **Wymagana atrybucja** („llama.cpp logo: github.com/ggml-org/llama-brand") jeszcze nie jest na żadnej stronie.
6. **Loga w kolorach marek** domyślnie (Google, Microsoft, Slack wielokolorowe; Claude, Linear, Jira, Zoom w kolorze marki, z dwoma lekkimi tintami dla kontrastu 3:1). Marki czarno-białe (OpenAI, Notion, Apple, Ollama, OpenCode, llama.cpp) mają warianty zależne od motywu (~17:1). Hover: lekki lift/glow. `LOGOS.md`, `manifest.json`, `logos.css` opisują zgodność z wytycznymi (oryginalne kolory = zgodna opcja domyślna).

## Pliki

- Zrzuty i wideo: `docs/redesign/prototypes/v7/screens/g3g/` (desktop 1440 jasny/ciemny i mobile 390: 7 kadrów podróży, `journey-{desktop,mobile}-{light,dark}.webm`, sekcje logo, hover; kadry reduced-motion).
- Dodatkowo kadry z autora: `screens/final/3g-*.png`.

## Lighthouse (mobile, mediana z 3, v13.6)

Performance / A11y / BP / SEO = **100 / 100 / 100 / 100**, FCP=LCP ≈1,1 s, TBT 0, **CLS 0** (także podczas całej podróży w górę i w dół). Transfer 72 KB, `index.html` 283 KB. Review potwierdził niezależnie; 0 błędów konsoli, 0 zapytań zewnętrznych.

## Otwarte pytania

1. **llama.cpp: licencja CC BY-NC.** Zgoda w `BRAND-USAGE.md` obejmuje użycie referencyjne, ale potrzebna decyzja właściciela i dodanie atrybucji na stronie credits/legal przed `SITE_LIVE`.
2. **Mobile:** przycisk 48 px podczas scrolla częściowo zakrywa prawy brzeg kart (poza końcem strony). Zaakceptować, czy chować go podczas scrolla w dół?
3. **`viewport-fit=cover`** nie jest ustawione, więc safe-area wynosi dziś 0.
4. Wielokolorowe loga pochodzą z kolekcji svgl; przed startem rozważyć oficjalne zestawy marek. Apple: wytyczne ograniczają logo do odniesień do produktów Apple.
5. Nie testowano Safari, Firefoksa, realnych urządzeń ani VoiceOver. Linki nadal `#`.
