# 🌊 Wymień Kaskę – bot Discord pod exchange

Prowizje z kalkulatorem, tickety wymiany, middleman, legit checki, opinie, panel klienta, exchangera i ownera,
rozliczenia LTC, konkursy, zniżki, rekrutacja, blacklista i logi. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **19 ról, 54 kanały, 19 kategorii i 21 paneli**. Ustawia też nazwę `🌊︲Wymιεń Kɑskę`, a jak serwer nie ma ikony, to wrzuca logo.

---

## 💱 Jak leci wymiana
1. Klient na `#prowizje` wybiera walutę i widzi, ile procent bierzecie. Na `#oblicz-prowizję` policzy dokładnie, ile dostanie albo ile musi wysłać.
2. Klika `Kliknij, aby wymienić!` (albo wchodzi przez `#stwórz-ticket`), wpisuje kwotę, waluty i gdzie wysłać kaskę.
3. Exchanger klika `Przejmij Ticketa`. Ticket wskakuje do jego własnej kategorii `💱︲/Wymιεń Kɑskę × Nick`, a klient dostaje dane do wpłaty z przyciskami `Kopiuj` i `Ping`.
4. Klient wysyła kaskę i klika `Ping`. Exchanger potwierdza wpłatę, robi wypłatę i daje `Wymiana Zrealizowana`.
5. Klient dostaje gotowy wzór legit checka. Po `+rep` ticket zamyka się sam, a transkrypt leci na kanał i na PV klienta.

- **Klient nigdy nie zamknie ticketa.** Robi to tylko ekipa.
- **Nikt nie odpisuje?** Po 5 minutach klient dostaje przycisk `Powiadom Zespół`.
- **Klient milczy?** Bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket sam. Opłaconej wymiany nie zamknie nigdy.
- **Wszystkie kwoty są w PLN.** Przy LTC i krypto klient też wpisuje wartość w złotówkach.

## 💯 Jak zmienić prowizje
Wszystko na `#panel-ownera`, bez grzebania w plikach:
1. **Zmień Prowizje:** wybierz, co wysyła klient, potem na co wymieniacie (możesz zaznaczyć kilka naraz) i wpisz procent. `0` to wymiana 1:1, a puste pole znaczy „takiej wymiany nie robimy”.
2. **Zmień Najmniejszą Prowizję:** kwota, poniżej której nie schodzicie (na start `1.50 PLN`).
3. **Włącz Albo Wyłącz Waluty:** odznaczona waluta znika z menu klientów.

Karta ze zmianą sama wpada na `#zmiany`. Otwarte tickety zostają przy starej prowizji.
**Prowizje na start są przykładowe** – przejrzyj je, zanim otworzysz serwer.

## 🤝 Jak działa middleman
1. Ktoś na `#middleman` wybiera drugą osobę, wpisuje przedmiot i kwotę.
2. Druga strona potwierdza warunki przyciskiem.
3. Middleman pilnuje kaski i klika `Transakcja Zakończona`. Prowizja to **5%**, ale nie mniej niż `5.00 PLN`.

## 💻 Jak lecą rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto z exchangerów ma do zapłaty **5 PLN**.
2. Exchanger klika `Zapłać LTC` i dostaje adres z dokładną kwotą.
3. Po przelewie klika `Podaj TXID` (numer transakcji z portfela).
4. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
5. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Właściciel domyślnie nie płaci. Zmienisz to na `#panel-rozliczeń` → `Wybierz, kto płaci`.

## 📶 Limity i zawieszenia exchangerów
- **Limit** to największa wymiana, jaką exchanger może wziąć. Bot sam dopisuje go do nicku: `Fala [ MAX 100 PLN ]`, a bez limitu `Fala [ MAX ∞ ]`.
- Ustawisz go przy dodawaniu osoby, na `#panel-ownera` → `Zmień Limit Exchangera` albo przez `/exchanger limit`.
- **Zawieszony** exchanger nie przejmie żadnego ticketa. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

## ⛵ Jak leci rekrutacja
1. Ktoś na `#rekrutacja` wypełnia formularz: wiek, legit checki, budżet, screeny legitek i doświadczenie.
2. Bot sprawdza wymagania. Kto ich nie spełnia, dostaje odmowę.
3. Powstaje ticket, który widzi tylko administracja: `Przyjmij` daje rangę i limit, `Odrzuć` wysyła powód na PV.

Na start otwarte jest stanowisko **Exchanger**. **Pomocnika** otworzysz na `#panel-ownera` → `Zmień Rekrutację`.
**Legitek z innych serwerów bot nie sprawdzi**, dlatego przed `Przyjmij` zerknij na screeny.

---

## ✨ Co umie

