# 🌿 ˈ JungleExchange™ – bot dla serwera Exchange

Bot zrobiony według wzorca AquaCode: zielony kolor, Twoje emotki w zieleni, logo z liściem i strzałkami wymiany.
Wszystkie wiadomości są w **Components V2**. Nie ma tu zapychaczy, są tylko moduły, o które prosiłeś.

| Moduł | Co robi |
|---|---|
| 🎫 **Tickety** | **Panel:** menu Wymiana / Pomoc / Zgłoś Oszusta / Współpraca.<br>**Formularz wymiany:** metody „z” i „na” wybierasz z listy, a kwota jest polem. Bot **sam liczy prowizję** i pokazuje ją w tickecie.<br>**Kanały:** `💱 ˈ wymiana-nick`, `❓ ˈ pomoc-nick`, `🚫 ˈ oszust-nick`. Każdy typ ma swoją kategorię (`« 🌿 ˈ JunglɛExchangɛ · Tickety Wymiana`).<br>**Podsumowanie:** przypięte, z sekcjami *Informacje O Użytkowniku* i *Informacje O Wymianie*. Przyciski są jeden pod drugim: Zamknij / Ustawienia / Przejmij / Zrealizuj Wymianę. |
| ⚙️ **Ustawienia Ticketa** | Dodaj / Usuń Osobę, Wezwij Klienta (ping + PV), **Zmień Wymianę** (kwota albo ręczna prowizja – podsumowanie przelicza się samo), Zmień Nazwę, Transkrypt. |
| 📋 **Lista Prowizji** | Tabela wszystkich par, np. `BLIK ➜ PayPal 5%`. Pokazuje też minimalną kwotę, rabaty od kwoty i rabaty za zaproszenia. Po `/prowizje ustaw` panel odświeża się sam. |
| 🧮 **Oblicz Prowizję** | Wybierasz okienko „co wysyłasz / co chcesz dostać”, sposób liczenia i kwotę. Są dwa sposoby: **Wysyłam tyle** albo **Chcę dostać tyle** – wtedy bot wylicza, ile trzeba wysłać, co do grosza.<br>W wyniku jest przycisk **Wymień Teraz**, który otwiera ticket z już wypełnionymi danymi. |
| ✅ **System LC z ticketami** | **Zrealizuj Wymianę:** klient dostaje na PV **gotowy legit check**, np. `+rep @Ola Wymiana [100.00 PLN] [BLIK ➜ PayPal]`.<br>**Kanał LC:** zły wzór jest usuwany i bot daje podpowiedź, dobry dostaje ✅.<br>**Po LC klienta jego ticket zamyka się sam.**<br>**Dodatki:** licznik w nazwie kanału `✅ • lɛgıt·chɛck→123`, panel zawsze na dole kanału, rekord dnia, Topka Realizatorów. |
| 🚫 **Oszuści** | **Panel:** opcje **Sprawdź Osobę** (po ID, nicku, mailu, numerze, adresie LTC) i **Zgłoś Oszusta** (ticket z formularzem).<br>**Dodanie oszusta:** przyciskiem „Dodaj Do Oszustów” w tickecie albo `/oszust dodaj`. Bot wrzuca kartę z awatarem, **banuje** (albo kickuje – w configu), aktualizuje licznik `🚫 • oszuścı→N` i przesuwa panel na dół.<br>**Ochrona:** oszust, który wejdzie na serwer, wylatuje od razu. Jak otworzy ticket, obsługa widzi ostrzeżenie. |
| 🎉 **Konkursy** | `/konkurs start`: nagroda, czas (`30m`, `2h`, `3d`), liczba zwycięzców i wymagania (rola, liczba zaproszeń).<br>Do konkursu wchodzi się i wychodzi jednym przyciskiem. Losowanie jest uczciwe i bierze tylko osoby, które są jeszcze na serwerze.<br>Zwycięzcy dostają PV. Jest też `/konkurs reroll`. **Konkursy kończą się o czasie także po restarcie.** |
| 👋 **Powitania** | Karta z awatarem, numerem osoby i informacją, kto zaprosił. Ma przyciski do Listy Prowizji i Ticketów. Nowa osoba dostaje rolę **Członek**. |
| 📨 **Zaproszenia** | **Liczenie:** bot sam liczy, kto kogo zaprosił. Fejki (konto młodsze niż 7 dni) i osoby, które wyszły, się nie liczą.<br>**Nagrody:** 5 zaproszeń → rola *Zapraszacz*, 15 → *Łowca Dżungli* i **-1% prowizji**, 30 → *Król Dżungli* i **-2% prowizji**. Rabat liczy się sam w kalkulatorze i w tickecie.<br>**Panel:** Moje Zaproszenia, Topka Zapraszających i Mój Link. |
| 🤖 **Automaty** | **„Nikt z zespołu jeszcze Ci nie odpisał?”:** po 15 min, z przyciskiem **Powiadom zespół**.<br>**Cisza klienta:** po 24 h przypomnienie, a po kolejnych 12 h ticket zamyka się sam.<br>**Zamknięcie ticketu:** transkrypt HTML na kanał i na PV, a klient dostaje prośbę o ocenę ⭐1–5.<br>**Logi:** wszystkiego.<br>**Status bota:** rotuje z żywymi liczbami.<br>**Po restarcie:** bot nadrabia zaległe rzeczy. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → `JungleExchange`.
2. Kliknij **Bot** → **Reset Token** → skopiuj token.
3. Włącz **Privileged Gateway Intents** (intent to zgoda na dostęp do danych):
   - ✅ **Server Members** – powitania, zaproszenia, wyłapywanie oszustów przy wejściu;
   - ✅ **Message Content** – legit check, transkrypty, „Nikt nie odpisał?”.
