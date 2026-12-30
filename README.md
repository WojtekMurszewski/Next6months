# Next6months

Mobilna aplikacja do celów rocznych, miesięcznych i tygodniowych, codziennych nawyków i notatek. Instaluje się na telefonie jak zwykła aplikacja i działa bez internetu.

*A mobile-first PWA for yearly, monthly and weekly goals, daily habits and notes. The interface is in Polish.*

**[Wypróbuj w przeglądarce](https://next6months-e9be2.web.app/)**: wybierz „Wejdź jako gość”. Konto nie jest potrzebne, dane są przykładowe i nic się nie zapisuje. Najlepiej wygląda na telefonie.

<p align="center">
  <img src="docs/today.png" width="23%" alt="Dziś: nawyki na wybrany dzień">
  <img src="docs/week.png" width="23%" alt="Tydzień: cele tygodniowe z postępem">
  <img src="docs/month.png" width="23%" alt="Miesiąc: cele miesięczne">
  <img src="docs/year.png" width="23%" alt="Rok: cele roczne">
</p>
<p align="center">
  <img src="docs/summary.png" width="23%" alt="Podsumowanie miesiąca">
  <img src="docs/calendar.png" width="23%" alt="Kalendarz z procentem zrobionych nawyków">
  <img src="docs/celebration.png" width="23%" alt="Kot z podpisem i konfetti po odznaczeniu celu rocznego">
  <img src="docs/empty.png" width="23%" alt="Śpiący kot, gdy nie ma jeszcze żadnego nawyku">
</p>

U góry: Dziś, Tydzień, Miesiąc i Rok. Na dole: Podsumowanie, kalendarz nawyków, odznaczony cel roczny i dzień bez nawyków. Zrzuty pochodzą z trybu gościa i pokazują przykładowe dane.

## Co potrafi

- **Dziś:** nawyki codzienne lub w wybrane dni tygodnia, oznaczane jako zrobione albo nieudane, i notatka do dnia. Nawyk można zacząć wstecz albo zaplanować na później.
- **Tydzień:** cele w rodzaju „siłownia 4 razy w tygodniu”, z datą i notatką każdego odznaczenia.
- **Miesiąc:** mniejsze cele na jeden miesiąc, np. „ugotować 4 nowe dania”.
- **Rok:** cele z liczbą powtórzeń od 1 do 100, np. „przeczytać 6 książek”. Każde odznaczenie świętuje kot z podpisem, a ukończenie celu kot na całym ekranie.
- **Kalendarz:** procent zrobionych nawyków każdego dnia. Otwiera go płomyk z serią dni albo przeciągnięcie nagłówka „Dziś” w dół.
- **Podsumowanie:** wykonanie w miesiącu, serie, porównanie z poprzednim miesiącem i raport PNG za miesiąc, kwartał lub rok. Raport powstaje na urządzeniu.
- **Wygląd:** ikona i kolor każdego zadania, kolor aplikacji, tryb jasny i ciemny.
- **Blokada odciskiem palca:** do włączenia w ustawieniach po zalogowaniu, osobno na każdym urządzeniu. Chroni przed zaglądaniem do aplikacji na odblokowanym telefonie, ale nie szyfruje danych.
- **Tryb gościa:** wszystko można wypróbować na przykładowych danych. Nic się nie zapisuje.

## Technologia

React, TypeScript, Vite, Firebase (logowanie Google, Cloud Firestore, Hosting), vite-plugin-pwa, Vitest. Wystarcza darmowy plan Firebase.

- Aplikacja jest prywatna: dane zapisuje tylko właściciel z listy `allowed`. Pilnują tego [reguły Firestore](firestore.rules), a nie sam interfejs. Reguły mają testy w emulatorze.
- Logika dat, serii i postępu jest w [src/logic](src/logic), oddzielona od interfejsu i pokryta testami. Dni to lokalne daty „RRRR-MM-DD”, więc strefa czasowa ich nie przesuwa.
- Gość i właściciel używają tego samego interfejsu danych, [DataStore](src/data/store.ts). Dane gościa są tylko w pamięci.
- Blokada korzysta z WebAuthn. Odcisk albo PIN sprawdza telefon, a aplikacja zapamiętuje tylko identyfikator klucza.
- Nowa wersja pobiera się w tle i włącza przy następnym uruchomieniu.

## Uruchomienie

Potrzebny jest Node.js w aktualnej wersji LTS.

```sh
npm install
npm run dev
```

Bez dalszej konfiguracji działa tryb gościa.

### Własne konto i zapis danych

1. W konsoli Firebase utwórz projekt i aplikację webową, włącz logowanie Google i utwórz bazę Cloud Firestore.
2. Skopiuj `.env.example` jako `.env.local` i wpisz konfigurację swojej aplikacji.
3. Wybierz projekt i opublikuj reguły: `npx firebase login`, `npx firebase use --add`, `npx firebase deploy --only firestore:rules`.
4. Zaloguj się w aplikacji. Zobaczysz komunikat o braku dostępu, ale konto pojawi się w Firebase, w Authentication.
5. W Firestore dodaj dokument `allowed/{uid}` z identyfikatorem swojego konta i zaloguj się ponownie.

### Polecenia

| Polecenie | Działanie |
|---|---|
| `npm run dev` | wersja robocza na komputerze |
| `npm run dev:phone` | to samo, dostępne też z telefonu w tej samej sieci (tylko tryb gościa) |
| `npm test` | testy logiki |
| `npm run test:rules` | testy reguł w emulatorze, wymagają Javy |
| `npm run build` | wersja do publikacji w `dist` |
| `npm run deploy` | testy, build i publikacja w Firebase Hosting |

## Licencje

Czcionki Righteous i Sora są na licencji SIL Open Font License, jej teksty są w [src/fonts](src/fonts). Ikony pochodzą z biblioteki Lucide (licencja ISC). Zdjęcia kotów są na licencji CC0 albo w domenie publicznej, ich źródła są w [src/cats/SOURCES.md](src/cats/SOURCES.md). Rysunkowy kot jest własny.
