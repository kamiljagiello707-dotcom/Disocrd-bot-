# 🍂 LeafCode – bot Discord dla studia programistycznego

Tickety, powitalnia, zaproszenia, cennik usług, wyceny, kalkulator kosztów, kolejka projektów, portfolio, legit checki, opinie,
panel klienta, developera i ownera, rozliczenia LTC, rekrutacja, konkursy, promocje, ochrona serwera i logi.
Wygląd i teksty są jak w BeachShop, tylko grzeczniej i pod studio kodu. **Menu i przyciski stoją pod banerem.** Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: kategorie, **74 kanały**, rangi, uprawnienia i **32 panele**. Ustawia też nazwę `🍂ヽLεɑfCodε™ヽBoty, Strony I Grafika`.

---

## 💻 Jak leci zamówienie
1. Klient na `#stwórz-ticket` wybiera `Zamówienie usługi`. W formularzu jest menu `Co chcesz zamówić?` z całym cennikiem (też `Bot Custom`, `Strona Custom`, `Grafika Custom`), a pod nim opis, termin, metoda płatności i kod rabatowy. Z `#cennik-usług` działa tak samo, tylko usługa jest już zaznaczona.
2. Developer klika `Przejmij Ticketa`. Ticket wskakuje do jego kategorii.
3. `Ustawienia Ticketa` → `Wyślij dane do płatności`. Klient dostaje numer i kwotę, a po przelewie klika `Zgłoś wpłatę`.
4. Projekt gotowy? `Ustawienia Ticketa` → `Zrealizowano`.
5. Klient klika `Potwierdzam odbiór projektu`. Legit check wpada sam na `#legit-checki`, a ticket się zamyka.
6. Coś nie gra? Klient klika `Zgłoś uwagi` i ticket zostaje otwarty.

Klient ma na potwierdzenie **24 godziny**. Po tym czasie legit check wpada jako niepotwierdzony.

**Klient nigdy nie zamknie ticketa.** Robią to moderacja i support. Mają też developerzy? `src/config.js` → `tickets.closeBy` → dopisz `'seller'`.

## 📐 Wycena projektu
1. Klient bierze `Wycena projektu` i podaje rodzaj, wymagania, budżet, termin i linki do inspiracji.
2. Developer ustala kwotę: `Ustawienia Ticketa` → `Zmień cenę`.
3. Klient wybiera metodę płatności i tym samym akceptuje wycenę. Dalej leci jak zwykłe zamówienie.

Usługa z ceną **0** pokazuje się w cenniku jako `Wycena indywidualna`.

## 🛡️ Middleman
Ktoś na Twoim serwerze kupuje od kogoś i nie chce ryzykować? Transakcji pilnuje middleman.
1. Jedna ze stron klika przycisk na `#utwórz-middlemana`: wybiera drugą osobę, wpisuje przedmiot i kwotę.
2. Powstaje wspólny ticket. Widzą go obie strony, middlemani i administracja.
3. Druga strona klika `Potwierdzam warunki`. Kupujący wpłaca kwotę z prowizją middlemanowi.
4. Po wszystkim middleman klika `Transakcja zakończona`. Ticket znika po **10 minutach**.

**Kto jest middlemanem?** `#panel-ownera` → `Dodaj osobę do zespołu` → stanowisko `Middleman`, albo `/middleman dodaj`. Dawaj tę rangę tylko zaufanym, bo przez ich ręce idą pieniądze.

**Prowizja:** 5% kwoty, ale nie mniej niż 5 PLN. Największa transakcja to 10 000 PLN. Zmienisz to w `src/config.js` → `middleman`.

## 🌐 Hosting
Klient kupuje, przedłuża i sprawdza hosting na `#hosting`. Dni i terminów pilnuje bot.

**Zakup i przedłużenie** (menu na `#hosting`):
- **Przez ticket:** klient wybiera pakiet i metodę płatności. Po `Zrealizowano` dni doliczają się same.
- **LTC bez ticketa:** przycisk `Opłać` → klient dostaje kwotę i adres, wysyła i wkleja TXID. Bot sprawdza wpłatę sam. Przycisk widać dopiero, gdy ustawisz adres LTC (`#panel-rozliczeń` → `Zmień adres LTC` albo `.env`). To ten sam adres co przy rozliczeniach developerów.

