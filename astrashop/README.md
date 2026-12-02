# 🍃 ˈ AstraShop™ – bot Discord dla sklepu z Nitro

Bot w zielonym, świątecznym stylu (liść w czapce Mikołaja) z Twoimi emotkami.
Wszystkie wiadomości to **Components V2**, bez starych embedów.

| Moduł | Co robi |
|---|---|
| 👋 **Powitalnia** | Powitanie z awatarem, numerem osoby („Jesteś naszym `1337.` członkiem”), informacją, kto zaprosił, i przyciskami do cennika i ticketów. Od razu daje rolę **Członek**, a wyjścia trafiają na logi |
| 📨 **Zaproszenia** | Liczy, kto kogo zaprosił. Konta młodsze niż 7 dni i wyjścia się nie liczą. Nagrody za progi: 5 / 10 / 25 zaproszeń dają rolę i rabat. Do tego topka, „Mój link” (stały link przypisany do osoby) i `/zaproszenia` |
| 🎫 **Tickety** | 7 kategorii (Zakup Nitro, Server Boosty, Dekoracje, Wymiana, Współpraca, Pomoc, Inne), każda z własnym formularzem. Prywatny kanał `││🎁•nitro·kuba`, numer `#0001`, limit i 30 s przerwy między ticketami. Menu akcji: Przejmij, Przypomnij, Dodaj/Usuń osobę, Zmień nazwę, Ustaw kwotę, Zrealizowano, Transkrypt, Zamknij, Zamknij z powodem |
| ✅ **System LC** | Sprawdza wzór `+rep @sprzedawca Produkt [Kwota] [Metoda]`. Zły wzór jest usuwany i bot pokazuje podpowiedź, dobry dostaje ✅. Licznik siedzi w nazwie kanału `││✅•lɛgıt·chɛck→123`, a panel zawsze wraca na dół kanału. Jest rekord dnia, topka sprzedawców, a **po LC klienta ticket zamyka się sam** |
| 🛒 **Cennik** | Kategorie: Nitro Boost, Nitro Basic, Server Boosty i Dekoracje profilu. Ceny same uwzględniają promocje (~~24.99~~ `19.99 PLN`). Klient klika produkt → otwiera się ticket z gotową ceną. Są też metody płatności z Twoimi ikonkami BLIK / PSC / PayPal / LTC / Visa |
| 🔥 **Promocje** | `/promocja nowa`: rabat % na cały sklep, kategorię albo produkt, przez określony czas. Bot ogłasza ją z pingiem roli „Ping Promocje”, a cennik przelicza ceny sam. Po końcu promocji ogłoszenie zmienia się na „zakończona”, a ceny wracają. Kody rabatowe (`/kod`) z limitem użyć, datą ważności i zakresem produktów. Klient wpisuje kod w tickecie, a bot liczy cenę |
| ⚙️ **/setup** | Tworzy role, kategorie i kanały w stylu marki, ustawia uprawnienia i wysyła wszystkie panele. Odpalony drugi raz niczego nie dubluje |
| ✍️ **/embed** | Własna wiadomość w tym samym stylu (tytuł, akapity, baner tak/nie) |

## 🚀 Uruchomienie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `AstraShop`.
2. Zakładka **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. W tej samej zakładce włącz **Privileged Gateway Intents**:
   - ✅ **Server Members Intent** – potrzebne do powitalni i zaproszeń,
   - ✅ **Message Content Intent** – potrzebne do legit checków i transkryptów (bot musi widzieć treść wiadomości).
4. Zakładka **General Information** → ustaw ikonę: plik `assets/logo-ikona.png`.

### 2. Zaproszenie bota na serwer
Podmień `TWOJE_ID` na **Application ID** z zakładki General Information:

```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=268561521&scope=bot%20applications.commands
```

Uprawnienia w linku:
- Zarządzanie kanałami i rolami;
- Zarządzanie serwerem (tylko po to, żeby bot widział zaproszenia);
- Tworzenie zaproszeń;
- Wysyłanie wiadomości, linków i plików;
- Czytanie historii;
- Reakcje;
- Zarządzanie wiadomościami (usuwanie złych LC).

Najprościej możesz też dać botowi rolę z **Administratorem**.
⚠️ Rola bota musi być **wyżej** niż role, które ma nadawać: Obsługa, Klient, Członek i nagrody.

### 3. Pliki
```
npm install
cp .env.example .env
```
W `.env` wpisz `TOKEN=` (token bota) i `GUILD_ID=` (ID serwera: prawy klik na serwer → **Kopiuj ID serwera**; najpierw włącz *Ustawienia → Zaawansowane → Tryb dewelopera*).