4. W **General Information** ustaw ikonę: `assets/logo-ikona.png`.

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=2251800082377847&scope=bot%20applications.commands
```
(albo po prostu daj botowi **Administratora** – `permissions=8`)

⚠️ Rola bota musi być **wyżej** niż role Obsługa, Klient, Członek, Zapraszacz, Łowca Dżungli i Król Dżungli. Inaczej bot ich nie nada.
Bot potrzebuje też **Banowania** (oszuści) i **Zarządzania serwerem** (bez tego nie widzi zaproszeń).

### 3. Start
```
npm install
cp .env.example .env      # wpisz TOKEN= i GUILD_ID=
npm start
```
Na serwerze wpisz **/setup**. Bot założy role, kategorie i kanały, a potem wyśle panele. Odpalony drugi raz niczego nie dubluje.

> Hosting bez `npm`? Też zadziała, bo discord.js jest wbudowany w `vendor/discordjs.js`.
> Składnię wszystkich plików sprawdzisz przez `npm run check`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, panele (bez dublowania) |
| `/panel typ` | admin | wysyła wybrany panel na ten kanał (tickety, prowizje, kalkulator, LC, oszuści, zaproszenia) |
| `/prowizje ustaw / wylacz / reset` | admin | zmiana prowizji pary bez restartu – panele odświeżą się same |
| `/konkurs start / zakoncz / reroll / lista` | obsługa | konkursy |
| `/oszust sprawdz / dodaj / usun / lista` | obsługa | lista oszustów (usunięcie = odbanowanie) |
| `/zaproszenia sprawdz / top / bonus / reset` | każdy / admin | zaproszenia i ręczne bonusy |
| `/lc top` / `/lc ustaw` | każdy / admin | Topka Realizatorów i licznik LC |
| `/embed` | admin | własna wiadomość w stylu bota |

## 🎨 Zmiany w `src/config.js`
- **Prowizje:** `exchange.fees` – tabela „z czego ➜ na co = %”. Brak pary = wymiana niedostępna.
  - `exchange.min`, `exchange.max` (0 = bez limitu), `exchange.minFee` (najmniejsza prowizja w PLN).
  - `exchange.discounts` – rabat od kwoty, np. od 300 PLN -1%.
  - `exchange.methods` – metody płatności (nazwa, emotka, krótka nazwa).
- **Zaproszenia:** `invites.rewards` (ile zaproszeń, rola, `feeMinus` = rabat na prowizję), `invites.fakeDays`.
- **Oszuści:** `scammers.action`: `'ban'` • `'kick'` • `'nic'`.
- **Tickety:** `tickets.categories` (pytania z formularza) oraz czasy automatów `noReplyMinutes`, `idleHours`, `idleCloseHours`, `autoCloseAfterLc`.
- **Legit check:** `legit.template` i `legit.example`.
- **Wygląd:**
  - `name`, `brandText` (`JunglɛExchangɛ`), `color` (`0x22c55e`), `brandEmoji` (`🌿`);
  - nagłówek: `header` (`tryb`, `pad`, `fill`);
  - nazwy kanałów: `channelPrefix`, `channelSpace`.
- **Emotki:** wgrywasz je w `emotki/`. Bot przy starcie sam dodaje je jako **emotki aplikacji** z prefiksem `je_`, więc działają na każdym serwerze. Ręcznie: Developer Portal → Twoja aplikacja → **Emojis** → Upload. Własną emotkę z serwera wpiszesz jako `'<:nazwa:ID>'`.
- **Banery:** `assets/banner-*.png`. Nowe wygenerujesz przez `npm run banners` (kolory w `bannerStyle`, rozmiar 1100×300).
