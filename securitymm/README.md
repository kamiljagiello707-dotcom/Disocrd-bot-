# 🛡️ SecurityMm™ – bot Discord pod serwer z middlemanem

Transakcje krok po kroku na tickecie, prawdziwe legit checki, prowizje, limity middlemanów, statystyki dla administracji,
weryfikacja, powitalnia, zaproszenia, lista oszustów i logi wszystkiego. Dane siedzą w **MongoDB**.

`/setup` stawia cały serwer sam: **18 ról, 47 kanałów, 13 kategorii i 16 paneli**.

---

## 🤝 Jak leci transakcja
1. Klient wybiera `Transakcja Z Middlemanem` na `#stwórz-ticket` i podaje: druga strona, swoja rola, przedmiot, kwota, kto płaci prowizję.
2. Obie strony klikają `Akceptuję Warunki`. Wtedy bot daje znać middlemanom na `#wolne-transakcje`.
3. Middleman klika `Przejmij Transakcję`, a kupujący wybiera metodę i dostaje jego dane do wpłaty.
4. Kupujący klika `Wysłano Płatność`, a middleman sprawdza konto i klika `Środki Zabezpieczone`.
5. Sprzedający oddaje przedmiot, kupujący sprawdza go i klika `Potwierdzam Odbiór`.
6. Sprzedający podaje dane, middleman wysyła pieniądze i klika `Wypłata Wysłana`.
7. Sprzedający klika `Otrzymano Wypłatę`. Bot wystawia legit check, dolicza prowizję i sam zamyka ticket.

- **Nie da się kliknąć za kogoś.** Każdy przycisk działa tylko dla osoby, której dotyczy krok.
- **Drugiej strony nie ma na serwerze?** Bot daje jednorazowy link. Kto z niego wejdzie, trafia prosto do ticketa.
- **Wymiana przedmiot za przedmiot** ma osobną drogę: middleman odbiera oba przedmioty i dopiero wtedy je przekazuje.
- **Coś się nie zgadza?** `Zgłoś Problem` wstrzymuje transakcję, a administracja wybiera: wznów, wypłać sprzedającemu albo zwróć kupującemu.
- **Cisza?** Bot przypomina na tickecie i na PV. Bez wpłaty transakcja anuluje się sama, a ze środkami nigdy - wtedy pinguje administrację.
- **Kto zamyka ticket:** administracja, middleman, moderator i support. **Klient nie zamknie go nigdy**, a ticket ze środkami zamknie tylko administracja.

---

## ✨ Co umie

### 👤 Dla klientów
| Kanał | Co tam jest |
|---|---|
| `#weryfikacja` | przycisk + proste działanie. Po weryfikacji ten kanał znika, a pokazuje się reszta serwera |
| `#nowe-osoby`, `#zaproszenia` | powitanie z awatarem i karta, kto kogo zaprosił |
| `#regulamin` | działy do wyboru z menu, liczby biorą się z ustawień bota |
| `#jak-działa-middleman` | 5 kroków i odpowiedzi na najczęstsze pytania |
| `#prowizje` | przykładowe kwoty i kalkulator |
| `#nasi-middlemani` | oficjalna lista zespołu i `Sprawdź Osobę` |
| `#dzienne-statystyki` | karta dnia, która liczy się na żywo |
| `#oszuści` | lista oszustów z dowodami, sprawdzanie i zgłaszanie |
| `#stwórz-ticket` | transakcja, wymiana, pomoc, zgłoszenie oszusta, współpraca |
| `#legit-check` | karta po każdej transakcji, oceny obu stron, licznik w nazwie kanału |
| `#panel-klienta` | statystyki, transakcje, oceny, dane do wypłaty, topka klientów |
| `#topka-zaproszeń`, `#powiadomienia`, `#rekrutacja` | ranking zaproszeń, wybór pingów, podania do zespołu |

### 💼 Dla middlemanów
| Kanał | Co tam jest |
|---|---|
| `#panel-middlemana` | statystyki, aktywne transakcje, dane do wpłat, dyżur, rozliczenie |
| `#wolne-transakcje` | nowe transakcje z przyciskiem `Przejmij Transakcję` |
| `#rozliczenia` | kto ile prowizji ma do oddania i `Rozlicz Się` ze screenem |

### 🛡️ Dla administracji
| Kanał | Co tam jest |
|---|---|
| `#panel-admina` | middlemani, limity, prowizje, metody płatności, ogłoszenia, rekrutacja, wstrzymanie transakcji, ustawienia |
| `#statystyki` | zrealizowane tickety, wydana kaska i prowizje: dzisiaj, 7 dni, łącznie. Do tego ranking, wykres, metody i ostatnie 30 dni |
| `#depozyt` | kto ile teraz trzyma, transakcje ze środkami i spory |
| `#rozliczenia-zespołu` | wpłaty middlemanów: `Przyjmij` / `Odrzuć` |
| `#raporty` | podsumowanie dnia co noc, całego tygodnia w poniedziałek i nowe rekordy |
| Logi (14 kanałów) | transkrypty, dowody, tickety, transakcje, LC, zaproszenia, finanse, zespół, bezpieczeństwo, kary, wiadomości, wejścia, serwer |

