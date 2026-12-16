# 🤖 Bottly™ ˈ Bot sklepu z botami Discord

Tickety, Legit Checki, powiadomienia i transkrypty w jednym bocie. Do tego: cennik gotowych botów, płatności z kalkulatorem, panel klienta z rangami, panel admina, weryfikacja i powitalnia.
Wygląd to Components V2 w stylu BearShop™: fioletowy pasek, ramka z nagłówkiem, własne emotki i banery.

## ✦ Co umie

| Moduł | Co robi |
|---|---|
| 🎫 **Tickety** | Menu z kategoriami: **Zamów Bota**, **Kup Gotowca**, **Pomoc Z Botem** i **Pytanie**. Każda ma swój formularz. Po wysłaniu powstaje prywatny kanał z przypiętą kartą (pytania dosłownie, płatność, kto przejął). |
| 💸 **Etapy zamówienia** | Ustawienia Ticketa → **Ustaw Cenę** → **Wpłata Jest** → **Zrealizuj Zamówienie**. Prowizja metody płatności dolicza się sama. Realizacja zapisuje zamówienie, daje rolę Klient i rangę, a klient dostaje PV z gotowym wzorem LC. |
| 🔔 **Powiadomienia** | Przycisk **„Zawołaj tych jebańców”** w tickecie. Klient klika → ping i PV do obsługi (do tego, kto przejął, albo do całej Obsługi). Ty klikasz → ping i PV do klienta. Wołać można raz na 15 min. |
| 📄 **Transkrypty** | Przy zamknięciu bot robi plik HTML w stylu Discorda (awatary, wzmianki, emotki, załączniki, karty). Plik leci na `logi-transkrypty` i na PV klienta. Na żądanie: Ustawienia → Transkrypt. |
| ⭐ **Oceny** | Po zamknięciu klient dostaje gwiazdki 1–5 na PV i może dopisać opinię. Wynik trafia na `logi-oceny`. |
| ✅ **Legit Checki** | Klient pisze `+rep @Ty Bot Ticketów 49.99 PLN`, a bot podmienia to na kartę `#0001` z awatarem. Zły wzór → wiadomość znika i pojawia się podpowiedź. Licznik siedzi w nazwie kanału, panel wraca na dół. Po +rep ticket zamyka się sam. |
| 🤖 **Auto LC** | Klient nie wystawił +rep 24h po realizacji → bot sam wrzuca kartę „Auto LC” z danych zamówienia i zamyka ticket. |
| 📊 **Dzienne LC** | Dzisiaj • Top Sprzedawca • Rekord. Odświeża się po każdym LC i o północy. |
| 🛒 **Gotowe Boty** | Cennik z kartą każdego bota. **Kup Teraz** otwiera ticket z zaznaczonym botem i od razu wpisaną ceną. |
| 💳 **Płatności** | Lista metod z prowizją i **Kalkulator Prowizji**. |
| 👛 **Panel Klienta** | Moje Statystyki (wydatki, ranga, pasek do następnej), Historia, Moje Tickety, Topka. |
| ⚙️ **Panel Admina** | Obrót: dzisiaj / 7 / 30 dni / łącznie, średnia ocena, otwarte tickety, ostatnie zamówienia, **Dodaj Zamówienie** (sprzedaż poza ticketem), odświeżenie paneli. |
| 🛡️ **Weryfikacja** | Przycisk i proste działanie w okienku → rola Zweryfikowany. Bez niej widać tylko `#weryfikacja`. |
| 👋 **Powitalnia** | Karta z awatarem dla nowej osoby i logi wejść i wyjść. |
| 🧠 **Automaty** | Klient milczy 24h → przypomnienie (ping + PV). Milczy 72h → auto zamknięcie. Klient wychodzi z serwera → ticket się zamyka. Bot sprząta po restarcie. |

## ✦ Instalacja (ok. 10 minut)

**1. Bot na Discordzie**
1. Wejdź na <https://discord.com/developers/applications> → **New Application** → wpisz `Bottly`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to Twój `TOKEN`).
3. Na tej samej stronie włącz **Server Members Intent** i **Message Content Intent** → **Save**.
4. Zakładka **OAuth2 → URL Generator**:
   - zaznacz `bot` i `applications.commands`;
   - w uprawnieniach zaznacz `Administrator`;
   - otwórz wygenerowany link i dodaj bota na serwer.

**2. Baza MongoDB (darmowa)**
1. Wejdź na <https://www.mongodb.com/atlas> → załóż konto → **Create** → darmowy klaster **M0**.
2. **Database Access** → dodaj użytkownika z hasłem.
3. **Network Access** → **Add IP** → `0.0.0.0/0`.
4. **Connect → Drivers** → skopiuj link. Wstaw w nim swoje hasło, a przed `?` dopisz `bottly`, np. `mongodb+srv://ja:HASLO@klaster.mongodb.net/bottly?...`.

**3. Odpalenie**
```bash
npm install
cp .env.example .env     # na Windowsie: copy .env.example .env
# uzupełnij w .env: TOKEN, MONGODB_URI (GUILD_ID opcjonalnie)
npm start
```
W konsoli zobaczysz `[bot] zalogowano jako …`. Przy pierwszym starcie bot sam wgra 65 emotek aplikacji. Zajmuje to chwilę i dzieje się tylko raz.

