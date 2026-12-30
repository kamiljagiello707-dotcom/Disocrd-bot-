# 🐒 JungleExchange – bot Discord do wymiany walut

Weryfikacja, nowe osoby, zaproszenia, regulamin, tickety, lista prowizji, kalkulator, middleman, legit checki, zaznacz reakcje, zgłoś oszusta,
blacklista, panel klienta, exchangera i ownera, rozliczenia LTC, rekrutacja, konkursy, promocje, ochrona serwera i logi.
Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: kategorie, **58 kanałów**, rangi, uprawnienia i **26 paneli**. Ustawia też nazwę `🐒ヽJunglε Exchɑngε™ヽSzybkie Wymiany`.

---

## 💱 Jak leci wymiana
1. Klient na `#stwórz-ticketa` wybiera `Wymiana`, wpisuje kwotę, a potem **co wysyła i co chce dostać**. Prowizja liczy się sama.
2. Powstaje ticket z podsumowaniem: kwota, prowizja i ile klient dostanie.
3. Exchanger klika `Przejmij Ticketa`. Ticket wskakuje do jego kategorii, a klient dostaje **dane do wpłaty** z przyciskami `Kopiuj` i `Ping`.
4. Exchanger sprawdza wpłatę u siebie i wysyła kaskę.
5. `Ustawienia Ticketa` → `Wymiana Zrealizowana`. Klient dostaje podsumowanie i gotowy wzór legit checka.
6. Klient wrzuca LC na `#legit-checki`, a ticket zamyka się sam. Bez LC zamknie się po 24 godzinach.

**Klient nigdy nie zamknie ticketa.** Zamyka go administracja. Mają to robić też exchangerzy? `src/config.js` → `tickets.closeBy` → dopisz `'seller'`.

## 🔁 Zmiana kwoty na tickecie
Klient jednak wysyła więcej albo mniej? Dwie drogi:
- `Ustawienia Ticketa` → `Zmień Kwotę`,
- komenda `/ticket kwota ile:250`. Możesz też dopisać własną prowizję w procentach, np. `prowizja:5`.

Bot od nowa liczy prowizję i wypłatę, a potem sam poprawia podsumowanie na tickecie.

## 💸 Prowizje
Wszystko na `#panel-ownera`, bez grzebania w plikach:

| Co | Gdzie |
|---|---|
| Procent dla każdej wymiany | `Zmień Prowizje` |
| Najmniejsza prowizja (teraz **4 PLN**) | `Zmień Najmniejszą Prowizję` |
| Czego akurat nie wymieniacie | `Włącz Albo Wyłącz Waluty` |
| Stop na nowe wymiany | `Wstrzymaj Wymiany` |

Po zmianie `#lista-prowizji` i kalkulator od razu pokazują nowe liczby. **Procenty na start są przykładowe – przejrzyj je, zanim otworzysz serwer.**

**Oblicz prowizję** działa w dwie strony: ile dostaniesz za swoją kwotę albo ile wysłać, żeby dostać tyle, ile chcesz. Umie też euro, dolary i funty po kursie NBP.

## 🥷 Oszuści i blacklista
- **Zgłoś oszusta:** klient klika przycisk na `#zgłoś-oszusta`, wpisuje kto, na ile i co się stało, i dorzuca screeny. Ticket widzi tylko administracja, a dowody lądują na `#dowody`.
- **Winny?** Jednym przyciskiem na tickecie albo przez `/oszust` wrzucasz osobę na `#oszuści`. Kto zgłosił, dostaje od bota podziękowanie.
- **Blacklista:** `/blacklista`. Taka osoba otworzy tylko ticket z odwołaniem, a po zdjęciu z listy rangi wracają same.
- `Sprawdź Osobę` mówi każdemu od razu, czy ktoś jest na liście.

## 🤝 Middleman
1. Ktoś na `#utwórz-middlemana` wybiera drugą stronę, wpisuje przedmiot i kwotę.
2. Powstaje wspólny ticket dla obu stron. Druga strona **potwierdza warunki** przyciskiem.
3. Middleman bierze ticket i pilnuje kaski, aż obie strony mają swoje.

