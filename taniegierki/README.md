# 🎮 Tanie Gierki™ – bot Discord sklepu z grami

Bot sklepu z grami Steam (ETS2, ATS, Farming Simulator, DLC do ETS2, hity AAA, klucze…): tickety z powiadomieniami,
legit checki, cennik ze Steama, promocje, restock, opinie, sprzedawcy z limitem w nicku, **rozliczenia prowizji w LTC z TXID**,
awanse i zespół, panel ownera z zarobkami, logi serwerowe, black lista, middleman, rekrutacja, partnerstwa i cała reszta.
Układ paneli jak BearShop™: duży nagłówek w ramce → zaczepka → szare „Wybierz… poniżej!” → menu/przycisk → baner → stopka
`© 2026 TaniεGiεrki™ × Sekcja`. Tylko niebieskie emotki (70 szt., z folderu `emotki/`).
Stack: **Node.js + discord.js v14 (Components V2) + MongoDB (Mongoose) + dotenv**.

---

## ✨ Co umie

### 🎫 Tickety
- 5 kategorii z panelu: **Zakup Gierki**, **Potrzebuję Pomocy**, **Reklamacja**, **Współpraca**, **Coś Innego**. Każda ma swój formularz, swoją kategorię kanałów i swój baner.
- Metoda płatności wybierana z listy w formularzu, a cena liczy się sama z prowizją (np. PSC +15%).
- Wpisana gra jest szukana w cenniku, więc w tickecie od razu jest cena sklepu (z promką, jeśli trwa).
- **Podsumowanie Ticketa** (przypięte, awatar klienta): *Informacje O Użytkowniku* (Ping, TAG, ID) i *Informacje O Zamówieniu*
  (ID Ticketa, Kategoria, odpowiedzi z formularza, Do Zapłaty z dopiskiem `+15% PSC` / `-20% promocja`).
  Pod nim przyciski jeden pod drugim: **Zamknij Ticketa**, **Ustawienia Ticketa**, **Przejmij ↔ Odprzejmij**.
- W **Ustawieniach** możesz:
  - dodać lub usunąć osobę;
  - wezwać klienta na PV;
  - zmienić cenę;
  - przenieść ticket do innej kategorii;
  - kliknąć **Zrealizowano**.
- **Powiadomienia:**
  - przy otwarciu ticketu bot pinguje dział (nad ramką);
  - zaraz pod podsumowaniem wisi **POWIADOMIENIE** z przyciskiem **Powiadom Sprzedawców / Support** – działa po 5 min,
    po kliknięciu robi się szary („Powiadomiono…”), pinguje dział i wraca po 30 min;
  - gdy klient milczy, bot przypomina mu po 12 h i 24 h (na kanale i na PV), a po 36 h zamyka ticket sam.
- **Zamknięcie zakupu:** najpierw pytanie „Czy transakcja została zrealizowana?” (**Tak** / **Nie**).
  Tak bez realizacji → okienko **Wystaw Legitcheck**, Nie → powód. Inne tickety: od razu powód.
- **Transkrypt:** HTML idzie na `logi-ticketów` i na PV klienta jako **ZAMKNIĘTO TWOJEGO TICKETA**
  (Informacje O Tickecie, Informacje O Transakcji, plik transkryptu w ramce, baner).
- **Zrealizowano → Wystaw Legitcheck:** Produkt, Cena, Ilość, Metoda i **Ile Zarobiłeś**. W tickecie leci panel
  **Prośba O Legit Checka** ze wzorem (`+rep @sprzedawca 1x Gierka [19.99 PLN] [BLIK]`) + wzór zwykłym tekstem do skopiowania,
  klient dostaje rangę Klient i PV. Prowizja (20% zarobku) trafia do rozliczeń sprzedawcy.
  Po `+rep` ticket zamyka się sam, a bez `+rep` po 12 h bot wystawia **Auto LC**.

### ✅ Legit checki
- Wzór: `+rep @sprzedawca 1x Gierka [19.99 PLN] [BLIK]` – sprzedawca jako wzmianka **albo** nazwa użytkownika (`@seller_max`).
  Panel LC ma **Wzór** i **Przykład** w ramkach do skopiowania.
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