**4. Na serwerze** wpisz **`/setup`**. Bot postawi role, kategorie, kanały, uprawnienia i wszystkie panele. Komendę możesz odpalać ile razy chcesz – nic się nie zdubluje.
> Kto odpali `/setup`, dostaje rolę **🛠️ ˈ Obsługa** (to Ty – sprzedawca). Rola bota musi być na liście ról **wyżej** niż role, które bot nadaje.

## ✦ Jak sprzedajesz (Twój dzień)

1. Klient otwiera ticket → dostajesz ping z kartą.
2. **Przejmij Ticketa** → klient widzi, że się zajmujesz.
3. **Ustawienia Ticketa → Ustaw Cenę** → klient dostaje ping z kwotą (z prowizją jego metody). Przy „Kup Gotowca” cena wpisuje się sama z cennika.
4. Klient płaci → **Wpłata Jest**.
5. Oddajesz bota → **Zrealizuj Zamówienie**. Klient dostaje PV z wzorem LC, rolę Klient i rangę.
6. Klient wrzuca **+rep** → ticket zamyka się sam, a transkrypt ląduje w logach i u klienta.

Klient nie odpisuje? Kliknij **„Zawołaj tych jebańców”**: dostanie ping i PV. Działa w obie strony.
Sprzedałeś coś poza ticketem? **Panel Admina → Dodaj Zamówienie**, a wydatki, rangi i topka same się przeliczą.

Komendy zapasowe (w kanale ticketu): `/ticket cena`, `/ticket zamknij`, `/ticket dodaj`, `/ticket usun`. Do tego `/panele`, które odświeża wszystkie panele.

## ✦ Co zmienić pod siebie – `src/config.js`

| Co | Gdzie w configu |
|---|---|
| Ceny i opisy gotowych botów | `produkty` (kwoty w groszach: `4999` = `49.99 PLN`) |
| Dane do wpłaty (BLIK, konto, PayPal) | `platnosci[].dane` – pokażą się klientowi po wycenie |
| Prowizje metod płatności | `platnosci[].prowizja` (w %) |
| Kategorie i pytania ticketów | `tickety.typy` |
| Nazwa przycisku powiadomień, cooldown | `powiadomienia` |
| Czasy: przypomnienie, auto zamknięcie, Auto LC | `tickety.przypomnijPoH`, `tickety.zamknijPoH`, `lc.autoLcPoH` |
| Rangi i progi | `rangi` |
| Teksty paneli | `teksty` |
| Nazwa, kolor, emoji marki | `marka` |
| Weryfikacja wł./wył. | `weryfikacja.wlaczona` |

Po zmianie configu zrób restart bota (`Ctrl+C` → `npm start`). Panele odświeżą się same.

**Limity tekstu**, żeby zostało krótko (pilnuje ich `npm test`):

| Miejsce | Limit |
|---|---|
| Zdanie | max 12 słów |
| Panel | max 3 zdania z wezwaniem • max 3 wiersze danych • treść bez wierszy ≤ 220 znaków |
| Potwierdzenie / błąd | 1 zdanie, max 10 słów |
| Opis opcji menu | 2–5 słów |
| Przycisk | max 4 słowa |
| Pytanie w formularzu | max 6 słów • placeholder to przykład („np. …”) |
| Log | same wiersze, zero zdań |

Swoje emotki? Podmień PNG w `emotki/` (nazwa pliku = klucz, 128×128) i usuń stare emotki aplikacji w Developer Portal → **Emojis**. Bot wgra nowe przy starcie.
Banery (1100×300) leżą w `assets/banery/`. Brak pliku = brak banera, nic się nie wywala.

## ✦ Testy

```bash
npm test
```
Test odpala cały sklep na atrapie Discorda z prawdziwym MongoDB (stawia się sam w pamięci), czyli 89 sprawdzeń:
- `/setup` 2×;
- weryfikacja;
- ticket od formularza po ocenę;
- powiadomienia i cooldown;
- LC i Auto LC;
- automaty;
- panele;
- limity Discorda i długość tekstów.

Podgląd wiadomości do PNG: `npm i -D playwright && npx playwright install chromium && npm run podglad` (pliki trafią do `test/podglad/`).

## ✦ Pliki

```
src/
├─ index.js  bot.js     start, router, zdarzenia, tick co minutę, status
├─ config.js            WSZYSTKO do zmiany
├─ setup.js             /setup bez dublowania
├─ style/ui.js          jedyne miejsce, które buduje wygląd
├─ style/symbols.js     nazwy kanałów, ról i kategorii
├─ modules/             tickety, powiadomienia, oceny, lc, cennik, platnosci, klient, admin, weryfikacja, powitalnia
├─ commands/            /setup, /panele, /ticket
├─ db/models/           Ticket, Order, LegitCheck, GuildConfig, Counter
├─ transcript.js        transkrypt HTML
└─ logs.js  emojis.js  state.js  ids.js  util.js  services/  panels/
```

> Bot musi chodzić 24/7: VPS albo hosting botów z Node.js 18+. Wrzucasz folder bez `node_modules`, robisz `npm install`, uzupełniasz `.env` i odpalasz `npm start`.
