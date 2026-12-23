# 🧨 Anatrade™ – bot Discord pod sklep z kaską MC

Cenniki na każdy tryb, tickety z gotową kwotą, panele dla klientów, sprzedawców i administracji, rozliczenia w LTC,
promocje, drop, konkursy, blacklista i logi wszystkiego. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **23 role, 70 kanałów, 20 kategorii i 35 paneli**.

---

## ✨ Co umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja`, `#regulamin`, `#powitalnia` | wejście na serwer (przycisk + proste działanie, konta młodsze niż 3 dni nie przejdą) |
| Cennik (7 kanałów) | Anarchia Lifesteal, Anarchia BoxPvP, Minestar Lifesteal, Minestar SkyPvP, TronMC, DonutSMP, CFG |
| `#stwórz-ticket` | zakup kaski, CFG, pomoc, zgłoszenie oszusta, rekrutacja, odbiór nagrody |
| `#panel-klienta` | statystyki, historia zamówień, nagrody, topka klientów, przeniesienie danych na nowe konto |
| `#kalkulator` | ile zapłacisz i ile dostaniesz na każdym trybie |
| `#sprzedaj-itemy` | klient pisze, co ma, a Wy dajecie wycenę (`Biorę` / `Za Mało`) |
| `#legit-checks`, `#opinie-klientów` | +rep po zakupie i opinie z 3 ocenami, liczniki w nazwach kanałów |
| `#konkursy`, `#drop` | konkursy z losowaniem, darmowy los raz dziennie, szybki drop „kto pierwszy” |
| `#zaproszenia`, `#topka-zaproszeń`, `#nagrody-za-zaproszenia` | kto kogo zaprosił (bez świeżych kont i wyjść), rangi i kaska za progi |
| `#wybierz-pingi` | każdy sam wybiera, o czym chce dostawać pingi |
| `#blacklista`, `#oszuści` | sprawdzenie osoby po ID albo nicku, karty z dowodami |
| `#metody-płatności`, `#nasza-kadra`, `#czy-legit`, `#statystyki` | odświeżają się same |

### 💼 Dla sprzedawców
| Kanał | Co tam jest |
|---|---|
| `#panel-sprzedawcy` | zarobek, otwarte zamówienia, nierozliczone sprzedaże, historia rozliczeń |
| `#dane-płatnicze` | swój BLIK, konto, PayPal, PSC i LTC. Klient dostaje je sam po przejęciu ticketa |
| `#rozliczenia` | ile jest do oddania i przycisk do zapłaty |
| `#procenty-i-limity`, `#regulamin-sprzedawcy` | zasady i limity |

### 🛡️ Dla administracji
| Kanał | Co tam jest |
|---|---|
| `#panel-admina` | sprzedawcy, ogłoszenia, promocje, kody, restock, konkursy, drop, nagrody, zadania, wstrzymanie zamówień |
| `#wpłaty-sprzedawców` | wpłaty ze screenem: `Zatwierdź` / `Odrzuć` |
| `#raporty` | podsumowanie dnia co noc i całego tygodnia w poniedziałek |
| `#zadania`, `#urlopy`, `#ostrzeżenia`, `#zmiany-w-zespole` | praca zespołu |
| Ogłoszenia | osobno dla klientów, zespołu, ADM i sprzedawców |
| Logi (13 kanałów) | transkrypty, dowody, tickety, LC, zaproszenia, finanse, zespół, kary, nagrody, wiadomości, wejścia, serwer |

### 👑 Dla właściciela
`#panel-ownera`: zmiana cen, nowe cenniki, dane płatnicze i `Ustawienia` (procent sprzedawców, adres LTC).

---

## 💸 Zmiana ceny
`#panel-ownera` → wybierasz cennik z menu → wpisujesz nową cenę → gotowe.
- Kanał z cennikiem zmienia się od razu, a nowe tickety liczą po nowym kursie. Otwarte zostają przy starej cenie.
- W tym samym okienku jest lepszy kurs od większej kwoty, minimalne zamówienie i `Brak Kaski`.

## 🎫 Tickety
1. Klient wybiera tryb i wpisuje `50 PLN` albo `500k$`. Bot liczy resztę, razem z promocją i kodem rabatowym.
2. Sprzedawca klika `Przejmij Ticketa`, a klient dostaje jego dane do płatności i przycisk `Mam Zapłacone`.
3. Sprzedawca klika `Potwierdź Wpłatę`, a potem `Kaska Wydana`.
4. Klient dostaje gotowy wzór `+rep`. Wysłany legit check kończy ticket, a transkrypt leci na PV i na `#transkrypty`.

**🔒 Kto zamyka ticket:** właściciel, współwłaściciel, administrator, moderator i support. **Klient i Członek nie zamkną go nigdy.**
Zmienisz to w `src/config.js` → `tickets.closeBy` (puste `[]` = sama administracja).

