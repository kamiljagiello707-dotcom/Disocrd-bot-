# 🐼 PandaShop™ – bot Discord sklepu z kaską na serwery Minecraft

Sklep z kaską na tryby (Anarchia Lifesteal, BoxPvP, Survival… – dodajesz ile chcesz), skup itemów i cała społeczność.
Wygląd paneli w stylu BearShop: duży nagłówek w ramce, zaczepka na górze, szare „Wybierz…” na dole, baner, stopka `© 2026 PandaShop™ × …`.
Separator `︲` po każdej emotce, miętowe emotki aplikacji, dane w **MongoDB**.

---

## ✨ Co umie

### 💸 Cenniki trybów + „Zmień Cennik”
- Każdy tryb ma swój kanał w kategorii **Cennik** i panel jak na Anarchii:
  `12 000$ - 1 PLN ➜ jeżeli mniej niż 100 PLN.` / `12 500$ - 1 PLN ➜ jeżeli więcej niż 100 PLN.` + minimalna kwota.
- Pod panelem **jeden przycisk `Zmień Cennik`** (tylko administracja) → okienko: nazwa, kursy (`0: 12000` / `100: 12500` – ile chcesz progów),
  minimum, waluta, status (Dostępny / Brak Kaski).
- Po zapisie panel przemalowuje się sam, kalkulator i tickety od razu liczą po nowych kursach, a zmiana (Było ➜ Jest) leci na **#zmiany**.
- **Panel Admina → Tryby:** dodaj tryb (bot sam zakłada kanał i panel), usuń tryb (kanał znika), wyślij panele ponownie.

### 🧮 Kalkulator (wszystkie tryby)
- Wybierasz tryb albo **Wszystkie Tryby** i wpisujesz złotówki (`50`) **albo** kasę (`500k`, `1.5kk`, `600000$`).
- Liczy po progach w obie strony: ile kasy wpadnie / ile zapłacisz, podpowiada lepszy kurs („Dorzuć 50.00 PLN…”), pilnuje minimum.
- Przycisk **Kup Teraz** otwiera formularz zakupu z wpisanym trybem i kwotą.

### 🎫 Tickety (układ 1:1 jak BearShop)
- Kategorie: **Zakup Kasy**, **Sprzedaj Itemy**, **Odbierz Nagrodę**, **Potrzebuję Pomocy**, **Zgłoś Oszusta**, **Coś Innego** – każda w swojej kategorii kanałów.
- Przypięte **Podsumowanie Ticketa** z awatarem i pingiem działu. Zamiast ogólników są konkrety:
  `Otrzymasz: 600 000$` • `Do Zapłaty: 50.00 PLN` (z prowizją metody, np. `+15% PSC`), a przy skupie `Otrzymasz: 40.00 PLN`.
- Przyciski jeden pod drugim: **Zamknij** (potwierdzenie) • **Ustawienia** (dodaj/usuń osobę, wezwij klienta, zmień ilość kasy, ustaw cenę/wycenę,
  zmień kategorię, Zrealizowano) • **Przejmij ↔ Odprzejmij**.
- **Powiadomienie** pod podsumowaniem: „Powiadom Sprzedawców” działa po 5 min, potem cooldown 30 min.
- Cisza klienta → przypomnienia (kanał + PV) → samo zamknięcie. Transkrypt HTML na **#transkrypty** i PV „Zamknięto Twojego Ticketa”.

