# 🤖 FluxCode – bot Discord dla studia, które robi boty i strony

Cennik usług z wolnymi miejscami, tickety z pytaniami o projekt, legit checki, opinie, nasza kadra, restock, rozliczenia LTC,
konkursy, zaproszenia, propozycje, blacklista, oszuści, weryfikacja i logi serwera. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **18 ról, 51 kanałów, 16 kategorii i 19 paneli**. Ustawia też nazwę `🤖︲<FluxCodε/>`, a jak serwer nie ma ikony, to wrzuca logo.

---

## 🛒 Jak lecą zamówienia
1. Klient na `#cennik` wybiera kategorię, potem ofertę i widzi produkty z ceną.
2. Klika `Zamów` i odpowiada na kilka pytań. Każda kategoria ma swoje: przy bocie jest np. „Co Ma Robić Bot?”, przy stronie „Co Ma Być Na Stronie?”.
3. Powstaje ticket z odpowiedziami i kwotą. Prowizja metody płatności dolicza się sama.
4. Developer klika `Przejmij Ticketa`. Ticket wskakuje do jego kategorii `🦾︲<Nick/>`, a klient dostaje dane do wpłaty z przyciskami `Kopiuj` i `Ping`.
5. Gdy projekt jest gotowy: `Ustawienia Ticketa` → `Projekt Oddany`.
6. Klient dostaje gotowy wzór legit checka. Po `+rep` ticket zamyka się sam, a transkrypt leci na kanał i na PV klienta.

- **Klient nigdy nie zamknie ticketa.** Robi to tylko ekipa.
- **Nikt nie odpisuje?** Po 5 minutach klient dostaje przycisk `Powiadom Zespół`.
- **Klient milczy?** Bot przypomina po 12 i 24 godzinach, a po 48 zamyka ticket sam. Przejętych projektów to nie dotyczy, bo kodowanie trwa czasem kilka dni.

### Projekt z wyceną
Produkt z ceną `0` pokazuje się jako `Do Ustalenia` (np. `Bot Custom`). Tak samo działa `Rozbuduj Swój Projekt` w menu ticketów.
Developer przejmuje ticket, dogaduje szczegóły i klika `Ustawienia Ticketa` → `Ustal Cenę`. Dane do wpłaty wysyłają się wtedy same.

## 💰 Ceny, produkty i wolne miejsca
Wszystko na `#panel_ownera` → `Ceny I Produkty`, bez grzebania w plikach:
1. Wybierz kategorię, ofertę i produkt.
2. Zmień cenę, nazwę, opis albo wolne miejsca. `Zmień Ceny` poprawia całą ofertę naraz.
3. `Dodaj Produkt` dorzuca nowy pakiet. Możesz od razu wrzucić do **5 zdjęć**, np. podgląd bota.

**Wolne miejsca** to liczba takich projektów naraz:

| Wpisz | Co to znaczy |
|---|---|
| puste pole | bez limitu |
| `3` | najwyżej 3 otwarte projekty tego rodzaju |
| `0` | teraz tego nie robicie |

Otwarty ticket zajmuje jedno miejsce. `Projekt Oddany` albo zamknięcie ticketa je zwalnia.

## ⚡ Restock
Produkt był zajęty do pełna i zwolniło się miejsce? Bot sam wrzuca to na `#restock` z pingiem i przyciskiem `Zamów`.
Możesz też zrobić to ręcznie przez `/restock`. Ten sam produkt nie pinguje częściej niż co 30 minut.

## 🧠 Nasza Kadra
Na `#nasza_kadra` klient wybiera developera i widzi jego kartę: specjalizację, oddane projekty i ostatnie legitki.
Każdy developer ustawia swoją specjalizację sam: `#panel_developera` → `Moja Specjalizacja`.

## 💻 Jak lecą rozliczenia
1. Co **7 dni** na `#rozliczenia` wpada lista, kto z developerów ma do zapłaty **5 PLN**.
2. Developer klika `Zapłać LTC` i dostaje adres z dokładną kwotą.
3. Po przelewie klika `Podaj TXID` (numer transakcji z portfela).
4. Bot sprawdza przelew w sieci Litecoin: adres, kwotę, datę i czy ten TXID nie był już użyty. Jak wszystko gra, sam odhacza wpłatę.
5. Kto nie zapłacił, dostaje przypomnienie na PV. Możesz go też zawiesić.

