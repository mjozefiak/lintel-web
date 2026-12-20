# Próba ręczna przed startem

Ta próba, jedna sesja na wydanym DMG, zastępuje osobne uruchamianie pozycji z [manual-checks-before-launch.md](manual-checks-before-launch.md), a `verifiedIn` wskazuje wiersz z wynikiem próby dla claimów w `content/claims.ts` (i do `native.verifiedIn` nazw w `content/catalog.ts`).

Status: **otwarta**. Próba niczego nie dodaje do listy wymagań: każdy krok pochodzi z pozycji 1 do 15 tamtego pliku (tabela „pozycja → krok” jest niżej), a to, czego nie da się zrobić w tej sesji, jest w osobnych sekcjach na końcu. Wyjątek: sekcja „Aktualizacja i uprawnienia” pochodzi z warunku z lintel #408 (i #497), nie z tamtego pliku.

**Kiedy: próba ma się odbyć RAZ, na NAJBLIŻSZEJ becie, która idzie na start strony, a NIE na `v0.1.0-beta.2`** (decyzja L0 z 2026-12-18). `verifiedIn` dostaje wtedy tag tej bety (`vX.Y.Z-beta.N | manual: <id-wyniku>`), nie `v0.1.0-beta.2`. Nie rób próby na beta.2 „na zapas”: wynik nie zadziała dla późniejszej bety. Dowód z testu aplikacji ma postać `v0.1.0-beta.2 | test: Tests/Zestaw/FeatureTests.swift`. Plik na tagu jest dowodem tylko faktu, który bezpośrednio stanowi, np. `v0.1.0-beta.2 | file: LICENSE :: "MIT License"` z `statedBy: 'file'`. Claim strony ma odwołanie `site | test: tests/e2e/smoke.spec.ts :: "sets no cookies [site-no-trackers]"` lub `site | content: docs/example.md :: "dokładny fragment"`; wdrożony commit i zielone CI wpisz do PR.

## Czas

Ok. **40 minut pracy rąk** (czasy przy krokach sumują się do 37, reszta to zapas na przełączanie się między programami) plus czekanie na transkrypty. Przy pierwszym podejściu licz godzinę. Przygotowanie (poniżej) jest poza tym czasem, tak samo sekcja „Aktualizacja i uprawnienia” (ok. 15 minut, osobno).

## Zanim zaczniesz (ok. 10 minut)

- **Osobne konto macOS albo osobny Mac**, na którym nie ma niczego Twojego. Nie rób tego na swoim koncie ani ze swoimi spotkaniami, pocztą czy hasłami.
- **DMG z wydania** (GitHub Releases, `mjozefiak/lintel`), nie z własnego buildu. Zapisz, którą wersję instalujesz: najbliższą betę, która idzie na start strony (nie `v0.1.0-beta.2`).
- **Tylko fikcyjna treść**: zmyślone imiona, zmyślone hasło, zmyślone ustalenia. Dwie osoby, które zgodziły się na nagranie (druga i trzecia), jedna na drugim urządzeniu, trzecia obok Ciebie albo na trzecim urządzeniu: trzeba trzech różnych głosów.
- **Drugie urządzenie** z Zoomem, Google Meet w przeglądarce i Microsoft Teams, zalogowane na kontach testowych; na tym Macu te same trzy programy.
- **Monitor sieci**, który pokazuje, z jakimi adresami łączy się aplikacja (dowolny, z listą połączeń według programu). Włącz go **przed pierwszym uruchomieniem Lintela** i zostaw do końca próby.
- **Menedżer haseł z wtyczką w przeglądarce**, z jednym zmyślonym hasłem.
- **Folder testowy** `lintel-proba` w katalogu domowym, pusty.
- Interfejs aplikacji ustaw na **angielski** (pozycja 4 sprawdza etykiety w angielskim interfejsie).
- Do repozytorium, ticketu ani PR-a nie trafiają nagrania, transkrypty ani zrzuty z treścią aplikacji (repozytoria są publiczne). Do wyniku wystarczy TAK/NIE i jedno zdanie, co zobaczyłeś.

Przy każdym pytaniu wpisz **TAK** albo **NIE**. Przy NIE dopisz jedno zdanie, co dokładnie się stało.

## Kroki

### Krok 1 (3 min): czysty start. Pozycje 1 i 9, początek