**Co się dzieje z terminem:**

| Kiedy | Kanał | Co robi bot |
|---|---|---|
| 7, 3 i 1 dzień przed końcem | `#hosting-wygasa` | oznacza klienta, wysyła PV i daje przycisk `Przedłuż Hosting` |
| koniec czasu | `#hosting-wygasł` | hosting jest zawieszony, klient ma jeszcze 7 dni na opłacenie |
| 7 dni po terminie | `#hosting-usunięto` | hosting usunięty z listy |

**Co robi Twój zespół:** bot nie ma dostępu do panelu hostingu. Gdy trzeba uruchomić, zawiesić, wznowić albo usunąć serwer, na `#hosting-zadania` wpada karta z pingiem administracji. Robisz to w panelu i klikasz `Zrobione`. Przy nowym serwerze wpisujesz też jego nazwę, Server ID i UUID, a czas klienta liczy się dopiero od tej chwili.

**Zarządzanie:** `/hosting` albo `#panel-ownera` → `Hosting`. Zmienisz tam termin i dane serwera, dodasz hosting ręcznie albo go usuniesz.

**Ceny:** `#panel-ownera` → `Cennik` → `Usługi Dodatkowe` → `Hosting`. Liczbę dni bot czyta z nazwy (`Hosting 6 Miesięcy`) albo opisu (`180 dni`).

## 🧮 Kalkulator, kolejka i portfolio
- **`#kalkulator-kosztów`:** klient zaznacza kilka usług, widzi sumę i od razu może złożyć zamówienie.
- **`#kolejka-projektów`:** ile projektów robicie i ile jest wolnych miejsc. Klient sprawdza tam też swoje miejsce. Limit (teraz **12**) i wstrzymanie zamówień: `#panel-ownera` → `Kolejka projektów`.
- **`#portfolio`:** developer wrzuca realizację ze zdjęciami przez `#panel-developera` → `Dodaj realizację`. Pod każdą jest `Zamów podobny projekt`.

## 💰 Jak zmienić ceny i usługi
`#panel-ownera` → `Cennik`. Dodasz tam kategorię, pakiet albo usługę, zmienisz cenę, opis i liczbę wolnych miejsc. Cennik, menu w formularzu, wyszukiwarka i kalkulator odświeżą się same.

Discord mieści w jednym menu **25 opcji**. Masz więcej usług? Bot najpierw zapyta o kategorię, a dopiero potem pokaże formularz.

**Ceny na start są przykładowe. Przejrzyj je, zanim otworzysz serwer.**

## 💼 Rozliczenia developerów
1. Co **7 dni** na `#rozliczenia` wpada lista, kto ma do zapłaty **5 PLN**.
2. Developer klika `Zapłać LTC`, a po przelewie `Podaj TXID` (numer transakcji z portfela).
3. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty.
4. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Kwotę, termin, adres LTC i osoby zmienisz na `#panel-rozliczeń`.

---

## ✨ Reszta funkcji
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera. Konto musi mieć 3 dni |
| `#powitalnia` | karta nowej osoby z awatarem i linkami do cennika oraz ticketów |
| `#zaproszenia`, `#ranking-zaproszeń` | kto kogo zaprosił i topka. Konta młodsze niż 7 dni się nie liczą |
| `#regulamin`, `#faq` | zasady serwera i zamówień, 13 gotowych odpowiedzi |
| `#stwórz-ticket` | zamówienie, wycena, pomoc, poprawki, współpraca, odbiór nagrody, zgłoszenie oszustwa |
| `#utwórz-middlemana` | bezpieczna transakcja dwóch osób pod okiem middlemana |
| `#hosting` | zakup, przedłużenie i termin hostingu |
| `#wolne-terminy` | ogłoszenie z `/termin` i ping dla chętnych |
| `#panel-klienta` | wydatki i ranga, historia zamówień, ranking, ukrywanie rang, przeniesienie danych na nowe konto |
| `#wylosuj-rabat` | raz na dobę losowanie rabatu od 3 do 15% |
| `#opinie-klientów` | opinia z trzema ocenami, tylko po zamówieniu |
| `#czy-legit`, `#zaznacz-reakcję` | dowody i głosy ✔ / ✖. Za ✖ klient ma 10 minut na dowód, a bez niego przerwę na 7 dni |
| `#dzienne-statystyki`, `#statystyki` | liczby, które odświeżają się same |
| `#nasz-zespół` | karta każdego developera: specjalizacje, legit checki i opinie |
| `#rekrutacja` | podania na Developera, Grafika i Support |
| `#blacklista`, `#oszuści` | sprawdzanie osoby i zgłoszenia z dowodami |
| `#promocje`, `#konkursy`, `#ogłoszenia` | pingi tylko dla chętnych z `#powiadomienia` |
| `#propozycje`, `#partnerstwa`, `#serwer-zapasowy` | to, co w nazwie |

