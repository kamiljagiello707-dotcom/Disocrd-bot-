# 🔮 ˈ MisticCommunity™ – bot dla serwera Community z rangami

Bot zrobiony według wzorca AquaCode. Ma fioletowy kolor, białe emotki i logo z księżycem.
Wszystkie wiadomości są w **Components V2**.

| Moduł | Co robi |
|---|---|
| 🎫 **Tickety** | **Panel:** menu Kup Rangę / Lista Rang / Pomoc / Reklamacja / Współpraca / Inne. Każda opcja ma swoją ikonkę, nie ma opisów.<br>**Formularz zakupu:** ranga i płatność wybierane z listy, więc cena liczy się sama.<br>**Kanały:** `🔒 ˈ zakup-nick`, a każdy typ ma swoją kategorię („Tickety Zakup”, „Tickety Pomoc”, „Tickety Inne”).<br>**Podsumowanie:** przypięte, z sekcjami *Informacje O Użytkowniku* i *Informacje O Zamówieniu*. Przyciski są jeden pod drugim: Zamknij / Ustawienia / Przejmij / Zrealizuj. |
| ⚙️ **Ustawienia Ticketa** | Dodaj / Usuń Osobę, Wezwij Klienta (ping + PV), Ustaw Kwotę, Wyślij Zamówienie Na PV, Zmień Nazwę, Transkrypt. |
| 📨 **Zamówienia na PV** (custom) | **Obsługa** dostaje na PV kartę „Nowe Zamówienie” z przyciskiem **Biorę Zamówienie**. Kto pierwszy kliknie, ten przejmuje ticket, a u reszty karta sama zmienia się na „Zamówienie wzięte”.<br>**Klient** dostaje na PV kartę „Twoje Zamówienie” ze statusem `✅ Przyjęte ➜ ✅ W realizacji ➜ ✅ Zrealizowane`, który zmienia się sam. Na końcu dostaje wzór legit checka.<br>**Przekazanie:** zamówienie można przekazać na PV dowolnej osobie z obsługi. |
| 👑 **Rangi** | Po „Zrealizuj Zamówienie” bot **sam nadaje rangę** (rolę) na tyle dni, ile w configu. Jeśli klient już ją ma, przedłuża. 3 dni przed końcem wysyła PV z przypomnieniem, a po czasie **sam zdejmuje** rangę. Komendy: `/ranga nadaj / zabierz / lista`. |
| ✅ **System LC** | Wzór `+rep @sprzedawca Ranga [Kwota] [Metoda]`. Zły wzór jest usuwany i bot pokazuje podpowiedź, dobry dostaje ✅. Licznik w nazwie kanału `✅ • lɛgıt·chɛck→123`, panel zawsze na dole, rekord dnia, topka sprzedawców. **Po LC klienta ticket zamyka się sam.** |
| 🤖 **Automaty** | **„Nikt z zespołu jeszcze Ci nie odpisał?”:** po 15 min z przyciskiem **Powiadom zespół**.<br>**Cisza klienta:** po 24 h przypomnienie, a po kolejnych 12 h ticket zamyka się sam.<br>**Zamknięcie ticketu:** transkrypt HTML na kanał i na PV + prośba o ocenę ⭐1–5.<br>**Logi** wszystkiego.<br>**Po restarcie** bot nadrabia wszystko, bo liczy od zapisanych dat. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. https://discord.com/developers/applications → **New Application** → `MisticCommunity`.
2. **Bot** → **Reset Token** → skopiuj token.
3. Włącz **Privileged Gateway Intents**:
   - ✅ **Server Members** – rangi i lista obsługi do zamówień na PV,
   - ✅ **Message Content** – legit check, transkrypty, „Nikt nie odpisał?”.
4. **General Information** → ikona: `assets/logo-ikona.png`.

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=268561488&scope=bot%20applications.commands
```
⚠️ Rola bota musi być **wyżej** niż role VIP / SVIP / MVP / Legenda, Klient i Obsługa, inaczej nie nada rang.

### 3. Start
```
npm install
cp .env.example .env      # wpisz TOKEN= i GUILD_ID=
npm start
```
Na serwerze wpisz **/setup**. Bot założy role, kategorie i kanały, a potem wyśle panele.

> Hosting bez `npm`? Też zadziała: discord.js jest wbudowany w `vendor/discordjs.js`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, panele (bez dublowania) |
| `/panel typ` | admin | panel ticketów albo legit checka na ten kanał |
| `/embed` | admin | własna wiadomość w stylu bota |
| `/ranga nadaj / zabierz / lista` | obsługa | ręczne rangi (`dni: 0` = na zawsze) |
| `/zamowienia` | obsługa | aktywne zamówienia: kto obsługuje, które wolne |
| `/lc top` / `/lc ustaw` | każdy / admin | topka sprzedawców i licznik LC |

## 🎨 Zmiany w `src/config.js`
- **Rangi:** `ranks` (nazwa, cena, dni – `null` = na zawsze, kolor, dodatki).
  - Gdy rangi są w grze, a nie na Discordzie, ustaw `rankRoles: false`.
- **Płatności:** `payments`.
- **Kategorie ticketów i pytania:** `tickets.categories`.
- **Czasy automatów:** `noReplyMinutes`, `idleHours`, `idleCloseHours`, `autoCloseAfterLc`.
- **Wygląd:**
  - `name`, `brandText` (marka w tekście: `MιstιcCommυnιty`), `color`, `brandEmoji`;
  - nagłówek: `header` (`tryb`, `pad`, `fill`);
  - separator: `sep: 'ˈ'`;
  - nazwy kanałów: `channelPrefix` i `channelSpace` (spacja w nazwach kanałów, bo zwykłą Discord zamienia na „-”).
- **Emotki:** `emojis`. Zwykłe emoji bot sam podmienia na Twoje białe z folderu `emotki/` (emotki aplikacji `mc_`). Własną z serwera wpiszesz jako `'<:nazwa:ID>'`.
- **Banery:** `assets/banner-*.png`. Wygenerujesz je od nowa przez `npm run banners` (kolory w `bannerStyle`).