**Zrób:** monitor sieci już działa. Włącz stoper, otwórz DMG, przeciągnij Lintela do Programów, uruchom i zatrzymaj stoper na ekranie powitalnym. Na ekranie powitalnym sprawdź wybór skrótu: Lintel ma własny indeks, a ⌘Spacja jest opcjonalnym zastąpieniem Spotlight; gdy Spotlight zajmuje ⌘Spację, ekran powitalny proponuje ⌃⌥Spację. Po wyborze ⌘Spacja sprawdź, że skrót otwiera Lintela, a potem wybierz ⌃⌥Spacja i sprawdź, że ten skrót też otwiera Lintela. Przejdź ekran powitalny. Gdy aplikacja zapyta o sprawdzanie aktualizacji, odpowiedz **Nie**. Potem pobierz modele, o które poprosi aplikacja (do rozpoznawania mowy i do notatek; kroki 4 i 5 ich potrzebują), z włączonym monitorem. **Pobieranie trwa poza tymi 3 minutami i poza 40 minutami próby** (to gigabajty, czas zależy od łącza), więc zacznij je i poczekaj na koniec, zanim pójdziesz dalej. **Nie wybieraj żadnego modelu chmurowego ani Claude** (do kroku 8).

**Zobacz i wpisz:**

- 1a. Nie było ostrzeżenia o niezweryfikowanym twórcy: TAK / NIE
- 1b. Nic nie prosiło o konto ani logowanie: TAK / NIE
- 1c. Aplikacja zapytała o aktualizacje, zanim cokolwiek sprawdziła: TAK / NIE
- 1d. W monitorze sieci Lintel nie połączył się z serwerem aktualizacji ani z niczym innym przed odpowiedzią i po odpowiedzi Nie (poza pobraniem modeli z 1e): TAK / NIE
- 1e. Pobieranie modeli ruszyło dopiero po Twoim kliknięciu: TAK / NIE
- 1f. Uzyskanie instalatora nic nie kosztuje, a pierwszy start nie wymaga konta ani subskrypcji: TAK / NIE
- 1g. Od otwarcia DMG do ekranu powitalnego (z przeciągnięciem do Programów) minęło mniej niż minuta: TAK / NIE (zapisz zmierzony czas)
- 1h. Ekran powitalny pozwala wybrać ⌘Spacja albo ⌃⌥Spacja: TAK / NIE
- 1i. Lintel ma własny indeks, a ⌘Spacja zastępuje Spotlight tylko po Twoim wyborze (bez oddania skrótu Spotlight działa dalej): TAK / NIE
- 1j. Gdy Spotlight zajmuje ⌘Spację, ekran powitalny proponuje ⌃⌥Spację: TAK / NIE
- 1k. Po wyborze ⌘Spacja, a potem ⌃⌥Spacja, każdy skrót otwiera Lintela: TAK / NIE

Zapisz wersję i build z okna „About” aplikacji. Architekturę i minimum macOS potwierdzają osobne claimy `requirements-processor` i `requirements-system`. Uzasadnienie w FAQ (panel i modele) wymaga osobnego dowodu w LIN-121.

### Krok 2 (3 min): wyszukiwanie plików. Pozycja 15 (do potwierdzenia na wydaniu)

_Dla `files` trzeba potwierdzić cały tekst: wyszukiwanie tylko po nazwach, świeżość indeksu i otwieranie folderów przez `~/`. Zapisz wynik wszystkich prób albo użyj kompletnego zestawu testów na opublikowanym tagu._

**Zrób:** w Ustawieniach włącz dodatek Pliki (na nowej instalacji jest wyłączony). W `lintel-proba` zrób trzy pliki: `lantern-note.txt` ze słowem `zebrafinch` tylko w środku i dwa inne dowolne. Wyszukaj `zebrafinch`, potem `lantern`, potem wpisz `~/` i otwórz `lintel-proba`. Gdy aplikacja działa, dodaj w tym folderze czwarty plik `harbor-list.txt` i wyszukaj `harbor`.

**Zobacz i wpisz:**

- 2a. `zebrafinch` (słowo tylko w treści) niczego nie znajduje: TAK / NIE
- 2b. `lantern` znajduje plik `lantern-note.txt`: TAK / NIE
- 2c. `~/` wylistowuje foldery i da się wejść do `lintel-proba`: TAK / NIE
- 2d. Nowy plik `harbor-list.txt` pojawił się w wynikach bez restartu aplikacji: TAK / NIE

### Krok 3 (2 min): schowek. Pozycja 7

**Zrób:** w Ustawieniach włącz dodatek Schowek (też wyłączony na nowej instalacji). Skopiuj **zmyślone** hasło raz z samego menedżera haseł (jego aplikacji), raz z jego wtyczki w przeglądarce. Otwórz historię schowka.

**Zobacz i wpisz:**

- 3a. Hasło skopiowane z aplikacji menedżera **trafiło** do historii: TAK / NIE
- 3b. Hasło skopiowane z wtyczki w przeglądarce **trafiło** do historii: TAK / NIE

(To nie jest pytanie „czy działa”. Zapisz dokładnie, które z dwóch trafiło. Strona mówi dziś tylko, że Lintel pomija hasła ukryte przez menedżer haseł, a nie że hasło „nigdy” się nie zapisuje; zdanie przestaje być prawdziwe, gdy hasło, które menedżer faktycznie ukrywa, mimo to trafi do historii.)

