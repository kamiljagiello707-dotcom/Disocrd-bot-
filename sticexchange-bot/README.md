# 💱 SticExchange – bot ticketów

Bot ticketów serwera wymian **SticExchange** (discord.js v14, **Components V2**). Każda wiadomość ma ten sam układ:

```
# ```💱 ︲ ꜱᴛɪᴄᴇxᴄʜᴀɴɢᴇ × 𝗙𝗨𝗡𝗞𝗖𝗝𝗔```    ← nagłówek (na telefonie funkcja spada do 2. linii)
───────────────────────────────
> 🟢 ︲ **Etykieta:** __wartość__         ← treść (cytaty, zielone ikonki, ︲, podkreślone wartości)
───────────────────────────────
[ baner – opcjonalny ]
───────────────────────────────
[ ❌ ⟍ Nie wybrano żadnej opcji ]       ← menu wyboru / przyciski („⟍ Tekst”)
───────────────────────────────
-# » © 2026 SticExchange × **Funkcja**   ← stopka (zawsze ostatnia, rok sam się zmienia)
```

Kolor paska to szmaragdowa zieleń (`0x18c470`, `design.accentColor`). Ikonki to Twoje emotki przefarbowane na zielono.

## Tickety – co potrafią

| Opcja | Co robi |
|---|---|
| 🎫 **Panel** | Menu z 4 kategoriami: Wymiana, Pomoc, Reklamacja, Współpraca. Formularz wymiany: **waluta** (PLN, EUR, USD), **kwota**, **z czego** i **na co** (BLIK, KOD BLIK, PayPal, PSC, przelew, Revolut, USDT, BTC, LTC, ETH, SOL). |
| 💸 **Prowizja i „Otrzymasz”** | Bot liczy prowizję z tabeli w `config.js` (`fees`) i pokazuje w tickecie: kwotę, kierunek, prowizję i **Otrzymasz**. Gdy prowizja z procentu jest mniejsza niż minimalna, bierze minimalną (np. 15 PLN BLIK → LTC: 7% = 1,05 zł < 1,80 zł → Otrzymasz 13,20 PLN). |
| 📂 **Kanał ticketu** | Prywatny kanał `💱︲blik➔paypal-kacper`. Na górze: klient, ID, wiek konta i **ile już wymienił łącznie**. Każda wymiana dostaje **ID transakcji** (np. `SX-7K2Q9M`). Pod spodem jest ostrzeżenie przed oszustami podszywającymi się w DM. |
| 🔔 **Powiadamianie exchangerów** | Po otwarciu bot pinguje role exchangerów przypisane do wybranych metod. Jeśli nikt nie przejmie ticketu przez 15 minut, klient dostaje przycisk **Powiadom exchangerów** (limit: raz na 15 minut). |
| 👑 **Przejmij / odprzejmij** | Exchanger przejmuje ticket i kanał zmienia nazwę na `🔒︲drax-kacper`. Klient widzi kartę z avatarem exchangera, liczbą jego wymian i Legit Checków. |
| ✅ **Wymiana zrealizowana** | Exchanger potwierdza metody, walutę i kwotę (formularz jest już wypełniony), a kanał zmienia nazwę na `✅︲zrealizowane-kacper`. Klient dostaje gotowy wzór Legit Checka do skopiowania. |
| ✅ **Legit Check** | Klient wkleja wzór na kanale LC i **wiadomość zostaje** jak zwykły +rep. Bot sprawdza format (zły usuwa i pokazuje wzór), liczy LC exchangera i trzyma licznik w nazwie kanału (`✅︲legit-check→390`). Na dole kanału zawsze wisi **WZÓR** i **PRZYKŁAD**. Ticket klienta dostaje „Ticket rozliczony” i zamyka się sam po 60 sekundach. |
| 📝 **Reklamacja** | Klient podaje ID transakcji. Bot znajduje tę wymianę w archiwum, pokazuje ją w tickecie i pinguje exchangera, który ją robił. |
| 📜 **Transkrypt** | Plik HTML z rozmową: panel z informacjami o tickecie, statystyki, lista uczestników z filtrem, wyszukiwarka, odpowiedzi i etykiety Klient/Exchanger. Po zamknięciu trafia na kanał transkryptów i do klienta w DM. |
| ➕ **Dodaj / usuń osobę** | Exchanger daje albo zabiera dostęp do ticketu (do 5 osób naraz). |
| 🔒 **Zamknij** | Klient albo exchanger podaje powód. Bot zapisuje transkrypt, wysyła go i usuwa kanał po 10 sekundach. |
| 🧾 **Logi** | Otwarcie, wezwanie exchangerów, przejęcie, realizacja i zamknięcie trafiają na kanał logów. Log pokazuje też, czy DM z transkryptem doszedł. |

## 1. Instalacja

Wymagany **Node.js 18.17+**.

