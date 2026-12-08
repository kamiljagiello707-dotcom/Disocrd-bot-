# ❄️ WinterCode – bot Discord

Bot serwera **WinterCode** (discord.js v14, **Components V2**). Każda wiadomość ma ten sam układ:

```
# ```❄️ × ᴡɪɴᴛᴇʀᴄᴏᴅᴇ ・ ꜰᴜɴᴋᴄᴊᴀ```      ← nagłówek
───────────────────────────────
> - 🔷 ︲ **Etykieta:** `wartość`        ← treść (cytaty, punkty, ikonki, ︲, miniaturka avatara)
───────────────────────────────
[ baner funkcji ]
───────────────────────────────
[ 💡 ︲ menu wyboru / przycisk ]
───────────────────────────────
-# ❄ © WinterCode ・ Funkcja            ← stopka (zawsze ostatnia)
```

Kolor paska to lodowy błękit z logo (`0x5dadec`). Ikonki to Twoje emotki przefarbowane na niebiesko.
Każda funkcja ma swój baner z `assets/banners`.

## Funkcje

| Funkcja | Co robi |
|---|---|
| 🎫 **Tickety z LC** | Panel z menu kategorii → formularz → prywatny kanał `🛒︲zamowienie-kacper`. Przejęcie zmienia nazwę na `🔒︲snowdev-kacper` i pokazuje kartę realizatora (avatar, rola, zrealizowane zlecenia, Legit Checki). „Zrealizowane” zmienia nazwę na `✅︲zrealizowane-kacper` i wysyła klientowi wzór LC. Po Legit Checku bot wysyła podsumowanie „Ticket rozliczony” i zamyka ticket. |
| ✅ **Legit Check** | Klient wysyła `+rep @realizator Usługa [Kwota] [Płatność]`. Bot usuwa wiadomość i publikuje kartę LC z numerem, avatarem i banerem (zdjęcia zostają). Zły format → wzór i przykład, które znikają po 15 s. Panel z instrukcją jest zawsze na dole kanału. |
| 👋 **Powitalnia** | Powitanie z avatarem i krótkim przypomnieniem, blok „Sprawdź nasz regulamin” z przyciskami Regulamin / Weryfikacja, szary przycisk z numerem członka, baner. |
| 🛡️ **Weryfikacja** | Panel z przyciskiem, który nadaje rolę (i opcjonalnie zabiera inną). |
| 💰 **Cennik** | Panel z menu kategorii. Wybór kategorii pokazuje cennik (widoczny tylko dla klikającego), a wybór usługi otwiera ticket zamówienia z wpisaną usługą. Pozycje dodajesz komendami, a panel odświeża się sam. |
| ⭐ **Opinie** | Panel z menu oceny (1–5 ⭐) → formularz: treść, co poprawić, ocena czasu realizacji i kontaktu. Opinia trafia na kanał z avatarem autora, a panel przesuwa się pod nią. Panel pokazuje średnią ocen. Limit: 1 opinia na 24 h. |

## 1. Instalacja

Wymagany **Node.js 18.17+**.

