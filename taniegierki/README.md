# 🎮 Tanie Gierki™ – bot Discord sklepu z grami

Bot sklepu z grami Steam: tickety, legit checki, cennik ze Steama, sprzedawcy z limitem w nicku,
rozliczenia, logi, black lista, middleman, rekrutacja, partnerstwa i cała reszta.
Wygląd jak BearShop™ (duży nagłówek w ramce, cytaty `» ˈ`, pigułki, baner, stopka `© 2026 TaniεGiεrki™ × Sekcja`).
Stack: **Node.js + discord.js v14 (Components V2) + MongoDB (Mongoose) + dotenv**.

---

## ✨ Co umie

### 🎫 Tickety
- 5 kategorii z panelu: **Zakup Gry**, **Potrzebuję Pomocy**, **Reklamacja**, **Współpraca**, **Coś Innego**. Każda ma swój formularz i swoją kategorię kanałów.
- Metoda płatności wybierana z listy w formularzu, a cena liczy się sama z prowizją (np. PSC +15%).
- Wpisana gra jest szukana w cenniku, więc w tickecie od razu jest cena sklepu i cena na Steamie.
- Podsumowanie jest przypięte i ma awatar klienta. Pod nim przyciski jeden pod drugim: **Zamknij Ticketa**, **Ustawienia Ticketa**, **Przejmij ↔ Odprzejmij**.
- W **Ustawieniach** możesz:
  - dodać lub usunąć osobę;
  - wezwać klienta na PV;
  - zmienić cenę;
  - przenieść ticket do innej kategorii;
  - kliknąć **Zrealizowano**.
- **Powiadomienia:**
  - przy otwarciu ticketu bot pinguje dział;
  - po 10 min bez odpowiedzi pokazuje „Nikt z zespołu jeszcze Ci nie odpisał?” z przyciskiem **Powiadom Zespół** (z cooldownem);
  - gdy klient milczy, bot przypomina mu po 12 h i 24 h (na kanale i na PV), a po 36 h zamyka ticket sam.
- **Zamknięcie:** podajesz powód, a transkrypt HTML idzie na `logi-ticketów` i na PV klienta.
- **Zrealizowano:** klient dostaje rangę Klient i PV z gotowym wzorem LC. Sprzedaż trafia na saldo sprzedawcy.
  Po `+rep` ticket zamyka się sam, a bez `+rep` po 12 h bot wystawia **Auto LC**.

### ✅ Legit checki
- Wzór: `+rep @sprzedawca 1x Gra [54.99 PLN] [BLIK]`.
  - Zły wzór dostaje podpowiedź, która sama znika.
  - Dobry dostaje reakcję ✅ i trafia do bazy z numerem.
- Usunięcie wiadomości z LC = usunięcie LC z bazy.
- Panel ze wzorem zawsze wraca na dół kanału, a licznik siedzi w nazwie kanału.
- **Dzienne LC:**
  - panel z dzisiejszą liczbą i najlepszym sprzedawcą;
  - raport za wczoraj (po 00:05) z top 3 sprzedawcami i rekordem;
  - „NOWY REKORD!”.

### 🤝 Czy jesteśmy legit
- Panel z reakcjami ✅ ❌ i licznikiem w nazwie kanału.
- Reakcja ❌ otwiera ticket „Dowody”. Osoba ma 24 h na dowód, a bez niego dostaje przerwę na 7 dni i jej reakcja znika.

### 🛒 Cennik gier (ceny ze Steama)
- **102 gry** w 8 kategoriach:
  - konta AAA, Multiplayer, Survival/Co-op, Indie;
  - klucze Steam;
  - doładowania portfela;
  - losowe klucze;
  - inne.
- Ceny wziąłem ze Steama (PLN). Nasza cena = cena Steam × mnożnik kategorii, zaokrąglona do `,99`.
- Bot sam odświeża ceny ze Steama co 24 h. Ręcznie: Panel Admina → Cennik → **Odśwież ze Steama**.
- Karty gier pokazują:
  - typ;
  - cenę na Steamie i naszą;
  - ile oszczędzasz (`-78%`);
  - stan magazynu.

  Karty idą po 5 na stronę, jest też **wyszukiwarka**.