```bash
cd sticexchange-bot
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

W pliku `.env` wklej token bota:

```
DISCORD_TOKEN=twój_token
```

## 2. Developer Portal

1. https://discord.com/developers/applications → Twoja aplikacja → **Bot**:
   - włącz **Message Content Intent**. Bez niego Legit Check i transkrypt nie zobaczą treści wiadomości, a bot się nie uruchomi.
2. **OAuth2 → URL Generator**: zaznacz `bot` + `applications.commands`. Uprawnienia:
   - Manage Channels, Manage Roles, Manage Messages
   - View Channels, Send Messages, Read Message History, Attach Files, Embed Links
3. Zaproś bota na serwer.

> Emotki: przy pierwszym starcie bot sam wgrywa 78 zielonych ikonek z `assets/emojis` jako **emotki aplikacji**
> (Developer Portal → Emojis). Nie musisz dodawać ich na serwer.

## 3. Konfiguracja (`config.js`)

Wpisz ID (PPM → *Kopiuj ID*, wymaga włączonego trybu dewelopera w Discordzie):

| Pole | Co wpisać |
|---|---|
| `applicationId`, `guildId` | ID aplikacji i serwera |
| `staffRoleIds` | role exchangerów i obsługi. Widzą wszystkie tickety, przejmują je i realizują wymiany. |
| `tickets.categoryId` | kategoria, w której powstają kanały ticketów |
| `tickets.logChannelId` | kanał logów (`''` = brak) |
| `tickets.methods[].roleIds` | role exchangerów danej metody, np. „Exchanger BLIK”. Dostają ping i dostęp do ticketu. Puste = rola z `notify.roleIds`. |
| `tickets.notify.roleIds` | rola pingowana, gdy metoda nie ma własnych ról |
| `tickets.transcript.channelId` | kanał transkryptów (`''` = kanał logów) |
| `legitcheck.channelId` | kanał Legit Checków |
| `tickets.fees` | **Twoje prowizje** – w configu są przykładowe (patrz niżej) |
| `legitcheck.startCount` | od ilu liczyć LC, jeśli kanał ma już Legit Checki sprzed bota |

**Prowizje (`tickets.fees`)** – stawki są **przykładowe**, wpisz swoje:

```js
fees: {
  default: 6,                                 // % gdy para nie ma własnej stawki
  minimum: { PLN: 1.8, EUR: 0.5, USD: 0.5 },  // minimalna prowizja w danej walucie
  pairs: {                                    // „z czego>na co” w %
    'blik>crypto': 7,                         // 'crypto' = każda metoda z crypto: true
    'blik>paypal': 6,
    'kod_blik>*': 8,                          // '*' = dowolna metoda
    'psc>*': 15,
  },
},
```

Wygrywa najdokładniejsza para: `blik>ltc` → `blik>crypto` → `blik>*` → … → `default`.

W `config.js` zmienisz też:
- metody wymiany (`methods`, maks. 25; `crypto: true` dla kryptowalut) i waluty (`currencies`),
- kategorie i pytania formularzy,
- czasy: przypomnienie (`notify.remindAfterMinutes`), limit wezwań (`notify.cooldownMinutes`), zamknięcie po LC (`closeAfterLcSeconds`, `0` = nie zamykaj),
- ping exchangerów przy otwarciu (`notify.pingOnOpen`),
- wysyłkę transkryptu w DM (`transcript.sendToOwner`),
- wzór Legit Checka (`legitcheck.template`), słowo na początku (`legitcheck.keyword`, domyślnie `+rep`) i nazwę kanału z licznikiem (`legitcheck.channelName`, `''` = bez licznika),
- nazwy kanałów (`channelNames`), teksty paneli (`panelText`),
- banery (`banner`, np. `'assets/banners/tickety.png'`).

**Ikonki w tekstach** – wpisz `:nazwa:`, np. `'> :blik: ︲ **BLIK** od ręki!'`. Dostępne nazwy:

```
apple_pay bitcoin blik crypto czat doladowania dziekujemy dzwonek ethereum eur folder google_pay
gwarancja gwiazda hashtag info iskry kalendarz karta karta_podarunkowa klepsydra klodka_otwarta
klodka_zamknieta koperta kopiuj korona koszyk legit_check link lista litecoin lupa machanie
mastercard medal members mypsc nie odswiez ogloszenie olowek osoba osoby ostrzezenie paragon
partner paypal pieniadze pinezka pln plus portfel procent psc puchar pytajnik regulamin reklamacja
serce sms solana statystyki strzalka strzalki support tak tarcza ticket topka usd usdt ustawienia
visa weryfikacja zakaz zegar zwoj zwrot
```

Własną ikonkę dodasz, wrzucając PNG/GIF (maks. 256 KB) do `assets/emojis`.

## 4. Komendy i start

```bash
npm run deploy    # rejestruje komendy na serwerze z guildId
npm start
```

| Komenda | Kto | Co robi |
|---|---|---|
| `/ticket panel` | Zarządzanie serwerem | wysyła panel ticketów na bieżący kanał |
| `/legitcheck panel` | Zarządzanie serwerem | wysyła WZÓR i PRZYKŁAD Legit Checka (zawsze na dole kanału) |
| `/ticket zamknij [powod]` | exchanger | zamyka ticket (z transkryptem) |
| `/ticket dodaj` / `usun` | exchanger | dodaje albo usuwa osobę z ticketu |

Resztę robi się z menu **Zarządzaj ticketem** w kanale ticketu.

## Przebieg wymiany

1. Klient wybiera **Wymiana** → waluta, kwota, z czego, na co → powstaje kanał z prowizją i „Otrzymasz”, a exchangerzy danej metody dostają ping.
2. Exchanger **przejmuje** ticket i podaje dane w tickecie.
3. Po wymianie exchanger wybiera **Wymiana zrealizowana**, a klient dostaje wzór `+rep @drax BLIK → PayPal [250,00 PLN]`.
4. Klient wkleja wzór na kanale LC – wiadomość zostaje, licznik w nazwie kanału rośnie, a ticket jest rozliczony.
5. Ticket zamyka się sam, a transkrypt trafia na kanał transkryptów i do klienta w DM.

> Na kanale LC exchangerzy piszą normalnie. Wiadomości innych osób w złym formacie bot usuwa i pokazuje wzór.
>
> Discord pozwala zmienić nazwę kanału **2 razy na 10 minut**. Jeśli limit się wyczerpie, nowa nazwa pojawi się sama, gdy minie.
> Licznik LC w nazwie kanału zmienia się najwyżej raz na 5 minut – kilka LC w tym czasie wejdzie naraz.
