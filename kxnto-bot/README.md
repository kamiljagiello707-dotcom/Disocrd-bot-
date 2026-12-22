# 💙 kxnto™ – bot Discord studia kodującego

Boty, strony i grafiki na zamówienie. Wygląd: duży nagłówek w ramce, zaczepka na górze, szare „Wybierz…” na dole, Twój baner z **K**,
stopka `© 2026 kxnto™ × …`, separator `︲` po każdej emotce i Twoje **niebieskie emotki**. Dane siedzą w **MongoDB**.

---

## ✨ Co umie

### 🎫 Tickety
- Kategorie: **Bot Discord, Strona WWW, Grafika, Inne Zlecenie, Potrzebuję Pomocy, Współpraca, Zgłoś Oszusta**. Każda ma swój formularz i swoją kategorię kanałów.
- Przypięte **Podsumowanie Ticketa** z odpowiedziami z formularza, ceną, etapem i wpłatą. Odświeża się samo.
- **Powiadomienia:** „Nikt z zespołu jeszcze się nie odezwał?” + `Powiadom Zespół` (po 5 min, potem raz na 30 min).
- **🔒 Kłódka po przejęciu:** kanał zmienia się z `🤖 • nick` na `🔒 • nick`, a pisać mogą tylko klient, osoba, która przejęła ticket, dodane osoby i administracja. Odprzejmij = kłódka znika.
- **Zlecenie:** Ustaw Cenę → Wyślij Dane Do Płatności → klient klika `Zapłaciłem!` → sprzedawca potwierdza → etapy z paskiem (Wycena ➜ Czeka Na Wpłatę ➜ W Realizacji ➜ Poprawki ➜ Gotowe).
- **Transkrypt HTML** na `#transkrypty` i na PV klienta.
- Cisza klienta: przypomnienie po 12 h i 24 h, zamknięcie po 48 h. Zlecenia w realizacji się nie zamykają.

### ✅ System LC
- Po „Zrealizowano” klient dostaje gotowy wzór: `+rep @sprzedawca Bot Discord [150.00 PLN] [BLIK]`.
- `+rep` na `#legit-checks` → reakcja ✅, licznik w nazwie kanału, PV do sprzedawcy, a ticket zamyka się sam z transkryptem.
- Zły wzór → podpowiedź, która znika. Brak +rep po 12 h → **Auto LC**.

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie (anty-boty, konta młodsze niż 3 dni nie wejdą) |
| `#powitalnia` | który to członek, kto zaprosił, wiek konta |
| `#regulamin` | skrót + pełne zasady pod przyciskiem |
| `#nasza-strona` | przycisk do strony (adres ustawiasz w Panelu Ownera) |
| `#wybierz-pinga` | 6 rang do wyboru z menu |
| `#portfolio` | karty projektów ze zdjęciami, przeglądanie po kategoriach, `Chcę Podobny Projekt` otwiera ticket |
| `#panel-klienta` | statystyki, trwające zlecenia z etapem, historia, topka |
| `#opinie` | tylko klienci: 3 oceny + treść, karta z awatarem |
| `#konkursy` | dołącz / wypisz się jednym kliknięciem, losowanie o czasie |
| `#zaproszenia`, `#topka-zaproszeń` | liczą się same, bez świeżych kont i wyjść, rangi za 5 / 15 / 30 |
| `#blacklista`, `#oszuści` | karty z dowodami, `Sprawdź Osobę`, `Zgłoś Oszusta` |

### 🤝 Dla realizatorów partnerstw
- Realizator wkleja reklamę partnera na `#partnerstwa`. Bot sprawdza zaproszenie i wysyła kartę **„Nawiązano Partnerstwo”**: kto, z kim, ile zrobił, ile zarobił.
- Zła reklama (martwy link, brak linku, serwer sprzed mniej niż 14 dni) znika i wraca do realizatora na PV z powodem.
- **Panel Realizatora:** Moje Statystyki, Historia, Topka, Stawki I Reklama, Poproś O Wypłatę, Dane Do Wypłaty. Prośby lecą na `#wypłaty`.
- Stawki startowe zależą od liczby osób: od `0.50 PLN` do `2.50 PLN`. Zmienisz je w `config.js → partners.rates`.

