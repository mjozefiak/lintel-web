import type { PrivacyCopy } from '../privacy';

/**
 * The privacy policy in Polish, as the owner approved it on 2026-12-19, with the parts of 2026-12-23 on the
 * Claude program, the IP address and the reader's rights (LIN-117). A sentence changes only with the
 * owner's approval. Inline markup: **bold**, `code` and [link](https://…). The claims are `privacy-policy`
 * (the whole page) and one `privacy-*` claim per row of `leave.rows`, in this order.
 */
export const privacy = {
  meta: {
    title: 'Polityka prywatności Lintela | Lintel',
    description:
      'Lintel rozpoznaje mowę na Twoim Macu. Notatki ze spotkań też domyślnie pisze model, który działa na tym Macu.',
  },
  eyebrow: 'Prywatność',
  title: 'Polityka prywatności Lintela',
  tagline: 'Najpierw lokalnie. Decyzja jest Twoja.',
  updated: 'Ostatnia aktualizacja: {date}',
  datePlaceholder: '[DATA PUBLIKACJI]',
  facts: [
    'Administrator danych: Mikołaj Józefiak',
    'Kontakt w sprawach prywatności: contact@lintelapp.com',
  ],
  intro: [
    'Lintel rozpoznaje mowę na Twoim Macu. Notatki ze spotkań też domyślnie pisze model, który działa na tym Macu.',
    'Pisanie notatek albo porządkowanie dyktowanego tekstu możesz powierzyć zewnętrznemu dostawcy. O każdej z tych rzeczy decydujesz osobno.',
  ],
  stays: {
    heading: 'Co zostaje na Twoim Macu',
    blocks: [
      {
        t: 'h3',
        text: 'Spotkania',
      },
      {
        t: 'ul',
        items: [
          'Lintel nagrywa dźwięk z mikrofonu oraz, jeśli pozwolisz na to w macOS, dźwięk odtwarzany na Macu.',
          'Podczas przygotowywania transkryptu nagranie spotkania jest zaszyfrowane. Gdy transkrypt jest gotowy, Lintel domyślnie usuwa nagranie.',
          'Jeśli włączysz **Zachowuj nagrania**, Lintel domyślnie przechowuje nagrania zakończonych spotkań przez 30 dni. Nagrania niedokończonych spotkań mają osobny okres przechowywania, domyślnie 7 dni. Nagranie, które po awarii straciło swoje spotkanie, Lintel trzyma zaszyfrowane co najmniej 30 dni, a potem usuwa.',
          'Transkrypty, imiona rozmówców, tytuły i notatki są w zaszyfrowanej bazie. Lintel domyślnie przechowuje spotkania przez 90 dni. Możesz zmienić ten okres albo zachować spotkania, dopóki ich nie usuniesz. Notatki, które zmienisz lub skomentujesz, zostają w Notatkach także po tym czasie, dopóki ich nie usuniesz.',
        ],
      },
      {
        t: 'h3',
        text: 'Dyktowanie',
      },
      {
        t: 'ul',
        items: [
          'Lintel przetwarza dźwięk dyktowania w pamięci komputera. Nie zapisuje nagrania.',
          'Historia dyktowania jest domyślnie włączona. Może zawierać pierwotny transkrypt i uporządkowany tekst. Domyślne limity to 30 dni i 500 wpisów. Gdy wyłączysz historię, Lintel nie zapisuje nowych wpisów, a stare dalej usuwa według tych samych limitów. Jeśli historia była wyłączona przed tą wersją, Lintel najpierw uprzedzi Cię w oknie wyszukiwania, co najmniej 7 dni wcześniej. Dyktowania, które zmienisz lub skomentujesz w Notatkach, zostają tam dłużej, dopóki ich nie usuniesz.',
          'Twój słownik jest zapisany osobno, w pliku JSON na Macu.',
        ],
      },
      {
        t: 'h3',
        text: 'Notatki i historia schowka',
      },
      {
        t: 'ul',
        items: [
          'Notatki, ich wcześniejsze wersje i komentarze są w zaszyfrowanej bazie.',
          'Historia schowka jest zaszyfrowana. Domyślnie mieści do 1000 wpisów, a te nieużywane od ponad 30 dni Lintel usuwa.',
          'Lintel pomija zawartość schowka oznaczoną jako ukryta lub tymczasowa oraz wszystko, co kopiujesz w ignorowanych aplikacjach.',
        ],
      },
      {
        t: 'h3',
        text: 'Wyszukiwanie i ustawienia',
      },
      {
        t: 'ul',
        items: [
          'Wyszukiwanie plików korzysta z lokalnego indeksu nazw plików i folderów. Zapisany indeks zawiera też ścieżki.',
          'Żeby lepiej układać wyniki, Lintel pamięta, z których plików korzystasz, i krótkie początki wyszukiwanych fraz. Osobno zapisuje aktywność aplikacji na potrzeby podpowiedzi.',
          'Ustawienia są zapisane w preferencjach macOS. Zarządzanie oknami zapisuje układy i przypisania okien w lokalnych plikach.',
        ],
      },
      {
        t: 'h3',
        text: 'Gdzie są Twoje dane',
      },
      {
        t: 'p',
        text: 'Dane funkcji są w `~/Library/Application Support/Lintel/Plugins/`, a pobrane modele w `~/Library/Application Support/Lintel/Models/`. Lintel korzysta też z `~/Library/Caches/Lintel/`.',
      },
      {
        t: 'p',
        text: 'Klucze szyfrujące spotkania, notatki, historię dyktowania i historię schowka są w pęku kluczy logowania na Twoim Macu. Gdy zabraknie takiego klucza, Lintel zaczyna od nowa, a stary zaszyfrowany plik usuwa po 30 dniach.',
      },
      {
        t: 'p',
        text: 'Indeks plików, baza rankingu wyszukiwania, aktywność aplikacji i słownik są zapisane osobno, bez tego szyfrowania.',
      },
      {
        t: 'p',
        text: 'Lintel usuwa dane po terminie tylko wtedy, gdy jest uruchomiony, a dana funkcja jest włączona. Po wyłączeniu funkcji jej dane zostają na dysku bez terminu. Usuniesz je przez **Usuń dane**.',
      },
    ],
  },
  leave: {
    heading: 'Co może opuścić Maca i kiedy',
    head: ['Co', 'Dokąd trafia', 'Kiedy', 'Kto decyduje', 'Jak to wyłączyć'],
    rows: [
      [
        'Transkrypt spotkania, imiona rozmówców i znaczniki czasu',
        'Do Anthropic, przez Claude Code na Twoim Macu i Twoje konto',
        'Gdy Claude pisze notatki pierwszy raz lub od nowa, także gdy Lintel sam ponawia próbę albo gdy w tym czasie zmienisz model Claude, mówców lub swoje imię',
        'Ty, wybierając Claude w ustawieniach Spotkań',
        'Wróć do opcji **Lokalnie**',
      ],
      [
        'Fragmenty transkryptu potrzebne do rozpoznania rozmówców',
        'Do Anthropic, przez Claude Code',
        'Gdy Claude pisze notatki, a imiona są ustalane na podstawie rozmowy',
        'Ty, wybierając dostawcę i sposób ustalania imion',
        'Wyłącz **Z rozmowy** albo wróć do opcji **Lokalnie**',
      ],
      [
        'Robocze notatki z części długiego spotkania',
        'Do Anthropic, przez Claude Code',
        'Gdy Claude łączy je w ostateczne notatki',
        'Ty, wybierając dostawcę notatek',
        'Wróć do opcji **Lokalnie**',
      ],
      [
        'Podyktowany tekst i do 300 znaków z końca poprzedniej części dyktowania',
        'Do Anthropic, przez Claude Code',
        'Gdy Claude porządkuje dyktowany tekst',
        'Ty, wybierając dostawcę w ustawieniach Dyktowania',
        'Ustaw **Porządkuj mój tekst** na **Wyłączone** albo wybierz wbudowany model',
      ],
      [
        'Krótka, zawsze taka sama wiadomość testowa',
        'Do Anthropic, przez Claude Code',
        'Gdy klikniesz **Testuj** w ustawieniach Spotkań',
        'Ty',
        'Nie uruchamiaj testu',
      ],
      [
        'Zapytanie o plik modelu: repozytorium, wersja, ścieżka pliku, a przy wznawianiu także miejsce, od którego pobrać resztę',
        'Do Hugging Face i jego serwerów pobierania',
        'Gdy pobierasz model lub wznawiasz pobieranie',
        'Ty',
        'Nie pobieraj modelu albo anuluj pobieranie',
      ],
      [
        'Zapytanie o listę dostępnych aktualizacji',
        'Do `lintelapp.com/appcast.xml`, przez Sparkle',
        'Gdy sprawdzasz aktualizacje ręcznie lub pozwolisz sprawdzać je automatycznie',
        'Ty',
        'Wyłącz automatyczne sprawdzanie w **Ustawienia → Ogólne → Aktualizacje** i nie sprawdzaj ręcznie',
      ],
      [
        'Zapytanie o wybraną wersję Lintela',
        'Do GitHub Releases',
        'Gdy pobierasz aktualizację lub włączysz automatyczne pobieranie',
        'Ty',
        'Wyłącz automatyczne pobieranie i nie pobieraj ręcznie',
      ],
      [
        'Adres strony, którą otwierasz',
        'Do strony Lintela, GitHuba lub instrukcji instalacji Claude',
        'Gdy otwierasz w Lintelu link do strony internetowej',
        'Ty',
        'Nie otwieraj linku',
      ],
    ],
    blocks: [
      {
        t: 'h3',
        text: 'Gdy wybierasz Claude',
      },
      {
        t: 'p',
        text: 'Wybierając Claude w ustawieniach, pozwalasz Lintelowi używać go w danej funkcji. Lintel sprawdza ten wybór ponownie przed każdym zapytaniem, które zawiera Twój tekst.',
      },
      {
        t: 'p',
        text: 'Nie zatwierdzasz każdego transkryptu spotkania osobno. Przy ponownej próbie albo pisaniu notatek od nowa transkrypt może zostać wysłany jeszcze raz. Dotyczy to też spotkań nagranych przed wyborem Claude.',
      },
      {
        t: 'p',
        text: 'Do dostawcy trafia tekst. Dźwięk spotkań i dyktowania jest przetwarzany na Twoim Macu.',
      },
      {
        t: 'p',
        text: 'Program Claude dodaje, i nie da się tego wyłączyć: e-mail i numer Twojego konta Claude, numer instalacji i sesji, swoją wersję, system i procesor. Wersje starsze niż 2.1.353 dodają też wersję systemu, powłokę, datę i ścieżkę pustego folderu tymczasowego.',
      },
      {
        t: 'p',
        text: 'Wysłany tekst podlega zasadom dostawcy. Powrót do lokalnego modelu zatrzymuje kolejne zapytania do tego dostawcy, ale nie cofa tego, co już zostało wysłane.',
      },
      {
        t: 'h3',
        text: 'Gdy używasz własnego serwera',
      },
      {
        t: 'p',
        text: 'Do dyktowania możesz wybrać serwer modelu, który działa na tym Macu. Lintel może zapytać go o dostępne modele i wysłać mu podyktowany tekst do uporządkowania. Połączenie przyjmuje tylko adresy lokalne. Serwer może przekazać tekst modelowi w chmurze. Wtedy podyktowany tekst opuszcza Maca. Lintel ostrzega, gdy serwer poda, że model działa gdzie indziej.',
      },
      {
        t: 'p',
        text: 'Najpierw sprawdź ustawienia serwera i jego zasady prywatności. Żeby przestać go używać, wyłącz porządkowanie tekstu albo wybierz wbudowany model.',
      },
      {
        t: 'h3',
        text: 'Gdy używasz innej aplikacji',
      },
      {
        t: 'p',
        text: 'Lintel może umieścić podyktowany tekst w schowku i wkleić go do aplikacji, z której korzystasz. Może też wkleić wybrany przez Ciebie wpis z historii schowka.',
      },
      {
        t: 'p',
        text: 'Gdy eksportujesz notatki, do wybranego folderu trafiają pliki Markdown i osobny plik z informacjami takimi jak tytuły notatek i otwarte komentarze.',
      },
      {
        t: 'p',
        text: 'Aplikacja lub folder mogą synchronizować zawartość z inną usługą, więc uważnie wybieraj, dokąd trafiają dane.',
      },
      {
        t: 'h3',
        text: 'Kto widzi Twój adres IP',
      },
      {
        t: 'ul',
        items: [
          'Gdy otwierasz stronę Lintela albo Lintel sprawdza aktualizacje, serwer strony widzi Twój adres IP i podstawowe dane połączenia, takie jak wersja przeglądarki lub aplikacji. Stronę obsługuje Cloudflare.',
          'Gdy pobierasz Lintela lub jego aktualizację, takie dane widzi GitHub. Gdy pobierasz model, widzi je Hugging Face.',
          'Jeśli połączenie ze stroną się nie uda, przeglądarka może wysłać do Cloudflare krótki raport o błędzie.',
        ],
      },
      {
        t: 'h3',
        text: 'Dane konta Google',
      },
      {
        t: 'p',
        text: 'Ta wersja Lintela nie łączy się bezpośrednio z kontem Google. Nie prosi przez interfejsy API Google o logowanie ani o dostęp do Gmaila lub Kalendarza Google.',
      },
      {
        t: 'p',
        text: 'Uprawnienia przyznane aplikacjom możesz sprawdzić i odebrać na swoim [koncie Google](https://myaccount.google.com/permissions).',
      },
      {
        t: 'p',
        text: 'Lintel będzie używać informacji otrzymanych przez interfejsy API Google zgodnie z [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), w tym z wymaganiami Limited Use. Danych z konta Google będziemy używać tylko w funkcjach, na które wyrazisz zgodę. Nie będziemy ich sprzedawać. Nie użyjemy ich do reklam, do oceny zdolności kredytowej ani do trenowania lub ulepszania modeli, lokalnych czy zewnętrznych. Nie damy osobom, które rozwijają Lintela lub udzielają pomocy, rutynowego dostępu do danych z Twojego konta Google. Zanim poprosimy o nowy rodzaj danych Google lub użyjemy ich w nowym celu, zaktualizujemy tę politykę i poprosimy Cię o zgodę.',
      },
    ],
  },
  rest: [
    {
      heading: 'Czego Lintel nie robi',
      blocks: [
        {
          t: 'ul',
          items: [
            'Nie musisz zakładać konta w Lintelu ani się rejestrować.',
            'Lintel nagrywa dźwięk spotkania bezpośrednio na Twoim Macu. Nie potrzebuje bota, który dołączy do rozmowy.',
          ],
        },
      ],
    },
    {
      heading: 'Uprzedź rozmówców',
      blocks: [
        {
          t: 'p',
          text: 'Gdy nagrywasz spotkanie, uprzedź rozmówców. Lintel nie powie im, że nagrywasz. Poinformowanie ich należy do Ciebie.',
        },
        {
          t: 'p',
          text: 'Lintel Ci o tym przypomni. Przypomnienie jest domyślnie włączone. Możesz to zmienić w ustawieniach Spotkań.',
        },
        {
          t: 'p',
          text: 'Jeśli notatki pisze zewnętrzny dostawca, powiedz rozmówcom, że on też może przetwarzać ich wypowiedzi.',
        },
      ],
    },
    {
      heading: 'Twoje dane i Twoje decyzje',
      blocks: [
        {
          t: 'h3',
          text: 'Jak usunąć dane z Maca',
        },
        {
          t: 'ul',
          items: [
            '**Spotkania.** **Wyczyść bibliotekę** usuwa wszystkie spotkania oprócz tych, które są właśnie nagrywane lub przetwarzane. **Usuń zachowane nagrania** usuwa zapisany dźwięk i zostawia transkrypty.',
            '**Dyktowanie i Schowek.** Użyj **Wyczyść historię** w ustawieniach danej funkcji. Historię dyktowania możesz też wyłączyć.',
            '**Wyszukiwanie.** **Ustawienia → Zaawansowane → Zresetuj ranking** usuwa zapamiętane dane rankingu. **Zresetuj podpowiedzi** w ustawieniach Aplikacji usuwa aktywność aplikacji.',
            '**Modele.** Pobrany model możesz usunąć w ustawieniach Modeli, gdy nic już z niego nie korzysta.',
          ],
        },
        {
          t: 'p',
          text: 'Żeby usunąć dane jednej funkcji, otwórz **Ustawienia → Funkcje → Zaawansowane** i wybierz przy niej **Usuń dane**. Lintel usunie jej folder z danymi, pamięć podręczną i wpisy w rankingu. W przypadku zaszyfrowanych historii i bibliotek usunie też ich klucz z pęku kluczy.',
        },
        {
          t: 'p',
          text: 'Gdy usuwasz dane Spotkań lub Dyktowania, w Notatkach mogą zostać kopie z Twoimi zmianami lub komentarzami. Żeby usunąć także je, zaznacz **Usuń też zachowane kopie**.',
        },
        {
          t: 'p',
          text: 'Pamiętaj o plikach wyeksportowanych w inne miejsca: usuń je osobno. Jeśli chcesz usunąć dane, które dostał dostawca, użyj jego ustawień prywatności albo skontaktuj się z nim bezpośrednio.',
        },
        {
          t: 'p',
          text: 'Jeśli potrzebujesz pomocy w usunięciu danych, napisz: contact@lintelapp.com. Nie dołączaj nagrań, transkryptów ani prywatnych notatek.',
        },
        {
          t: 'h3',
          text: 'Twoje prawa (RODO)',
        },
        {
          t: 'ul',
          items: [
            'Twoje nagrania, transkrypty, notatki i dyktowania są na Twoim Macu. Administrator nie ma do nich dostępu.',
            'Administrator odpowiada za dane połączeń ze stroną i za wiadomości, które do niego wyślesz. Podstawą jest prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO): działanie i bezpieczeństwo strony oraz odpowiedź na Twoją wiadomość.',
            'Wiadomości na contact@lintelapp.com przekazuje Cloudflare, a przechowuje dostawca naszej skrzynki pocztowej. Trzymamy je tak długo, jak trzeba, żeby załatwić sprawę.',
            'Cloudflare może przetwarzać dane połączeń w USA. Uczestniczy w programie EU-U.S. Data Privacy Framework.',
            'Masz prawo do dostępu do swoich danych, ich sprostowania, usunięcia i ograniczenia przetwarzania. Napisz: contact@lintelapp.com.',
            '**Możesz też w każdej chwili sprzeciwić się przetwarzaniu**, z przyczyn związanych z Twoją sytuacją.',
            'Możesz złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych albo do organu w kraju, w którym mieszkasz.',
          ],
        },
        {
          t: 'h3',
          text: 'Jak zgłosić problem z bezpieczeństwem',
        },
        {
          t: 'p',
          text: 'Skorzystaj z prywatnego kanału podanego w [security.txt](https://lintelapp.com/.well-known/security.txt). Nie umieszczaj w zgłoszeniu danych osobowych ani treści prawdziwych spotkań.',
        },
        {
          t: 'h3',
          text: 'Zmiany tej polityki',
        },
        {
          t: 'p',
          text: 'Gdy zmieni się to, jak postępujemy z danymi, zaktualizujemy tę stronę i jej datę. Jeśli zmiana będzie wymagać Twojej zgody, najpierw o nią poprosimy.',
        },
      ],
    },
    {
      heading: 'Częste pytania',
      blocks: [
        {
          t: 'h3',
          text: 'Czy rozpoznawanie mowy i notatki ze spotkań mogą działać tylko lokalnie?',
        },
        {
          t: 'p',
          text: 'Tak. Używaj wbudowanych modeli mowy, a do notatek wybierz **Lokalnie**. Najpierw pobierz potrzebne modele.',
        },
        {
          t: 'h3',
          text: 'Czy wybór lokalnego modelu wyłącza sprawdzanie aktualizacji?',
        },
        {
          t: 'p',
          text: 'Nie. Automatyczne sprawdzanie ma osobne ustawienie w **Ustawienia → Ogólne → Aktualizacje**.',
        },
        {
          t: 'h3',
          text: 'Co z diagnostyką i raportami o awariach?',
        },
        {
          t: 'p',
          text: 'Lintel przechowuje lokalnie diagnostykę nagrywania. **Kopiuj diagnostykę** w ustawieniach Spotkań i Zarządzania oknami umieszcza raport w schowku. Sprawdź raport, zanim go udostępnisz.',
        },
        {
          t: 'p',
          text: 'Z pytaniami o diagnostykę i raporty o awariach napisz: contact@lintelapp.com.',
        },
      ],
    },
  ],
} satisfies PrivacyCopy;