**Auto ping:** po `Zrealizowano` klient dostaje ping na legit checkach, opiniach, zaznacz reakcję i czy legit. Znika po 1 sekundzie. Kanały zmienisz na `#panel-ownera` → `Auto ping`.

**Tickety pilnują się same:** po 5 minutach bez odpowiedzi klient dostaje przycisk, który pinguje zespół. Gdy to klient milczy, bot przypomina po 24 i 48 godzinach, a po 72 zamyka ticket.

**Rangi klientów** wchodzą same za wydaną kwotę: Klient od 1 PLN, Stały Klient od 150, VIP od 400, Premium od 1000. Od Stałego Klienta otwiera się Strefa VIP.

**Raport dnia:** po północy właściciel serwera dostaje na PV obrót, zamówienia, legit checki i nowe osoby z wczoraj.

## 🛡️ Ochrona serwera
Włączasz ją i wyłączasz na `#panel-ownera` → `Ochrona serwera`, a alarmy lecą na `#logi-ochrony`.

| Co | Co robi |
|---|---|
| **Anty nuke** | ktoś masowo usuwa kanały, rangi albo banuje → bot zabiera mu wszystkie rangi |
| **Auto naprawa** | po ataku bot stawia usunięte kanały i rangi od nowa |
| **Anty bot** | bot dodany przez kogoś spoza `Zaufani` wylatuje |
| **Straż serwera** | cofa groźne zmiany: `Administrator` dołożony do rangi, obcy webhook, zmieniona nazwa |
| **Anty scam** | kasuje podróbki stron, linki zbierające IP i groźne pliki |
| **Anty podszywanie** | zmienia nick komuś, kto udaje właściciela albo developera |
| **Anty RAID** | łapie falę wejść i spam |
| **Anty link, Anty reklama, Zasady czatu** | pilnują czatu |

- **Zaufani** to osoby i boty, których ochrona nie zatrzyma. Dodaj tam wspólnika i inne swoje boty.
- `Sprawdź serwer` szuka dziur w ustawieniach.
- Kopia serwera robi się sama co 6 godzin. Wiadomości z usuniętych kanałów nie wrócą, bo Discord kasuje je na zawsze.

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Zespół** | `/ticket` `/dane` `/termin` |
| **Moderacja** | `/ticket zamknij` `/blacklista` `/oszust` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/developer` `/middleman` `/hosting` `/zawieszenie` `/zmiana` `/ogloszenie` `/konkurs` `/zaproszenia bonus` `/kwarantanna` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `🍂ヽLeafCode™ヽStudio`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.

Animowany avatar bot ustawi sobie sam.

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`, z każdego innego od razu wychodzi. Żeby nikt nie mógł go nawet dodać (zrób to, gdy bot jest już u Ciebie):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Wklej ten sam link. Dane i tak trafią do osobnej bazy `leafcode`.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → przytrzymaj serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który developerzy płacą rozliczenia, a klienci hosting |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `leafcode` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról.
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Z konta założyciela serwera daj sobie rangę **Właściciel**, a zespół ustaw przez `/awans`.
4. `#panel-ownera` → `Cennik` i wpisz swoje ceny.
5. `#panel-ownera` → `Dodaj osobę do zespołu` (developer albo middleman). Każdy developer wpisuje swój BLIK, PayPal, LTC itd. na `#panel-developera` → `Moje dane do płatności`.
6. `#panel-ownera` → `Ochrona serwera` → `Zaufani`, a potem `Sprawdź serwer`.
7. Włącz **2FA** w Ustawieniach Serwera i na swoim koncie.