Właściciel domyślnie nie płaci. Zmienisz to na `#panel_rozliczeń` → `Wybierz, kto płaci`.

## 📶 Limity i zawieszenia developerów
- **Limit** to największe zamówienie, jakie developer może wziąć. Bot sam dopisuje go do nicku: `Nick [ MAX 100 PLN ]`, a bez limitu `Nick [ MAX ∞ ]`.
- Ustawisz go przy dodawaniu osoby, na `#panel_ownera` → `Zmień Limit Developera` albo przez `/developer limit`.
- **Zawieszony** developer nie przejmie żadnego ticketa. Zawieszenie za brak wpłaty schodzi samo, gdy przelew dojdzie.
- Nicku **właściciela serwera** bot nie zmieni, bo Discord na to nie pozwala.

---

## ✨ Co umie

### 👾 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie, potem odsłania się reszta serwera |
| `#powitania`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin` | ogólny i zamówień, strony przełączasz przyciskami |
| `#cennik` | boty, strony, grafiki, setup serwera, dodatki i wyszukiwarka |
| `#stwórz_ticket` | zamówienie, rozbudowa, poprawka, pytanie, współpraca, odbiór nagrody, zgłoszenie oszusta |
| `#metody_płatności` | czym można zapłacić i jaka jest prowizja |
| `#legit_checki`, `#czy_legit` | wzór `+rep` i głosowanie, czy jesteście legit. Obie liczby widać w nazwie kanału |
| `#opinie` | opinia z trzema ocenami |
| `#dzienne_lc`, `#statystyki` | dzisiejsze legit checki, kwota i rekordy oraz liczby z całego czasu |
| `#nasza_kadra` | karty developerów |
| `#restock` | zwolnione miejsca |
| `#panel_klienta` | statystyki, historia, topka, ukrywanie rang, przenoszenie konta |
| `#konkursy`, `#ogłoszenia`, `#wybierz_pingi` | pingi tylko dla chętnych |
| `#topka_zaproszeń`, `#propozycje` | ranking zapraszających i pomysły z głosowaniem |
| `#blacklista`, `#oszuści` | listy z powodem, dowodem i przyciskiem odwołania |

Na czacie bot sam kasuje linki i `@everyone`, a co 30 minut przypomina, że czat to nie rynek (tylko gdy ktoś pisze).

### 🧑‍💻 Dla ekipy
| Kanał | Co tam jest |
|---|---|
| `#panel_developera` | obrót, ostatnie projekty, specjalizacja, dane do płatności |
| `#rozliczenia` | lista, kto nie zapłacił + `Zapłać LTC` i `Podaj TXID` |
| `#zmiany`, `#awanse` | nowe osoby, limity, zawieszenia, awanse i degradacje |

### 👑 Dla zarządu
| Kanał | Co tam jest |
|---|---|
| `#panel_ownera` | ceny i produkty, metody płatności, developerzy, limity, zawieszenia, wstrzymanie zamówień |
| `#panel_rozliczeń` | kto wisi, odhaczanie i darowanie opłat, kwota i termin, adres LTC, historia |
| Logi (11 kanałów) | transkrypty projektów i pomocy, dowody, tickety, LC, finanse, ekipa, kary, wiadomości, wejścia, serwer |

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/zaproszenia sprawdz` `/pomoc` |
| **Ekipa** | `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` `/restock` `/dane` |
| **Moderacja** | `/blacklista` `/oszust` `/zwrot` |
| **Administracja** | `/awans` `/degradacja` `/developer` `/zawieszenie` `/zmiana` `/ogloszenie` `/konkurs` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `FluxCode`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Avatar bot ustawia sobie sam (`assets/avatar.png`).

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi_serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już na Twoim serwerze):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/fluxcode-bot`. Każdy bot musi mieć swoją, inaczej dane się pomieszają. Strona FluxCode też ma osobną.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/fluxcode-bot` przed `?`.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | adres LTC, na który developerzy płacą rozliczenia |
| `BLOCKCYPHER_TOKEN` | nie musisz, wpłaty sprawdzają się i bez tego |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `fluxcode-bot` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22** (minimum 20.19).
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a ekipę ustaw przez `/awans`.
4. `#panel_ownera` → `Ceny I Produkty` i sprawdź swoje ceny.
5. Developerzy (Ty też, jeśli sam robisz projekty): `#panel_ownera` → `Dodaj Developera`. Potem na `#panel_developera` każdy wpisuje swój BLIK itd. (`Moje Dane Do Płatności`) i zaznacza specjalizację.