### 🐟 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#nowe-osoby`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin` | menu z regulaminami, strony przełączasz przyciskami |
| `#prowizje`, `#oblicz-prowizję` | prowizje dla każdej waluty i kalkulator w obie strony |
| `#stwórz-ticket` | wymiana, pomoc, odbiór nagrody, zgłoszenie oszusta |
| `#middleman` | bezpieczny deal z kimś, kogo nie znasz |
| `#legit-checki`, `#zaznacz-reakcję` | wzór `+rep` i głosowanie, czy jesteście legit. Obie liczby widać w nazwie kanału |
| `#opinie-klientów` | opinia z trzema ocenami |
| `#dzienne-lc` | dzisiejsze legit checki, kwota i rekordy |
| `#panel-klienta` | statystyki, historia, topka, ukrywanie rang, przenoszenie konta |
| `#zniżki` | raz na 24 h kod na niższą prowizję albo pudło |
| `#promocje`, `#konkursy`, `#wybierz-pingi` | ogłoszenia z pingiem tylko dla chętnych |
| `#nasza-kadra`, `#topka-zaproszeń`, `#boosty`, `#propozycje` | exchangerzy z obrotem, ranking, podziękowania za boost, pomysły z głosowaniem |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i przyciskiem odwołania |

Na czacie bot sam kasuje linki i `@everyone`, a co 30 minut przypomina, że czat to nie rynek (tylko gdy ktoś pisze).

### 💱 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel-exchangera` | zarobki, ostatnie wymiany, dane do wpłat |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe prowizje, limity, zawieszenia, nowe osoby, awanse i degradacje |

### 🔱 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel-ownera` | prowizje, waluty, osoby w ekipie, limity i zawieszenia, rekrutacja, wstrzymanie wymian |
| `#panel-rozliczeń` | kto wisi, odhaczanie i darowanie opłat, kwota i termin, adres LTC, historia |
| Logi (11 kanałów) | transkrypty wymian i pomocy, dowody, tickety, LC, finanse, ekipa, kary, wiadomości, wejścia, serwer |

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket zamknij, przejmij, dodaj, usun, kwota, wezwij` `/dane` |
| **Moderacja** | `/blacklista dodaj, usun` `/oszust dodaj, usun` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/exchanger dodaj, usun, limit` `/middleman dodaj, usun` `/zawieszenie ustaw, zdejmij` `/zmiana` `/ogloszenie` `/promocja` `/konkurs` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Wymień Kaskę`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Avatar bot ustawia sobie sam (`assets/avatar.png`).

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi-serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już na Twoim serwerze):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/wymienkaske`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/wymienkaske` przed `?`.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który exchangerzy płacą rozliczenia |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `wymienkaske` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel-ownera` → `Zmień Prowizje` i ustaw swoje.
5. Exchangerzy i middlemani: `#panel-ownera` → `Dodaj Osobę Do Ekipy`. Każdy exchanger wpisuje swój BLIK itd. na `#panel-exchangera` → `Moje Dane Do Wpłat`.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam odświeży panele, `/setup` nie trzeba. Twoje prowizje siedzą w bazie, więc zostają.

### 8. Czysty start: stare kanały won, nowe stają
1. Wpisz `/setup` i kliknij `Usuń Stare Kanały`.
2. Bot pokaże, ile kanałów zniknie, które są spoza bota i co zostaje. Dopóki nie klikniesz dalej, nic się nie dzieje.
3. `Usuń I Postaw Nowe` usuwa stare i stawia świeże. `Usuń Tylko Te Spoza Bota` czyści resztki po starym serwerze, a kanały bota zostawia.

**Uwaga:** wiadomości z usuniętych kanałów przepadają na zawsze. Listę zostawianych kanałów zmienisz w `src/config.js` → `oldChannels`.

---

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Prowizje | np. BLIK → LTC 6%, LTC → BLIK 0%, PSC → BLIK 15%, nie mniej niż 1.50 PLN | `#panel-ownera` → `Zmień Prowizje` |
| Waluty | BLIK, Kod BLIK, LTC, Crypto, PayPal, PSC, MyPSC, Skrill, ZEN i Revolut. Przelew jest wyłączony | `#panel-ownera` → `Włącz Albo Wyłącz Waluty` |
| Rekrutacja | Exchanger: 16 lat, 20 LC, konto 30 dni. Pomocnik: 14 lat, konto 14 dni (zamknięty) | `#panel-ownera` → `Zmień Rekrutację` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Kwota wymiany | od 5 do 10 000 PLN | `src/config.js` → `wymiana` |
| Middleman | 5%, minimum 5 PLN | `src/config.js` → `middleman` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 500, VIP 2 000, Wieloryb 10 000 | `src/config.js` → `clientRanks` |
| Losowanie zniżek | 50% pudło, 25% prowizja niższa o 10%, 15% o 20%, 8% o 35%, 2% o połowę | `src/config.js` → `drop` |
| Regulamin | ogólny i wymian, razem 7 stron | `src/config.js` → `rules` |

**Usuniesz zły legit check ręcznie?** Bot zdejmie go też z licznika i statystyk exchangera.

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1600×467**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Literki `ɑ ε ι`:** bot sam wstawia je w wyróżnionych słowach, więc w kodzie piszesz normalnie. Ile ich ma być, ustawisz w `src/config.js` → `letters`: `'czasem'`, `'zawsze'` albo `false` (wcale).
- **Emotki:** bot przy starcie sam wgrywa 91 wodnych ikonek z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.
- **Skąd grafiki:** symbole na ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT), a napisy na banerach to font Lilita One (SIL OFL). Obu możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
