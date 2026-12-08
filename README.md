# Community Bot – Tickety i Weryfikacja

Bot Discord dla serwera społeczności. Node.js 18+, discord.js 14.28, wyłącznie **Components V2** (zero embedów).
Każda wiadomość przechodzi przez `utils/messageBuilder.js`: nagłówek, treść, zdjęcie, przyciski/menu, stopka.

## Funkcje

### 🎫 Tickety (`features/tickety`)
- Panel z menu kategorii: **Pomoc**, **Zgłoszenie użytkownika**, **Współpraca**, **Inne**. Bot sam wysyła panel na kanał z config i odświeża go przy każdym starcie.
- Formularz dla każdej kategorii: pola z opisami, wybór priorytetu (domyślnie *Normalny*), wybór zgłaszanej osoby i sprawdzanie zaproszenia `discord.gg/…`.
- Prywatny kanał `pomoc-0001-nick` widoczny dla autora i obsługi, ping autora i ról obsługi.
- Menu zarządzania:
  - **Przejmij**, **Dodaj osobę**, **Usuń osobę** – tylko obsługa;
  - **Zamknij** – autor albo obsługa, z formularzem powodu.
- Po zamknięciu: transkrypt HTML w stylu Discorda na kanale logów i w DM do autora, potem usunięcie kanału.
- Limit otwartych zgłoszeń na osobę. Blokada podwójnego wysłania formularza i podwójnego zamknięcia.

### ✅ Weryfikacja (`features/weryfikacja`)
- Panel z przyciskiem **Zweryfikuj się** (opcjonalnie przycisk-link do regulaminu).
- Formularz z zadaniem (`Ile to 7 + 5?`) i akceptacją regulaminu.
- 3 błędne odpowiedzi = blokada na 60 s. Opcjonalny minimalny wiek konta.
- Rola **Zweryfikowany** nadawana po weryfikacji. Opcjonalna rola **Niezweryfikowany** nadawana przy wejściu i zdejmowana po weryfikacji.
- Log każdej weryfikacji (bez przycisków).

Komend slash nie ma. Panele wysyła bot, a obsługa ticketów odbywa się z menu w kanale zgłoszenia.

## Instalacja
```bash
npm install
cp .env.example .env   # wpisz DISCORD_TOKEN
```

## Developer Portal
1. <https://discord.com/developers/applications> → **New Application** → zakładka **Bot** → **Reset Token** → wklej token do `.env`.
2. W **Bot → Privileged Gateway Intents** włącz:
   - **Server Members Intent** – rola przy wejściu na serwer (weryfikacja),
   - **Message Content Intent** – treść wiadomości w transkryptach.
3. Zaproszenie (**OAuth2 → URL Generator**): zakresy `bot` i `applications.commands`. Uprawnienia:
   - Zarządzanie kanałami, Zarządzanie rolami;
   - Wyświetlanie kanałów, Wysyłanie wiadomości, Czytanie historii wiadomości, Załączanie plików.
4. Na liście ról serwera przesuń rolę bota **nad** role *Zweryfikowany* i *Niezweryfikowany*.

## Konfiguracja (`config.js`)
| Pole | Znaczenie |
|---|---|
| `clientId`, `guildId` | ID aplikacji i serwera |
| `headerEmoji`, `footerEmoji`, `accentColor`, `emojiPrefix` | wygląd (nagłówek tylko Unicode – stoi w bloku kodu) |
| `tickets.panelChannelId`, `categoryId`, `logChannelId`, `staffRoleIds` | kanały i role ticketów |
| `tickets.categories`, `priorities` | kategorie, pola formularzy, priorytety |
| `tickets.maxOpenPerUser`, `closeDelaySeconds`, `sendTranscriptDm`, `banner` | zachowanie |
| `verification.panelChannelId`, `logChannelId`, `verifiedRoleId`, `unverifiedRoleId`, `rulesChannelId` | kanały i role weryfikacji |
| `verification.minAccountAgeDays`, `maxAttempts`, `cooldownSeconds`, `banner` | zachowanie |

Puste ID wyłączają daną część (np. bez `logChannelId` nie ma logów). Banery: link `https://…` albo plik, np. `assets/banners/tickety.png`.
Nazwy serwera nie ma w config, bo bot pobiera ją z Discorda.

## Rejestracja komend
```bash
node deploy-commands.js
```
Obie funkcje nie mają komend, więc skrypt tylko czyści stare komendy z serwera. Jest gotowy na funkcje, które dodasz później.

## Uruchomienie
```bash
npm start
```
Przy pierwszym starcie bot wgrywa ikony z `assets/emojis` jako emotki aplikacji (`cb_nazwa`), co może potrwać minutę. Potem wysyła panele.

## Testy i podgląd
```bash
npm test          # atrapy Discorda: formularze, uprawnienia, obcy użytkownik, podwójne kliknięcia, limity
npm run preview   # preview/index.html – prawdziwe wiadomości bota w wyglądzie Discorda
```

## Emotki
Pliki PNG/GIF w `assets/emojis` (nazwa pliku = nazwa ikony, 213 szt.). W tekstach piszesz `:nazwa:`.
Gdy pliku brakuje, bot użyje emotki z `emojiFallbacks`.
Ikony używane przez bota: `ticket`, `weryfikacja`, `support`, `reklamacja`, `partner`, `pytajnik`, `osoba`, `osoby`, `folder`, `lista`, `olowek`, `info`, `zegar`, `kalendarz`, `konto`, `hashtag`, `plus`, `mlotek`, `zakaz`, `klodka_zamknieta`, `strzalka_prawo`, `strzalka_dol`, `ostrzezenie`, `tak`, `nie`, `regulamin`, `gwiazda`.

## Struktura
```
index.js, deploy-commands.js, config.js
handlers/   loader funkcji, router interakcji (funkcja:akcja:argumenty), zdarzenia
events/     clientReady (emotki → botReady), interactionCreate
features/<funkcja>/  index.js (interakcje, zdarzenia), views.js (wiadomości), service.js (logika)
utils/      messageBuilder, components, smallcaps, format, emojis, panels, permissions, discordHtml
database/   prosta baza JSON (data/db.json)
```
Nowa funkcja = nowy folder w `features/` eksportujący `{ name, commands, interactions, events }`.