### Krok 4 (5 min): dyktowanie bez wybranego dostawcy. Pozycje 5 (dyktowanie), 6, 9

**Zrób:** w Ustawieniach dyktowania ustaw własny skrót (inny niż domyślny ⌥ Space). Przytrzymaj go i podyktuj po polsku zdanie: „Yyy, spotkanie jest we wtorek, nie, w środę o dziesiątej.” Zrób to w trzech programach: natywnym (Notatki lub TextEdit), w polu tekstowym w przeglądarce i w programie Electron (np. Visual Studio Code). Potem stuknij ten sam skrót i powiedz krótkie zdanie. Podczas jednego dyktowania, po anulowaniu kolejnego (Esc) i po dyktowaniu zakończonym błędem (np. z niedostępnym mikrofonem) zajrzyj do folderu danych i folderu tymczasowego Lintela: nie może tam być pliku z dźwiękiem dyktowania. Potem w Ustawieniach dyktowania ustaw porządkowanie na **Off**, powtórz jedno dyktowanie, ustaw **Light**, powtórz. Po uporządkowaniu użyj skonfigurowanego skrótu do surowego zapisu. Na koniec podyktuj jedno zdanie po angielsku i jedno po polsku na każdym z dwóch modeli mowy (przełącz model w Ustawieniach). Nie wybieraj jeszcze Standard (potrzebuje modelu, serwera albo Claude; krok 10).

**Zobacz i wpisz:**

- 4a. Tekst wylądował przy kursorze w programie natywnym: TAK / NIE
- 4b. …w przeglądarce: TAK / NIE
- 4c. …w programie Electron: TAK / NIE
- 4d. Dyktowania są w historii (wpis w Notatkach): TAK / NIE
- 4e. Off zostawia tekst tak, jak powiedziałeś (z „yyy”): TAK / NIE
- 4f. Light usuwa „yyy”, a „we wtorek, nie, w środę” zostawia: TAK / NIE
- 4g. Zdania PL i EN są czytelne na pierwszym modelu mowy: TAK / NIE
- 4h. Zdania PL i EN są czytelne na drugim modelu mowy: TAK / NIE
- 4i. Własny skrót ustawiony w Ustawieniach działa po przytrzymaniu: TAK / NIE
- 4j. Ten sam skrót działa po stuknięciu: TAK / NIE
- 4k. Dźwięk dyktowania nie pojawił się na dysku w trakcie dyktowania, po anulowaniu ani po błędzie: TAK / NIE
- 4l. Skrót do surowego zapisu zwraca niewyczyszczony transkrypt po uporządkowaniu: TAK / NIE

### Krok 5 (5 min): główna rozmowa w Zoomie. Pozycje 2, 3, 4, 5, 8, 9 (część „spotkanie”), 11

**Zrób:** zaproś na Zoomie drugą i trzecią osobę. W Lintelu włącz nagrywanie spotkania (z paska menu). Od tej chwili obserwuj ekran Lintela i listę uczestników na drugim urządzeniu. Potem:

1. Każda z trzech osób mówi: „Mam na imię …” (zmyślone imiona).
2. Ty mówisz po polsku 3 zdania, druga osoba po angielsku 3 zdania.
3. Trzecia osoba mówi jedno zdanie mieszane, np. „Wyślemy ofertę do klienta do środy, ok?”.
4. Ktoś mówi ustalenia: „Anna wyśle ofertę do wtorku. Piotr przygotuje budżet.”
5. Zatrzymaj nagrywanie. Poczekaj na koniec transkrypcji (krok 6).

**Zobacz i wpisz:**

- 5a. Na początku nagrania Lintel pokazał przypomnienie z tekstem „Tell the participants you are recording” i przyciskiem „Copy message”: TAK / NIE
- 5b. Na drugim urządzeniu lista uczestników się nie zmieniła (nie dołączył żaden bot): TAK / NIE

### Krok 6 (4 min): po rozmowie, transkrypt i notatki. Pozycje 2, 4, 5, 8, 11

**Zrób:** po zakończeniu transkrypcji otwórz transkrypt i notatki tej rozmowy. Sprawdź, że każdy punkt notatek zgadza się z tym, co padło w nagraniu, i przejdź po każdym punkcie do momentu w rozmowie. Porównaj okno Notatek z oknem na stronie głównej. Zajrzyj do folderu z nagraniem tej rozmowy (miejsce, w którym aplikacja go trzyma; jeśli nie wiesz, gdzie, wpisz „nie znalazłem”).

**Zobacz i wpisz:**

