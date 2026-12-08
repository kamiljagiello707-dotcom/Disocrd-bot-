# 🏹 AroowCraft – bot ticketów

Bot ticketów serwera Minecraft **AroowCraft** (discord.js v14, **Components V2**). Każda wiadomość ma ten sam układ:

```
# ```🏹 × ᴀʀᴏᴏᴡᴄʀᴀꜰᴛ ・ ꜰᴜɴᴋᴄᴊᴀ```      ← nagłówek
───────────────────────────────
> - 🟡 ︲ **Etykieta:** `wartość`        ← treść (cytaty, punkty, żółte ikonki, ︲, avatar)
───────────────────────────────
[ baner – opcjonalny ]
───────────────────────────────
[ 🎫 ︲ menu wyboru ]
───────────────────────────────
-# ⛏ © AroowCraft ・ Funkcja            ← stopka (zawsze ostatnia)
```

Kolor paska to złoty (`0xf2b408`). Ikonki to Twoje emotki przefarbowane na żółto.

## Tickety – co potrafią

| Opcja | Co robi |
|---|---|
| 🎫 **Panel** | Menu z 6 kategoriami: Pomoc, Zgłoś gracza, Odwołanie od kary, Zgłoś błąd, Płatności i sklep, Współpraca / Media. Każda kategoria ma swój formularz, a jego pierwsze pytanie to nick z gry. |
| 📂 **Kanał ticketu** | Prywatny kanał `🚨︲zglos-gracza-kacper-pl`. Na górze jest podsumowanie: avatar, gracz, nick w grze, numer, kategoria i kto przejął ticket. Pod nim odpowiedzi z formularza. |
| 👑 **Przejmij / odprzejmij** | Obsługa przejmuje ticket i kanał zmienia nazwę na `🔒︲drax-kacper-pl`. Bot pokazuje kartę z avatarem, rolą i liczbą obsłużonych ticketów. |
| 🔔 **Powiadom administrację** | Gracz albo obsługa oznacza role administracji. Role dostają dostęp do kanału. Kolejne wezwanie jest możliwe po 30 minutach (`notify.cooldownMinutes`). |
| 📜 **Transkrypt** | Plik HTML z całą rozmową, który wygląda jak Discord: wiadomości, emotki, wzmianki i wiadomości bota. Na żądanie bot wysyła go tylko proszącemu. Po zamknięciu ticketu plik trafia na kanał transkryptów i do gracza w DM. |
| ➕ **Dodaj / usuń osobę** | Obsługa daje albo zabiera dostęp do ticketu (do 5 osób naraz). Właściciela nie można usunąć. |
| 🔒 **Zamknij** | Gracz albo obsługa podaje powód. Bot zapisuje transkrypt, wysyła go i usuwa kanał po 10 sekundach. |
| 🧾 **Logi** | Otwarcie, wezwanie administracji, przejęcie i zamknięcie trafiają na kanał logów. Log pokazuje też, czy DM z transkryptem doszedł. |

## 1. Instalacja

Wymagany **Node.js 18.17+**.

```bash
cd aroowcraft-bot
npm install
cp .env.example .env      # Windows: copy .env.example .env
```

W pliku `.env` wklej token bota:

```
DISCORD_TOKEN=twój_token
```

## 2. Developer Portal

1. https://discord.com/developers/applications → Twoja aplikacja → **Bot**:
   - włącz **Message Content Intent**. Bez niego transkrypt nie zobaczy treści wiadomości, a bot się nie uruchomi.
2. **OAuth2 → URL Generator**: zaznacz `bot` + `applications.commands`. Uprawnienia:
   - Manage Channels, Manage Roles, Manage Messages
   - View Channels, Send Messages, Read Message History, Attach Files, Embed Links
3. Zaproś bota na serwer.

> Emotki: przy pierwszym starcie bot sam wgrywa 53 żółte ikonki z `assets/emojis` jako **emotki aplikacji**
> (Developer Portal → Emojis). Nie musisz dodawać ich na serwer.

## 3. Konfiguracja (`config.js`)

Wpisz ID (PPM → *Kopiuj ID*, wymaga włączonego trybu dewelopera w Discordzie):

| Pole | Co wpisać |
|---|---|
| `applicationId`, `guildId` | ID aplikacji i serwera |
| `staffRoleIds` | role obsługi (Helper, Moderator...). Widzą tickety i mogą je przejmować. |
| `tickets.categoryId` | kategoria, w której powstają kanały ticketów |
| `tickets.logChannelId` | kanał logów (`''` = brak) |
| `tickets.notify.roleIds` | role administracji do „Powiadom administrację” |
| `tickets.transcript.channelId` | kanał transkryptów (`''` = kanał logów) |

W `config.js` zmienisz też:
- kategorie i pytania formularzy (pole tekstowe albo lista `type: 'select'`, maks. 5 pytań),
- nazwy kanałów (`channelNames`; emotka kategorii jest w polu `emoji`),
- limit wezwań (`notify.cooldownMinutes`),
- wysyłkę transkryptu w DM (`transcript.sendToOwner`),
- tekst panelu (`panelText`),
- baner (`banner`, np. `'assets/banners/tickety.png'`).

**Ikonki w tekstach** – wpisz `:nazwa:`, np. `'> :minecraft: ︲ **Witaj** na AroowCraft!'`. Dostępne nazwy:

```
czat dzwonek folder gwiazda hashtag info iskry kalendarz karta klepsydra klodka_otwarta
klodka_zamknieta koperta kopiuj korona koszyk link lista lupa machanie members minecraft mlotek
nie odswiez offline ogloszenie olowek online osoba osoby ostrzezenie paragon partner pinezka plus
puchar pytajnik regulamin reklamacja serce statystyki strzalka strzalka_lewo support tak tarcza
ticket ustawienia youtube zakaz zegar zwoj
```

Własną ikonkę dodasz, wrzucając PNG/GIF (maks. 256 KB) do `assets/emojis`.

## 4. Komendy i start

```bash
npm run deploy    # rejestruje /ticket na serwerze z guildId
npm start
```

| Komenda | Kto | Co robi |
|---|---|---|
| `/ticket panel` | Zarządzanie serwerem | wysyła panel na bieżący kanał |
| `/ticket zamknij [powod]` | obsługa | zamyka ticket (z transkryptem) |
| `/ticket dodaj` / `usun` | obsługa | dodaje albo usuwa osobę z ticketu |

Resztę robi się z menu **Zarządzaj ticketem** w kanale ticketu.

> Discord pozwala zmienić nazwę kanału **2 razy na 10 minut**. Jeśli limit się wyczerpie, nowa nazwa pojawi się sama, gdy minie.
