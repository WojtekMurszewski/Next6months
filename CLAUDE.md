# Next6months

Mobilna aplikacja (PWA) do celów rocznych, miesięcznych i tygodniowych, nawyków dziennych i notatek.
Interfejs po polsku. Ze mną rozmawiaj po polsku; kod i nazwy w kodzie po angielsku.

## Jak pracujemy
- Przed każdą większą zmianą pokaż krótki plan i poczekaj na akceptację. Małe, konkretne poprawki rób od razu.
- Po zmianie uruchom testy i build, napisz, jak sprawdzić efekt, i zaproponuj commit (razem z wysłaniem na GitHuba). Publikacja to osobna zgoda.
- Po zmianie działania lub wyglądu popraw ten plik, a gdy trzeba, także README i zrzuty w `docs` (z trybu gościa, w ciemnym trybie, wszystkie tej samej wielkości).
- Nie dodawaj funkcji spoza tego pliku bez pytania.
- Prowadź mnie krok po kroku przez czynności w konsoli Firebase i na GitHubie.

## Stack
- React, TypeScript, Vite
- Firebase: Authentication (Google), Cloud Firestore, Hosting. Tylko darmowy plan Spark.
- vite-plugin-pwa; trwała pamięć lokalna Firestore (offline)
- Nowa wersja pobiera się w tle i włącza przy następnym uruchomieniu, jeszcze pod ekranem ładowania; nigdy nie odświeża otwartej aplikacji.
- Publikacja: `npm run deploy` (tylko hosting), zawsze po mojej zgodzie. Projekt Firebase jest w `.firebaserc`, którego nie ma w repozytorium.
- Vitest dla logiki w `src/logic` (daty, postęp, serie, raport, blokada)

## Wygląd
- Najpierw telefon (szerokość 360–430 px, Android). Na szerszym ekranie wyśrodkowana kolumna.
- Dolny pasek: Rok, Miesiąc, Dziś, Tydzień, Podsumowanie. Start zawsze na "Dziś". Zawsze czarny, niezależnie od koloru i trybu, prosty (bez zaokrągleń i linii) i niski (52 px), z zakładkami równej szerokości („Dziś” dokładnie na środku), na komputerze szerokości kolumny; wybrana zakładka jest biała, z szarym tłem pod ikoną.
- Przesunięcie palcem w bok po treści ekranu przechodzi do sąsiedniej zakładki; kolorowy blok z nazwą, płomykiem i zębatką stoi w miejscu, a za palcem idzie jego pasek i treść pod nim; obok od razu widać sąsiedni ekran, a za krótki ruch go cofa. Gdy ekran jest przewinięty w dół, sąsiedni wjeżdża razem z nagłówkiem. Nagłówek ma własne przesuwanie (dni, tygodnie, miesiące, lata), a przytrzymanie zadania nadal zmienia kolejność.
- Prawy górny róg: ikona ustawień (zębatka).
- Nagłówek ekranu to jeden blok w kolorze aplikacji; tej samej wysokości na każdym ekranie, razem z paskiem: na „Dziś” dni, na „Tydzień” tygodni, na „Rok” lat, na „Miesiąc” i „Podsumowanie” miesięcy. Na środku nazwa aplikacji czcionką Righteous (plik w projekcie), po lewej płomyk z serią dni, po prawej zębatka. Nazwę ekranu pokazuje tylko dolny pasek.
- Dotknięcie płomyka (na każdej zakładce) albo przeciągnięcie nagłówka „Dziś” w dół otwiera kalendarz, który wysuwa się z góry i idzie za palcem (za krótki ruch go cofa): seria, miesiąc ze strzałkami (od pierwszego miesiąca z danymi do bieżącego) i dni z procentem zrobionych nawyków, im wyższy, tym mocniejszy kolor aplikacji. Dzisiejszy dzień pokazuje stan na teraz; przyszłe i te bez zaplanowanych nawyków nie mają procentu; cele tygodniowe się nie liczą. Dotknięcie dnia otwiera go na „Dziś”. Zamyka ×, przeciągnięcie w górę, wstecz albo dotknięcie obok.
- Logo: biała cyfra 6 czcionką Righteous na czarnym tle, bez dodatków (`public/favicon.svg`, ikony na telefon w `public/icons`).
- Ekran ładowania: pulsująca nazwa aplikacji na środku, bez innych napisów, na tle w kolorze aplikacji; znika płynnie, gdy tylko dane są gotowe, bez sztucznego wydłużania. Kolor właściciela jest w tym celu zapamiętany także na urządzeniu; przy pierwszym uruchomieniu, po wylogowaniu i u gościa jest zielony.
- Cele dotykowe min. 44 px.
- Inspiracje: pasek dni z ptaszkami jak w Fitatu, siatka kratek jak w Strive. Nie kopiuj ich logo ani grafik.

