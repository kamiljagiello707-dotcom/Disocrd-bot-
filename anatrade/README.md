# 💧 Anatrade™ – bot Discord pod sklep z kaską MC (3.0)

Cenniki na każdy tryb, tickety z gotową kwotą, legit checki potwierdzane przez klienta, panele dla klientów, sprzedawców
i administracji, rozliczenia w LTC, promocje, drop, konkursy, blacklista i logi wszystkiego. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **24 role, 72 kanały, 20 kategorii i 36 paneli**.

---

## 🆕 Co nowego w 3.0
- **Legit checki od nowa:** po `Kaska Wydana` bot sam wystawia kartę na `#legit-checki`, a klient ją potwierdza albo zgłasza problem.
- **Nowe panele:** panel klienta, kadra, rekrutacja, pingi, metody płatności, wylosuj zniżkę, zaznacz reakcję, panel sprzedawcy, rozliczenia.
- **Nowe funkcje:** dyżury sprzedawców, zwroty, propozycje klientów, stanowiska w rekrutacji, metody płatności z prowizją.
- **Regulamin z działami:** 9 działów do wyboru z menu, liczby biorą się z ustawień bota.
- **Nowy wygląd:** logo, 52 banery i 96 custom emotek. Każdy panel ma w nagłówku pasującą emotkę, a 💧 to znak sklepu.

---

## ✨ Co umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja`, `#regulamin`, `#powitalnia` | wejście na serwer (przycisk + proste działanie, konta młodsze niż 3 dni nie przejdą) |
| Cennik (7 kanałów) | Anarchia Lifesteal, Anarchia BoxPvP, Minestar Lifesteal, Minestar SkyPvP, TronMC, DonutSMP, CFG |
| `#stwórz-ticket` | zakup kaski, CFG, sprzedaż itemów, odbiór nagrody, pomoc, zgłoszenie oszusta |
| `#panel-klienta` | statystyki, potwierdzenie zakupu, zamówienia, nagrody, topka klientów, przeniesienie konta |
| `#legit-checki`, `#opinie-klientów` | karty zakupów i opinie z 3 ocenami, liczniki w nazwach kanałów |
| `#zaznacz-reakcję` | ✔ albo ✖ pod panelem. ✖ bez dowodu w 10 min = przerwa na 7 dni |
| `#kalkulator` | ile zapłacisz i ile dostaniesz na każdym trybie |
| `#sprzedaj-itemy` | klient pisze, co ma, a Wy dajecie wycenę (`Biorę` / `Za Mało`) |
| `#konkursy`, `#wylosuj-zniżkę` | konkursy z losowaniem, darmowy los raz dziennie, szybki drop „kto pierwszy” |
| `#zaproszenia`, `#topka-zaproszeń`, `#nagrody-za-zaproszenia` | kto kogo zaprosił (bez świeżych kont i wyjść), rangi i kaska za progi |
| `#rekrutacja`, `#propozycje` | podania na stanowiska i pomysły klientów z głosowaniem |
| `#wybierz-pingi` | każdy sam wybiera, o czym chce dostawać pingi |
| `#blacklista`, `#oszuści` | sprawdzenie osoby po ID albo nicku, karty z dowodami |
| `#metody-płatności`, `#nasza-kadra`, `#statystyki` | odświeżają się same |

### 💼 Dla sprzedawców
| Kanał | Co tam jest |
|---|---|
| `#panel-sprzedawcy` | zarobek, zamówienia, dyżur, nierozliczone sprzedaże, historia rozliczeń, dane płatnicze |
| `#dane-płatnicze` | swój BLIK, konto, PayPal, PSC i LTC. Klient dostaje je sam po przejęciu ticketa |
| `#rozliczenia` | kto ile ma do oddania i przyciski `Zapłać LTC`, `Podaj TXID`, `Inna Metoda` |
| `#procenty-i-limity`, `#regulamin-sprzedawcy` | zasady i limity |

