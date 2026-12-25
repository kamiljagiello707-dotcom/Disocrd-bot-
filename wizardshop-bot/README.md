# 🔮 WizardShop – bot Discord sklepu

Nasze Produkty z kategoriami i wyszukiwarką, ceny zmieniane na Discordzie, tickety, legit checki, restock, promocje,
panele klienta, sprzedawcy, realizatora i ownera, partnerstwa, propozycje, konkursy, zniżki, blacklista i logi. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **20 ról, 53 kanały, 17 kategorii i 23 panele**. Nazwy serwera nie rusza, a jak serwer nie ma ikony, to wrzuca logo.

---

## 🛒 Jak leci zamówienie
1. Klient na `#nasze-produkty` wybiera kategorię (np. `Nitro`), potem ofertę (`Nitro Gift`) i klika `Kliknij, aby zakupić!` przy produkcie. Szybciej? `#wyszukaj-produkt`: wpisuje „spotify rok” i od razu ma wynik.
2. Podaje, ile sztuk, metodę płatności i ewentualnie kod zniżkowy. Bot liczy cenę razem z promocją i prowizją.
3. Sprzedawca klika `Przejmij Ticketa`: ticket wskakuje do kategorii **Przejęte**, a klient dostaje dane do płatności z przyciskami `Kopiuj` i `Ping`.
4. Klient płaci i klika `Ping`, sprzedawca potwierdza wpłatę i oddaje produkt. Klient dostaje gotowy wzór legit checka.
5. Po `+rep` ticket zamyka się sam, a transkrypt leci na kanał i na PV klienta.

- **Klient nigdy nie zamknie ticketa.** Robi to tylko ekipa.
- **Nikt nie odpisuje?** Po 5 minutach klient dostaje przycisk `Powiadom zespół`.
- **Klient milczy?** Bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket sam. Opłaconego zamówienia nie zamknie nigdy.

## 🏷️ Jak zmienić ceny i produkty
Wszystko robisz na `#panel-ownera` → `Zmień ceny i produkty`, bez grzebania w plikach:
1. Wybierz kategorię, potem ofertę.
2. **Jeden produkt:** wybierz go z menu. Zmienisz nazwę, cenę, czas trwania, ilość i status (`Dostępny` / `Chwilowo Brak`).
3. **Wszystkie ceny naraz:** `Zmień Ceny` pokazuje listę `produkt = cena`, zmieniasz same kwoty po znaku `=`.
4. `Dodaj Kategorię`, `Dodaj Ofertę`, `Dodaj Produkt` i usuwanie masz obok. Karta ze zmianą sama wpada na `#zmiany`.

- **Zmiana ceny** działa od następnego zamówienia. Otwarte tickety zostają przy starej.
- **Produkt wrócił?** Zmień status na `Dostępny` albo wpisz `/restock`, a ogłoszenie z przyciskiem zakupu wpadnie na `#restock`.
- Na start jest **9 kategorii i 50 produktów z przykładowymi cenami**. Przejrzyj je, zanim otworzysz sklep.

## 💻 Jak lecą rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto ma do zapłaty **5 PLN**.
2. Sprzedawca klika `Zapłać LTC` i dostaje adres z dokładną kwotą.
3. Po przelewie klika `Podaj TXID` (numer transakcji z portfela).
4. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
5. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Właściciel domyślnie nie płaci. Zmienisz to na `#panel-rozliczeń` → `Wybierz, kto płaci`.

## 📶 Limity i zawieszenia sprzedawców
- **Limit** to największe zamówienie, jakie sprzedawca może wziąć. Bot sam dopisuje go do nicku: `Steve [Limit 100PLN]`, a bez limitu `Steve [Limit NL]`.
- Ustawisz go przy dodawaniu osoby, na `#panel-ownera` → `Zmień limit sprzedawcy` albo przez `/sprzedawca limit`.
- **Zawieszony** sprzedawca nie przejmie żadnego ticketa. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

## 📝 Jak leci rekrutacja
1. Ktoś wybiera stanowisko na `#rekrutacja` i wypełnia formularz. Sprzedawca dodaje też screeny legitek.
2. Bot sprawdza wymagania (wiek, wiek konta, liczba LC). Kto ich nie spełnia, dostaje odmowę.
3. Powstaje ticket, który widzi tylko administracja: `Przyjmij` daje rangę (i limit), `Odrzuć` wysyła powód na PV.

**Liczby legitek z innych serwerów bot nie sprawdzi**, dlatego przed `Przyjmij` zerknij na screeny i link.

---