### ✅ System LC + powiadomienia
- Sprzedawca klika **Zrealizowano → Wystaw Legitcheck**: ile kasy dał, kwota, metoda, ile zarobił + **screen przelewu w grze** (trafia na #proofy).
- W tickecie prośba o LC z gotowym wzorem, klient dostaje go też na PV:
  `+rep @sprzedawca 600k$ Anarchia Lifesteal [50.00 PLN] [BLIK]`.
- Po `+rep` na **#legit-checks**: reakcja ✅, licznik w nazwie kanału, ticket zamyka się sam, a **sprzedawca dostaje PV „Nowy Legit Check”**.
- Zły wzór → podpowiedź, która sama znika. Brak +rep po 12 h → Auto LC. **#dzienne-lc** + raport dnia.

### 💰 Sprzedaj Itemy (#sprzedaj-itemy)
Panel z przyciskiem → formularz (tryb, itemy, Twoja cena, nick, jak chcesz dostać kasę) → ticket.
Zespół ustawia wycenę („Otrzymasz: 35.00 PLN”), po wypłacie dorzuca screena → PV „Wypłata Wysłana”, ticket zamyka się sam.

### 🎲 Drop + 📜 Drop Info
- Klik = losowanie co 6 h (konta < 7 dni nie losują, Black Lista też nie).
- Wygrane: **kody rabatowe** (5/10/25%, wpisujesz w formularzu zakupu) albo **kasa** (50k$, 250k$, 1kk$) do odebrania na tickecie.
- Rzadkie wygrane (≤ 5%) bot ogłasza na kanale. Logi na **#drop-staty** + podsumowanie dnia.
- **#drop-info** pokazuje nagrody z procentami (liczone same z wag w configu).

### 🏆 Nagrody za zapro + 📨 Sprawdź zapro
- Zaproszenia liczą się same (fałszywe konta < 7 dni i wyjścia nie wchodzą).
- **Nagrody za zapro:** 5 → 100k$, 10 → 250k$, 25 → 750k$, 50 → 2kk$. Odebranie zużywa zaproszenia (atomowo – dwa kliki nie wydadzą ich dwa razy).
- Rangi Zapraszający 5+/15+/30+ liczą wszystkie zaproszenia (wymiana ich nie zabiera).
- **Sprawdź zapro:** moje zaproszenia, kto mnie zaprosił, topka, lista.

### 🎁 Nagrody (drop, zapro, konkursy, od administracji)
Każda nagroda ma kod i ważność 14 dni. Przycisk **Odbierz** → ticket „Odbierz Nagrodę” → zespół klika **Wydaj Nagrodę** (+ screen).
Panel Klienta → **Moje Nagrody**. Niewykorzystane wygasają same.

### 🎉 Konkursy
`/konkurs start` (nagroda, czas, zwycięzcy, opcjonalnie kasa) → karta z przyciskiem Dołącz/Wypisz → losowanie o czasie (także po restarcie),
zwycięzca dostaje nagrodę do odebrania. `/konkurs zakoncz` i `/konkurs reroll`. Też z Panelu Admina.

### 🤝 Czy legit • ⭐ Opinie
- Czy legit: reakcje ✅ ❌, licznik w nazwie kanału, ❌ bez dowodu = przerwa 7 dni.
- Opinie: tylko klienci, 1 na 24 h, karta z awatarem (Czas Realizacji, Przebieg Transakcji, Jakość Obsługi), reakcja 💚, licznik.

### 🏴 Blacklista + 🚫 Oszuści (1:1 jak Bear)
- `/blacklista` i `/dodaj-oszusta`: osoba, powód, **Dowody: Tak/Nie** + do 3 plików (Tak bez plików → okienko na pliki).
- Karta na kanale: Ping, Użytkownik, ID, Data Dodania, Powód, Dowody + awatar, przyciski **Usuń** i **Sprawdź Dodane Dowody**,
  stopka „Wystawione przez: …”. Dowody leżą na **#proofy**, więc linki nie wygasają.
- Black Lista: ranga bez dostępu do sklepu (albo ban/kick – `config.blacklist.onJoin`), wraca po ponownym wejściu.
- Oszust dostaje rangę **Oszust**. Klienci mogą **Sprawdzić Osobę** i **Zgłosić Oszusta** (ticket z dowodami → Przyjmij/Odrzuć).

### 👨‍💼 Kanały sprzedawców
| Kanał | Co tam jest |
|---|---|
| #regulamin-sprzedawca | skrót + pełny regulamin pod przyciskiem |
| #ogloszenia-sprzedawca | ogłoszenia z Panelu Admina (z pingiem rangi) |
| #rozliczenia | Zapłać LTC • Podaj TXID • **Zgłoś Wpłatę** (BLIK/przelew/PayPal/PSC/Revolut + screen) |
| #procenty | ile % zarobku idzie dla sklepu (wg rangi) + **Zmień Procenty** (admin) + **Mój Procent** |
| #zmiany | log zmian cen, procentów, limitów, trybów |
| #panel-sprzedawcy | Moje Statystyki, Historia, Ranking, Zapłać Prowizję |

**Limit sprzedawcy:** nick `Nick [30]` ustawia bot i pilnuje go. Limit = ile max może mieć nierozliczonej prowizji.
Pełny limit → nie przejmie nowego zakupu, dopóki się nie rozliczy. Procent: wg rangi (#procenty) albo własny (Panel Admina → Sprzedawcy).

### ⚙️ Kanały administracji
- **#panel-admina:** Sprzedawcy (dodaj, limit, nick, usuń, własny %), Zespół, Tryby/Cenniki, Kody Rabatowe, Rozliczenia, Nagrody,
  Konkurs, Ogłoszenie Dla Sprzedawców, Ostrzeżenia, Black Lista/Oszuści, Otwórz/Zamknij Sklep, Statystyki.
- **#panel-ownera:** zarobki sprzedawców, sprzedaż wg trybów, wpłaty, topka, ustawienia LTC.
- **#rozliczenia-acc:** karty zgłoszonych wpłat – **Akceptuj / Odrzuć (powód) / Screeny**.
- **#transkrypty, #proofy, #drop-staty, #logi-sprzedawcy** + 10 kanałów logów.

### 🤖 Automaty (wszystko liczy od dat w bazie, więc działa po restarcie)
Przypomnienia i zamykanie ticketów, Auto LC, dzienne LC i raport, drop, wygasanie nagród, konkursy, liczniki w nazwach kanałów,
panele „przyklejone” na dole (LC, opinie, drop), rotujący status z żywymi liczbami, pilnowanie nicków sprzedawców.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `PandaShop`.
2. Zakładka **Bot**: **Reset Token**, skopiuj token (to „hasło” bota – nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent** (bez nich nie zadziałają LC, logi, zaproszenia ani nicki sprzedawców).
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → uprawnienie **Administrator** → otwórz link i dodaj bota na serwer.
5. **Ikona bota:** wgraj `assets/logo.png`. Ikona serwera: `assets/ikona-serwera.png`.

### 2. Baza MongoDB (wybierz jedną opcję)
- **Lokalnie:** MongoDB Community → adres `mongodb://127.0.0.1:27017/pandashop`.
- **Atlas (darmowy):**
  1. https://cloud.mongodb.com → **Create** → plan **M0 Free**.
  2. **Database Access:** dodaj użytkownika z hasłem.
  3. **Network Access:** dodaj IP serwera z botem (albo `0.0.0.0/0`).
  4. **Connect → Drivers:** skopiuj `mongodb+srv://…` i dopisz `/pandashop` przed `?`.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i uzupełnij `TOKEN`, `MONGODB_URI` (reszta opcjonalna).
`GUILD_ID` – komendy pojawią się od razu na tym serwerze. `LTC_ADDRESS` możesz ustawić też z Discorda (Panel Ownera → Ustawienia LTC).
Plik `.env` **nie idzie** do repo ani paczki.

### 4. Start
```
npm install
npm run check
npm start
```
Bez tokenu albo bazy bot wypisze po ludzku, czego brakuje.

### 5. Na serwerze
1. **Rola bota NA SAMĄ GÓRĘ** listy ról (inaczej nie ustawi nicku `[limit]` sprzedawcom).
2. Wpisz **`/setup`**. Bot sam zakłada 17 ról, 7 kategorii i 47 kanałów, 6 kategorii na tickety, kanały trybów z configu,
   uprawnienia i wszystkie panele (25 + cenniki trybów). Drugi raz niczego nie dubluje.
3. Daj sobie rangę **Administracja**, ustaw kursy przyciskiem **Zmień Cennik** pod każdym trybem
   i dodaj sprzedawców w **Panelu Admina → Sprzedawcy**.
4. **Emotki:** bot przy starcie sam wgrywa 73 miętowe emotki jako **emotki aplikacji** (folder `emotki/`) – działają na każdym serwerze.
   Ręcznie: Developer Portal → Twoja aplikacja → **Emojis**.

### 🖼️ Banery
Wrzuć pliki do `assets/banery/` (PNG/GIF, najlepiej **1100×300**) i daj `/panel` albo restart. Brak pliku = panel bez banera (nic się nie wywala).
| Plik | Gdzie |
|---|---|
| `weryfikacja.png`, `regulamin.png`, `powitalnia.png` | start |
| `cennik.png`, `kalkulator.png`, `metody-platnosci.png` | cenniki trybów, kalkulator, płatności |
| `tickety.png`, `ticket.png`, `ticket-zakup.png`, `ticket-skup.png`, `ticket-nagroda.png`, `ticket-pomoc.png`, `transcript.png` | tickety |
| `sprzedaj-itemy.png`, `panel-klienta.png`, `nasza-kadra.png` | sklep |
| `legit-checki.png`, `dzienne-lc.png`, `czy-legit.png`, `opinie.png`, `dzienne-statystyki.png` | LC i opinie |
| `konkurs.png`, `drop.png`, `drop-info.png`, `nagrody-za-zapro.png`, `sprawdz-zapro.png`, `blacklista.png`, `oszusci.png` | społeczność |
| `regulamin-sprzedawcy.png`, `procenty.png`, `rozliczenia.png`, `panel-sprzedawcy.png`, `ogloszenia.png` | sprzedawcy |
| `panel-admina.png`, `panel-ownera.png` | administracja |
Możesz też wpisać link `https://…` w `src/config.js → banners`.

### Komendy
| Komenda | Co robi |
|---|---|
| `/setup` | zakłada/naprawia serwer i panele |
| `/panel <nazwa>` | wysyła ponownie wybrany panel |
| `/blacklista` | dodaj na Black Listę (powód, dowody Tak/Nie, do 3 plików) |
| `/dodaj-oszusta` | dodaj oszusta (powód, dowody Tak/Nie, do 3 plików) |
| `/konkurs start/zakoncz/reroll` | konkursy |
| `/sprzedawca dodaj/limit/usun` | to samo co w Panelu Admina |
| `/warn daj/sprawdz` | ostrzeżenia |
| `/zaproszenia sprawdz/bonus` | zaproszenia osoby + bonus |

---

## 🎨 Ustawienia – `src/config.js`
Wszystko w jednym pliku, każda sekcja z komentarzem: marka i kolor (`#2FE0B0`), role, kanały, **tryby startowe** (potem zmieniasz je z Discorda),
tickety i pytania w formularzach, metody płatności z prowizjami, LC (wzór, przykład, powiadomienia), drop (nagrody i szanse),
nagrody za zapro, sprzedawcy (format nicku, procenty startowe, metody ręcznej wpłaty, regulamin), LTC, kary, teksty paneli.

## 🗄️ Baza danych
Kolekcje: `guilds`, `trybs` (tryby i kursy), `tickets`, `legitchecks`, `sellers` / `sales` / `settlements` / `wplatas`, `ltcpayments`, `discountcodes`,
`reviews`, `warns` / `blacklists` / `scamreports`, `invitejoins` / `invitebonus`, `nagrodas`, `droprolls`, `konkurs`, `dailystats`, `counters`.
Kwoty w groszach (liczby całkowite) – zero błędów zaokrągleń. Dane dostępowe do bazy tylko w `.env`.

## 🧪 Przetestowane
Pełny scenariusz na atrapie Discorda z **prawdziwym MongoDB**: **3423 sprawdzenia, 0 błędów**.
/setup ×2 bez dubli • weryfikacja • cenniki + Zmień Cennik (zły format, 3 progi, przemalowanie, #zmiany) • dodaj/usuń tryb •
kalkulator (zł → kasa, kasa → zł, progi, minimum, wszystkie tryby, Kup Teraz) • ticket zakupu (Otrzymasz/Do Zapłaty, minimum, zły nick,
MyPSC od 30 zł, prowizja PSC, Zmień Ilość Kasy) • Powiadom Sprzedawców • Wystaw Legitcheck ze screenem → #proofy • LC (zły wzór,
nie-sprzedawca, dobry → ✅, PV dla sprzedawcy, ticket zamyka się sam, transkrypt) • pełny limit blokuje przejęcie • Zgłoś Wpłatę
(bez screena, karta, akceptacja, odrzucenie, drugi klik) • procenty (zła wartość, zapis, własny %) • skup (wycena, wypłata, samo zamknięcie) •
drop (młode konto, kasa, rabat, cooldown, kod w zakupie) • odbiór nagrody (2× ta sama nie przejdzie) • wygasanie nagród •
zaproszenia + nagrody za zapro • konkurs (dołącz/wypisz, losowanie, reroll) • czy legit • opinie • blacklista/oszuści (dowody, karty,
usuwanie, rangi, zgłoszenie) • zamknięty sklep • błędy bez stack trace • restart bez dublowania paneli •
limity Discorda na każdej wiadomości (40 komponentów, 4000 znaków, max 5 pól w okienku).