### 🛡️ Dla administracji
| Kanał | Co tam jest |
|---|---|
| `#panel-admina` | sprzedawcy, ogłoszenia, promocje, kody, restock, konkursy, drop, nagrody, zadania, rekrutacja, propozycje, wstrzymanie zamówień |
| `#wpłaty-sprzedawców` | wpłaty ze screenem: `Zatwierdź` / `Odrzuć` |
| `#raporty` | podsumowanie dnia co noc i całego tygodnia w poniedziałek |
| `#zadania`, `#urlopy`, `#ostrzeżenia`, `#zmiany-w-ekipie` | praca zespołu |
| Ogłoszenia | osobno dla klientów, zespołu, ADM i sprzedawców |
| Logi (13 kanałów) | transkrypty, dowody, tickety, LC, zaproszenia, finanse, zespół, kary, nagrody, wiadomości, wejścia, serwer |

### 👑 Dla właściciela
`#panel-ownera`: zmiana cen, nowe cenniki, `Metody Płatności` (włącz, wyłącz, prowizja), `Dane Płatnicze`
i `Ustawienia` (procent sprzedawców, najmniejsza opłata, adres LTC, czas na potwierdzenie zakupu, emotki w nagłówkach).

---

## 💸 Zmiana ceny
`#panel-ownera` → wybierasz cennik z menu → wpisujesz nową cenę → gotowe.
- Kanał z cennikiem zmienia się od razu, a nowe tickety liczą po nowym kursie. Otwarte zostają przy starej cenie.
- W tym samym okienku jest lepszy kurs od większej kwoty, minimalne zamówienie i `Brak Kaski`.

## 🎫 Tickety
1. Klient wybiera tryb i wpisuje `50 PLN` albo `500k$`. Bot liczy resztę, razem z promocją i kodem rabatowym.
2. Sprzedawca klika `Przejmij Ticketa`, a klient dostaje jego dane do płatności i przycisk `Mam Zapłacone`.
3. Sprzedawca klika `Potwierdź Wpłatę`, a potem `Kaska Wydana`.
4. Klient potwierdza zakup, ticket zamyka się sam, a transkrypt leci na PV i na `#transkrypty`.

**🔒 Kto zamyka ticket:** właściciel, współwłaściciel, administrator, moderator i support. **Klient i Członek nie zamkną go nigdy.**
Zmienisz to w `src/config.js` → `tickets.closeBy` (puste `[]` = sama administracja).

- Po przejęciu na tickecie piszą tylko klient, sprzedawca i administracja.
- Nikt nie odpisuje 5 min → przycisk `Powiadom Zespół`.
- Klient milczy → przypomnienie po 12 h i 24 h, zamknięcie po 48 h. Opłacone zamówienia się nie zamykają.
- **Zwrot:** `Ustawienia Ticketa` → `Zwrot Dla Klienta` albo `/zwrot`. Zamówienie znika ze statystyk i z rozliczenia sprzedawcy.

## 🎖️ Legit checki
Po `Kaska Wydana` na `#legit-checki` pojawia się karta zakupu. Klient ma 24 h i może kliknąć na karcie, na tickecie albo w `#panel-klienta`:

| Co zrobi klient | Co robi bot |
|---|---|
| `Kliknij, aby potwierdzić zakup!` | karta dostaje potwierdzenie z gwarancją, ticket się zamyka |
| `Coś Nie Gra` | pinguje moderację i sprzedawcę, ticket zostaje otwarty do `Sprawa Wyjaśniona` albo `Usuń Legit Check` |
| nic | 6 h przed końcem przypomnienie, a po czasie karta dostaje dopisek „bez gwarancji” |

Czas zmienisz w `#panel-ownera` → `Ustawienia`.

## 🧾 Sprzedawcy i rozliczenia
1. `/sprzedawca dodaj` (albo `#panel-admina`) → osoba dostaje rangę i nick `Nick [LIMIT 200]`.
2. Z każdego zamówienia **90%** zostaje u sprzedawcy, **10%** jest do oddania. Pełny limit = najpierw rozliczenie, potem nowe zamówienia.
3. Sprzedawca rozlicza się na `#rozliczenia`:
   - **`Zapłać LTC`:** dostaje kwotę i adres, wysyła, a potem klika `Podaj TXID`. Bot sprawdza przelew w sieci i sam go zalicza.
   - **`Inna Metoda`** (BLIK, przelew, PayPal, PSC): wrzuca screen, a administracja klika `Zatwierdź`.
4. W poniedziałek o 18:00 bot przypomina o rozliczeniu na PV. Wszystko widać na `#logi-finansów`.