- 6a. Transkrypt zawiera obie strony: Twój mikrofon i obu rozmówców: TAK / NIE
- 6b. Trzy głosy są rozdzielone, imiona się zgadzają; zapisz też, jakie etykiety widzisz w angielskim interfejsie („Ja”, „Inni”, „Mówca N” po polsku?): TAK / NIE
- 6c. Polski fragment jest użyteczny: TAK / NIE
- 6d. Angielski fragment jest użyteczny: TAK / NIE
- 6e. Zdanie mieszane jest użyteczne (strona mówi „nawet w jednym zdaniu”): TAK / NIE
- 6f. Każdy punkt notatek zgadza się z nagraniem i prowadzi do momentu, w którym padł: TAK / NIE
- 6g. Okno Notatek wygląda tak jak okno na stronie: TAK / NIE
- 6h. Folder z nagraniem zniknął, gdy gotowy był **transkrypt** (nie czekając na notatki): TAK / NIE

### Krok 7 (1 min): sieć po całej lokalnej części. Pozycje 9, 14 (część „bez wyboru nic nie wychodzi”)

**Zrób:** zanim cokolwiek wybierzesz, spójrz na monitor sieci: co robił Lintel od kroku 1.

**Zobacz i wpisz:**

- 7a. Nie ruszył żaden proces dostawcy (np. `claude`) i Lintel nie połączył się z niczym poza pobraniem modelu po Twoim kliknięciu: TAK / NIE (ruch samego Zooma nie jest Lintela)

### Krok 8 (2 min): wybór modelu chmurowego. Pozycja 14, ustawienie

**Zrób:** w Ustawieniach wybierz model chmurowy (Claude Code, na własnym koncie testowym) dla notatek ze spotkań, a osobno dla porządkowania dyktowania. Od teraz monitor sieci pokazuje ruch do dostawcy; zapisz, ile danych idzie przy każdym kroku.

### Krok 9 (3 min): Google Meet, krótka rozmowa. Pozycje 2, 12, 14 (notatki)

**Zrób:** w przeglądarce rozpocznij rozmowę w Google Meet z drugą osobą na drugim urządzeniu, włącz nagrywanie w Lintelu, powiedzcie po 3 zdania, zatrzymaj. Poczekaj na transkrypt i notatki.

**Zobacz i wpisz:**

- 9a. Lista uczestników na drugim urządzeniu się nie zmieniła: TAK / NIE
- 9b. Transkrypt zawiera obie strony: TAK / NIE
- 9c. Notatki powstały na wybranym modelu chmurowym: TAK / NIE
- 9d. Do dostawcy poszedł tylko tekst, nigdy dźwięk (w monitorze kilobajty, nie megabajty): TAK / NIE

### Krok 10 (2 min): Standard z chmurą. Pozycje 6, 14 (dyktowanie)

**Zrób:** ustaw porządkowanie dyktowania na **Standard** z wybranym modelem chmurowym i podyktuj to samo zdanie z „yyy” i poprawką.

**Zobacz i wpisz:**

- 10a. Standard wyjmuje wycofaną część („we wtorek, nie,”) i zostaje „w środę o dziesiątej”: TAK / NIE
- 10b. Do dostawcy poszedł tylko tekst, nigdy dźwięk: TAK / NIE

### Krok 11 (3 min): Microsoft Teams, krótka rozmowa. Pozycje 2, 13

**Zrób:** w programie Teams rozpocznij rozmowę z drugą osobą, włącz nagrywanie w Lintelu, powiedzcie po 3 zdania, zatrzymaj.

**Zobacz i wpisz:**

- 11a. Lista uczestników na drugim urządzeniu się nie zmieniła: TAK / NIE
- 11b. Transkrypt zawiera obie strony: TAK / NIE

### Krok 12 (4 min): druga czysta instalacja, odpowiedź Tak. Pozycja 9

**Zrób:** na **drugim czystym koncie** macOS (albo na drugim Macu) zainstaluj ten sam DMG z włączonym monitorem sieci od pierwszego uruchomienia. Gdy aplikacja zapyta o aktualizacje, odpowiedz **Tak**. Pobierz model mowy, o który poprosi aplikacja (poza czasem kroku), i użyj aplikacji krótko (jedno dyktowanie).

**Zobacz i wpisz:**

- 12a. Przed odpowiedzią nie było sprawdzania aktualizacji: TAK / NIE
- 12b. Po odpowiedzi Tak pojawiło się sprawdzanie aktualizacji: TAK / NIE
- 12c. Poza tym i pobraniem modelu po kliknięciu nic z Maca nie wyszło: TAK / NIE

Sumy czasów kroków: 3 + 3 + 2 + 5 + 5 + 4 + 1 + 2 + 3 + 2 + 3 + 4 = 37 minut, plus zapas na przełączanie się między aplikacjami ≈ 40.

## Aktualizacja i uprawnienia (warunek z lintel #408)

