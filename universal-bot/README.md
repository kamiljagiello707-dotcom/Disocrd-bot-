# 🍃 LeafShop – uniwersalny bot Discord (Components V2)

Modułowy bot Discord (Node.js + discord.js v14). **Każda** wiadomość bota jest zbudowana
z Components V2 (`ContainerBuilder`) w jednym wspólnym designie. Nie używa embedów.

```
# ```🎫 × ʟᴇᴀꜰꜱʜᴏᴘ ・ ᴛɪᴄᴋᴇᴛʏ```          ← nagłówek (emotka × serwer ・ funkcja w smallcaps)
──────────────────────────────            ← separator
treść (Markdown, emotki, nowe linie)
──────────────────────────────            ← tylko gdy jest zdjęcie
[ galeria zdjęć ]
──────────────────────────────            ← tylko gdy są przyciski
[ przyciski / menu ]
──────────────────────────────
-# 🍃 © LeafShop ・ Tickety                ← stopka (zawsze ostatnia)
```

## Funkcje

| Funkcja | Moduł | Komendy |
|---|---|---|
| 🎫 Tickety z systemem LC | `features/tickets` | `/ticket panel`, `/ticket zamknij`, `/ticket dodaj`, `/ticket usun` |
| ✅ Weryfikacja | `features/verification` | `/weryfikacja panel` |
| 👋 Powitalnia | `features/welcome` | `/powitalnia test` |
| 🛍️ Nasze produkty | `features/products` | `/produkt dodaj`, `/produkt edytuj`, `/produkt usun`, `/produkt panel` |
| 💎 Nagrody za boosty | `features/boosts` | `/kod moje`, `/kod sprawdz`, `/kod wykorzystaj` |
| ⛔ Blacklista | `features/blacklist` | `/blacklist dodaj`, `/blacklist usun`, `/blacklist sprawdz`, `/blacklist lista` |
| 🎉 Konkursy | `features/giveaways` | `/konkurs start`, `/konkurs zakoncz`, `/konkurs reroll`, `/konkurs lista` |

## Struktura projektu

```
universal-bot/
├── index.js                 start bota (wczytuje funkcje, intencje, eventy)
├── deploy-commands.js       rejestracja komend slash
├── config.js                konfiguracja (ID, emotki, nazwa, ustawienia funkcji)
├── .env.example             wzór pliku z tokenem
├── commands/                komendy ogólne (niezwiązane z funkcją) – obecnie puste
├── events/                  eventy ogólne: ready, interactionCreate
├── handlers/                loadery, rejestr, routing interakcji, rejestracja komend
├── utils/
│   ├── messageBuilder.js    ★ wspólny system wiadomości Components V2
│   ├── ui.js                reply / update / send / edit / dm w designie funkcji
│   ├── smallcaps.js         konwersja na Unicode smallcaps
│   └── ...                  logger, customId, uprawnienia, czas, pomocnicze
├── database/index.js        baza JSON (data/<funkcja>.json)
└── features/<funkcja>/      każda funkcja w osobnym module
```

## 1. Instalacja

Wymagany **Node.js 18.17+**.

```bash
cd universal-bot
npm install
cp .env.example .env
```

## 2. Konfiguracja bota

### Developer Portal (<https://discord.com/developers/applications>)
1. **New Application** → nadaj nazwę → zakładka **Bot** → **Reset Token** → skopiuj token.
2. W zakładce **Bot** włącz **Privileged Gateway Intents**:
   - **Server Members Intent** (powitalnia, nagrody za boosty),
   - **Message Content Intent** (wykrywanie Legit Checka na kanale LC).
3. **OAuth2 → URL Generator**: zakresy `bot` + `applications.commands`, uprawnienia:
   Manage Roles, Manage Channels, View Channels, Send Messages, Read Message History,
   Attach Files, Embed Links, Add Reactions. Otwórz link i zaproś bota.
4. **Rola bota musi być wyżej** niż rola weryfikacji (inaczej nie nada roli).

### `.env`
```env
DISCORD_TOKEN=twój_token
```

### `config.js`
Włącz w Discordzie tryb dewelopera (Ustawienia → Zaawansowane), aby kopiować ID (PPM → Kopiuj ID).