- Po przejęciu na tickecie piszą tylko klient, sprzedawca i administracja.
- Nikt nie odpisuje 5 min → przycisk `Powiadom Zespół`.
- Klient milczy → przypomnienie po 12 h i 24 h, zamknięcie po 48 h. Opłacone zamówienia się nie zamykają.
- Brak `+rep` przez 12 h → Auto LC.

## 🧾 Sprzedawcy i rozliczenia
1. `/sprzedawca dodaj` (albo `#panel-admina`) → osoba dostaje rangę i nick `Nick [LIMIT 200]`.
2. Z każdego zamówienia **90%** zostaje u sprzedawcy, **10%** jest do oddania. Pełny limit = najpierw rozliczenie, potem nowe zamówienia.
3. Sprzedawca klika `Kliknij, aby się rozliczyć!`:
   - **LTC:** dostaje kwotę i adres z `LTC_ADDRESS`, wysyła, wkleja TXID. Bot sprawdza przelew w sieci i sam go zalicza.
   - **BLIK, przelew, PayPal, PSC:** wrzuca screen, a administracja klika `Zatwierdź`.
4. W poniedziałek o 18:00 bot przypomina o rozliczeniu na PV. Wszystko widać na `#logi-finansów`.

Swój procent dla jednej osoby: `#panel-admina` → `Sprzedawcy I Rozliczenia` → osoba → `Procent`.

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Pełną listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/kalkulator` `/statystyki` `/zaproszenia sprawdz` `/pomoc` |
| **Zespół** | `/dane` `/rozliczenia` `/urlop nowy, moje` `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` |
| **Moderacja** | `/ostrzezenie dodaj, lista` `/przerwa` `/kick` `/ban` `/unban` `/wyczysc` `/blacklista dodaj, usun` `/oszust dodaj, usun` |
| **Administracja** | `/sprzedawca dodaj, limit, usun` `/ranga daj, zabierz` `/ogloszenie` `/promocja dodaj, lista` `/kod dodaj, usun, lista` `/restock` `/konkurs start, lista` `/drop` `/nagroda` `/zadanie dodaj, lista` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Anatrade`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Ikona bota: `assets/avatar.png` (zakładka **Bot** → **Icon**).

### 2. Blokada innych serwerów
Bot działa tylko na serwerze z `GUILD_ID`. Ktoś doda go gdzie indziej → wychodzi od razu i daje znać na `#logi-serwera`.

Żeby nikt inny nie mógł go nawet dodać (zrób to, gdy bot jest już na Twoim serwerze):
1. Developer Portal → Twój bot → **Installation** → **Install Link** ustaw na **None** → **Save Changes**.
2. Zakładka **Bot** → wyłącz **Public Bot** → **Save Changes**.

### 3. Baza MongoDB
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/anatrade`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/anatrade` przed `?`.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | Twój adres LTC do rozliczeń (puste = bez LTC, zostają inne metody) |
| `BLOCKCYPHER_TOKEN` | nie musisz nic wpisywać |

### 5. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `anatrade` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**. Zespół dodajesz przez `/ranga daj`, a sprzedawców przez `/sprzedawca dodaj`.
4. `#panel-ownera` → ustaw ceny, `Ustawienia` i `Dane Płatnicze`.

---

## 🔄 Aktualizacja ze starszej wersji
1. Zatrzymaj bota na hostingu i wgraj nowe pliki na stare (podmień wszystko, `.env` zostaw albo dopisz `LTC_ADDRESS`).
2. Odpal bota i wpisz **`/setup`**. Dorobi nowe role, kanały i panele, a stare panele odświeży.

Ceny, tickety, legit checki, opinie i zaproszenia zostają, bo siedzą w bazie.

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Ceny | `10 500$` za 1 PLN, od 100 PLN `11 000$`, minimum 10 PLN, CFG 10 PLN | `#panel-ownera` |
| Procent sprzedawcy | 90% | `#panel-ownera` → `Ustawienia` |
| Rangi klientów | Stały Klient 100 PLN, VIP 300 PLN, Legenda 1000 PLN | `config.js` → `clientRanks` |
| Drop | 70% pusto, 18% kod 5%, 8% kod 10%, 3% `25 000$`, 1% `100 000$` | `config.js` → `drop.rewards` |
| Zaproszenia | 5 = `25 000$`, 15 = `100 000$`, 30 = `250 000$` | `config.js` → `inviteRewards` |
| Ostrzeżenia | 3 = godzina przerwy, 5 = dzień przerwy, 7 = wyrzucenie | `config.js` → `warns` |

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, regulamin, role, kanały:** `src/config.js`, każda linia opisana.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1200×350**) i zrestartuj bota.
- **Emotki:** bot przy starcie sam wgrywa pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