**Stary serwer do przebudowy?** `/setup` → `Usuń stare kanały`. Bot najpierw pokaże, co zniknie, i dopiero po kliknięciu coś usuwa. Wiadomości z tych kanałów przepadają na zawsze.

### 7. Nowsza wersja
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Reszta dzieje się sama:
- wchodzą nowe kanały i rangi, nazwy zmieniają się na nowe, a panele przemalowują,
- ceny, tickety, rangi osób i wiadomości zostają,
- **Twoich własnych kanałów i kanałów, którym zmieniasz nazwę ręcznie, bot nie rusza.**

Zmiana nazw zajmuje chwilę, bo Discord pilnuje tempa. Rola bota musi być **na samej górze** listy ról, inaczej nie zmieni nazw rang.

---

## ✏️ Co ustawić pod siebie
| Co | Teraz | Gdzie |
|---|---|---|
| Usługi i ceny | przykładowe: boty od 20 PLN, strony od 40, grafika od 15, konfiguracja serwera od 20, hosting od 10 | `#panel-ownera` → `Cennik` |
| Metody płatności | PSC 15%, reszta 0%. Kod BLIK, MyPSC, Skrill i ZEN są wyłączone | `#panel-ownera` → `Metody płatności` |
| Kolejka | 12 projektów naraz | `#panel-ownera` → `Kolejka projektów` |
| Limit developera | największe zamówienie, jakie może wziąć, widać go w nicku: `[LIMIT 100]` | `#panel-ownera` → `Zmień limit developera` |
| Prowizja middlemana | 5%, nie mniej niż 5 PLN | `src/config.js` → `middleman` |
| Hosting | przypomnienia 7, 3 i 1 dzień przed końcem, 7 dni na opłacenie po terminie, zadania dostaje administracja | `src/config.js` → `hosting` |
| Rozliczenia | 5 PLN co 7 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Rekrutacja | Developer i Grafik: 16 lat, konto 30 dni. Support: 15 lat, konto 14 dni | `#panel-ownera` → `Rekrutacja` |
| Rabat za opinię | wyłączony | `#panel-ownera` → `Rabat za opinię` |
| Losowanie rabatu | 3 / 5 / 10 / 15%, połowa losów pusta, kod ważny 72 h | `src/config.js` → `drop` |
| Serwer zapasowy | bez linku | `#panel-ownera` → `Serwer zapasowy` |
| Regulamin i teksty | gotowe, regulamin przejrzyj pod siebie | `src/config.js` → `rules` i `texts` |

## 🎨 Grafiki
- **Folder `grafiki/`** wrzucasz ręcznie w Ustawieniach Serwera: `ikona-serwera.gif` (animowana, od **1. poziomu** boostów), `ikona-serwera.png` (zwykła, od razu) i `baner-serwera.jpg` (od **2. poziomu** boostów).
- `logo-bez-tla.png` i `logo-bez-czapki.png` są do czego chcesz. Wersja bez czapki przyda się po zimie.
- **Banery paneli:** podmień plik w `assets/banery/` (ta sama nazwa, **1500×500**) i zrestartuj bota.
- **Emotki:** bot przy starcie sam wgrywa 118 ikonek z `emotki/`. Podmienisz plik i zrestartujesz bota? Nowa wejdzie sama.
- **Ikonki rang** z `ikony-rang/` działają od **2. poziomu** boostów. Niżej bot daje na końcu nazwy zwykłe emoji.
- **Skąd grafiki:** liść, tło i banery są narysowane od zera pod LeafCode. Napisy to fonty Baloo 2 i JetBrains Mono (licencja OFL), a symbole na ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT). Wszystkiego możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
