# 🧨 Anatrade™ – bot Discord pod sklep z kaską MC

Cennik na każdy tryb, tickety z gotową kwotą, legit checki, powitalnia, zaproszenia z topką, opinie i weryfikacja.
Mało tekstu, duży nagłówek w ramce, separator `︲`, własne czerwone emotki i banery. Dane siedzą w **MongoDB**.

---

## 💸 Cennik
Każdy tryb ma swój kanał, ikonkę i baner: Anarchia Lifesteal, Anarchia BoxPvP, Minestar Lifesteal, Minestar SkyPvP, TronMC, DonutSMP i CFG.

**Zmiana ceny (tylko Właściciel):** `#panel-ownera` → wybierasz cennik z menu → wpisujesz nową cenę → gotowe.
- Cennik na kanale zmienia się od razu, a nowe tickety liczą po nowym kursie. Otwarte tickety zostają przy starej cenie.
- W tym samym okienku ustawisz lepszy kurs od większej kwoty, minimalne zamówienie i `Brak Kaski`.
- `Dodaj Cennik` / `Usuń Cennik` = nowy tryb albo jego usunięcie razem z kanałem.

⚠️ Ceny na start są ze zdjęcia: `10 500$` za 1 PLN, od 100 PLN `11 000$`, minimum 10 PLN, CFG po 10 PLN. Ustaw swoje.

---

## ✨ Co jeszcze umie
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie (konta młodsze niż 3 dni nie przejdą) |
| `#regulamin` | przycisk, zasady pokazują się prywatnie |
| `#powitalnia` | powitanie z awatarem i przyciskiem do regulaminu |
| `#zaproszenia`, `#topka-zaproszeń` | kto kogo zaprosił, bez świeżych kont i wyjść, rangi za 5 / 15 / 30 |
| `#stwórz-ticket` | Zakup Kaski, Zakup CFG, Pomoc |
| `#legit-checks` | wzór, reakcja, licznik w nazwie kanału |
| `#opinie-klientów` | treść + 3 oceny (tylko klienci) |
| `#panel-ownera` | zmiana cen (widzi tylko Właściciel) |
| Logi | transkrypty, dowody wpłat, logi ticketów, LC i zaproszeń |

### 🎫 Tickety
1. Klient wybiera tryb i wpisuje `50 PLN` albo `500k$`. Bot sam liczy, ile dostanie i ile płaci.
2. Sprzedawca klika `Przejmij Ticketa`, a klient dostaje dane do płatności i przycisk `Mam Zapłacone`.
3. Sprzedawca klika `Potwierdź Wpłatę`, a potem `Kaska Wydana`.
4. Klient dostaje gotowy wzór `+rep`. Wysłany legit check zamyka ticket, a transkrypt leci na PV i na `#transkrypty`.

- Po przejęciu na tickecie piszą tylko klient, sprzedawca i administracja.
- Nikt nie odpisuje 5 min → przycisk `Powiadom Zespół`.
- Klient milczy → przypomnienie po 12 h i 24 h, zamknięcie po 48 h. Opłacone zamówienia się nie zamykają.
- Brak `+rep` przez 12 h → Auto LC.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Anatrade`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**, zapisz. Bez tego bot nie wstanie.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → **Administrator** → otwórz link i dodaj bota.
5. Ikona bota: `assets/avatar.png` (zakładka **Bot** → **Icon**).

### 2. Baza MongoDB
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/anatrade`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/anatrade` przed `?`.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |

### 4. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `anatrade` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:**
```
npm install
npm start
```
Jak czegoś brakuje w `.env`, bot napisze czego.

### 5. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Bot zrobi 9 ról, 22 kanały, 9 kategorii, uprawnienia i panele. Drugi raz niczego nie zdubluje, a kanałów i ról, które już masz na serwerze, nie rusza.
3. Daj sobie rangę **Właściciel**, a sprzedawcom **Sprzedawca**.
4. Wejdź na `#panel-ownera`, ustaw ceny i kliknij `Dane Do Płatności` (tam wpisujesz swój BLIK, konto itd.).
5. Każdy inny sprzedawca uzupełnia swoje dane przyciskiem, który bot pokaże przy pierwszym przejętym tickecie.

---

## Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada albo naprawia serwer i panele |
| `/panel` | wysyła wybrany panel na ten kanał |
| `/zaproszenia sprawdz`, `bonus` | zaproszenia osoby, dodawanie i odejmowanie (administracja) |

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, regulamin, role, kanały:** `src/config.js`, każda linia opisana.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1200×350**) i zrestartuj bota.
- **Emotki:** bot przy starcie sam wgrywa pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