- **Dyżur:** `#panel-sprzedawcy` → `Dyżur`. Przez 6 h nowe zamówienia pingują najpierw osoby na dyżurze.
- **Ostrzeżenia:** 3 z 3 i bot sam kończy współpracę. Karta leci na `#zmiany-w-ekipie`.
- **Procent dla jednej osoby:** `#panel-admina` → `Sprzedawcy I Rozliczenia` → osoba → `Procent`.

## 🤝 Rekrutacja
Klient wybiera stanowisko na `#rekrutacja`, wypełnia podanie i dostaje prywatny ticket. Administracja klika `Przyjmij Do Zespołu`
(ranga nadaje się sama) albo `Odrzuć Podanie`. Stanowiska otwierasz i zamykasz: `#panel-admina` → `Rekrutacja`.

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Pełną listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/klient` `/kalkulator` `/statystyki` `/zaproszenia sprawdz` `/pomoc` |
| **Zespół** | `/dane` `/rozliczenia` `/urlop nowy, moje` `/ticket zamknij, przejmij, dodaj, usun, cena, wezwij` |
| **Moderacja** | `/ostrzezenie dodaj, lista` `/przerwa` `/kick` `/ban` `/unban` `/wyczysc` `/blacklista dodaj, usun` `/oszust dodaj, usun` `/zwrot` |
| **Administracja** | `/sprzedawca dodaj, limit, usun` `/ranga daj, zabierz` `/ogloszenie` `/promocja dodaj, lista` `/kod dodaj, usun, lista` `/restock` `/konkurs start, lista` `/drop` `/nagroda` `/zadanie dodaj, lista` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Anatrade`.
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

## 🔄 Aktualizacja z 2.0
1. Zatrzymaj bota na hostingu i wgraj nowe pliki na stare (podmień wszystko, `.env` zostaje ten sam).
2. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról.
3. Odpal bota. Resztę robi sam przy pierwszym starcie: odświeża panele, zmienia 🧨 na 💧, dorabia `#rekrutacja`, `#propozycje`
   i rolę `Na Dyżurze`, zmienia nazwy swoich kanałów i ustawia nową ikonę. Podsumowanie wyśle na `#logi-serwera`.
4. Role są w złej kolejności albo czegoś brakuje? Wpisz **`/setup`**.

- **Zostaje:** ceny, własne cenniki, tickety, legit checki, opinie, zaproszenia, limity, długi, nagrody oraz Twoje własne kanały i role (dokładnie tam, gdzie stoją).
- **Zmienia się:** głosy z przycisków na starym `#czy-legit` zastępują prawdziwe reakcje, więc ten licznik startuje od nowa.
- Kanały, które ktoś usunął, nie wracają same. Przywróci je `/setup`.

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Ceny | `10 500$` za 1 PLN, od 100 PLN `11 000$`, minimum 10 PLN, CFG 10 PLN | `#panel-ownera` |
| Procent sprzedawcy, czas na potwierdzenie zakupu | 90%, 24 h | `#panel-ownera` → `Ustawienia` |
| Metody płatności | BLIK, Przelew, PayPal, PSC i LTC po 0% | `#panel-ownera` → `Metody Płatności` |
| Otwarte stanowiska | Sprzedawca i Support | `#panel-admina` → `Rekrutacja` |
| Rangi klientów | Stały Klient 100 PLN, VIP 300 PLN, Legenda 1000 PLN | `config.js` → `clientRanks` |
| Losowanie zniżki | 70% pusto, 18% kod 5%, 8% kod 10%, 3% `25 000$`, 1% `100 000$` | `config.js` → `drop.rewards` |
| Zaproszenia | 5 = `25 000$`, 15 = `100 000$`, 30 = `250 000$` | `config.js` → `inviteRewards` |
| Ostrzeżenia | 3 = godzina przerwy, 5 = dzień przerwy, 7 = wyrzucenie | `config.js` → `warns` |

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, regulamin, role, kanały:** `src/config.js`, każda linia opisana.
- **Emotka w nagłówkach:** pasująca do panelu albo wszędzie 💧 → `#panel-ownera` → `Ustawienia`.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1200×350**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Emotki:** bot przy starcie sam wgrywa pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
