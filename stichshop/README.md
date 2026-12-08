# 💙 ˈ StichShop™ – bot Discord dla sklepu

Niebieski bot sklepu w stylu FoxShop: tickety z powiadomieniami, legit checki, weryfikacja i „Wybierz Ping”.
Wszystkie wiadomości są w **Components V2**. Każdy panel ma ten sam układ:
- mały nagłówek w ramce `💙 ˈ ꜱᴛɪᴄʜꜱʜᴏᴘ™ × ᴛɪᴄᴋᴇᴛʏ`;
- tekst w cytacie i szare wezwanie `» ˈ …`;
- menu albo przycisk, baner i stopka `© 2026 StichShop™ × Sekcja`.

Krótkie komunikaty (błąd, „Gotowe!”) to jedna linijka bez nagłówka.
Logo to własna niebieska plakietka z literą **S**, a emotki to Twój komplet przemalowany na niebieski.

| Moduł | Co robi |
|---|---|
| 🎫 **Tickety** | **Panel:** menu Zakup Produktu / Pomoc / Reklamacja / Odbiór Nagrody / Współpraca. Każdy typ ma **swoją kategorię kanałów** (`« 💙 ˈ StichShop · Tickety Zakup`).<br>**Formularz zakupu:** produkt, ilość, metoda płatności (z prowizją), kod zniżki, „Coś jeszcze?”.<br>**Podsumowanie (przypięte):** awatar klienta, sekcje *Informacje O Użytkowniku* i *Informacje O Zamówieniu*. Pytania z formularza są dosłownie, odpowiedzi w pigułkach, a do tego ID ticketu (`ZAM-0001`), Do Zapłaty, Status i kto obsługuje.<br>**Przyciski w jednym rzędzie:** Zamknij / Ustawienia / Przejmij ↔ Oddaj / Zrealizuj.<br>**Ustawienia:** Ustaw Cenę (cena, produkt, ilość), Oznacz Jako Opłacone, Dodaj / Usuń Osobę, Wezwij Klienta, Zmień Nazwę, Transkrypt.<br>**Współpraca** jest widoczna tylko dla administracji, reszta też dla sprzedawców. |
| 🔔 **Powiadomienia** | **Dla sprzedawców:** karta zamówienia na #zamówienia z pingiem roli *Sprzedawca* i przyciskiem **Przejmij** (status zmienia się na żywo). W tickecie ping, który znika sam po 3 s. Każdy sprzedawca dostaje też PV.<br>**Dla klienta:** PV „Status Zamówienia” przy każdym kroku: przejęty ➜ wycena ➜ opłacony ➜ zrealizowany.<br>**„Nikt z zespołu jeszcze Ci nie odpisał?”:** po 10 min bez sprzedawcy, z przyciskiem **Powiadom Sprzedawców**.<br>Karta, ping, PV do sprzedawców i PV do klienta – każdą rzecz włączysz albo wyłączysz w panelu admina. |
| 🔔 **Wybierz Ping** | Panel z rolami: **Restocki**, **Promocje**, **Konkursy**, **Ogłoszenia**.<br>Wybierasz z menu i bot nadaje rolę. Kliknięcie roli, którą już masz, ją zdejmuje.<br>`/embed` ma pole **Kogo powiadomić?**, które pinguje wybraną rolę pod wiadomością. |
| ✏️ **Nazwy ticketów ze statusem** | Ticket sam zmienia nazwę: `🛒 ˈ zakup-nick` ➜ `🔒` przejęty ➜ `💸` opłacony ➜ `✅` zrealizowany.<br>Inne typy: `❓ ˈ pomoc-nick`, `🔁 ˈ reklamacja-nick`, `🎁 ˈ nagroda-nick`, `🤝 ˈ wspolpraca-nick`.<br>Discord pozwala na **2 zmiany nazwy na 10 min**, więc bot dokończy kolejną zmianę, gdy limit minie (także po restarcie). |
| ✅ **Legit check** | **Zrealizuj** wysyła klientowi na PV **gotowy LC do skopiowania**: `+rep @Sprzedawca Kupiłem [2x Nitro Boost 1M] za [31.50 PLN]`, z przyciskiem do kanału LC.<br>**Kanał LC:** zły wzór jest usuwany i bot pokazuje podpowiedź, dobry dostaje ✅.<br>**Po LC klienta jego ticket zamyka się sam:** transkrypt HTML idzie na #transkrypty i PV, a klient dostaje prośbę o ocenę ⭐1–5.<br>**Dodatki:** licznik `✅ • lɛgıt·chɛck→N`, panel zawsze na dole kanału, rekord dnia, Topka Sprzedawców. |
| 🛡️ **Weryfikacja** | Przycisk **Kliknij, aby się zweryfikować!** + proste działanie (`4 + 7`) w okienku, potem rola *Zweryfikowany*.<br>**Ukrycie serwera:** bez weryfikacji widać tylko #weryfikacja.<br>**Pierwszy `/setup`:** wszyscy, którzy już są na serwerze, dostają rolę od razu, więc nikt nie traci dostępu.<br>**Opcje:** minimalny wiek konta, działanie wł./wył., cała weryfikacja wł./wył. |
| ⚙️ **Panel admina** | **Na żywo:** sklep otwarty / zamknięty, otwarte tickety, dzisiejsze zamówienia i obrót, legit checki.<br>**Menu:** Otwórz / Zamknij Sklep, Powiadomienia, Weryfikacja, Statystyki (z największą transakcją), Odśwież Panele.<br>Działa **tylko dla administracji**. |
| 🤖 **Automaty** | **Cisza klienta:** po 24 h przypomnienie, po kolejnych 12 h ticket zamyka się sam.<br>**Logi:** wszystkiego.<br>**Status bota:** rotuje z żywymi liczbami.<br>**Restart:** bot nadrabia zaległe zamknięcia i zmiany nazw, sprząta tickety bez kanałów, a panele odświeżają się w miejscu. Przyciski działają dalej. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications ➜ **New Application** ➜ `StichShop`.
2. Kliknij **Bot** ➜ **Reset Token** ➜ skopiuj token.
3. Włącz **Privileged Gateway Intents** (intent to zgoda na dostęp do danych):
   - ✅ **Server Members** – weryfikacja, role pingów, PV do sprzedawców;
   - ✅ **Message Content** – legit check, transkrypty, „Nikt nie odpisał?”.