**Skąd:** właściciel zgodził się 2026-12-18 scalić lintel #408 bez sprawdzenia na dwóch podpisanych wersjach, pod warunkiem że to sprawdzenie przejdzie przed najbliższą betą: ten sam designated requirement w obu wersjach, a Dostępność i Pełny dostęp do dysku przeżywają aktualizację. Ten sam warunek, „że zgody Maca przetrwały aktualizację”, dotyczy lintel #497 (właściciel, 2026-12-19). To nie jest claim na stronie, tylko warunek bety, więc nie ma wiersza w `content/claims.ts`; wynik (TAK/NIE, wersje, data) zapisz tak jak resztę próby.

**Zanim zaczniesz:** **czyste konto macOS albo Mac**, na którym Lintel nie miał jeszcze żadnych zgód (macOS trzyma część zgód dla konta, a część dla całego Maca, więc gdy Lintel już je miał, usuń go z trzech list w Ustawieniach systemowych przed krokiem 1; inaczej wynik nic nie znaczy). Dwa DMG z GitHub Releases: **poprzednia beta** (ostatnia opublikowana przed tą, którą próbujesz; dziś `v0.1.0-beta.2`) i **najbliższa beta**, ta sama co w krokach 1 do 12. Do tego sekcja nie potrzebuje monitora sieci ani drugiej osoby.

**Zrób:**

1. Zainstaluj **poprzednią betę** (przeciągnij do Programów), uruchom, przejdź ekran powitalny. Zapisz wersję i build z okna „About”.
2. Nadaj jej trzy zgody: **Mikrofon**, **Dostępność** i **Pełny dostęp do dysku** (Ustawienia systemowe, Prywatność i ochrona; aplikacja prosi o część z nich sama, gdy użyjesz dyktowania albo nagrania). Upewnij się, że wszystkie trzy są włączone dla Lintela, i użyj dyktowania raz, żeby mikrofon i skrót globalny na pewno działały.
3. W Terminalu: `codesign -d -r- /Applications/Lintel.app`. Zapisz linię z `designated =>` (dokładnie, bez zmian).
4. Zamknij Lintela i **zaktualizuj do najbliższej bety**. Zrób to tak, jak zrobi użytkownik: z poziomu aplikacji (aktualizacja), jeśli feed `/appcast.xml` oferuje tę betę. Jeśli nie oferuje, przeciągnij nowy DMG do Programów nad starą wersją i zapisz, że tak było (to inna droga niż aktualizacja z aplikacji).
5. Uruchom zaktualizowanego Lintela. Zapisz wersję i build z „About”. Powtórz `codesign -d -r- /Applications/Lintel.app` i porównaj linię `designated =>` z krokiem 3.

**Zobacz i wpisz:**

- U1. Linia `designated =>` jest **identyczna** przed i po aktualizacji: TAK / NIE
- U2. Po aktualizacji macOS nie poprosił ponownie o **Mikrofon**, a dyktowanie nagrywa od razu: TAK / NIE
- U3. **Dostępność** jest nadal włączona dla Lintela w Ustawieniach systemowych, a skrót globalny działa bez ponownego przyznawania zgody: TAK / NIE
- U4. **Pełny dostęp do dysku** jest nadal włączony dla Lintela w Ustawieniach systemowych: TAK / NIE
- U5. Aplikacja nie pokazuje braku uprawnień ani prośby o ich ponowne przyznanie (panel uprawnień w Ustawieniach aplikacji pokazuje wszystkie trzy jako przyznane): TAK / NIE

Przy NIE zapisz, której zgody brakuje i czy macOS poprosił o nią ponownie. NIE w którymkolwiek z U1 do U5 oznacza, że warunek z #408 nie jest spełniony: zgłoś to, zanim beta pójdzie na start strony.

## Minimum: co zrobisz sam, a co wymaga drugiej osoby

Próbę da się podzielić na **dwie części**, żeby nie czekać na ludzi z całością. Kryterium nie jest to, w którym kroku pytanie stoi, tylko to, czego jego warunek potrzebuje: **innego głosu** albo **drugiego urządzenia z listą uczestników**. („Druga osoba” to jedna osoba poza Tobą z drugim urządzeniem, „dwie osoby” to dwie poza Tobą, bo pozycja 4 potrzebuje trzech głosów.) Tabela odnosi się do pozycji 1 do 15 z [manual-checks-before-launch.md](manual-checks-before-launch.md).