### Ustawienia
- Na całym ekranie, × w lewym górnym rogu; zmiany działają od razu.
- Kolor aplikacji: gotowe, jasne i łagodne kolory (biały, czarny, szary, beżowy, zielony, czerwony, niebieski, fioletowy; domyślnie zielony) albo własny z panelu wyboru koloru, bez pokazywania numeru koloru. Zapis na koncie właściciela, u gościa się nie zapisuje. Zmienia nagłówek, przyciski, zaznaczenia, pasek dni i pasek całego tygodnia. Nie zmienia dolnego paska, kolorów zadań, czerwonego „Usuń” ani banera gościa. Tło pod nagłówkiem jest neutralne szare.
- Tryb: jasny, ciemny albo jak w telefonie (domyślnie). Zapis osobno na każdym urządzeniu.
- Konto: adres e-mail i „Wyloguj” z potwierdzeniem; gość ma „Wyjdź z trybu gościa”.
- Blokada odciskiem palca: przełącznik, tylko u właściciela, osobno na każdym urządzeniu (domyślnie wyłączona); wyłączenie też wymaga odcisku. Pyta przy każdym uruchomieniu i po powrocie po co najmniej minucie: ekran jak przy ładowaniu, „Odblokuj” i „Wyloguj”. Otwarte okna i wpisany tekst zostają pod spodem. Sprawdza telefon (WebAuthn), także swoim PIN-em, bez internetu; na urządzeniu zapisany jest tylko identyfikator klucza. Wylogowanie ją wyłącza. Chroni przed kimś z odblokowanym telefonem w ręku, nie szyfruje danych.

### Ikony i kolory
- Nawyk, cel tygodniowy, miesięczny i roczny mają ikonę (ok. 30 do wyboru) i dowolny kolor, wybierane przy dodawaniu i edycji.
- Ikona, ptaszek i tekst na kolorze są automatycznie jasne lub ciemne, żeby były czytelne w obu motywach. Kolor stosuj też na polach do odznaczania i pasku postępu.
- Dziś i Tydzień: po lewej kafelek z ikoną na tle koloru (bez ołówka; podpowiedź o gestach tylko dla gościa), pola do odznaczania po prawej, w zasięgu kciuka. Rok i Miesiąc: sama ikona w nagłówku celu, bez ołówka; w oknie celu dopisek „Cel na {rok}” albo „Cel na {miesiąc i rok}”.
- Dodawanie nawyku i celu: przycisk na całą szerokość z samym plusem na środku. Na „Rok” i „Miesiąc” jest między trwającymi celami a ukończonymi.
- Wszędzie: odznacza tylko samo pole, dotknięcie wiersza gdziekolwiek indziej otwiera edycję (także w minionych dniach), przytrzymanie przesuwa.
- Tworzenie i edycja na całym ekranie: × w lewym górnym rogu (wyjście bez zapisu), na środku „Utwórz” albo „Edytuj”, potem nazwa, przyciski ikony i koloru obok siebie, dalej reszta pól. Dni tygodnia w jednej linii.
- Wartości domyślne są zawsze ustawione; starsze wpisy bez ikony lub koloru też je dostają.

### Wybór daty
- Własny panel wysuwany od dołu zamiast systemowego: miesiąc ze strzałkami, dotknięcie tytułu otwiera wybór miesiąca i roku, dotknięcie dnia wybiera i zamyka. Niedostępne dni są wyszarzone. Używaj go wszędzie, gdzie wybiera się datę.

