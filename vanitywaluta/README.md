# 💎 ˈ VanityWaluta™ – bot dla sklepu z walutą Minecraft

Zielony sklep MC: kaska na **Anarchii Lifesteal** po kursie `13 000$ - 1 PLN`.
Wszystkie wiadomości są w **Components V2**. Każda ma nagłówek, baner i stopkę `© 2026 VanıtyWaluta™ × Sekcja`, a odpowiedzi prywatne mają 1 zdanie + stopkę.
Emotki to Twoje emotki przemalowane na zieleń, a logo to blok trawy z diamentem.

| Moduł | Co robi |
|---|---|
| 💎 **Cennik** | Serwer + kurs w pigułce, szara linia z minimum i datą zmiany kursu.<br>**Kup Walutę** otwiera ticket zakupu.<br>**Przelicz** liczy `20 PLN ➜ 260 000$` albo w drugą stronę `500k ➜ 38.47 PLN` (zaokrągla w górę do grosza). Pod wynikiem jest **Kup Teraz**, który otwiera ticket z wpisaną kwotą. |
| 🎫 **Tickety** | **Panel:** menu Zakup Waluty / Pomoc.<br>**Formularz zakupu:** nick w grze, metoda (BLIK / Przelew / PayPal / Paysafecard) i kwota. Bot sam liczy, ile waluty wyjdzie, i pilnuje minimum.<br>**Podsumowanie (przypięte):** sekcje *Informacje O Użytkowniku* i *Opis Zakupu*, gdzie pytania z formularza są dosłownie, a odpowiedzi w pigułkach. Przyciski Zamknij / Przejmij / Ustawienia / Zrealizuj są w **jednym rzędzie**.<br>**Ustawienia:** Oznacz Jako Opłacone, Zmień Zamówienie (kwota / własny kurs / nick – wszystko przelicza się samo), Dodaj / Usuń Osobę, Wezwij Klienta (kanał + PV), Zmień Nazwę, Transkrypt. |
| 🔔 **Powiadomienia sprzedawców** | Po otwarciu ticketu:<br>**Karta na #zamówienia:** zamówienie, ping roli *Sprzedawca*, przycisk **Przejmij**. Status karty zmienia się na żywo.<br>**Ping w tickecie:** znika sam po 3 s.<br>**PV:** dostaje go każdy sprzedawca.<br>Po 10 min bez sprzedawcy: „Nikt jeszcze Ci nie odpisał?” + **Powiadom sprzedawców**.<br>Każdą z trzech rzeczy (karta / ping / PV) włączysz albo wyłączysz w panelu admina. |
| ✏️ **Nazwy kanałów ze statusem** | Ticket sam zmienia nazwę: `🛒 ˈ zakup-nick` ➜ `🔒` przejęty ➜ `💸` opłacony ➜ `✅` zrealizowany (Pomoc: `❓ ˈ pomoc-nick`).<br>Discord pozwala na **2 zmiany nazwy na 10 min**. Bot pilnuje tego sam: kolejną zmianę dokończy, gdy limit minie (także po restarcie). |
| ✅ **Legit check** | **Zrealizuj** wysyła klientowi na PV **gotowy LC do skopiowania**: `+rep @Sprzedawca Kupiłem [325 000$] za [25.00 PLN] [Anarchia LF]`.<br>**Kanał LC:** zły wzór jest usuwany i bot pokazuje podpowiedź, dobry dostaje ✅.<br>**Po LC klienta jego ticket zamyka się sam:** transkrypt HTML idzie na #transkrypty i PV, a klient dostaje prośbę o ocenę ⭐1–5.<br>**Dodatki:** licznik `✅ • lɛgıt·chɛck→N`, panel zawsze na dole kanału, rekord dnia, Topka Sprzedawców. |
| 🛡️ **Weryfikacja** | Przycisk **Zweryfikuj się** + proste działanie (`4 + 7`) w okienku, potem rola *Zweryfikowany*.<br>Obok przycisku jest wyłączony licznik graczy na żywo.<br>**Ukrycie serwera:** bez weryfikacji widać tylko #weryfikacja.<br>**Pierwszy `/setup`:** wszyscy, którzy już są na serwerze, dostają rolę od razu, więc nikt nie traci dostępu.<br>**Opcje:** minimalny wiek konta (np. 7 dni), działanie wł./wył., cała weryfikacja wł./wył. |
| 📨 **Licznik zaproszeń** | **Liczenie:** bot sam liczy, kto kogo zaprosił. Fejki (konto młodsze niż 7 dni) i osoby, które wyszły, się nie liczą.<br>**Nagrody:** 5 ➜ rola *Zapraszacz*, 15 ➜ *Łowca Graczy* + `50 000$`, 30 ➜ *Król Zaproszeń* + `150 000$` (waluta do odebrania na tickecie).<br>**Panel:** Moje Zaproszenia, Topka Zapraszających, Mój Link. |
| ⚙️ **Panel admina** | **Na żywo:** sklep otwarty / zamknięty, kurs, minimum, otwarte tickety, dzisiejsze zamówienia i obrót.<br>**Menu:** **Zmień Kurs** (np. `14k` – cennik odświeża się sam), **Otwórz / Zamknij Sklep**, **Powiadomienia**, **Weryfikacja**, **Zaproszenia Gracza** (wybierasz gracza: `+5`, `-2`, `reset`), **Statystyki**, **Odśwież Panele**.<br>Działa **tylko dla administracji**. |
| 🤖 **Automaty** | **Cisza klienta:** po 24 h przypomnienie, po kolejnych 12 h ticket zamyka się sam.<br>**Logi:** wszystkiego.<br>**Status bota:** rotuje z żywymi liczbami (kurs, LC, zamówienia, gracze).<br>**Restart:** po restarcie bot nadrabia zaległe zamknięcia i zmiany nazw. Przyciski działają dalej, a panele odświeżają się w miejscu. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications ➜ **New Application** ➜ `VanityWaluta`.
2. Kliknij **Bot** ➜ **Reset Token** ➜ skopiuj token.
3. Włącz **Privileged Gateway Intents** (intent to zgoda na dostęp do danych):
   - ✅ **Server Members** – weryfikacja, zaproszenia, PV do sprzedawców;
   - ✅ **Message Content** – legit check, transkrypty, „Nikt nie odpisał?”.