### 🛒 Nasze Gierki (ceny ze Steama)
- **119 gierek** w 10 kategoriach: **Symulatory** (ETS2, ATS, Farming Simulator 25/22, Cities: Skylines II, SnowRunner,
  Car Mechanic, House Flipper 2, PowerWash, MSFS 2024, Train Sim…), **DLC Do ETS2** (Going East, Iberia, Greece…),
  Hity AAA, Multiplayer, Survival & Co-op, Indie, Klucze Steam, Steam Wallet, Losowe Klucze, Inne Platformy.
- Ceny wziąłem ze Steama (PLN). Nasza cena = cena Steam × mnożnik kategorii, zaokrąglona do `,99` (ETS2 = `19.99 PLN`).
- Bot sam odświeża ceny ze Steama co 24 h. Ręcznie: Panel Admina → Cennik → **Odśwież ze Steama**.
- Panel: menu kategorii + **Wyszukaj Gierkę** (rozumie skróty: `ets2`, `ats`, `fs25`, `gta`, `rdr2`, `cs2`…).
- Kategoria → lista 15 gierek na stronę z menu wyboru i strzałkami. Karta gierki: Typ, Cena Na Steamie, Nasza Cena
  (z `promka -20%`), Oszczędzasz, Ilość + **Kliknij, aby zakupić!** i **Wróć Do Oferty**.

### 🏷️ Promocje (Panel Admina → Promocje)
- Rabat % na **cały sklep**, **kategorię** (np. Symulatory) albo **jedną gierkę**. Start teraz albo za X min, czas `24h` / `3d` / `90m`.
- Ogłoszenie na `#promocje` z pingiem **Promocje**, po końcu karta sama zmienia się na **PROMOCJA ZAKOŃCZONA**.
- Ceny w cenniku, kartach i nowych ticketach przeliczają się same. Start i koniec liczone od dat w bazie (działa po restarcie).

### 📦 Restock i nowe gierki
- Panel Admina → Restock: lista wyprzedanych i kończących się + **Dodaj Restock** (gierka, ilość, notka, ping).
- Ogłoszenie na `#restock` z pingiem **Restock** i przyciskiem zakupu. Nowa gierka z Panelu Admina → ogłoszenie z pingiem **Nowe Gierki**.

### 🔔 Wybierz Pinga
- Menu z 6 pingami (Promocje, Restock, Nowe Gierki, Konkursy, Ogłoszenia, Partnerstwa) – kliknięcie włącza/wyłącza rangę.

### ⭐ Opinie
- Tylko klienci (ranga Klient albo zrealizowane zamówienie), 1 opinia na 24 h.
- Formularz: treść, co poprawić + 3 oceny z listy (Jakość Gierek, Czas Realizacji, Przebieg Transakcji).
- Karta **OPINIA #N** z awatarem i średnią, reakcja 💙, licznik w nazwie kanału, panel zawsze wraca na dół.

### 📜 Regulamin
- Panel z przyciskami **Przeczytaj Regulamin** (pełny, prywatnie) i **Zgłoś Problem** (ticket pomocy).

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
- Prowizja sklepu = **20% tego, ile sprzedawca zarobił** (wpisuje to przy „Wystaw Legitcheck”). Każde zamówienie →
  log **ROZLICZENIE ZAMÓWIENIA** na `logi-zarobki-sellerów` (Kwota Zarobiona, Produkt, Ilość, Wartość, Rozliczenie 20%, Saldo).
- Limit = ile max prowizji może wisieć. Przy pełnym limicie sprzedawca dostaje PV i nie przejmie ticketu zakupu, dopóki nie zapłaci.
- **Panel Sprzedawcy:** Moje Statystyki, Historia Sprzedaży, **Zapłać Prowizję** (przyciski LTC), Ranking.

### 🧾 Rozliczenia – płatność LTC + TXID
- Kanał `rozliczenia`: lista sprzedawców – kto ile **wisi**, a kto **zapłacił** (metoda + kiedy), suma do zapłaty i wpłaty z 7 dni.
- **Zapłać LTC:** bot liczy kwotę w LTC po kursie z teraz (CoinGecko, zapas Coinbase), zamraża ją na 30 min
  i pokazuje adres sklepu + kod płatności.