### Wybór koloru
- Panel od góry: „X” (anuluj) i „✓” (zatwierdź), duży podgląd ikony na wybranym kolorze, paleta z polem „+” na własny kolor, kwadrat nasycenia i jasności, suwak odcienia. Pole HEX pojawia się dopiero po „+”, przy dodawaniu koloru. Bez kłódek i płatnych opcji. Ma działać wygodnie palcem.
- Paleta: domyślnie 9 kolorów (w tym drugi, mocniejszy czerwony), od 1 do 14.
- „+” najpierw otwiera ustawianie nowego koloru, a do palety dodaje go dopiero „Dodaj” (X rezygnuje). Dodany kolor jest od razu wybrany dla zadania.
- „Edytuj paletę”: każdy kolor, także domyślny, można zmienić, usunąć lub zastąpić własnym. Jest „Przywróć domyślne”.
- Zmiana lub usunięcie koloru w palecie nie zmienia koloru istniejących zadań (zadanie przechowuje sam kolor, nie odwołanie do palety).
- Paleta zapisuje się na koncie właściciela. U gościa nie zapisuje się wcale.

### Napisy
- Jak najmniej: bez zdań opisujących to, co i tak widać. Pusty ekran to kot z krótkim podpisem czcionką Sora, na środku wolnego miejsca, a tuż nad dolnym paskiem przycisk z plusem (na „Dziś” nad notatką).
- Kot (`src/ui/Cat.tsx`, własny rysunek) jest wszędzie ten sam, złożony ze wspólnych części, tylko w innej pozie: Rok – patrzy w gwiazdę i macha ogonem, „O czym marzysz w tym roku?”; Miesiąc – trąca łapką kartkę z kalendarza, „Co chcesz zrobić w tym miesiącu?”; Tydzień – leży na plecach i rusza łapką, „Siłownia? Bieganie? Ustal rytm tygodnia.”; Dziś (każdy dzień bez nawyków) – śpi w kłębku, „Zzz” się unosi, „Kot śpi, bo nie ma co robić.”, a gdy nie ma jeszcze żadnego nawyku, w drugiej linii „Dodaj pierwszy nawyk do śledzenia!”; Podsumowanie – detektyw z lupą, „Kot szukał, ale nie ma jeszcze danych do raportu.” Animacje są spokojne, stoją na niewidocznych zakładkach i przy wyłączonych animacjach w telefonie.
- Podsumowanie miesiąca bez żadnych danych: tylko kot i nieaktywny „Pobierz raport”. Gdy brakuje samych nawyków albo samych celów tygodniowych, na pustej części przełącznika też jest kot detektyw, z podpisem „Kot szukał, ale nic tu jeszcze nie ma.”, a raport można pobrać. Raport bez wyników ma „Brak danych”.
- Zostają ostrzeżenia przed utratą danych lub obniżeniem procentów, powód niedostępnej daty lub liczby i błędy; gość ma krótkie podpowiedzi o gestach.