### 🔒 Ochrona
- Nick podobny do kogoś z zespołu → alert na `#logi-bezpieczeństwa` z przyciskiem `Zbanuj`.
- Ktoś poza middlemanem wkleja numer konta albo BLIK na tickecie → bot ostrzega obie strony.
- Osoba z listy oszustów traci dostęp do serwera, także gdy wejdzie jeszcze raz.
- Middleman nie weźmie transakcji ponad swój **limit** - liczą się wszystkie środki, które teraz trzyma.

---

## ⌨️ Komendy
Każdy widzi tylko to, czego może użyć. Listę dla swojej rangi pokazuje `/pomoc`.

| Kto | Komendy |
|---|---|
| **Każdy** | `/prowizja` `/sprawdz` `/zaproszenia sprawdz` `/pomoc` |
| **Zespół** | `/ticket zamknij, przejmij, dodaj, usun, wezwij` |
| **Moderacja** | `/ostrzezenie dodaj, lista` `/przerwa` `/kick` `/ban` `/unban` `/wyczysc` `/oszust dodaj, usun` |
| **Administracja** | `/middleman dodaj, limit, usun, lista` `/ranga daj, zabierz` `/statystyki` `/depozyt` `/ogloszenie` `/zaproszenia bonus` |
| **Administrator serwera** | `/setup` `/panel` |

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `SecurityMm`.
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
- **Masz już bazę od innego bota?** Weź ten sam link i zmień tylko nazwę na końcu na `/securitymm`. Każdy bot musi mieć swoją, inaczej dane się pomieszają.
- **Nie masz?** https://cloud.mongodb.com → plan **M0** (za darmo) → **Database Access** (login i hasło) → **Network Access** (IP hostingu) → **Connect → Drivers** → skopiuj adres i dopisz `/securitymm` przed `?`.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Co to |
|---|---|
| `TOKEN` | token bota |
| `GUILD_ID` | ID serwera (tryb dewelopera → prawy klik na serwer → Kopiuj ID) |
| `MONGODB_URI` | adres bazy |

### 5. Start (Node.js 18.17 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `securitymm` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie, nie w podfolderze).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **20 albo nowszy**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje w `.env`, bot napisze czego.

### 6. Na serwerze
1. Przeciągnij **rolę bota NA SAMĄ GÓRĘ** listy ról (inaczej nie nada rang).
2. Wpisz **`/setup`**. Kanałów i ról, które już masz, nie rusza, a odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Właściciel**, a zespół dodaj przez `/ranga daj`.
4. Middlemani: `#panel-admina` → `Dodaj Middlemana` (ranga + limit, limit widać w nicku).
5. Każdy middleman wchodzi na `#panel-middlemana` → `Dane Do Wpłat` i wpisuje swój BLIK, konto itd.
6. `#panel-admina` → `Ustawienia` → `Dane Do Rozliczeń`: gdzie middlemani mają wpłacać Twoją część prowizji.

---

## ✏️ Co ustawić pod siebie
Te liczby są na start, zmień je na swoje:

| Co | Teraz | Gdzie |
|---|---|---|
| Prowizje | do 100 PLN: 5 PLN • do 500: 5% • do 2000: 4% • wyżej 3% • najmniej 5 PLN | `#panel-admina` → `Zmień Prowizje` |
| Ile prowizji zostaje u middlemana | 80% | `#panel-admina` → `Ustawienia` |
| Metody płatności | BLIK, Przelew, PayPal, Krypto bez dopłaty, PSC +10% | `#panel-admina` → `Metody Płatności` |
| Limity middlemanów | Główny 5000 PLN, Middleman 1000 PLN, Próbny 200 PLN | `#panel-admina` → `Middlemani I Rozliczenia` |
| Legit checki sprzed bota | 0 | `#panel-admina` → `Ustawienia` |
| Otwarte stanowiska | Middleman i Support | `#panel-admina` → `Rekrutacja` |
| Najmniejsza i największa transakcja | 10 - 20 000 PLN | `config.js` → `deals` |
| Czas na wpłatę, akceptację i drugą stronę | 12 h, 24 h, 24 h | `config.js` → `deals` |
| Rangi klientów | Stały Klient 500 PLN, VIP 2500 PLN, Elita 10 000 PLN | `config.js` → `clientRanks` |
| Ostrzeżenia | 3 = godzina przerwy, 5 = dzień przerwy, 7 = wyrzucenie | `config.js` → `warns` |

- **Zmiana prowizji** działa od następnego ticketa. Otwarte transakcje zostają przy starych kwotach.
- **Usuniesz kartę legit checka ręcznie** (jako administracja)? Bot zdejmie ją też z licznika.

## 🎨 Zmiany wyglądu
- **Nazwa, kolor, teksty, regulamin, role, kanały:** `src/config.js`, każda linia opisana.
- **Emotka w nagłówkach:** pasująca do panelu albo wszędzie 🛡️ → `#panel-admina` → `Ustawienia`.
- **Banery:** podmień plik w `assets/banery/` (ta sama nazwa, najlepiej **1200×350**) i zrestartuj bota. Wiszące panele same dostaną nowy.
- **Emotki:** bot przy starcie sam wgrywa 93 pliki z `emotki/` jako emotki aplikacji, więc działają na każdym serwerze.

## 🗄️ Dane
Wszystko jest w MongoDB, kwoty w groszach. Numery kont i portfeli widzi tylko middleman, który prowadzi daną transakcję.
Rób kopię bazy (`mongodump`), a hasła trzymaj tylko w `.env`.