- Przycisk **Kup** otwiera formularz ticketu z wpisaną grą.

### 💳 Metody płatności
- BLIK, Kod BLIK, PayPal F&F, Przelew, LTC, Inne Crypto, PSC (+15%), MyPSC Email (+20%, od 30 zł), Revolut.
- **Kalkulator** podaje kwotę z prowizją i pilnuje minimum metody.

### 👋 Weryfikacja i powitalnia
- Captcha (proste dodawanie):
  - 3 próby, potem blokada;
  - konta młodsze niż 3 dni nie przejdą;
  - osoba z black listy też nie przejdzie.
- **Powitalnia** pokazuje kartę z awatarem, numerem osoby, kto zaprosił i wiek konta. Nowa osoba dostaje PV „3 kroki na start”. Jest też pożegnanie.

### 📨 Zaproszenia
- Bot liczy, kto kogo zaprosił, także przez zaproszenia jednorazowe.
- Fałszywe konta (młodsze niż 7 dni) i wyjścia się nie liczą.
- Nagrody: rangi **5+ / 15+ / 30+** przychodzą same i same znikają, gdy ktoś wyjdzie.
- Panel ma opcje: Moje Zaproszenia, Topka, Moje Osoby, Kto Mnie Zaprosił.
- Komenda `/zaproszenia bonus` dla administracji.

### 💰 Sprzedawcy z limitem (Panel Admina → Sprzedawcy)
- Admin wybiera osobę i wpisuje limit, np. `30`. Bot sam:
  - nadaje rangę Sprzedawca;
  - ustawia nick **`Nick [30]`**.
- **Sprzedawca nie zmieni nicku sam.** Bot od razu go przywraca, wysyła PV i zapisuje log.
- Limit = ile max sprzedawca może mieć **nierozliczone** (to, co musi oddać sklepowi, domyślnie 80% zamówienia).
  Przy pełnym limicie nie przejmie ticketu zakupu, dopóki się nie rozliczy.
- **Panel Sprzedawcy:**
  - Moje Statystyki;
  - Historia Sprzedaży;
  - Poproś o Rozliczenie: na logach finansów pojawia się karta z przyciskiem **Rozlicz**;
  - Ranking.
- **Rozliczenia w Panelu Admina:** lista, kto ile musi oddać, i rozliczenie jednym kliknięciem (zapis w bazie + PV).

### ⚙️ Panel Admina
- Na żywo: dzisiejsze zamówienia i obrót, LC, otwarte tickety, sprzedawcy i ich długi, wypłaty.
- **Menu:**
  - Sprzedawcy (dodaj / limit / nick / usuń);
  - Rozliczenia, Ostrzeżenia, Black Lista;
  - Cennik (Steam, edycja gry, nowa gra);
  - Rekrutacja (otwórz/zamknij stanowisko), Wypłaty;
  - Otwórz/Zamknij Sklep, Statystyki.

### ⚠️ Ostrzeżenia i 📝 logi
- **Ostrzeżenia:**
  - wygasają po 30 dniach;
  - kary rosną same: 3 = przerwa 1 h, 5 = przerwa 24 h, 7 = kick;
  - osoba dostaje PV;
  - lista ma zdejmowanie z menu.
- **Logi na osobnych kanałach:** ogólne, wiadomości (usunięte/edytowane), tickety (+ transkrypty), LC, kary, zaproszenia, finanse.

### ⛔ Black lista i 🚨 Zgłoś oszusta
- **Black lista:**
  - karta osoby z powodem i dowodem na kanale `black-lista`;
  - sprawdzanie osoby;
  - osoba z listy, która wejdzie na serwer, dostaje bana (do zmiany w configu: kick / ranga);
  - nie może też otwierać ticketów.
- **Zgłoś oszusta:** formularz otwiera ticket. Administracja klika **Przyjmij**, żeby dodać osobę na black listę, albo **Odrzuć** (z powodem na PV).

### 🛡️ Middleman
- **Prowizje:** do 50 zł = 2 zł, do 200 zł = 5 zł, do 500 zł = 10 zł, powyżej 3%. Jest kalkulator.
- **Zamów Middlemana:**
  - podajesz drugą stronę (ID albo nick), a bot dodaje ją do ticketu;
  - transakcja ma 4 etapy z paskiem postępu;
  - na koniec log i samo zamknięcie.