## Ekrany
### Dziś
- Pod paskiem dni od razu lista nawyków, bez nagłówka z datą i bez licznika „1 z 3”: wybrany dzień pokazuje pasek.
- Pasek tygodnia (pn–nd) przesuwa się palcem między tygodniami, także w przyszłość, albo małymi strzałkami po bokach; bez przycisku powrotu. Dni tygodnia wielkimi literami (PN, WT…) czcionką Sora (plik w projekcie), bez pogrubień. Dzisiejszy dzień ma jaśniejsze tło, wybrany dzień odwrócone kolory. Miesiąc („Grudzień 2026”) pojawia się tylko podczas przesuwania, płynnie w miejscu nazwy aplikacji i serii, i znika pół sekundy po zatrzymaniu. Samo przesuwanie nie zmienia wybranego dnia. Przyszły dzień pokazuje plan bez możliwości odznaczania.
- Pole nawyku ma trzy stany, zmieniane kolejnymi dotknięciami: udało się (ptaszek w kolorze nawyku), nie udało się (× na szarym, nie czerwonym), puste. „Zamknij dzień” pod listą oznacza wszystkie puste nawyki dnia jako ×; znika, gdy nic nie jest puste. Cele tygodniowe mają tylko zwykłe odznaczanie.
- Znaczenie kółek: ptaszek na pełnym kółku = wszystkie zaplanowane nawyki zrobione, ptaszek na bledszym = wszystko zaznaczone, ale coś się nie udało, obwódka = coś jeszcze niezaznaczone, puste = brak nawyków tego dnia.
- Nawyki: codziennie lub w wybrane dni tygodnia. Dodawanie, edycja, zakończenie („Do kiedy”), usuwanie; bez osobnego archiwum. Pole „Od kiedy” (domyślnie dziś) pozwala zacząć nawyk wstecz albo w przyszłości, także w edycji; nie później niż pierwsze odznaczenie. Nawyk zaczynający się później jest na „Dziś” pod „W inne dni”, z datą startu. Nawyk można dodać na każdym dniu, także minionym i przyszłym, bez pytania; „Od kiedy” to wtedy ten dzień. Pole „Do kiedy” (domyślnie „Bez końca”) to ostatni dzień nawyku, także w przyszłości, nie wcześniej niż ostatnie odznaczenie; zapisuje się jako archivedFrom, więc „Bez końca” przywraca zakończony nawyk. Minione dni bez odznaczenia liczą się jako niezrobione, o czym mówi ostrzeżenie.
- Na dole notatka do wybranego dnia.

### Tydzień
- Cele "X razy w tygodniu" (np. siłownia 4, bieganie 3), X pól do odznaczenia.
- Cele tygodniowe też mają „Od kiedy” i „Do kiedy”, na tych samych zasadach co nawyki, ale zawsze całymi tygodniami: wybrany dzień oznacza jego poniedziałek albo niedzielę. Cele zaczynające się później są w bieżącym tygodniu pod „Zaczną się później”; w przyszłym tygodniu też można dodać cel, od tego tygodnia.
- Można odznaczyć kilka razy, także tego samego dnia. Dotknięcie pola otwiera takie samo okno jak w „Rok”: data (dzień z tego tygodnia, domyślnie dziś, w minionym tygodniu niedziela) i nieobowiązkowa notatka; zapisuje dopiero „Odznacz”. Dotknięcie odznaczonego pola pozwala zmienić datę i notatkę albo usunąć.
- Pasek postępu przy każdym celu i jeden dla całego tygodnia. Nadwyżka nie podnosi postępu ponad 100%.
- Tydzień od poniedziałku. Na górze pasek całych tygodni („21–27.12”), taki jak pasek lat: wybrany na środku, sąsiednie przyciemnione; zmiana przesunięciem, dotknięciem albo strzałką. Przyszły tydzień pokazuje cele bez możliwości odznaczania.

### Rok
- Cele na rok kalendarzowy, wybór roku w nagłówku, paskiem jak w kalendarzu: wybrany rok na środku, sąsiednie przyciemnione; zmiana przesunięciem, dotknięciem roku albo strzałką. Start zawsze na bieżącym roku, wstecz do pierwszego roku z celami, do przodu 5 lat.
- Cel ma liczbę powtórzeń 1–100 (np. "Wejść na Rysy" = 1, "Przeczytać 6 książek" = 6).
- Każde odznaczenie ma datę (domyślnie dziś, edytowalna) i nieobowiązkową notatkę (np. tytuł książki). Odznaczenie otwiera okno z datą i notatką; zapisuje dopiero „Odznacz”. W edycji celu jest lista odznaczeń z datami i notatkami, dotknięcie pozwala zmienić lub usunąć.
- Do ok. 12 powtórzeń osobne pola, powyżej licznik z plusem i minusem. Zawsze pasek postępu.
- Nowe odznaczenie celu rocznego pokazuje na 3 sekundy losowe zdjęcie kota z podpisem jak z mema, stanem („2 z 6”) i małym konfetti; ukończenie celu kota na całym ekranie, dużo konfetti, „Cel ukończony!” i nazwę celu, do zamknięcia. Ten sam kot nie wypada dwa razy z rzędu. Zmiana i cofnięcie odznaczenia nic nie pokazują. Zdjęcia są w `src/cats` (10, tylko wolne licencje, źródła w `SOURCES.md`) i działają offline.
- Przy celach miesięcznych tylko małe konfetti, bez kota. Przy wyłączonych animacjach w telefonie nie ma konfetti ani ruchu.

