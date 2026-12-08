# ChristmasShop – bot sklepu Discord

Bot sklepu na Discordzie. Node.js 18+, discord.js 14.28, wyłącznie **Components V2** (zero embedów).
Każda wiadomość przechodzi przez `utils/messageBuilder.js`. Układ jest zawsze taki sam:
nagłówek → treść → baner → przyciski/menu → stopka.

## Funkcje
| Funkcja | Co robi |
|---|---|
| **Nasze produkty** (`sklep`) | Kategorie → podkategorie → produkty (cena, czas, stan) z podziałem na strony. **Kup teraz** otwiera ticket zakupu z już wypełnionym formularzem. |
| **Tickety** (`tickety`) | Zakup, Pomoc, Reklamacja, Odbiór nagrody. Ukryte kategorie: Partnerstwo, Odwołanie od blacklisty. Menu obsługi: Przejmij, **Potwierdź zamówienie**, Dodaj/Usuń osobę, Zamknij (transkrypt HTML na logi i w DM). |
| **Legit check** + **Dzienne LC** (`legitcheck`) | Rozpoznaje `+rep @sprzedawca x1 Produkt [Metoda] [Kwota]`. Złe wpisy usuwa z podpowiedzią. Wzór zawsze jest ostatnią wiadomością na kanale. Licznik trafia do nazwy kanału (`opinie➜123`). Codzienne podsumowanie o wybranej godzinie: liczba, wartość, sprzedawcy dnia. |
| **Panel klienta** (`panelklienta`) | Moje statystyki, historia zakupów, topka klientów. Klucz przeniesienia rang: wygeneruj / użyj / usuń. Rangi klientów są nadawane automatycznie za sumę wydatków. |
| **Nasza kadra** (`kadra`) | Lista sprzedawców i karta każdego z nich: legit checki, przyjęta kwota, ostatnie 5 LC. |
| **Nasze statystyki** (`statystyki`) | Panel odświeżany co 5 min. |
| **Metody płatności** (`platnosci`) | Lista metod z prowizjami. |
| **Regulamin** (`regulamin`) | Czytanie po sekcjach, **Zgłoś problem** otwiera ticket. |
| **Powitalnia** (`powitalnia`) | Powitanie z avatarem, numerem osoby i linkami. |
| **Weryfikacja** (`weryfikacja`) | Zadanie matematyczne, akceptacja regulaminu, role, blokada po błędach. |
| **Zaznacz role** (`zaznaczrole`) | Role powiadomień (Dostawy, Promocje, Konkursy, Ogłoszenia). Ponowny wybór zdejmuje rolę. |
| **Zaproszenia** (`zaproszenia`) | Kto kogo zaprosił, wyjścia, konta „fałszywe”. Topka, progi nagród (odbiór przez ticket), logi wejść. |
| **Partnerstwa** (`partnerstwa`) | Panel z wymaganiami (propozycja = ticket). Bot liczy reklamy realizatorów z zaproszeniem, blokuje duplikaty i dopisuje stawkę do salda. |
| **Rozliczenia** (`rozliczenia`) | Saldo (partnerstwa, opcjonalna prowizja sprzedawców), prośby o wypłatę z przyciskami **Wypłacono / Odrzuć** dla administracji. |
| **Panel zarządzania** (`adminpanel`) | Dodaj zamówienie, zmień cenę/stan, statystyki dnia, salda, wyślij dzienne LC teraz, dodaj do blacklisty. |
| **Blacklista** (`blacklista`) | Karta z powodem. Blokuje tickety i zakupy. Odwołanie (ticket) i usunięcie (przyciski są wtedy wyłączane). |

Nie ma komend slash. Bot sam wysyła panele na kanały z config i odświeża je przy każdym starcie.

## Instalacja
```bash
npm install
cp .env.example .env   # wpisz DISCORD_TOKEN
```

## Developer Portal
1. <https://discord.com/developers/applications> → aplikacja → **Bot** → **Reset Token** → token wklej do `.env`.
2. **Privileged Gateway Intents** – włącz:
   - **Server Members Intent** – powitalnia, weryfikacja, kadra, zaproszenia;
   - **Message Content Intent** – legit checki, partnerstwa, transkrypty.
3. Zaproszenie bota (zakresy `bot`, `applications.commands`) z uprawnieniami:
   - Zarządzanie kanałami, Zarządzanie rolami, Zarządzanie serwerem (licznik zaproszeń), Zarządzanie wiadomościami (usuwanie złych +rep);
   - Wyświetlanie kanałów, Wysyłanie wiadomości, Czytanie historii, Załączanie plików, Dodawanie reakcji.
4. Rolę bota przesuń **nad** role, które bot nadaje: rangi klientów, weryfikacja, role powiadomień.

## Konfiguracja (`config.js`)
- **Wygląd:** `botName`, `headerEmoji`, `footerEmoji`, `accentColor` (czerwony `#D62828`), `emojiPrefix`.
- **Role:** `roles.staff`, `roles.admin`, `roles.seller`.
- **Sklep:** `paymentMethods` (prowizje) oraz `shop.categories` z produktami (ceny i stany zmienisz też w Panelu zarządzania). Rangi klientów są w `shop.clientRanks`.
- **Kanały funkcji:** każda funkcja ma swoją sekcję z `panelChannelId` / `channelId` / `logChannelId` i `banner`. Puste ID wyłącza daną część.
- **Dzienne LC:** `legitcheck.dailyTime` (np. `23:55`) liczy się według czasu serwera. Ustaw strefę, np. `TZ=Europe/Warsaw npm start`.
- **Banery:** link `https://…` albo plik, np. `assets/banners/sklep.png`.

## Emotki
Ikony leżą w `assets/emojis` (213 plików, nazwa pliku = nazwa ikony). Żeby mieć czerwony zestaw, **podmień pliki PNG na swoje, z tymi samymi nazwami**. Przy starcie bot wgra brakujące ikony jako emotki aplikacji (`cs_nazwa`).
Uwaga: jeśli emotka o danej nazwie jest już wgrana, bot jej nie nadpisze. Po podmianie PNG usuń stare emotki w Developer Portal → **Emojis**.
Nagłówek wiadomości jest blokiem kodu, a Discord pokazuje w nim tylko emotki Unicode. Dlatego `headerEmoji` to 🎄.

## Rejestracja komend, uruchomienie
```bash
node deploy-commands.js   # bot nie ma komend – skrypt czyści stare komendy z serwera
npm start
```

## Testy i podgląd
```bash
npm test          # atrapy Discorda: 38 testów (formularze, uprawnienia, obcy klikający, podwójne kliknięcia, limity)
npm run preview   # preview/index.html – prawdziwe wiadomości bota w wyglądzie Discorda
```

## Struktura
```
index.js, deploy-commands.js, config.js
handlers/            loader funkcji, router interakcji (funkcja:akcja:argumenty), zdarzenia
events/              clientReady (emotki → botReady), interactionCreate
features/<funkcja>/  index.js (interakcje, zdarzenia, widoki) + service.js / views.js
database/            index.js (JSON get/set/update/delete), shop.js (produkty, zamówienia, LC, salda, blacklista)
utils/               messageBuilder, components, feature, smallcaps, format, emojis, panels, permissions, discordHtml
```
Nowa funkcja = nowy folder w `features/` eksportujący `{ name, commands, interactions, events }`.