> Hosting bez `npm`? Też zadziała: discord.js jest wbudowany w `vendor/discordjs.js`, a `.env` bot odczyta sam.

### 4. Start
```
npm start
```
Na serwerze wpisz **/setup**. Bot założy wszystko i wyśle panele. Gotowe 🔥

## 🧩 Komendy

| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały i panele (bez dublowania) |
| `/panel typ` | admin | wysyła panel (tickety, cennik, promocje, legit, zaproszenia) na ten kanał |
| `/embed` | admin | własna wiadomość w stylu bota |
| `/promocja nowa` / `koniec id` / `lista` | obsługa | promocje |
| `/kod dodaj` / `usun` / `lista` | obsługa | kody rabatowe |
| `/zaproszenia sprawdz` / `top` | każdy | zaproszenia |
| `/zaproszenia bonus` / `reset` | obsługa | ręczna korekta zaproszeń |
| `/lc top` | każdy | topka sprzedawców wg legit checków |
| `/lc ustaw liczba` | admin | ręczny licznik LC (np. gdy przenosisz się z innego bota) |

## 🎨 Jak zmienić wygląd

Wszystko jest w `src/config.js`:

- **Nazwa / kolor / emotka w nagłówku:** `name`, `color` (np. `0x22c55e`), `brandEmoji` (w nagłówku działa tylko zwykłe emoji, bo w ramce z kodem własne się nie pokazują).
- **Nagłówek:** `headerPad` to liczba spacji przed emotką w 1. linii ramki. Jak emotka nie jest na środku, zmień ją o 1–2 i odśwież panel przez `/panel`.
- **Nazwa w nagłówku:** `brandStyle: 'upper'` daje `ASTRASHOP™`, `'smallcaps'` daje `Aꜱᴛʀᴀꜱhᴏᴘ™`, a `'plain'` daje `AstraShop™`.
- **Ramki emotek:** `emojiWRamce: true` wsadza zwykłe emoji w tekście w ramkę `` `🔥` ``.
- **Separator:** `sep: 'ˈ'`.
- **Teksty:** cała sekcja `texts`. W klamrach `{user}`, `{kanal}` itp. bot sam wstawia dane.
- **Ceny i produkty:** `pricing.categories`. `id` produktu przydaje się w promocjach i kodach.
- **Kategorie ticketów i pytania:** `tickets.categories`. Max 5 pytań na kategorię:
  - `display: 'inline'` – odpowiedź w linii;
  - `display: 'block'` – odpowiedź w osobnym bloku kodu.
- **Nagrody za zaproszenia:** `invites.rewards`. Role tworzy `/setup`.

### Emotki
Twoje emotki są w folderze `emotki/`, przemalowane na zielono. Przy starcie bot sam wgrywa je jako **emotki aplikacji** (prefiks `as_`), więc działają na każdym serwerze, i podmienia nimi zwykłe emoji z `config.emojis`.

Chcesz użyć innej emotki?
- **Z serwera:** wpisz w `config.emojis`, np. `cart: '<:koszyk:123456789012345678>'` albo animowaną `arrow: '<a:strzalka:123…>'`. Taką bot zostawi w spokoju.
- **Ręcznie do aplikacji:** Developer Portal → Twoja aplikacja → **Emojis** → **Upload Emoji**. Potem skopiuj `<:nazwa:ID>` do configu.

### Banery
Leżą w `assets/` (1200×360, zielone tło z falami i śnieżynkami). Możesz je podmienić na swoje: wskaż plik albo link w `config.banners`. Puste pole = bez banera.

Żeby wygenerować je jeszcze raz, np. po zmianie nazwy, wpisz `npm run banners` (potrzebny `@napi-rs/canvas` z `npm install`).

## 📁 Struktura
```
src/index.js            start, komendy, zdarzenia, status
src/config.js           cała konfiguracja i teksty
src/style/ui.js         system stylu: header(), quote(), panel(), notice(), footer()
src/style/symbols.js    symbole (ˈ × ™ • · « » © ➜) i fancy litery (ɛ ı ʋ / Ɛ)
src/db.js               zapis JSON w data/ (atomowo: .tmp → rename)
src/panels/*.js         tickety, cennik, promocje, legit check, zaproszenia, powitalnia
src/commands/*.js       komendy slash
src/transcript.js       transkrypt HTML w stylu Discorda
assets/                 logo, banery, czcionki, generator banerów
emotki/                 Twoje zielone emotki (wgrywane jako emotki aplikacji)
vendor/discordjs.js     wbudowany discord.js (gdy hosting nie ma npm)
data/                   dane bota (w .gitignore)
```