### Miesiąc
- Mniejsze cele na jeden miesiąc kalendarzowy. Działa tak samo jak „Rok”: powtórzenia, data (z tego miesiąca, nie późniejsza niż dziś) i notatka odznaczenia, licznik, „Ukończone”, kolejność, usuwanie.
- Wybór miesiąca w nagłówku: wstecz do pierwszego miesiąca z celami, do przodu 12 miesięcy.

### Podsumowanie
- Wybór miesiąca w nagłówku, paskiem takim jak pasek lat: od pierwszego miesiąca z jakimikolwiek danymi do bieżącego. Pod nagłówkiem przełącznik „Dzień | Tydzień”, pod nim procent całego miesiąca i różnica względem poprzedniego (trwający miesiąc porównuj z tą samą liczbą pierwszych dni lub tygodni).
- „Dzień”: każdy nawyk z procentem i kratką na każdy dzień. „Tydzień”: każdy cel tygodniowy z procentem i osobnym blokiem na każdy tydzień (daty, pola, np. „3/4”). Tydzień należy do miesiąca, w którym wypada jego czwartek.
- Dotknięcie nawyku lub celu wysuwa od dołu panel z całym miesiącem, × w lewym górnym rogu; tylko do oglądania. Nawyk: kalendarz, procent, obecna i najdłuższa seria. Cel tygodniowy: każdy tydzień w osobnym pasku z wynikiem na końcu.
- "Pobierz raport": obraz PNG miesiąca, kwartału albo roku, w którym leży wybrany miesiąc, z podglądem; rysowany na urządzeniu, zawsze jasny. Trwający okres ma dopisek „stan na …”.
- W raporcie: liczba utrzymanych nawyków (dziennych i tygodniowych razem; utrzymany = co najmniej 80%), procenty, najdłuższa seria w okresie, nawyki dzienne, cele tygodniowe, miesięczne i roczne. Kratki: miesiąc i kwartał co dzień i co tydzień, rok co miesiąc.
- Cele miesięczne i roczne w raporcie tylko te z odznaczeniem w danym okresie, ze stanem na jego koniec (np. 1/6), datami i notatkami; ukończone są wyróżnione i pierwsze. W raporcie kwartału i roku cel miesięczny ma przed nazwą swój miesiąc. Pozycje i sekcje bez wyników znikają, bez pustych pól.
- Notatki dnia i celów tygodniowych nigdy nie trafiają do raportu; notatki celów miesięcznych i rocznych tak.