| Pozycja (plik wymagań)     | Sam albo we dwoje | Krok próby i dlaczego                                                                                                       |
| -------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1 Czysty start             | sam               | 1 (1a, 1b)                                                                                                                  |
| 2 Bez bota                 | druga osoba       | 5 (5b), 9 (9a), 11 (11a): trzeba listy uczestników na drugim urządzeniu                                                     |
| 3 Zgoda na nagranie        | sam               | 5a na nagraniu solo: przypomnienie pojawia się na początku każdego nagrania, nie potrzebuje rozmówców                       |
| 4 Rozmówcy                 | dwie osoby        | 6 (6b): trzy głosy; spotkanie > 90 minut („Osobno”) też z kilkoma głosami                                                   |
| 5 Języki                   | sam               | 4 (4g, 4h) i 6c, 6d, 6e na nagraniu solo: po polsku, po angielsku i jedno zdanie mieszane mówisz sam                        |
| 6 Dyktowanie               | sam               | 4 (4a do 4f), 10 (10a)                                                                                                      |
| 7 Schowek                  | sam               | 3 (3a, 3b)                                                                                                                  |
| 8 Nagranie i notatki       | sam               | 6f, 6g, 6h na nagraniu solo                                                                                                 |
| 9 Sieć                     | sam               | 1 (1c, 1d, 1e), 7 (7a), 12 (12a, 12b, 12c)                                                                                  |
| 11 Zoom                    | druga osoba       | 5 i 6 (6a): transkrypt ma zawierać Twój mikrofon i rozmówcę                                                                 |
| 12 Google Meet             | druga osoba       | 9 (9b)                                                                                                                      |
| 13 Microsoft Teams         | druga osoba       | 11 (11b)                                                                                                                    |
| 14 Model chmurowy          | sam               | 7 (7a), 8, 10 (10b); pytania 9c i 9d zadaj nagraniu solo po kroku 8 (pozycja 14 każe nagrać krótkie spotkanie, nie rozmowę) |
| 15 Pliki                   | sam               | 2 (2a do 2d)                                                                                                                |
| Aktualizacja i uprawnienia | sam               | sekcja wyżej (U1 do U5)                                                                                                     |

**Część A, sam (ok. 27 minut kroków, ok. 15 minut aktualizacji, pobieranie modeli osobno):** kroki 1, 2, 3, 4 i 12, sekcja „Aktualizacja i uprawnienia” oraz **nagranie solo** (ok. 5 minut): włącz nagrywanie z paska menu, powiedz po polsku 3 zdania, po angielsku 3 zdania i jedno zdanie mieszane, zatrzymaj, poczekaj na transkrypt i notatki i odpowiedz na 5a oraz 6c do 6h (6a i 6b potrzebują rozmówców). Zrób krok 7, a potem krok 8 (wybór modelu chmurowego). Po kroku 8 wygeneruj ponownie notatki z tego samego nagrania solo. Zrób krok 10, a na koniec odpowiedz na 9c i 9d na podstawie ponownie wygenerowanych notatek.
**Część B, z ludźmi (ok. 15 minut):** kroki 5, 6 (tylko 6a i 6b), 9 (9a i 9b) i 11. Pytania 5b, 6a, 6b, 9a, 9b, 11a i 11b nie da się zamknąć bez drugiego urządzenia albo innych głosów.

Warunki podziału: (1) w części A kolejność jest sztywna: nagranie solo, krok 7, krok 8, ponowne wygenerowanie notatek, krok 10. Pytanie 7a dotyczy całej części lokalnej i musi paść przed wyborem modelu chmurowego; (2) część B robisz na tej samej instalacji po A, z wybranym modelem chmurowym, co nie zmienia jej pytań (lista uczestników, obie strony w transkrypcie, trzy głosy); (3) pozycja 9 zamyka się w części A. Krok 12 jest na drugim koncie i wchodzi do części A bez zmian.

## Pozycja → krok próby

Pozycje to wiersze 1 do 15 z [manual-checks-before-launch.md](manual-checks-before-launch.md), sekcja o słowniku i dwa elementy z decyzji L0 z 2026-12-18 (`consent-reminder`, test `files`; test przeszedł z kodem beta.2, ale nie ma go na wydanym tagu). Żadna nie jest pominięta.