Prowizja to **5%**, najmniej 5 PLN: `src/config.js` → `middleman`.

## ✅ Zaznacz reakcje
Klient klika ✔ albo ✖ pod panelem. Za ✖ ma 10 minut na dowód, a bez niego leci przerwa na 7 dni. Liczbę widać w nazwie kanału.

## 💻 Rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto z exchangerów ma do zapłaty **5 PLN**.
2. Exchanger klika `Zapłać LTC`, a po przelewie `Podaj TXID` (numer transakcji z portfela).
3. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak gra, sam odhacza wpłatę.
4. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Kwotę, termin, adres LTC i osoby, które płacą, zmienisz na `#panel-rozliczeń`.

## 📶 Limity exchangerów
- **Limit** to największa wymiana, jaką ktoś może wziąć. Bot dopisuje go do nicku: `Nick [LIMIT 100]`.
- `#panel-ownera` → `Zmień Limit Exchangera` albo `/exchanger`.
- Zawieszony exchanger nie przejmie żadnego ticketa.
- Nicku założyciela serwera bot nie zmieni, bo Discord na to nie pozwala.

---

## ✨ Reszta funkcji
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera. Konto musi mieć 3 dni |
| `#nowe-osoby`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił. Konta młodsze niż 7 dni się nie liczą |
| `#regulamin` | ogólny i wymian |
| `#legit-checki` | bot pilnuje wzoru: `+rep @Exchanger Exchanged LTC to BLIK 200.00 PLN` |
| `#opinie-klientów` | opinie z trzema ocenami |
| `#dzienne-lc` | dzisiejsze legitki i kwoty, odświeżane co 5 minut |
| `#panel-klienta` | statystyki, historia wymian, topka, ukrywanie rang i przenoszenie na nowe konto |
| `#wylosuj-zniżkę` | raz na dobę losowanie niższej prowizji (10%, 20%, 35% albo 50% taniej) |
| `#promocje`, `#konkursy`, `#ogłoszenia` | pingi tylko dla chętnych z `#wybierz-pingi` |
| `#nasza-kadra` | karta każdego exchangera: legitki, opinie i co wymienia |
| `#rekrutacja` | podania na Exchangera i Pomocnika |
| `#partnerstwa`, `#serwer-zapasowy`, `#propozycje`, `#boosty` | to, co w nazwie |
| `#panel-exchangera` | zarobki, ostatnie wymiany, topka, `Co Wymieniam`, dane do wpłat |

**Auto Ping:** po każdej zrealizowanej wymianie klient dostaje ping na legit checkach, opiniach i zaznacz reakcje. Po 1 sekundzie ping znika. Kanały zmienisz na `#panel-ownera` → `Auto Ping`.

**Tickety pilnują się same:** po 5 minutach bez odpowiedzi klient dostaje przycisk, który pinguje ekipę. Gdy to klient milczy, bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket.

**Raport dnia:** po północy właściciel serwera dostaje na PV obrót, prowizje, legitki i nowe osoby z wczoraj.

## 🛡️ Ochrona serwera
Działa od razu. Włączasz i wyłączasz ją na `#panel-ownera` → `Ochrona Serwera`, a alarmy lecą na `#logi-ochrony`.

| Co | Co robi |
|---|---|
| **Anty Nuke** | ktoś masowo usuwa kanały, rangi albo banuje → bot zabiera mu wszystkie rangi |
| **Auto Naprawa** | po ataku bot stawia usunięte kanały i rangi od nowa |
| **Anty Bot** | bot dodany przez kogoś spoza `Zaufani` wylatuje |
| **Straż Serwera** | cofa groźne zmiany: `Administrator` dołożony do rangi, obcy webhook, zmieniona nazwa |
| **Anty Scam** | kasuje podróbki stron, linki zbierające IP i groźne pliki |
| **Anty Podszywanie** | zmienia nick komuś, kto udaje właściciela albo exchangera |
| **Anty RAID** | łapie falę wejść i spam |
| **Anty Link, Anty Reklama, Czat To Nie Rynek** | pilnują czatu |