### 7. Aktualizacja na nowszą wersję
Wgraj nowe pliki na stare (swój `.env` zostaw) i zrestartuj bota. Sam odświeży panele, `/setup` nie trzeba. Produkty i ceny siedzą w bazie, więc zostają.
Nazw i układu kanałów, które już stoją, bot nie rusza. Chcesz nowy wygląd serwera? Zrób krok 8.

### 8. Czysty start: stare kanały won, nowe stają
1. Wpisz `/setup` i kliknij `Usuń Stare Kanały`.
2. Bot pokaże, ile kanałów zniknie, które są spoza bota i co zostaje. Dopóki nie klikniesz dalej, nic się nie dzieje.
3. `Usuń I Postaw Nowe` usuwa stare i stawia świeże. `Usuń Tylko Te Spoza Bota` czyści resztki po starym serwerze, a kanały bota zostawia.

**Uwaga:** wiadomości z usuniętych kanałów przepadają na zawsze. Listę zostawianych kanałów zmienisz w `src/config.js` → `oldChannels`.

---

## ✏️ Co ustawić pod siebie
Te rzeczy są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Produkty i ceny | takie jak na stronie FluxCode + pakiety grafik i setupów | `#panel_ownera` → `Ceny I Produkty` |
| Metody płatności | BLIK, PayPal, LTC, PSC i przelew, wszędzie 0% prowizji. Reszta jest wyłączona | `#panel_ownera` → `Metody Płatności` |
| Rozliczenia | 5 PLN co 7 dni | `#panel_rozliczeń` → `Zmień kwotę i termin` |
| Rangi klientów | Klient po pierwszym projekcie, Stały Klient od 80 PLN, VIP od 200, Legenda od 500 | `src/config.js` → `clientRanks` |
| Pytania w zamówieniu | osobne dla bota, strony, grafiki i serwera | `src/config.js` → `katalog.pytania` |
| Weryfikacja | konto na Discordzie musi mieć 3 dni | `src/config.js` → `verify` |
| Regulamin | ogólny i zamówień, razem 8 stron | `src/config.js` → `rules` |

**Usuniesz zły legit check ręcznie?** Bot zdejmie go też z licznika i statystyk developera.

## 🎨 Grafiki i wygląd
- **Folder `grafiki/`:** ikona serwera, ikona animowana (GIF, działa od 1. poziomu boostów), baner serwera (działa od 2. poziomu boostów) i samo logo bez tła.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, rozmiar **1600×467**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Emotki:** bot przy starcie sam wgrywa 103 ikonki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Styl serwera:** kategorie jak tagi w kodzie (`🛒︲<Zɑmów/>`), kanały z `_` jak w logo (`🎫︲stwórz_tιckεt`), żywe liczby w nawiasach (`🤍︲lεgιt_chεckι「142」`), a rangi ekipy to figury szachowe (`♔ ♕ ♖ ♗ ♘ ♙`). Zmienisz to w `src/config.js` → `categoryStyle`, `channelJoin` i `counterStyle`.
- **Literki `ɑ ε ι`:** bot sam wstawia je w wyróżnionych słowach. Ile ich ma być, ustawisz w `src/config.js` → `letters`: `'czasem'`, `'zawsze'` albo `false` (wcale).
- **Skąd grafiki:** logo, banery i ikonki są zrobione od zera pod FluxCode. Symbole na ikonkach to [Phosphor Icons](https://phosphoricons.com) (licencja MIT), a napisy na banerach to fonty Space Grotesk i JetBrains Mono (SIL OFL). Wszystkiego możesz używać za darmo.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
