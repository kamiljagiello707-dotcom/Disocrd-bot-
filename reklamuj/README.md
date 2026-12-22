# 📢 Reklamuj™ × Wybij Swój Serwer – bot Discord

Serwer, na którym ludzie kupują reklamę swojego serwera: **własny kanał z pingiem** albo pojedynczy wpis.
Wygląd w stylu BearShop: duży nagłówek w ramce, zaczepka na górze, szare „Wybierz…” na dole, baner, stopka `© 2026 Rεklɑmuj™ × …`,
separator `︲` i Twoje **fioletowe emotki**. Dane siedzą w **MongoDB**.

---

## 📣 Jak działa reklama

1. Klient wchodzi na `#cennik`, wybiera pozycję i klika `Kliknij, aby zamówić!`.
2. W okienku podaje link do serwera, treść, baner i metodę płatności. Martwy link, zaproszenie, które zaraz wygaśnie, i serwer 18+ odpadają od razu.
3. Otwiera się ticket z gotową ceną. Sprzedawca klika `Przejmij Ticketa`, a klient dostaje dane do płatności.
4. Klient płaci i klika `Mam Zapłacone` → sprzedawca `Potwierdź Wpłatę` → `Opublikuj Reklamę`.
5. Bot sam zakłada **kanał klienta**, wrzuca reklamę i robi pierwszy ping. Kolejne pingi rozkłada na cały czas trwania.
6. Dzień przed końcem klient dostaje PV z przyciskiem `Przedłuż Reklamę`. Po terminie kanał znika sam.

Klient nigdy nie pinguje sam, robi to tylko bot. Dwie reklamy nie pingują jedna po drugiej (min. 30 min przerwy).

### 💎 Cenniki na start
| Własny Kanał | Ping | Cena |
|---|---|---|
| 3 Dni | 1x @here | 25 PLN |
| **Tydzień** | **1x @everyone** | **50 PLN** |
| 2 Tygodnie | 2x @everyone | 85 PLN |
| Miesiąc | 4x @everyone | 150 PLN |

| Pojedyncza Reklama (7 dni) | Cena |
|---|---|
| Bez Pingu | 5 PLN |
| Z Pingiem Here | 10 PLN |
| Z Pingiem Everyone | 20 PLN |

Dodatki: Dodatkowy Ping Everyone `15 PLN`, Kanał Na Samej Górze `10 PLN`.
Wszystko zmienisz na Discordzie: **Panel Admina → Zmień Cennik** (cena, dni, pingi, nowa pozycja, ukrycie).

---

## ✨ Co jeszcze umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie (konta młodsze niż 3 dni nie przejdą) |
| `#powitalnia` | powitanie z awatarem i numerem osoby |
| `#zaproszenia`, `#topka-zaproszeń` | kto kogo zaprosił, bez świeżych kont i wyjść, rangi za 5 / 15 / 30 |
| `#stwórz-ticket` | Zakup Reklamy, Pomoc, Partnerstwo, Dołącz Do Zespołu |
| `#panel-klienta` | Twoje Statystyki, Moje Reklamy (edycja, przedłużenie, dodatki), Historia Zamówień, Topka Klientów, Przenieś Dane |
| `#nasza-kadra` | kto jest w ekipie |
| `#legit-checks` | wzór, reakcja, licznik w nazwie kanału |
| `#opinie-klientów` | treść + 3 oceny (tylko klienci) |
| `#regulamin`, `#metody-płatności` | zasady i prowizje |

### 🎫 Tickety
- Przypięte podsumowanie, `Zamknij`, `Ustawienia`, `Przejmij` / `Odprzejmij`. Po przejęciu na kanale piszą tylko klient, osoba z ekipy i administracja.
- „Nikt jeszcze Ci nie odpisał?” + `Powiadom Zespół` po 5 min.
- Cisza klienta: przypomnienie po 12 h i 24 h, zamknięcie po 48 h. Opłacone zamówienia się nie zamykają.
- Transkrypt HTML na `#transkrypty` i na PV klienta.
- Po publikacji klient dostaje gotowy wzór `+rep`. Wysłany legit check zamyka ticket, a brak po 12 h = Auto LC.

### 💼 Dla sprzedawców
- **Limit w nicku**, np. `Colaq [LIMIT 20]`. Bot ustawia go sam i pilnuje. Kto ma do oddania tyle co limit, nie przejmie nowego zamówienia, dopóki się nie rozliczy.
- **Panel Sprzedawcy:** Dane Do Płatności, Twoje Statystyki, Twoje Zamówienia.
- **Rozliczenia:** ile kto ma do oddania, wpłata LTC (bot sprawdza TXID w blockchainie) albo zwykła wpłata ze screenem do zatwierdzenia. W poniedziałek o 18:00 przypomnienie na PV.

### ⚙️ Dla administracji
- **Panel Admina:** Dodaj Sprzedawcę, Sprzedawcy I Rozliczenia, Reklamy Klientów, Zmień Cennik, Dodaj Ogłoszenie, Ustawienia, Wstrzymaj Zamówienia, Statystyki.
- `#zmiany-w-reklamach`: klient zmienia treść reklamy, Ty klikasz tak albo nie.
- 10 kanałów z logami, dowody wpłat i podsumowanie dnia.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Reklamuj`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Ikona bota i serwera: `assets/avatar.png` (u bota w zakładce **Bot** → **Icon**).

### 2. Baza MongoDB (jedna opcja)
- **Atlas (za darmo):** https://cloud.mongodb.com → plan **M0** → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/reklamuj` przed `?`.
- **Na swoim serwerze:** `mongodb://127.0.0.1:27017/reklamuj`.
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/reklamuj`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |
| `LTC_ADDRESS` | opcjonalnie: Twój adres LTC do rozliczeń |

### 4. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `reklamuj` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:**
```
npm install
npm start
```
Jak czegoś brakuje w `.env`, bot napisze czego.

### 5. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie ustawi rang ani limitu w nicku).
2. Wpisz **`/setup`**. Bot zrobi 13 ról, 35 kanałów, kategorie, uprawnienia i 13 paneli. Drugi raz niczego nie zdubluje.
3. Daj sobie rangę **Właściciel**.
4. **Panel Admina → Ustawienia:** procent sprzedawcy i adres LTC.
5. **Panel Admina → Dodaj Sprzedawcę:** osoba i limit. Każdy sprzedawca wpisuje swoje **Dane Do Płatności** w Panelu Sprzedawcy.

⚠️ Właścicielowi serwera żaden bot nie zmieni nicku. Limit w nicku dopisujesz sobie ręcznie.

---

## Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada albo naprawia serwer i panele |
| `/panel` | wysyła wybrany panel na ten kanał |
| `/sprzedawca dodaj`, `limit`, `usun` | to samo co w Panelu Admina |
| `/zaproszenia sprawdz`, `bonus` | zaproszenia osoby |

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, role, kanały:** `src/config.js`, każda linia opisana.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1200×350**) i zrestartuj bota.
- **Emotki:** bot przy starcie sam wgrywa pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