| Pole | Opis |
|---|---|
| `applicationId` | ID aplikacji (Developer Portal → General Information) |
| `guildId` | ID serwera LeafShop |
| `botName` | nazwa bota (logi, status, wiadomości poza serwerem) |
| `staffRoleIds` | role obsługi (tickety, kody); administratorzy mają dostęp zawsze |
| `design.headerEmoji` | domyślna emotka nagłówka (Unicode – nagłówek to blok kodu) |
| `design.footerEmoji` | emotka stopki – może być serwerowa: `<:leaf:123456789012345678>` |
| `design.accentColor` | kolor paska kontenera (`null` = bez koloru) |
| `features.tickets` | `categoryId`, `logChannelId`, kategorie i pytania, `lc.channelId`, `lc.keyword`, `lc.template` |
| `features.verification` | `roleId`, opcjonalnie `removeRoleId`, treść, zdjęcie |
| `features.welcome` | `channelId`, treść (`{user} {username} {server} {memberCount}`), zdjęcie |
| `features.products` | zdjęcie panelu, opis, `orderCategory` (kategoria ticketu zamówienia) |
| `features.boosts` | `channelId` podziękowań, `discountPercent`, `codePrefix`, `codeValidDays` |
| `features.blacklist` | opcjonalnie `logChannelId` |
| `features.giveaways` | opcjonalnie `pingRoleId` |

Każdą funkcję wyłączysz przez `enabled: false`, bez usuwania kodu.
**Nazwa serwera jest pobierana automatycznie z Discorda.**

## 3. Rejestracja komend slash

```bash
npm run deploy           # komendy na serwerze z guildId – działają od razu
npm run deploy:global    # komendy globalne – pojawiają się do ~1h
npm run deploy:clear     # usuwa komendy serwera
```
Uruchom ponownie po każdej zmianie komend. Możesz też ustawić `commands.registerOnStart: true`,
wtedy bot zarejestruje komendy sam przy starcie.

## 4. Uruchomienie

```bash
npm start
```
Pierwsze kroki na serwerze:
1. `/weryfikacja panel` na kanale weryfikacji.
2. `/ticket panel` na kanale ticketów.
3. `/produkt dodaj …`, a potem `/produkt panel` na kanale z produktami.
4. Gotowe. Powitalnia i nagrody za boosty działają automatycznie.

## 5. Przykłady działania

### 🎫 Tickety z systemem LC
1. Klient klika **🛒 Zakup** na panelu i wypełnia formularz (produkt, ilość, płatność, kod rabatowy).
2. Bot tworzy kanał `🛒・zakup-nick` widoczny tylko dla klienta i obsługi:
   ```
   # ```🛒 × ʟᴇᴀꜰꜱʜᴏᴘ ・ ᴛɪᴄᴋᴇᴛ ᴢᴀᴋᴜᴘ```
   ### 🛒 Zakup ・ Ticket #0001
   Witaj @klient! Obsługa wkrótce się odezwie.
   **Produkt:** Konto Premium
   **Kod rabatowy (opcjonalnie):** `LEAF-AB12CD` — ✅ ważny (-10%)
   > **Status:** 🟢 Otwarty
   [⚙️ Ustawienia] [🔒 Zamknij]
   -# 🍃 © LeafShop ・ Ticket Zakup
   ```
3. Obsługa klika **⚙️ Ustawienia** i wybiera z menu: Przejmij, **Zrealizowane**, Dodaj/Usuń osobę albo Zamknij.
4. **Zrealizowane** otwiera formularz (produkt, kwota). Bot wysyła w tickecie wzór LC:
   ````
   ### ✅ Zamówienie zrealizowane
   @klient, dziękujemy za zakup w LeafShop! 🍃
   Wystaw Legit Checka na kanale #legit-check, kopiując poniższy wzór:
   ```
   +rep @sprzedawca | Konto Premium | 29,99 zł
   ```
   > Po wystawieniu Legit Checka ten ticket zamknie się automatycznie.
   ````
5. Klient wkleja wzór na kanale LC. Bot dodaje reakcję ✅, dziękuje za **LC #12** i **sam zamyka ticket**.
   Kanał zostaje usunięty po `closeDelaySeconds`. Otwarcie, realizacja i zamknięcie trafiają na kanał logów.