4. W **General Information** ustaw ikonę: `assets/logo.png` (albo wycięte `assets/logo-ikona.png`).

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=8&scope=bot%20applications.commands
```
⚠️ Rola bota musi być **wyżej** niż role Administracja, Sprzedawca, Klient, Zweryfikowany, Zapraszacz, Łowca Graczy i Król Zaproszeń. Inaczej bot ich nie nada.

### 3. Start
```
npm install
cp .env.example .env      # wpisz TOKEN= i GUILD_ID=
npm start
```
Na serwerze wpisz **/setup**. Bot założy role, kategorie i kanały, ustawi uprawnienia i wyśle panele. Odpalony drugi raz niczego nie dubluje.
Potem daj rolę **Sprzedawca** osobom, które wydają walutę. Od tej chwili to one dostają powiadomienia.

> Hosting bez `npm`? Też zadziała, bo discord.js jest wbudowany w `vendor/discordjs.js`.
> Składnię wszystkich plików sprawdzisz przez `npm run check`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, uprawnienia, panele (bez dublowania) |
| `/kurs kurs:13k [minimum]` | admin | szybka zmiana kursu i minimum – cennik i panel admina odświeżą się same |
| `/panel typ` | admin | wysyła wybrany panel na ten kanał (weryfikacja, cennik, tickety, LC, zaproszenia, admin) |
| `/zaproszenia sprawdz / top / bonus / reset` | każdy / admin | zaproszenia i ręczne bonusy |
| `/lc top` / `/lc ustaw` | każdy / admin | Topka Sprzedawców i licznik LC |
| `/embed` | admin | własna wiadomość w stylu bota |

## 🎨 Zmiany w `src/config.js`
- **Cennik:** `shop.servers` – serwer, kurs (`rate: 13000` = 13 000$ za 1 PLN), jednostka `$`. Dopisz kolejny serwer, a w formularzu i przeliczniku pojawi się wybór serwera.
  - `shop.min` / `shop.max` (0 = bez limitu), `shop.methods` – metody płatności.
  - Kurs, minimum i otwarcie sklepu zmieniasz też **z Discorda** (panel admina / `/kurs`). Zapis trafia do `data/settings.json` i ma pierwszeństwo przed configiem.
- **Powiadomienia:** `notify.card`, `notify.ping`, `notify.dm`.
- **Weryfikacja:** `verify.enabled`, `verify.captcha`, `verify.minAccountDays`.
- **Tickety:** `tickets.categories` (pytania z formularza), `tickets.status` (emotka i nazwa każdego statusu), czasy automatów `noReplyMinutes`, `idleHours`, `idleCloseHours`, `autoCloseAfterLc`.
- **Legit check:** `legit.template` i `legit.example`.
- **Zaproszenia:** `invites.rewards` (ile, rola, nagroda), `invites.fakeDays`.
- **Wygląd:** `name`, `brandText` (`VanıtyWaluta`), `color` (`0x5fbf3a`), `brandEmoji` (`💎`).
- **Emotki:** leżą w `emotki/`. Bot przy starcie sam wgrywa je jako **emotki aplikacji** z prefiksem `vw_`, więc działają na każdym serwerze.
  - Ręcznie: Developer Portal ➜ Twoja aplikacja ➜ **Emojis** ➜ Upload.
  - Własną emotkę z serwera wpiszesz jako `'<:nazwa:ID>'`.
- **Banery:** `assets/banner-*.png` (1200×400, styl MC). Podmień plik na swój, a bot weźmie nowy.