| Pozycja (plik wymagań)                                 | Claimy / nazwy                                                                                        | Krok próby i pytania                                                                                                          |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1 Czysty start                                         | `no-account`, `free-mit`, `download-price`, `requirements`, `install-duration`, `spotlight-shortcuts` | Krok 1 (1a, 1b, 1f do 1k). Fakty systemu i procesora potwierdzają pliki na tagu. FAQ o panelu i modelach nadal wymaga dowodu. |
| 2 Bez bota na spotkaniu                                | `no-bot`, `record`                                                                                    | Kroki 5 (5b), 9 (9a), 11 (11a); nagranie: 6a                                                                                  |
| 3 Przypomnienie o zgodzie                              | `consent-reminder`                                                                                    | Krok 5 (5a)                                                                                                                   |
| 4 Rozmówcy                                             | `speakers`                                                                                            | Krok 6 (6b); spotkanie dłuższe niż 90 minut: sekcja „Osobno”                                                                  |
| 5 Języki                                               | `languages`                                                                                           | Kroki 4 (4g, 4h), 6 (6c, 6d, 6e)                                                                                              |
| 6 Dyktowanie                                           | `dictate`, `tidy-up`, `dictation-audio-memory`, `dictation-raw-shortcut`, `dictation-trigger`         | Kroki 4 (4a do 4l), 10 (10a)                                                                                                  |
| 7 Schowek                                              | `clipboard`                                                                                           | Krok 3 (3a, 3b)                                                                                                               |
| 8 Nagranie i notatki                                   | `record-audio-deleted`, `record-points-checked`, `hero-notes`                                         | Krok 6 (6f, 6g, 6h)                                                                                                           |
| 9 Sieć                                                 | `network-housekeeping`, `local-first`                                                                 | Kroki 1 (1c, 1d, 1e), 7 (7a), 12 (12a, 12b, 12c); ruch w krokach 4 i 5 widzi monitor                                          |
| 10 Strona po wdrożeniu                                 | `site-no-trackers`                                                                                    | Poza próbą: sekcja „Czeka na wdrożenie strony”                                                                                |
| 11 Zoom                                                | `capture-zoom`                                                                                        | Krok 5 i 6 (6a)                                                                                                               |
| 12 Google Meet                                         | `capture-google-meet`                                                                                 | Krok 9 (9b)                                                                                                                   |
| 13 Microsoft Teams                                     | `capture-microsoft-teams`                                                                             | Krok 11 (11b)                                                                                                                 |
| 14 Prawdziwy model chmurowy                            | `cloud-models` (claim z PR #27)                                                                       | Kroki 7 (7a), 8, 9 (9c, 9d), 10 (10b)                                                                                         |
| 15 Wyszukiwanie plików                                 | `files` (`unreleased`)                                                                                | Krok 2 (2a do 2d), do czasu testu na wydanym tagu                                                                             |
| Aktualizacja i uprawnienia (warunek lintel #408, #497) | brak claimu, warunek bety                                                                             | Sekcja „Aktualizacja i uprawnienia” (U1 do U5)                                                                                |
| Sekcja „Before the app sends the dictionary” (słownik) | brak (warunek wstępny, nie sprawdzenie)                                                               | Poza próbą: sekcja „Czeka na zmianę aplikacji”                                                                                |
| Test: treść pliku nie trafia do indeksu (decyzja L0)   | `files`                                                                                               | Napisany i uruchomiony z kodem tego tagu (lintel#505), pliku nie ma na tagu                                                   |
| `site-motion`                                          | `site-motion`                                                                                         | Poza próbą: nie jest ręcznym sprawdzeniem; czeka na przycisk Pauza i krok 06c                                                 |
| Poza tabelą (LIN-121)                                  | `notes-retention`                                                                                     | Poza próbą: LIN-121 (zmiana retencji, edytowane notatki i historia wersji)                                                    |
| Poza tabelą (LIN-121)                                  | `launcher-panel`                                                                                      | Poza próbą: LIN-121 (panel otwierany skrótem: aplikacje, pliki i schowek)                                                     |

## Po próbie: co wpisać do `verifiedIn`

1. Zbierz odpowiedzi TAK/NIE oraz datę i tag najbliższej bety. Do regionu wyników wpisz jeden wiersz PASS na każdy zestaw pytań, który przeszedł w całości.
2. Claim przechodzi na `shipped` (nazwa katalogowa: `native.status: 'shipped'`), gdy **wszystkie** jego pytania z tabeli niżej to TAK; `verifiedIn` zaczyna się od tagu tej bety, np. `vX.Y.Z-beta.N | manual: <id-wyniku>`. Wiersz w regionie wyników podaje ten sam tag, datę i opis pełnego sprawdzenia. Otwarte dowody są w Linear LIN-121.
3. Gdy tekst strony przeczy temu, co zobaczyłeś (np. „even in one sentence”, „every point links to the moment it was said”, „Skips passwords hidden by a password manager”, „Deleted after transcription by default”), najpierw zmienia się tekst (decyzja właściciela), dopiero potem claim idzie na `shipped`. Wynik próby jest dowodem do tej decyzji.

| Claim / nazwa                         | Pytania, które muszą być TAK (inaczej: patrz uwaga)                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------- |
| `no-account`                          | 1a, 1b                                                                                  |
| `free-mit`, `download-price`          | 1b i 1f. Osobny claim `license-mit` potwierdza licencję.                                |
| `install-duration`                    | 1g                                                                                      |
| `spotlight-shortcuts`                 | 1h, 1i, 1j, 1k                                                                          |
| `consent-reminder`                    | 5a                                                                                      |
| `no-bot`                              | 5b, 9a, 11a                                                                             |
| `record`                              | 6a                                                                                      |
| `capture-zoom`                        | 6a                                                                                      |
| `capture-google-meet`                 | 9b                                                                                      |
| `capture-microsoft-teams`             | 11b                                                                                     |
| `speakers`                            | 6b (i sekcja „Osobno” dla spotkania > 90 minut)                                         |
| `languages`                           | 4g, 4h, 6c, 6d, 6e                                                                      |
| `dictate`                             | 4a, 4b, 4c, 4d                                                                          |
| `tidy-up`                             | 4e, 4f, 10a                                                                             |
| `dictation-trigger`                   | 4i, 4j                                                                                  |
| `dictation-audio-memory`              | 4k                                                                                      |
| `dictation-raw-shortcut`              | 4l                                                                                      |
| `clipboard`                           | 3a i 3b zapisane dokładnie; zdanie zmienia się, gdy trafiło hasło ukryte przez menedżer |
| `record-audio-deleted`, `hero-notes`  | 6f, 6g, 6h                                                                              |
| `record-points-checked`               | 6f                                                                                      |
| `network-housekeeping`, `local-first` | 1c, 1d, 1e, 7a, 12a, 12b, 12c                                                           |
| `cloud-models`                        | 7a, 9c, 9d, 10b                                                                         |
| `files`                               | 2a do 2d albo komplet testów na wydanym tagu (lintel#505 nie ma na beta.2)              |
| `notes-retention`, `launcher-panel`   | poza próbą: LIN-121                                                                     |

## Osobno: spotkanie dłuższe niż 90 minut (pozycja 4)

Nie mieści się w 40 minutach. To druga połowa pozycji 4: spotkanie ponad **90 minut** (strona pokazuje limit jednego nagrania, 3 godziny, a ścieżka dłuższa niż 90 minut nie jest rozdzielana na osoby). Zrób je innego dnia, na tym samym osobnym koncie, z fikcyjną treścią, w tle przy innej pracy: nagraj rozmowę trwającą ponad 90 minut z kilkoma głosami i zapisz, co pokazuje transkrypt po 90. minucie. Wynik wchodzi do `verifiedIn` claima `speakers` razem z krokiem 6b.

## Czeka na zmianę aplikacji

Tych pozycji nie da się zamknąć tą próbą, bo wymagają kodu w aplikacji.

- **Wysyłka słownika dostawcy.** Dziś ani `v0.1.0-beta.2`, ani `main` aplikacji nie wysyła zatwierdzonych terminów słownika (`Sources/MeetingsPlugin/Notes/ProviderNotesGenerator.swift:16-18`, „EXTENSION POINT”; ADR 0013 w repozytorium aplikacji: „Nothing here is implemented yet”), choć okno w aplikacji (`ProviderChoiceViews.swift:592`) mówi, że idą. Zanim aplikacja zacznie je wysyłać, **najpierw zmienia się strona prywatności** (i FAQ, i test z PR #27, który pilnuje, żeby strona o słowniku nie mówiła), a aplikacja wychodzi dopiero po stronie. To warunek wstępny, nie krok próby.

## Czeka na wdrożenie strony

- **Pozycja 10, strona po wdrożeniu (`site-no-trackers`).** Na każdej opublikowanej stronie, w obu językach: karta Sieć (zero żądań do innych adresów) i lista ciasteczek (pusta). Obejmuje to też nagłówki, które host dodaje przed stroną (Cloudflare dodaje `report-to` i `nel`). Robi się to po wdrożeniu i po PR-ze, który wpisuje `verifiedIn` claimów o stronie, na dowolnym Macu, w kilka minut; to ostatni krok przed startem.
- **`site-motion`** nie jest ręcznym sprawdzeniem: czeka na przycisk Pauza i `tests/e2e/motion.spec.ts` (krok 06c), potem na wdrożony commit.

## Recorded trial results

Dopisz do regionu wyników jeden wiersz na identyfikator w formacie `id | tag | RRRR-MM-DD | PASS | opis`. Użyj dokładnie jednej spacji z każdej strony separatora. Identyfikator składa się z małych liter lub cyfr oddzielanych łącznikami. Opis nie może zawierać pionowej kreski. Zapisz `PASS` dopiero po uzyskaniu TAK dla wszystkich sprawdzeń przypisanych do wyniku. Data musi być rzeczywista i nie późniejsza niż dzisiejsza. Zostaw oba znaczniki regionu i ochronę przed formatowaniem w osobnych liniach. Komentarze, przykłady i wpisy poza regionem nie są dowodem. Powtórzenie identyfikatora unieważnia jego wynik.

<!-- prettier-ignore-start -->
<!-- trial-results:begin -->
<!-- trial-results:end -->
<!-- prettier-ignore-end -->
