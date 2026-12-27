# 🍦 VanilaStore – bot Discord dla sklepu z kontami

Cennik ze zdjęciami i sztukami, tickety, legit checki, opinie, statystyki, rozliczenia LTC, konkursy, zaproszenia,
propozycje, blacklista, oszuści, weryfikacja i logi serwera. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **17 ról, 49 kanałów, 16 kategorii i 18 paneli**. Ustawia też nazwę `🍦︲VɑnιlɑStorε`, a jak serwer nie ma ikony, to wrzuca logo.

---

## 🛒 Jak lecą zakupy
1. Klient na `#cennik` wybiera kategorię, potem ofertę i widzi produkty z ceną. Przy koncie może kliknąć `Zobacz Zdjęcia` (np. szafka ze skinami).
2. Klika `Kup Teraz`, wpisuje liczbę sztuk i metodę płatności. Prowizja dolicza się sama.
3. Powstaje ticket z gotową kwotą, a sztuka jest zarezerwowana. Reszta widzi przy niej `Rezerwacja`.
4. Sprzedawca klika `Przejmij Ticketa`. Ticket wskakuje do jego kategorii `🛒︲VɑnιlɑStorε × Nick`, a klient dostaje dane do wpłaty z przyciskami `Kopiuj` i `Ping`.
5. Wpłatę sprzedawca sprawdza u siebie, bot nic o niej nie pisze. Jak konto jest wysłane: `Ustawienia Ticketa` → `Zamówienie Wydane`. Sztuka schodzi z cennika.
6. Klient dostaje gotowy wzór legit checka. Po `+rep` ticket zamyka się sam, a transkrypt leci na kanał i na PV klienta.

- **Klient nigdy nie zamknie ticketa.** Robi to tylko ekipa.
- **Nikt nie odpisuje?** Po 5 minutach klient dostaje przycisk `Powiadom Zespół`.
- **Klient milczy?** Bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket sam. Wyjątek: gdy klient kliknął `Ping` pod danymi do wpłaty, zamyka już tylko ekipa.

## 💰 Jak zmienić ceny i produkty
Wszystko na `#panel-ownera` → `Ceny I Produkty`, bez grzebania w plikach:
1. Wybierz kategorię, ofertę i produkt.
2. Zmień cenę, nazwę, opis albo sztuki. `Zmień Ceny` poprawia całą ofertę naraz.
3. `Dodaj Produkt` dorzuca nowe konto. Możesz od razu wrzucić do **5 zdjęć**.

**Sztuki:** jedno konkretne konto = `1`, puste pole = bez limitu, `0` = sprzedane.

**Ceny i produkty na start są przykładowe** – przejrzyj je, zanim otworzysz serwer.

## 💻 Jak lecą rozliczenia
1. Co **5 dni** na `#rozliczenia` wpada lista, kto ze sprzedawców ma do zapłaty **5 PLN**.
2. Sprzedawca klika `Zapłać LTC` i dostaje adres z dokładną kwotą.
3. Po przelewie klika `Podaj TXID` (numer transakcji z portfela).
4. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
5. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Właściciel domyślnie nie płaci. Zmienisz to na `#panel-rozliczeń` → `Wybierz, kto płaci`.

## 📶 Limity i zawieszenia sprzedawców
- **Limit** to największe zamówienie, jakie sprzedawca może wziąć. Bot sam dopisuje go do nicku: `Nick [ MAX 100 PLN ]`, a bez limitu `Nick [ MAX ∞ ]`.
- Ustawisz go przy dodawaniu osoby, na `#panel-ownera` → `Zmień Limit Sprzedawcy` albo przez `/sprzedawca limit`.
- **Zawieszony** sprzedawca nie przejmie żadnego ticketa. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

---

## ✨ Co umie