### 💼 Dla sprzedawców
- **Panel Sprzedawcy:** Dane Płatności, Statystyki, Moje Zlecenia, Sprawdź Urlop, Zgłoś Urlop.
- **Limit w nicku** `nick [Limit 40PLN]` ustawia i pilnuje bot. Pełny limit = nie przejmie nowego zlecenia, dopóki się nie rozliczy.
- **Rozliczenia:** lista ❌ / ✅ kto ile wisi, `Zapłać LTC` (sprawdzane w blockchainie), `Podaj TXID` albo `Zgłoś Wpłatę` ze screenem.
- **Urlopy:** 7 dni w miesiącu, wniosek akceptuje administracja, ranga Urlop wchodzi i schodzi sama.

### ⚙️ Dla administracji
- **Panel Admina:** Sprzedawcy, Zespół, Rozliczenia, Wypłaty, Portfolio, Konkurs, Ogłoszenie, Ostrzeżenia, Black Lista / Oszuści, Otwórz / Zamknij Zlecenia, Statystyki.
- **Panel Ownera:** zarobki studia, sprzedawców i usług, historia wpłat, opłata %, adres LTC, Nasza Strona.
- **`#zmiany`:** karty Awans, Degradacja, Nowy Sprzedawca, Ostrzeżenie `1/3`, Wyrzucenie Sprzedawcy, Urlop. Po 3 ostrzeżeniach sprzedawca wylatuje sam („3 warny”).
- 11 kanałów z logami + `#proofy` na screeny.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `kxnto`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent** (bez nich nie działają LC, zaproszenia i logi).
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Ikona bota: `assets/avatar.png`.

### 2. Baza MongoDB (jedna opcja)
- **Na swoim serwerze:** MongoDB Community → `mongodb://127.0.0.1:27017/kxnto`.
- **Atlas (za darmo):** https://cloud.mongodb.com → plan **M0** → **Database Access** (login i hasło) → **Network Access** (IP serwera z botem) → **Connect → Drivers** → skopiuj adres i dopisz `/kxnto` przed `?`.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz `TOKEN`, `GUILD_ID` (ID Twojego serwera) i `MONGODB_URI`. Reszta jest opcjonalna.

### 4. Start (Node.js 18.17 albo nowszy)
```
npm install
npm start
```
Jak czegoś brakuje w `.env`, bot napisze po ludzku czego.

#### Hosting z panelem (NestHost / Pterodactyl)
1. Zatrzymaj serwer i wgraj zawartość folderu bota prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` mają leżeć obok siebie, nie w podfolderze). `node_modules` nie wgrywasz.
2. Zakładka **Startup**: plik startowy (`MAIN_FILE`) = `index.js`, Node.js **20 albo nowszy**, pole z dodatkowymi paczkami puste.
3. Kliknij **Start**. Za pierwszym razem panel sam zainstaluje paczki z `package.json`.

### 5. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie ustawi limitu w nicku ani rang).
2. Wpisz **`/setup`** – bot sam zrobi 27 ról, 45 kanałów, kategorie, uprawnienia i 19 paneli. Drugi raz niczego nie zdubluje.
3. Daj sobie rangę **Właściciel**.
4. **Panel Ownera:** ustaw adres strony, opłatę sprzedawców i adres LTC.
5. **Panel Admina → Sprzedawcy:** dodaj ekipę z limitem. Każdy wpisuje swoje **Dane Płatności** w Panelu Sprzedawcy.
6. Realizatorom daj rangę **Realizator Partnerstw** (Panel Admina → Zespół → Nadaj Rangę).

---

## Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada albo naprawia serwer i panele |
| `/panel` | wysyła wybrany panel na kanał |
| `/konkurs start`, `zakoncz`, `reroll` | konkursy |
| `/blacklista`, `/dodaj-oszusta` | dodaj osobę z powodem i dowodami |
| `/sprzedawca dodaj`, `limit`, `wyrzuc` | to samo co w Panelu Admina |
| `/warn daj`, `sprawdz` | ostrzeżenia członków serwera |
| `/zaproszenia sprawdz`, `bonus` | zaproszenia osoby |

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, role, kanały, stawki:** wszystko w `src/config.js`, każda linia opisana. Nazwa jest w sekcji `MARKA`.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1100×300**) i zrestartuj bota. Brak pliku = panel bez banera.
- **Emotki:** bot przy starcie sam wgrywa pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Plików z danymi obok bota nie ma. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