### 💼 Rekrutacja
- **Panel:** otwarte stanowiska w pigułkach (Sprzedawca, Pomocnik, Middleman, Realizator).
- **Podanie:** wybór stanowiska + 4 pytania otwiera ticket rekrutacji z głosowaniem **Za / Przeciw**.
- **Decyzja:**
  - **Przyjmij Do Zespołu** daje rangę;
  - przy sprzedawcy bot pyta o limit, więc nick `[limit]` ustawia się od razu;
  - **Odrzuć** wysyła powód na PV.

### 🔗 Partnerstwa i Panel Realizatora
- **Panel Realizatora:**
  - Dodaj Partnerstwo: bot sprawdza zaproszenie, liczbę osób i powtórki (14 dni) i sam wrzuca reklamę na kanał partnerstw;
  - Statystyki, Historia;
  - Dane Do Wypłaty, Poproś o Wypłatę (od 5 zł).
- **Stawka:** od 0.10 zł do 2.00 zł za partnerstwo, zależnie od wielkości serwera partnera. Kanał `stawka` ma tabelkę i naszą reklamę do skopiowania.
- **Wypłaty:** karta na logach finansów z przyciskami **Wypłacone** / **Odrzuć**.

### 🤖 Automaty
- Status bota rotuje z żywymi liczbami.
- Liczniki w nazwach kanałów lecą przez kolejkę (limit Discorda: 2 zmiany na 10 min).
- Panele odświeżają się same, a przyklejone wracają na dół.
- Po restarcie bot:
  - przemalowuje panele bez dublowania;
  - wznawia timery (zamknięcia, Auto LC, przypomnienia, kary, raport dzienny);
  - czyści tickety bez kanałów.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `Tanie Gierki`.
2. Zakładka **Bot**: **Reset Token**, skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent**. Bez nich nie zadziałają LC, logi, zaproszenia ani nicki sprzedawców.
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → uprawnienie **Administrator** → otwórz link i dodaj bota na serwer.
5. **Ikona bota:** wgraj `assets/logo.png`. Ikona serwera to `assets/ikona-serwera.png`.

### 2. Baza MongoDB (wybierz jedną opcję)
- **Lokalnie:** zainstaluj MongoDB Community, wtedy adres to `mongodb://127.0.0.1:27017/taniegierki`.
- **Atlas (darmowy, w chmurze):**
  1. https://cloud.mongodb.com → **Create** → wybierz plan **M0 Free**.
  2. **Database Access:** dodaj użytkownika z hasłem.
  3. **Network Access:** dodaj IP serwera, na którym stoi bot (albo `0.0.0.0/0`).
  4. **Connect → Drivers:** skopiuj adres `mongodb+srv://…` i dopisz nazwę bazy `/taniegierki` przed `?`.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i uzupełnij:
```
TOKEN=token_bota
GUILD_ID=id_serwera
MONGODB_URI=mongodb://127.0.0.1:27017/taniegierki
```
`GUILD_ID` jest opcjonalne: z nim komendy pojawiają się od razu na tym serwerze.
Plik `.env` **nie idzie** do repo ani paczki (jest w `.gitignore`).

### 4. Start
```
npm install
npm run check
npm start
```
Bez tokenu albo bazy bot wypisze po ludzku, czego brakuje, bez stack trace.

### 5. Na serwerze
1. **Rola bota musi być NA SAMEJ GÓRZE** listy ról, a na pewno nad rolą Sprzedawca. Inaczej nie ustawi nicku `[limit]`. Nicku właściciela serwera Discord nie pozwala zmienić żadnemu botowi.
2. Wpisz **`/setup`**. Bot sam zakłada:
   - 11 ról;
   - 6 kategorii i 28 kanałów;
   - 8 kategorii na tickety;
   - uprawnienia i 17 paneli.

   Odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Administracja** i dodaj sprzedawców w **Panelu Admina** (Sprzedawcy → Dodaj).
4. **Emotki:** bot przy starcie sam wgrywa 66 niebieskich emotek jako **emotki aplikacji** (z folderu `emotki/`), więc działają na każdym serwerze. Ręcznie: Developer Portal → Twoja aplikacja → **Emojis**.

### Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada/naprawia serwer i panele |
| `/panel <nazwa>` | wysyła ponownie wybrany panel (17 do wyboru) |
| `/sprzedawca dodaj/limit/usun` | to samo co w Panelu Admina |
| `/warn daj/sprawdz` | ostrzeżenia |
| `/blacklista dodaj/usun/sprawdz` | black lista |
| `/zaproszenia sprawdz/bonus` | zaproszenia osoby + bonus od administracji |

---

## 🎨 Ustawienia – `src/config.js`
Wszystko masz w jednym pliku, a każda sekcja jest opisana komentarzem:
- **Marka i wygląd:** nazwa, kolor (`#1A9FFF`), status bota;
- **Struktura serwera:** role, kanały, kategorie ticketów;
- **Tickety:** pytania w formularzach, czasy przypomnień i Auto LC;
- **Sprzedaż:** metody płatności i prowizje; mnożniki cen kategorii (`src/data/gry.js` to lista gier);
- **Sprzedawcy:** format nicku (`{nick} [{limit}]`), procent dla sprzedawcy, blokada przy pełnym limicie;
- **Kary i zabezpieczenia:** kary za warny, akcja dla black listy, minimalny wiek konta;
- **Partnerstwa i middleman:** stawki partnerstw, prowizje middlemana;
- **Teksty:** wszystkie teksty paneli i błędów.

Banery są w `assets/banery/` (1100×300 PNG). Podmień plik o tej samej nazwie i daj `/panel`.

---

## 🗄️ Baza danych – co gdzie leży
| Kolekcja | Co trzyma |
|---|---|
| `guilds` | ustawienia serwera (role, kanały, panele), rekordy, licznik legit, zamknięte stanowiska |
| `tickets` | tickety: odpowiedzi, cena, metoda, kto obsługuje, czasy (przypomnienia, Auto LC, zamknięcie) |
| `legitchecks` | wszystkie LC (numer, kwota, sprzedawca, dzień, auto) |
| `products` | gry: cena Steam, nasza cena, magazyn, sprzedane |
| `sellers` / `sales` / `settlements` | sprzedawcy z limitem, każda sprzedaż, rozliczenia |
| `warns` / `blacklists` / `scamreports` | ostrzeżenia, black lista, zgłoszenia oszustów |
| `invitejoins` / `invitebonuses` | kto kogo zaprosił, bonusy |
| `mmdeals` / `applications` | transakcje middlemana, podania do zespołu |
| `partnerships` / `realizators` / `payouts` | partnerstwa, dane realizatorów, wypłaty |
| `counters` | numeracja LC/ticketów (bez dziur i duplikatów) |

Kwoty są zapisywane w groszach (liczby całkowite), więc nie ma błędów zaokrągleń.

---

## 🧪 Przetestowane
Pełny scenariusz na atrapie Discorda z **prawdziwym MongoDB**: **2074 sprawdzeń, 0 błędów**.
Sprawdzone:
- /setup ×2;
- **Weryfikacja i cennik:** weryfikacja, cennik + wyszukiwarka + Kup;
- **Tickety i LC:**
  - ticket z prowizją PSC;
  - realizacja;
  - LC dobry/zły;
  - zamknięcie z transkryptem;
  - Auto LC;
  - Powiadom Zespół;
  - przypomnienia + samo zamknięcie;
- **Sprzedawcy:**
  - dodanie z nickiem `[30]`;
  - próba zmiany nicku;
  - blokada pełnego limitu;
  - rozliczenie;
- **Moderacja:** legit ❌ + kara, black lista + ban przy wejściu, zgłoszenie oszusta;
- **Zespół i partnerzy:** middleman 4 etapy, rekrutacja z limitem, partnerstwa + wypłata;
- **Zaproszenia:** fałszywe konta, wyjście;
- **Reszta:**
  - 3 ostrzeżenia = przerwa;
  - kalkulator;
  - odświeżenie Steam;
  - raport dzienny;
  - błędy;
  - restart bez dublowania paneli;
- **Limity Discorda na każdej wiadomości:** 40 komponentów, 4000 znaków.
