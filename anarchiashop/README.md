# ⚔️ AnarchiaShop – bot Discord sklepu z kaską Minecraft

Cenniki trybów, tickety z przeliczaniem kursu, legit checki, rozliczenia sprzedawców w LTC (bot sam sprawdza przelew),
panele klienta, sprzedawcy, realizatora i ownera, partnerstwa, konkursy, zniżki, blacklista i logi. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **20 ról, 51 kanałów, 18 kategorii i 21 paneli**. Przy okazji daje serwerowi nazwę `⚔️ヽAnɑrchιɑ Shop × Sεzon 1`, a jak nie ma ikony, to wrzuca logo.

---

## 🛒 Jak leci zamówienie
1. Klient wybiera `Zakup Kaski` na `#stwórz-ticketa` i podaje: tryb, kwotę, nick w grze, metodę płatności i kod zniżkowy. Bot od razu liczy, ile kaski dostanie.
2. Sprzedawca klika `Przejmij Ticketa`: ticket wskakuje do kategorii **Anarchia Shop • Przejęte**, a bot sam wysyła klientowi jego dane do płatności z przyciskami `Kopiuj` i `Ping`.
3. Klient płaci i klika `Ping`, a sprzedawca potwierdza wpłatę.
4. Sprzedawca oddaje kaskę i klika `Kaska Wydana`. Klient dostaje gotowy wzór legit checka.
5. Po `+rep` ticket zamyka się sam, a transkrypt (plik siedzi w środku embeda) leci na kanał i na PV klienta. Legit checka bot wrzuca z nickiem i awatarem klienta, więc nikt go potem nie zmieni ani nie skasuje.

- **Klient nigdy nie zamknie ticketa.** Robi to tylko ekipa.
- **Odprzejęty ticket** wraca do swojej kategorii. Kto go widzi i kto w nim pisze, nie zmienia się od samego przeniesienia. Nie chcesz przenoszenia? `src/config.js` → `tickets.claimedCategory: ''`.
- **Nikt nie odpisuje?** Po 5 minutach klient dostaje przycisk `Powiadom zespół`.
- **Klient milczy?** Bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket sam. Opłaconego zamówienia nie zamknie nigdy.

## 💻 Jak lecą rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto ma do zapłaty **5 PLN**.
2. Sprzedawca klika `Zapłać LTC` i dostaje adres z dokładną kwotą.
3. Po przelewie klika `Podaj TXID` (numer transakcji z portfela).
4. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
5. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić (niżej).

Właściciel domyślnie nie płaci. Zmienisz to na `#panel-rozliczeń` → `Wybierz, kto płaci`.

## 🏷️ Limity i zawieszenia sprzedawców
- **Limit** to największe zamówienie, jakie sprzedawca może wziąć. Bot sam dopisuje go do nicku: `Steve [Limit 100PLN]`, a bez limitu `Steve [Limit NL]`.
- Ustawisz go przy dodawaniu osoby, na `#panel-ownera` → `Zmień limit sprzedawcy` albo przez `/sprzedawca limit`.
- **Zawieszony** sprzedawca nie przejmie żadnego ticketa. Karta z powodem wpada na `#zmiany`.
- Zawiesisz go na `#panel-ownera`, `#panel-rozliczeń` albo przez `/zawieszenie`. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

---

## 📝 Jak leci rekrutacja
1. Ktoś wybiera stanowisko na `#rekrutacja`. Pod każdym widać wymagania: wiek, wiek konta Discord, a u sprzedawcy też liczbę legit checków.
2. Wypełnia formularz. Sprzedawca podaje, ile ma legitek i gdzie one są, dodaje **screeny** i pisze, ile ma kaski na start.
3. Bot sprawdza wymagania. Kto ich nie spełnia, dostaje odmowę, a próba ląduje w logach ekipy.
4. Powstaje ticket, który widzi tylko administracja. Bot dopisuje, od kiedy ta osoba ma konto, od kiedy jest na serwerze, ile u Was wydała i ile razy dostała odmowę.
5. **`Przyjmij`**: Pomocnik (albo Okres Próbny) dostaje rangę, a Sprzedawca rangę i limit podpowiedziany z liczby legitek. Karta wpada na `#awanse` albo `#zmiany`.
6. **`Odrzuć`**: wpisujesz powód, ta osoba dostaje go na PV i może spróbować znowu za 7 dni.