### 🍨 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#powitania`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin` | ogólny i zakupów, strony przełączasz przyciskami |
| `#cennik` | kategorie, oferty, produkty ze zdjęciami i wyszukiwarka |
| `#stwórz-ticket` | zakup, pomoc, coś nie działa, sprzedaż konta, odbiór nagrody, zgłoszenie oszusta |
| `#metody-płatności` | czym można zapłacić i jaka jest prowizja |
| `#legit-checki`, `#zaznacz-reakcję` | wzór `+rep` i głosowanie, czy jesteście legit. Obie liczby widać w nazwie kanału |
| `#opinie-klientów` | opinia z trzema ocenami |
| `#dzienne-lc`, `#statystyki` | dzisiejsze legit checki, kwota i rekordy oraz liczby całego sklepu |
| `#panel-klienta` | statystyki, historia, topka, ukrywanie rang, przenoszenie konta |
| `#konkursy`, `#ogłoszenia`, `#wybierz-pingi` | pingi tylko dla chętnych |
| `#topka-zaproszeń`, `#propozycje` | ranking zapraszających i pomysły z głosowaniem |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i przyciskiem odwołania |

Na czacie bot sam kasuje linki i `@everyone`, a co 30 minut przypomina, że czat to nie rynek (tylko gdy ktoś pisze).

### 🧁 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel-sprzedawcy` | obrót, ostatnie zamówienia, dane do płatności |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe osoby, limity, zawieszenia, awanse i degradacje |

### 👑 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel-ownera` | ceny i produkty, metody płatności, sprzedawcy, limity, zawieszenia, wstrzymanie zamówień |
| `#panel-rozliczeń` | kto wisi, odhaczanie i darowanie opłat, kwota i termin, adres LTC, historia |
| Logi (11 kanałów) | transkrypty zamówień i pomocy, dowody, tickety, LC, finanse, ekipa, kary, wiadomości, wejścia, serwer |

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` `/dane` |
| **Moderacja** | `/blacklista` `/oszust` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/sprzedawca` `/zawieszenie` `/zmiana` `/ogloszenie` `/konkurs` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `VanilaStore`.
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
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/vanilastore`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/vanilastore` przed `?`.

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
1. Zatrzymaj serwer i wgraj zawartość folderu `vanilastore` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel-ownera` → `Ceny I Produkty` i ustaw swoje konta i ceny.
5. Sprzedawcy: `#panel-ownera` → `Dodaj Sprzedawcę`. Każdy wpisuje swój BLIK itd. na `#panel-sprzedawcy` → `Moje Dane Do Płatności`.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam odświeży panele, `/setup` nie trzeba. Produkty i ceny siedzą w bazie, więc zostają.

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
| Produkty i ceny | przykładowe konta Fortnite, V-Bucks, dodatki i inne gry | `#panel-ownera` → `Ceny I Produkty` |
| Metody płatności | PSC 15%, MyPSC 20% (od 30 PLN), reszta 0%. Kod BLIK i Przelew są wyłączone | `#panel-ownera` → `Metody Płatności` |
| Rozliczenia | 5 PLN co 5 dni | `#panel-rozliczeń` → `Zmień kwotę i termin` |
| Rangi klientów | Klient od 1 PLN, Stały Klient 150, VIP 400, Legenda 1000 | `src/config.js` → `clientRanks` |
| Weryfikacja | konto na Discordzie musi mieć 3 dni | `src/config.js` → `verify` |
| Regulamin | ogólny i zakupów, razem 8 stron | `src/config.js` → `rules` |

**Usuniesz zły legit check ręcznie?** Bot zdejmie go też z licznika i statystyk sprzedawcy.

## 🎨 Grafiki i wygląd
- **Folder `grafiki/`:** ikona serwera, ikona animowana (GIF, działa od 1. poziomu boostów), baner serwera (działa od 2. poziomu boostów) i sama maskotka bez tła.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1600×467**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Emotki:** bot przy starcie sam wgrywa 97 ikonek z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Literki `ɑ ε ι`:** bot sam wstawia je w wyróżnionych słowach. Ile ich ma być, ustawisz w `src/config.js` → `letters`: `'czasem'`, `'zawsze'` albo `false` (wcale).
- **Skąd grafiki:** logo, banery i ikonki są zrobione od zera pod VanilaStore. Symbole na ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT), a napisy na banerach to font Titan One (SIL OFL). Obu możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