4. W **General Information** ustaw ikonę: `assets/logo.png` (albo wycięte `assets/logo-ikona.png`).

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=8&scope=bot%20applications.commands
```
⚠️ Rola bota musi być **wyżej** niż role Administracja, Sprzedawca, Klient, Zweryfikowany i role pingów. Inaczej bot ich nie nada.

### 3. Start
```
npm install
cp .env.example .env      # wpisz TOKEN= i GUILD_ID=
npm start
```
Na serwerze wpisz **/setup**. Bot założy role, kategorie i kanały, ustawi uprawnienia i wyśle panele. Odpalony drugi raz niczego nie dubluje.
Potem daj rolę **Sprzedawca** osobom, które obsługują zamówienia. Od tej chwili to one dostają powiadomienia.

> Hosting bez `npm`? Też zadziała, bo discord.js jest wbudowany w `vendor/discordjs.js`.
> Składnię wszystkich plików sprawdzisz przez `npm run check`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, uprawnienia, panele (bez dublowania) |
| `/panel typ` | admin | wysyła wybrany panel na ten kanał (weryfikacja, wybierz ping, tickety, LC, admin) |
| `/lc top` / `/lc ustaw` | każdy / admin | Topka Sprzedawców i licznik LC |
| `/embed` | admin | własna wiadomość w stylu bota, opcjonalnie z pingiem roli powiadomień |

## 🎨 Zmiany w `src/config.js`
- **Sklep:** `shop.open`, `shop.methods` – metody płatności i prowizja w % (`PayPal +5%`, `Paysafecard +15%`). Otwarcie sklepu zmienisz też **z Discorda** w panelu admina. Zapis trafia do `data/settings.json` i ma pierwszeństwo przed configiem.
- **Powiadomienia:** `notify.card`, `notify.ping`, `notify.dm` (sprzedawcy), `notify.client` (PV do klienta).
- **Wybierz Ping:** `pings` – nazwa roli, emotka i opis. Dopisz kolejną, a `/setup` sam założy rolę.
- **Weryfikacja:** `verify.enabled`, `verify.captcha`, `verify.minAccountDays`.
- **Tickety:** `tickets.categories` (pytania z formularza, prefiks ID, kto obsługuje: `roles`), `tickets.status` (emotka i nazwa statusu), czasy automatów `noReplyMinutes`, `idleHours`, `idleCloseHours`, `autoCloseAfterLc`.
- **Legit check:** `legit.template` i `legit.example`.
- **Wygląd:**
  - `name`, `brandText`, `color` (`0x3b82f6`), `brandEmoji` (`💙`);
  - `header.tryb` – `'linia'` (mała ramka jak w FoxShop) albo `'duzy'`;
  - `brandStyle` / `titleStyle` – `'smallcaps'` (ꜱᴛɪᴄʜꜱʜᴏᴘ) albo `'upper'`.
- **Emotki:** leżą w `emotki/`. Bot przy starcie sam wgrywa je jako **emotki aplikacji** z prefiksem `ss_`, więc działają na każdym serwerze.
  - Ręcznie: Developer Portal ➜ Twoja aplikacja ➜ **Emojis** ➜ Upload.
  - Własną emotkę z serwera wpiszesz jako `'<:nazwa:ID>'`.
- **Banery:** `assets/banner-*.png` (1200×400, granat z gwiazdkami i logo). Podmień plik na swój, a bot weźmie nowy.