Ticket zamyka się sam 10 minut po decyzji. **Liczby legitek z innych serwerów bot nie sprawdzi**, dlatego przed `Przyjmij` zerknij na screeny i link.

Limit na start: od 20 LC 50 PLN, od 50 LC 100 PLN, od 100 LC 250 PLN, od 250 LC bez limitu. Przy przyjmowaniu możesz wpisać inny.

---

## ✨ Co umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#witamy`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin-serwera` | przycisk z zasadami i `Kliknij, aby zgłosić problem` |
| `#anarchia-lf` | cennik: kurs, próg od 100 PLN i minimalne zamówienie |
| `#stwórz-ticketa` | zakup, pomoc, odbiór nagrody, zgłoszenie oszusta, partnerstwo, odwołanie |
| `#legit-checki`, `#zaznacz-reakcję` | wzór `+rep` i głosowanie, czy sklep jest legit. Obie liczby widać w nazwie kanału |
| `#opinie-klientów` | opinia z trzema ocenami |
| `#panel-klienta` | statystyki, historia, topka, ukrywanie rang, przenoszenie konta |
| `#wylosuj-zniżkę` | raz na 24 h kod od 3% do 15% albo pudło |
| `#konkursy`, `#restock`, `#promocje`, `#wybierz-pingi` | ogłoszenia z pingiem tylko dla chętnych |
| `#nasza-kadra`, `#statystyki`, `#dzienne-statystyki` | sprzedawcy z legitkami i liczby na żywo |
| `#metody-płatności`, `#topka-zaproszeń` | włączone metody i ranking zaproszeń |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i przyciskiem odwołania |
| `#rekrutacja` | podanie na Pomocnika albo Sprzedawcę, wymagania widać od razu |
| `#czat` | co 10 minut sama wpada karta „Czat to nie rynek”, a poprzednia znika |

### 💼 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel-sprzedawcy` | zarobki, ostatnie sprzedaże, dane do płatności |
| `#panel-realizatora` | zarobki z partnerstw, wypłata, topka i gotowa reklama: bot sam wpisuje stały link, kurs, metody płatności i otwartą rekrutację, a `Kopiuj` daje goły tekst do wklejenia |
| `#partnerstwa` | realizator wkleja reklamę z linkiem, a bot sam liczy partnerstwo (0.60 PLN, do 6 dziennie) |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe ceny, limity, zawieszenia, nowe osoby w ekipie, awanse i degradacje |

### 👑 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel-ownera` | ceny, nowe cenniki, metody płatności, rekrutacja, dodawanie i usuwanie osób z ekipy, limity i zawieszenia, wstrzymanie zamówień |
| `#panel-rozliczeń` | kto wisi, odhaczanie i darowanie opłat, zawieszanie za brak wpłaty, kwota i termin, adres LTC, historia |
| `#wypłaty` | wypłaty realizatorów: `Wypłacono` / `Odrzuć Wypłatę` |
| Logi (10 kanałów) | transkrypty, dowody, tickety, LC, finanse, ekipa, kary, wiadomości, wejścia, serwer |

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` `/restock` `/dane` |
| **Moderacja** | `/blacklista dodaj, usun` `/oszust dodaj, usun` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/sprzedawca dodaj, usun, limit` `/zawieszenie ustaw, zdejmij` `/realizator dodaj, usun` `/zmiana` `/ogloszenie` `/promocja` `/konkurs` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `AnarchiaShop`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Ikonę bot ustawia sobie sam. Logo w dużym rozmiarze: `assets/logo.png`, kwadratowe na serwer: `assets/avatar.png`.

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi-serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już na Twoim serwerze):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/anarchiashop`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/anarchiashop` przed `?`.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który sprzedawcy płacą rozliczenia |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `anarchiashop` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. Sprzedawcy i realizatorzy: `#panel-ownera` → `Dodaj osobę do ekipy`.
5. Każdy sprzedawca wchodzi na `#panel-sprzedawcy` → `Zarządzaj Swoimi Danymi` i wpisuje swój BLIK, konto itd.
6. Kolejny tryb: `#panel-ownera` → `Dodaj cennik`. Kanał z cennikiem zrobi się sam.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam ułoży serwer po nowemu (nazwa serwera, kategorie, kanały, role, kolory) i odświeży panele. `/setup` nie trzeba.