### ✅ Weryfikacja
`/weryfikacja panel` wysyła wiadomość z przyciskiem **✅ Zweryfikuj się**. Kliknięcie nadaje rolę
`roleId` (i opcjonalnie zabiera `removeRoleId`), a użytkownik dostaje prywatne potwierdzenie.

### 👋 Powitalnia
Nowa osoba wchodzi na serwer i na kanale powitań pojawia się:
```
# ```👋 × ʟᴇᴀꜰꜱʜᴏᴘ ・ ᴘᴏᴡɪᴛᴀʟɴɪᴀ```
Hej @nowy, witaj na **LeafShop**! 🍃
> Jesteś naszym 1234. członkiem.
-# 🍃 © LeafShop ・ Powitalnia
```
`/powitalnia test` wysyła podgląd powitania dla Ciebie.

### 🛍️ Nasze produkty
```
/produkt dodaj nazwa:Konto Premium cena:29,99 zł opis:Dostęp na 30 dni emoji:💎
/produkt panel
```
Panel pokazuje listę produktów z cenami i menu **🛒 Wybierz produkt, aby zamówić**. Wybranie
produktu otwiera formularz ticketu zamówienia z już wpisanym produktem. W tickecie widać wybrany
produkt, cenę i jego zdjęcie. Każde dodanie, edycja lub usunięcie produktu odświeża wszystkie panele.

### 💎 Nagrody za boosty
Po boostcie:
- na kanale `channelId` pojawia się podziękowanie z liczbą boostów serwera,
- booster dostaje w DM unikalny kod, np. `LEAF-7KQ2MX` (-10%, ważny 30 dni).

Gdy DM jest zablokowany, klient zobaczy swój kod przez `/kod moje`. Kod wpisany w tickecie
jest sprawdzany automatycznie. Obsługa może też użyć `/kod sprawdz` i oznaczyć kod
jako wykorzystany przez `/kod wykorzystaj`.

### ⛔ Blacklista
`/blacklist dodaj uzytkownik:@scammer powod:Oszustwo` blokuje tej osobie otwieranie ticketów,
zamawianie produktów i udział w konkursach. Przy próbie zobaczy komunikat z powodem.
`/blacklist lista` pokazuje wszystkie wpisy.

### 🎉 Konkursy
```
/konkurs start nagroda:Nitro Classic czas:1d 12h zwyciezcy:2 opis:Bądź aktywny!
```
Bot wysyła konkurs z przyciskiem **🎉 Weź udział (N)**. Ponowne kliknięcie wypisuje z konkursu.
Po czasie (także po restarcie bota) losuje zwycięzców, aktualizuje wiadomość i ogłasza wyniki.
`/konkurs zakoncz` kończy konkurs wcześniej, `/konkurs reroll` losuje dodatkowych zwycięzców.

## Dodawanie nowej funkcji

Utwórz `features/<nazwa>/index.js`. Bot wczyta go automatycznie, bez zmian w reszcie kodu:

```js
const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  name: 'nazwa',            // ID funkcji (klucz w config.features i prefiks customId)
  displayName: 'Nazwa',     // w nagłówku (smallcaps) i stopce
  emoji: '📌',              // emotka nagłówka
  intents: [],              // np. ['GuildMembers']
  commands: [{ data: new SlashCommandBuilder().setName('...').setDescription('...'), execute: async (interaction, ctx) => {} }],
  buttons: [{ id: 'akcja', execute: async (interaction, ctx, args) => {} }],   // customId: ctx.customId('akcja', ...args)
  selectMenus: [], modals: [],
  events: [{ name: 'guildMemberAdd', execute: async (ctx, member) => {} }],
  init: async (ctx) => {},  // po zalogowaniu bota
};
```

Wiadomości wysyłasz zawsze przez `ctx.ui`. Nagłówek, separatory i stopka dodają się same:
```js
await ctx.ui.reply(interaction, { content: 'Treść', image: 'https://...', buttons: [...], ephemeral: true });
await ctx.ui.send(channel, { content: [...linie], title: 'Inna nazwa', emoji: '📌' });
```
`ctx.db` to baza tej funkcji, `ctx.settings` to jej ustawienia z `config.js`. Rzuć
`throw new UserError('…')`, a użytkownik dostanie komunikat w designie bota.