- **Podaj TXID:** po przelewie sprzedawca wkleja hash transakcji, a bot sprawdza w blockchainie (BlockCypher, zapas litecoinspace.org):
  - czy przelew poszedł **na adres sklepu**;
  - czy **kwota się zgadza** (tolerancja 1% na opłaty);
  - czy to **nowy przelew** (nie starszy niż płatność, nie po czasie);
  - czy TXID **nie był już użyty** (blokada w bazie);
  - **potwierdzenia sieci** – niepotwierdzony bot sprawdza sam co 2 min (także po restarcie) i daje znać na PV.
- Zapłacone → sprzedaże rozliczone, limit wyzerowany, log **PROWIZJA ZAPŁACONA** z linkiem do TXID, PV do sprzedawcy.
- Gdy blockchain chwilowo nie odpowiada, TXID się zapisuje i bot sprawdza go sam później.
- Administracja może też rozliczyć ręcznie (Panel Admina → Rozliczenia).

### 👑 Panel Ownera (tylko właściciel)
- Na panelu: Dzisiaj, Prowizja Dzisiaj, Do Odebrania, Adres LTC.
- **Zarobki Sprzedawców** (zarobił łącznie / 30 dni, sprzedaż, prowizja, do zapłaty), **Zarobki Sklepu** (dziś / 7 / 30 dni / łącznie),
  **Historia Wpłat** (LTC z TXID i ręczne), **Top Sprzedawców**, **Ustawienia LTC** (adres sprawdzany pod kątem poprawności).

### 🚀 Zespół, awanse i rangi (Panel Admina → Zespół)
- **Awansuj / Zdegraduj** po drabince: Pomocnik → Sprzedawca → Starszy Sprzedawca → Moderator → Administracja.
  Awans na sprzedawcę sam zakłada limit w nicku, degradacja go zdejmuje.
- **Nadaj / Zabierz Rangę** (też Middleman, Realizator, Klient, rangi za zaproszenia).
- **Wyrzuć Z Teamu:** zdejmuje wszystkie rangi zespołu i limit (niezapłacona prowizja zostaje w rozliczeniach).
- Zabezpieczenia: nie ruszysz siebie ani osoby z równą/wyższą rangą, Administrację nadaje tylko właściciel.
- Awans → karta z awatarem na `#awanse`, PV i log na `logi-teamu`. **Skład Zespołu** w jednym widoku.

### ⚙️ Panel Admina
- Na żywo: dzisiejsze zamówienia i obrót, LC, otwarte tickety, sprzedawcy i ich długi, wypłaty.
- **Menu:**
  - Sprzedawcy (dodaj / limit / nick / usuń), Zespół (awanse, rangi, wyrzucenie);
  - Rozliczenia, Promocje, Restock;
  - Cennik (Steam, edycja gry, nowa gra z ogłoszeniem);
  - Ostrzeżenia, Black Lista, Rekrutacja, Wypłaty Realizatorów;
  - Otwórz/Zamknij Sklep, Statystyki.

### ⚠️ Ostrzeżenia i 📝 logi
- **Ostrzeżenia:**
  - wygasają po 30 dniach;
  - kary rosną same: 3 = przerwa 1 h, 5 = przerwa 24 h, 7 = kick;
  - osoba dostaje PV;
  - lista ma zdejmowanie z menu.
- **Logi na osobnych kanałach:** ogólne, wejścia, wiadomości, serwer, tickety (+ transkrypty), LC, kary, zaproszenia, finanse,
  zarobki sellerów, team.