```bash
cd wintercode-bot
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

W pliku `.env` wklej token bota:

```
DISCORD_TOKEN=twój_token
```

## 2. Developer Portal

1. https://discord.com/developers/applications → Twoja aplikacja → **Bot**:
   - włącz **Server Members Intent** (dla powitalni),
   - włącz **Message Content Intent** (dla Legit Checka).
2. **OAuth2 → URL Generator**: zaznacz `bot` + `applications.commands`. Uprawnienia:
   - Manage Roles, Manage Channels, Manage Messages
   - View Channels, Send Messages, Read Message History, Attach Files, Embed Links
3. Zaproś bota i przesuń **rolę bota nad rolę weryfikacji** (inaczej nie nada roli).

> Emotki: przy pierwszym starcie bot sam wgrywa 67 ikonek z `assets/emojis` jako **emotki aplikacji**
> (Developer Portal → Emojis). Nie musisz dodawać ich na serwer. Kolejne starty wgrywają tylko brakujące.

## 3. Konfiguracja (`config.js`)

Wpisz ID (PPM → *Kopiuj ID*, wymaga włączonego trybu dewelopera w Discordzie):

| Pole | Co wpisać |
|---|---|
| `applicationId`, `guildId` | ID aplikacji i serwera |
| `staffRoleIds` | role obsługi (np. Developer) – mogą realizować tickety |
| `features.tickets.categoryId` | kategoria, w której powstają kanały ticketów |
| `features.tickets.logChannelId` | kanał logów (`''` = brak logów) |
| `features.legitcheck.channelId` | kanał Legit Checków |
| `features.welcome.channelId` | kanał powitań |
| `features.welcome.rulesChannelId`, `verificationChannelId` | kanały regulaminu i weryfikacji (przyciski w powitaniu) |
| `features.verification.roleId` | rola nadawana po weryfikacji |
| `features.reviews.channelId` | kanał opinii |

W `config.js` zmienisz też:
- teksty paneli,
- kategorie ticketów i pytania formularzy (pole tekstowe albo lista wyboru `type: 'select'`),
- nazwy kanałów ticketów (`tickets.channelNames`, emotka kategorii w polu `emoji`),
- wzór LC (`legitcheck.template`),
- limit opinii (`reviews.cooldownHours`),
- banery.

Każdą funkcję wyłączysz polem `enabled: false`.

**Ikonki w tekstach** – w tekstach z `config.js` wpisz `:nazwa:`, a bot podstawi emotkę, np.
`'> :bot: ︲ **Potrzebujesz bota?** Otwórz ticket!'`. Dostępne nazwy:

```
bot cena czat dziekujemy dzwonek folder gwarancja gwiazda hashtag info iskry kalendarz klepsydra
klodka_otwarta klodka_zamknieta klucz komputer konto kopiuj korona koszyk legit_check link lista logo
lupa machanie medal members mlotek nie nowosc odswiez olowek opinie osoba osoby ostrzezenie paczka
paragon partner pieniadze pinezka plus pomysl portfel prezent procent pytajnik rakieta regulamin serce
sklep statystyki strzalka strzalka_prawo support tak tarcza ticket topka ustawienia weryfikacja zakaz
zaproszenie zegar znizka
```

Własną ikonkę dodasz, wrzucając plik PNG/GIF (maks. 256 KB) do `assets/emojis`. Nazwa pliku staje się nazwą ikonki.
Żeby podmienić już wgraną ikonkę, usuń emotkę `wc_nazwa` w Developer Portal → Emojis i zrestartuj bota.

## 4. Rejestracja komend

```bash
npm run deploy          # komendy na serwerze z guildId (działają od razu)
npm run deploy:global   # globalnie (do ~1h)
npm run deploy:clear    # usuwa komendy serwera
```

## 5. Uruchomienie

```bash
npm start
```

## 6. Pierwsze kroki na serwerze

Na każdym kanale wpisz odpowiednią komendę (wymaga uprawnienia *Zarządzanie serwerem*):

| Kanał | Komenda |
|---|---|
| #weryfikacja | `/weryfikacja panel` |
| #tickety | `/ticket panel` |
| #cennik | `/cennik panel` |
| #legit-check | `/legitcheck panel` |
| #opinie | `/opinie panel` |

### Cennik – przykład

```
/cennik kategoria-dodaj nazwa:Boty Discord ikona:bot opis:Boty pisane od zera w discord.js
/cennik dodaj kategoria:Boty Discord nazwa:Bot ticketowy cena:od 60 zł opis:Tickety z formularzem i logami
/cennik edytuj kategoria:Boty Discord pozycja:Bot ticketowy cena:od 70 zł
/cennik usun kategoria:Boty Discord pozycja:Bot ticketowy
/cennik kategoria-usun kategoria:Boty Discord
```

Kategoria, pozycja i ikona podpowiadają się same (autouzupełnianie). Wysłane panele cennika odświeżają się po każdej zmianie.

### Ticket z Legit Checkiem – jak to działa

1. Klient wybiera kategorię z panelu (albo usługę w cenniku) i wypełnia formularz.
2. Bot tworzy kanał `🛒︲zamowienie-kacper` i oznacza klienta oraz obsługę.
3. Obsługa: **Zarządzaj ticketem → Przejmij ticket** → kanał `🔒︲snowdev-kacper` + karta „Przejęto ticket!”.
   „Odprzejmij ticket” oddaje go z powrotem (może to zrobić przejmujący albo administrator).
4. Po realizacji: **Oznacz jako zrealizowane** → formularz (usługa, kwota, płatność) → kanał `✅︲zrealizowane-kacper`,
   a klient dostaje wzór: `+rep @snowdev Bot sklepowy [150 PLN] [BLIK]`
5. Klient wkleja wzór na #legit-check → karta **Legit Check #128** → w tickecie „Ticket rozliczony” z podsumowaniem → ticket zamyka się po 30 s.

> Discord pozwala zmienić nazwę kanału **2 razy na 10 minut**. Jeśli limit się wyczerpie, nowa nazwa pojawi się sama, gdy minie.

Komendy obsługi w tickecie: `/ticket zamknij [powod]`, `/ticket dodaj @osoba`, `/ticket usun @osoba`.

## Struktura

```
wintercode-bot/
├─ index.js              start bota
├─ config.js             cała konfiguracja
├─ deploy-commands.js    rejestracja komend
├─ assets/
│  ├─ banners/           banery funkcji (PNG 1200×400)
│  └─ emojis/            ikonki → emotki aplikacji
├─ features/             funkcje: tickets, legitcheck, welcome, verification, pricing, reviews
├─ utils/
│  ├─ messageBuilder.js  wspólny układ każdej wiadomości (Components V2)
│  ├─ format.js          styl tekstów: - ikonka ︲ **Etykieta:** `wartość`
│  ├─ emojis.js          ikonki i wgrywanie emotek aplikacji
│  └─ ...
├─ handlers/             ładowanie funkcji, komend, eventów, routing interakcji
├─ database/             prosta baza JSON (katalog data/)
└─ events/               ready, interactionCreate
```

Bot nie używa embedów. Każda wiadomość powstaje w `utils/messageBuilder.js`, więc wygląd zmieniasz w jednym miejscu.
