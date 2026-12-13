# Bramka G2: prototypy i maskotka (faza 3)

Gałąź `feat/redesign-prep`, lokalnie, bez pushu i bez PR. Data: 2026-12-11. Wszystkie pliki otwierasz w przeglądarce (jeden plik HTML, bez zewnętrznych zapytań, motyw: system/jasny/ciemny).

## Prototypy strony głównej (EN)

Ta sama paleta, tokeny i copy; różni się kompozycja. Lighthouse mobile (lokalny serwer, mediana 5 uruchomień, przy dużym obciążeniu maszyny bywały odchyły), CLS 0 we wszystkich, axe bez naruszeń.

| Wariant                          | Plik                                                                              | Kluczowe ekrany                                                                                                                                     | Perf / A11y / BP / SEO | LCP       |
| -------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------- |
| **v6a** okno aplikacji jako hero | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6a/index.html | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6a/screens/desktop-light-fold.png, desktop-dark-full.png, mobile-light-full.png | 100 / 100 / 100 / 100  | 1,07 s    |
| **v6b** oś czasu spotkania       | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6b/index.html | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6b/screens/desktop-light-fold.png, desktop-light-full.png, mobile-dark-fold.png | 100 / 100 / 100 / 100  | 0,87 s    |
| **v6c** kolejne okna produktu    | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6c/index.html | /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/prototypes/v6c/screens/desktop-light-fold.png, desktop-dark-full.png, mobile-light-full.png | 100 / 100 / 100 / 100  | ok. 1,0 s |

Notatki i uzasadnienia: `NOTES.md` w każdym folderze. Recenzja: REVIEW-phase3.md (5 blokad dotyczących copy; w v6a i v6b poprawiłem teksty ręcznie, zrzuty sprzed zmian tekstu; w v6c poprawione przez agenta; fixture akcji w hero zostaje decyzją produktową).

## Maskotka (4 koncepty, płaski SVG, 6 póz każdy, wszystkie ≤ 20 ścieżek i ≤ 4 KB gzip)

Arkusz: /Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/mascot/sheet.html (PNG: sheet-light.png, sheet-dark.png), opis: mascot/CONCEPTS.md.

- **A Signal:** pierścień aplikacji z "głosem" w znakach na zewnątrz. Najlżejszy, ale pozy mało różnią się kształtem przy 32 px.
- **B Iris:** pierścień jako oko, rdzeń jako źrenica patrzy tam, gdzie praca. 1:1 ze stanami pierścienia; rekomendowany przez agenta, z tą samą wadą czytelności przy 32 px.
- **C Lintel:** nadproże z wysuniętą belką, kropka czeka na progu. Najlepsza historia nazwy, czyta się kształtem; odchodzi od wspólnego glifu.
- **D Tile:** stworek z kwadratu ikony, pierścień jako antena. Czytelny, ale blisko anty-referencji (zbyt "maskotkowy").

## Fakty z aplikacji, które zmieniają copy (/Users/mikolaj/Projects/lintel/lintel-web/docs/redesign/FACTS-app.md)

- **Audio:** domyślnie nagranie jest usuwane po transkrypcji (zaszyfrowane do tego czasu); opcja "Keep recordings" trzyma je zaszyfrowane 30 dni. Claim `record-audio-deleted` przepisać na to zdanie; onboarding aplikacji do poprawki.
- **Konektory akcji:** w kodzie aplikacji nie ma żadnego (tylko spec; faza 2 to szkic maila, kalendarz Maca, .ics). Strona nie może pokazywać Gmaila/Jiry/Slacka jako dostępnych; hero w trzech prototypach to fixture, do wydania potrzebny "Coming soon" albo wersja bez nazw usług.
- **Modele:** wydane są modele lokalne i Claude Code (własne konto użytkownika, wybór w ustawieniach = zgoda, bez okna). OpenCode i ChatGPT to tylko kierunek, nie zobowiązanie ("next").
- **no-bot** i **speakers** potwierdzone (speakers: sugerowane imię potwierdza użytkownik; w aplikacji EN bywa polskie "Mówca", nie używać tych zrzutów).
- **"Nothing is sent anywhere"** kłóci się z akcjami i z Claude; nie używać. "Lintel asks first" jest nieprawdziwe.

## Rekomendacja

**v6a jako główny kierunek** (dowód produktu na pierwszym ekranie, LCP to H1, wynik 100), ale zobacz v6c: ma najwierniejsze okno aplikacji i najbardziej poprawne copy, więc jego sformułowania przenieść do v6a, a okno z zakładkami v6c użyć na stronach funkcji. v6b jako sekcja 2 (oś czasu). Maskotka: **B Iris** jako kierunek, ale przy 32 px wybrać między **C** a poprawionym **B**; decyzja wizualna po obejrzeniu arkusza. Przed publikacją: rozstrzygnąć, jakie konektory są w premierze (fixture w hero).