## Zasady (pokryj testami)
- Daty jako lokalne "YYYY-MM-DD". Nie używaj toISOString() do wyznaczania dnia.
- Edycja (nawyki, notatki dnia): dziś i wczoraj od razu. Starsze dni, bez limitu wstecz, po potwierdzeniu; pytanie („Zmienić dane z …?”, bez opisu) pojawia się przy pierwszej zmianie, raz na dzień, do czasu wyjścia z niego. Starszy dzień wygląda jak każdy inny, bez napisu o blokadzie. Przyszłe można oglądać, ale nie zmieniać. Przy celach tygodniowych, miesięcznych i rocznych potwierdzeniem jest samo okno odznaczenia.
- Kolejność nawyków, celów tygodniowych, miesięcznych i rocznych zmienia się przez przytrzymanie i przeciągnięcie. Kolejność nawyków jest wspólna dla wszystkich dni.
- Ukończone cele roczne i miesięczne są na dole, pod napisem „Ukończone” na środku linii; karty są takie same jak trwające, tylko z szarą nazwą. Po cofnięciu odznaczenia wracają na swoje miejsce.
- Data sukcesu celu rocznego: dowolna w roku celu, nie późniejsza niż dziś.
- Zmiana lub zakończenie celu i nawyku nie zmienia historii (pola activeFrom / archivedFrom; zmiana harmonogramu lub X obowiązuje od teraz).
- Cele roczne, miesięczne, tygodniowe i nawyki można też usunąć (po potwierdzeniu). Usunięcie kasuje także ich odznaczenia w całej historii; przy nawykach i celach tygodniowych potwierdzenie podpowiada „Do kiedy”.
- Dzień bez zaplanowanych nawyków nie przerywa serii i nie liczy się do procentu.
- Dzisiejszy, jeszcze niedokończony dzień (coś niezaznaczone) nie przerywa serii. × liczy się jako niezrobione, tak samo jak puste pole w minionym dniu. Do procentu dzisiejszy dzień wlicza się dopiero, gdy wszystko jest zaznaczone, a bieżący tydzień dopiero po osiągnięciu celów.
- Seria w nagłówku liczy dni z rzędu z dowolnym wpisem (odznaczony nawyk, cel tygodniowy albo notatka). Same × się nie liczą, wystarczy jeden ptaszek. Pusty dzień bez zaplanowanych nawyków jej nie przerywa. Serie w Podsumowaniu liczą dni z wykonanymi wszystkimi nawykami.

## Logowanie i tryb gościa
- Ekran startowy bez sesji: "Zaloguj przez Google" i "Wejdź jako gość".
- Gość: przykładowe dane w pamięci, można klikać i pisać, nic się nie zapisuje (żadnego Firestore ani localStorage dla danych). Widoczny baner.
- Zapisywać może tylko właściciel. Inne konto Google widzi komunikat i tryb gościa.
- Logowanie: signInWithPopup; działa też w zainstalowanej PWA na Androidzie.

## Model danych (Firestore)
- users/{uid}/habits/{id}: name, icon?, color?, order?, schedule (historia z datą obowiązywania), activeFrom, archivedFrom?
- users/{uid}/weeklyGoals/{id}: name, icon?, color?, order?, targets (historia z datą), activeFrom, archivedFrom?
- users/{uid}/yearGoals/{id}: year, title, icon?, color?, order?, target, entries [{id, date, note?}]
- users/{uid}/monthGoals/{id}: month "YYYY-MM", poza tym jak yearGoals
- users/{uid}/days/{YYYY-MM-DD}: habits {habitId: true albo false (nie udało się)}, weekly {goalId: liczba}, weeklyNotes? {goalId: [notatka każdego odznaczenia]}, note
- users/{uid}/settings/palette: colors ["#rrggbb"] (brak dokumentu = paleta domyślna)
- users/{uid}/settings/appearance: accent, nazwa koloru albo "#rrggbb" (brak = zielony)
- color w zadaniach: "#rrggbb"; starsze wpisy mogą mieć nazwę koloru (np. "blue")
- allowed/{uid}: dokument dodawany ręcznie w konsoli Firebase (lista właścicieli)

## Bezpieczeństwo
- Reguły Firestore: odczyt i zapis users/{uid}/** tylko gdy request.auth.uid == uid i istnieje allowed/{uid}.
- allowed/**: aplikacja może czytać tylko własny dokument, nikt nie może zapisywać.
- Wszystko inne zablokowane. Reguły mają testy w emulatorze (`npm run test:rules`).
- Repozytorium będzie publiczne: żadnych kluczy prywatnych, kont usługowych, mojego e-maila ani eksportu danych. Konfigurację webową trzymaj w .env.local, dodaj .env.example.

## Stan
Etapy 1–4 (szkielet, konto i zapis danych, podsumowanie z raportem, PWA i publikacja) są ukończone.

Pomysły na później, każdy z osobnym planem do akceptacji:
- Kopia danych do pliku i przywracanie z niej (w ustawieniach).
- Powiadomienie o wybranej godzinie. Wymaga usługi poza aplikacją, bo plan Spark nie ma funkcji uruchamianych o danej porze.
- Dźwięki, domyślnie wyłączone.