- **Logi serwerowe:** usunięte i edytowane wiadomości, wejścia (z wiekiem konta i „świeże konto”) i wyjścia (z rangami),
  zmiany rang i nicków, bany/unbany, nowe/usunięte kanały i rangi, zmiany nazw kanałów (liczniki pomijane), kanały głosowe.
  Każdy rodzaj włączysz/wyłączysz w `config.serverLogs`.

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
   (Bany i kanały głosowe do logów nie wymagają nic więcej – bot sam o nie prosi.)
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
LTC_ADDRESS=twoj_adres_ltc
BLOCKCYPHER_TOKEN=
```
`GUILD_ID` jest opcjonalne: z nim komendy pojawiają się od razu na tym serwerze.
`LTC_ADDRESS` możesz zostawić pusty i ustawić z Discorda: **Panel Ownera → Ustawienia LTC** (zapis w bazie ma pierwszeństwo).
`BLOCKCYPHER_TOKEN` jest opcjonalny (darmowy z blockcypher.com, większe limity sprawdzania TXID).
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
   - 20 ról (w tym 6 ról pingów);
   - 7 kategorii i 40 kanałów (m.in. regulamin, wybierz pinga, promocje, restock, awanse, opinie, rozliczenia, panel ownera, logi);
   - 8 kategorii na tickety;
   - uprawnienia i 22 panele.

   Odpalony drugi raz niczego nie dubluje.
3. Daj sobie rangę **Administracja** i dodaj sprzedawców w **Panelu Admina** (Sprzedawcy → Dodaj albo Zespół → Awansuj).
4. Właściciel serwera: **Panel Ownera → Ustawienia LTC** → wklej adres Litecoin, na który sprzedawcy mają płacić prowizję.
5. **Emotki:** bot przy starcie sam wgrywa 70 niebieskich emotek jako **emotki aplikacji** (z folderu `emotki/`), więc działają na każdym serwerze. Ręcznie: Developer Portal → Twoja aplikacja → **Emojis**.

### Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada/naprawia serwer i panele |
| `/panel <nazwa>` | wysyła ponownie wybrany panel (22 do wyboru) |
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
- **Sprzedawcy i LTC:** format nicku (`{nick} [{limit}]`), prowizja sklepu (20% zarobku), blokada przy pełnym limicie,
  adres LTC, ważność kwoty, tolerancja, potwierdzenia, co ile sprawdzać TXID;
- **Zespół:** drabinka awansów, rangi do nadawania, rangi tylko dla właściciela, limit przy awansie;
- **Promocje, opinie, pingi, regulamin, logi serwerowe:** każda sekcja ma swoje ustawienia;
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
| `sellers` / `sales` / `settlements` | sprzedawcy z limitem, każda sprzedaż (zarobek + prowizja), rozliczenia (metoda, TXID) |
| `ltcpayments` | płatności LTC: kwota w zł i LTC, kurs, adres, TXID (unikalny), status, potwierdzenia |
| `promos` / `reviews` | promocje (start/koniec, zakres), opinie z ocenami |
| `warns` / `blacklists` / `scamreports` | ostrzeżenia, black lista, zgłoszenia oszustów |
| `invitejoins` / `invitebonuses` | kto kogo zaprosił, bonusy |
| `mmdeals` / `applications` | transakcje middlemana, podania do zespołu |
| `partnerships` / `realizators` / `payouts` | partnerstwa, dane realizatorów, wypłaty |
| `counters` | numeracja LC/ticketów (bez dziur i duplikatów) |

Kwoty są zapisywane w groszach (liczby całkowite), więc nie ma błędów zaokrągleń.

---

## 🧪 Przetestowane
Pełny scenariusz na atrapie Discorda z **prawdziwym MongoDB**: **3458 sprawdzeń, 0 błędów** (API Steama, kursu LTC i blockchaina podstawione atrapą).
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
- **Sprzedawcy i LTC:**
  - dodanie z nickiem `[30]`, próba zmiany nicku, blokada pełnego limitu, prowizja 20% zarobku;
  - Zapłać LTC (kurs, zamrożona kwota, ta sama płatność drugi raz), zły TXID, brak w sieci, inny adres, za mało,
    niepotwierdzony → bot sprawdza sam → zapłacone, TXID użyty drugi raz, awaria API → zapasowe API, zapas kursu, wygasanie;
  - rozliczenie ręczne, panel ownera (bez dostępu dla admina), adres LTC;
- **Zespół:** awans (karta + PV + log), awans na sprzedawcę z limitem, „to nie awans”, Administracja tylko od właściciela,
  nie siebie / nie wyższych, nadaj/zabierz rangę, degradacja zdejmuje limit, skład, wyrzucenie;
- **Nowe moduły:** pingi (włącz/wyłącz), regulamin, opinie (tylko klienci, cooldown, 💙, licznik, usunięcie), promocje
  (zła wartość, kategoria → cena w karcie i tickecie, zaplanowana → start → koniec, ręczny koniec), restock + nowa gierka,
  logi serwerowe (wiadomości, rangi, nick, ban, kanał, głosowy, liczniki pomijane, logi nie logują siebie);
- **Tickety v2:** powiadomienie (tylko autor, po 5 min, szary przycisk, ping, cooldown, przycisk wraca), potwierdzenie zamknięcia,
  Wystaw Legitcheck, LC z `@nazwą`, PV „Zamknięto Twojego Ticketa” z plikiem;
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