- **Zaufani** to osoby i boty, których ochrona nie zatrzyma. Dodaj tam wspólnika i inne swoje boty.
- `Sprawdź Serwer` szuka dziur w ustawieniach, a `Napraw` łata to, co się da.
- Kopia serwera robi się sama co 6 godzin. Wiadomości z usuniętych kanałów nie wrócą, bo Discord kasuje je na zawsze.

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket przejmij, dodaj, usun, kwota, wezwij` `/dane` |
| **Moderacja** | `/ticket zamknij` `/blacklista` `/oszust` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/exchanger` `/middleman` `/zawieszenie` `/zmiana` `/ogloszenie` `/konkurs` `/promocja` `/zaproszenia bonus` `/kwarantanna` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `JungleExchange`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.

Animowany avatar z małpką bot ustawi sobie sam.

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`, z każdego innego od razu wychodzi. Żeby nikt nie mógł go nawet dodać (zrób to, gdy bot jest już u Ciebie):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Wklej ten sam link. Dane i tak trafią do osobnej bazy `jungleexchange`.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → przytrzymaj serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który exchangerzy płacą rozliczenia |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `jungle` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról.
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Z konta założyciela serwera daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel-ownera` → `Zmień Prowizje` i wpisz swoje procenty.
5. `#panel-ownera` → `Dodaj Osobę Do Ekipy` – exchangerzy i middleman.
6. Każdy exchanger wpisuje swój BLIK, PayPal, LTC itd. na `#panel-exchangera` → `Moje Dane Do Wpłat`. **Bez tego klient nie dostanie, gdzie wysłać kaskę** (bot sam o tym przypomni przy przejęciu).
7. `#panel-ownera` → `Ochrona Serwera` → `Zaufani`, a potem `Sprawdź Serwer`.
8. Włącz **2FA** w Ustawieniach Serwera i na swoim koncie.

**Stary serwer do przebudowy?** `/setup` → `Usuń Stare Kanały`. Bot najpierw pokaże, co zniknie, i dopiero po kliknięciu coś usuwa. Wiadomości z tych kanałów przepadają na zawsze.

### 7. Nowsza wersja
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Panele odświeżą się same, a prowizje zostają, bo siedzą w bazie.

---

## ✏️ Co ustawić pod siebie
| Co | Teraz | Gdzie |
|---|---|---|
| Kwota jednej wymiany | od 10 do 10 000 PLN | `src/config.js` → `wymiana` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień Kwotę I Termin` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 500, VIP 2000, Król Dżungli 10 000 | `src/config.js` → `clientRanks` |
| Rekrutacja | Exchanger: 16 lat i 20 legitek. Pomocnik: 14 lat | `#panel-ownera` → `Rekrutacja` |
| Zniżka za opinię | wyłączona | `#panel-ownera` → `Zniżka Za Opinię` |
| Serwer zapasowy | bez linku | `#panel-ownera` → `Serwer Zapasowy` |
| Regulamin i teksty | gotowe | `src/config.js` → `rules` i `texts` |

## 🎨 Grafiki
- **Folder `grafiki/`** wrzucasz ręcznie w Ustawieniach Serwera: `ikona-serwera.gif` (animowana, od **1. poziomu** boostów), `ikona-serwera.png` (zwykła, od razu), `baner-serwera.jpg` (od **2. poziomu** boostów) i `logo-bez-tla.png` (do czego chcesz).
- **Banery paneli:** podmień plik w `assets/banery/` (ta sama nazwa) i zrestartuj bota.
- **Emotki:** bot przy starcie sam wgrywa ikonki z `emotki/`. Podmienisz plik i zrestartujesz bota? Nowa wejdzie sama.
- **Ikonki rang** z `ikony-rang/` działają od **2. poziomu** boostów. Niżej bot daje na końcu nazwy zwykłe emoji.
- **Skąd grafiki:** małpka, napis i tło są z Twojego banera i logo. Napisy na banerach to font Slackey, a symbole na ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT). Obu możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