To, co zmienisz na serwerze po swojemu (nazwa kategorii, miejsce kanału, kolor roli), przy aktualizacji zostaje po Twojemu. Ręczny `/setup` odkłada kanały na ich miejsca.

### 8. Czysty start: stare kanały won, nowe stają
1. Wpisz `/setup` i kliknij `Usuń Stare Kanały`.
2. Bot pokaże, ile kanałów zniknie, które są spoza bota i co zostaje. Dopóki nie klikniesz dalej, nic się nie dzieje.
3. `Usuń I Postaw Nowe` usuwa stare i stawia świeże. `Usuń Tylko Te Spoza Bota` czyści resztki po starym serwerze, a kanały bota zostawia.

**Uwaga:** wiadomości z usuniętych kanałów przepadają na zawsze. Zostają otwarte tickety oraz legitki, opinie, blacklista, oszuści, konkursy, partnerstwa, wypłaty, transkrypty i dowody (jeśli coś w nich jest). Ceny, zamówienia i statystyki siedzą w bazie, więc nic im się nie stanie. Listę zostawianych kanałów zmienisz w `src/config.js` → `oldChannels`.

---

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Kurs Anarchia Lifesteal | 10 500$ za 1 PLN, od 100 PLN: 11 000$, minimum 10 PLN | `#panel-ownera` → `Zmień cenę` |
| Metody płatności | Blik, PayPal, LTC, inne krypto, Skrill, Zen i Revolut 0%, PSC 15%, MyPSC 20% (od 30 PLN). Kod Blik i Przelew są wyłączone | `#panel-ownera` → `Zmień metody płatności` |
| Rekrutacja | Pomocnik: 14 lat, konto 14 dni. Sprzedawca: 16 lat, 20 LC, konto 30 dni | `#panel-ownera` → `Zmień rekrutację` (tam też zamkniesz stanowisko i wpiszesz, ile osób szukasz) |
| Pytania i limity z legitek | po 5 pytań, limity jak wyżej | `src/config.js` → `recruit` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Partnerstwa i treść reklamy | 0.60 PLN, do 6 dziennie, wypłata od 10 PLN | `src/config.js` → `partners` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 100, VIP 300, Legenda 1000 | `src/config.js` → `clientRanks` |
| Losowanie zniżek | 50% pudło, 25% −3%, 15% −5%, 8% −10%, 2% −15% | `src/config.js` → `drop` |
| „Czat to nie rynek” | co 10 minut | `src/config.js` → `rynek` |
| Regulamin | 5 działów po kilka punktów | `src/config.js` → `rules` |

- **Zmiana ceny** działa od następnego ticketa. Otwarte zamówienia zostają przy starym kursie.
- **Usuniesz zły legit check ręcznie?** Bot zdejmie go też z licznika i statystyk sprzedawcy.

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Nazwa serwera:** `src/config.js` → `serverName`. Nowy sezon? Zmień nazwę tu i zrestartuj bota z `/setup` albo po prostu przemianuj serwer na Discordzie. Bot Twojej nazwy nie cofnie.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1500×500**, a `pasek.jpg` **1200×100**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Literki `ɑ ε ι`:** bot sam wstawia po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu, więc w kodzie piszesz normalnie. Nicki, linki, kody i wszystko w `` `ramce` `` zostają zwykłe, żeby dało się je skopiować. Ile ich ma być, ustawisz w `src/config.js` → `letters`: `'czasem'`, `'zawsze'` albo `false` (wcale).
- **Emotki:** bot przy starcie sam wgrywa 99 plików z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