## ✨ Co umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#powitalnia`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin-serwera` | przycisk z zasadami i `Kliknij, aby zgłosić problem` |
| `#nasze-produkty`, `#wyszukaj-produkt` | cała oferta z zakupem jednym kliknięciem i wyszukiwarka, która łapie literówki |
| `#stwórz-ticketa` | zamówienie, pomoc, reklamacja, odbiór nagrody, zgłoszenie oszusta, partnerstwo |
| `#legit-checki`, `#zaznacz-reakcję` | wzór `+rep` i głosowanie, czy sklep jest legit. Obie liczby widać w nazwie kanału |
| `#opinie-klientów` | opinia z trzema ocenami |
| `#panel-klienta` | statystyki, historia, topka, ukrywanie rang, przenoszenie konta |
| `#wylosuj-zniżkę` | raz na 24 h kod od 3% do 15% albo pudło |
| `#propozycje` | pomysł klienta, głosy innych i decyzja ekipy |
| `#restock`, `#promocje`, `#konkursy`, `#wybierz-pingi` | ogłoszenia z pingiem tylko dla chętnych |
| `#nasza-kadra`, `#statystyki`, `#dzienne-lc` | sprzedawcy z legitkami i liczby na żywo |
| `#metody-płatności`, `#topka-zaproszeń` | włączone metody i ranking zaproszeń |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i przyciskiem odwołania |

### 💼 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel-sprzedawcy` | zarobki, ostatnie sprzedaże, dane do płatności |
| `#panel-realizatora` | zarobki z partnerstw, wypłata, topka i gotowa reklama do skopiowania |
| `#partnerstwa` | realizator wkleja reklamę z linkiem, a bot sam liczy partnerstwo (0.60 PLN, do 6 dziennie) |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe ceny i produkty, limity, zawieszenia, nowe osoby, awanse i degradacje |

### 👑 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel-ownera` | ceny i produkty, metody płatności, rekrutacja, osoby w ekipie, limity i zawieszenia, wstrzymanie zamówień |
| `#panel-rozliczeń` | kto wisi, odhaczanie i darowanie opłat, kwota i termin, adres LTC, historia |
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
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `WizardShop`.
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
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/wizardshop`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/wizardshop` przed `?`.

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
1. Zatrzymaj serwer i wgraj zawartość folderu `wizardshop-bot` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel-ownera` → `Zmień ceny i produkty` i ustaw swoje ceny.
5. Sprzedawcy i realizatorzy: `#panel-ownera` → `Dodaj osobę do ekipy`. Każdy sprzedawca wpisuje swój BLIK itd. na `#panel-sprzedawcy` → `Zarządzaj Swoimi Danymi`.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam odświeży panele, `/setup` nie trzeba. Twoje ceny i produkty siedzą w bazie, więc zostają.

### 8. Czysty start: stare kanały won, nowe stają
1. Wpisz `/setup` i kliknij `Usuń Stare Kanały`.
2. Bot pokaże, ile kanałów zniknie, które są spoza bota i co zostaje. Dopóki nie klikniesz dalej, nic się nie dzieje.
3. `Usuń I Postaw Nowe` usuwa stare i stawia świeże. `Usuń Tylko Te Spoza Bota` czyści resztki po starym serwerze, a kanały bota zostawia.

**Uwaga:** wiadomości z usuniętych kanałów przepadają na zawsze. Zostają otwarte tickety oraz legitki, opinie, blacklista, oszuści, konkursy, partnerstwa, wypłaty, transkrypty i dowody (jeśli coś w nich jest). Listę zostawianych kanałów zmienisz w `src/config.js` → `oldChannels`.

---

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Produkty i ceny | 9 kategorii, 50 produktów | `#panel-ownera` → `Zmień ceny i produkty` |
| Metody płatności | Blik, PayPal, LTC, inne krypto, Skrill, Zen i Revolut 0%, PSC 15%, MyPSC 20% (od 30 PLN). Kod Blik i Przelew są wyłączone | `#panel-ownera` → `Zmień metody płatności` |
| Rekrutacja | Pomocnik: 14 lat, konto 14 dni. Sprzedawca: 16 lat, 20 LC, konto 30 dni | `#panel-ownera` → `Zmień rekrutację` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Partnerstwa i treść reklamy | 0.60 PLN, do 6 dziennie, wypłata od 10 PLN | `src/config.js` → `partners` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 100, VIP 300, Legenda 1000 | `src/config.js` → `clientRanks` |
| Losowanie zniżek | 50% pudło, 25% −3%, 15% −5%, 8% −10%, 2% −15% | `src/config.js` → `drop` |
| Regulamin | 5 działów po kilka punktów | `src/config.js` → `rules` |

**Usuniesz zły legit check ręcznie?** Bot zdejmie go też z licznika i statystyk sprzedawcy.

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Powitanie na tickecie:** `src/config.js` → `tickets.types` (`hello` = przywitanie, `next` = co dalej), a przy zamówieniu `texts.ticket.order`.
- **Więcej albo mniej tekstu w panelu:** `src/config.js` → `texts` → `more` (środkowe zdanie). Usuń tę linię, a panel wróci do samej zaczepki i „Kliknij…”.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1600×467**, a `pasek.jpg` **2000×146**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Literki `ɑ ε ι`:** bot sam wstawia je w wyróżnionych słowach, więc w kodzie piszesz normalnie. Ile ich ma być, ustawisz w `src/config.js` → `letters`: `'czasem'`, `'zawsze'` albo `false` (wcale).
- **Emotki:** bot przy starcie sam wgrywa 142 pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze. Ikonkę kategorii albo oferty wybierasz przy dodawaniu.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
