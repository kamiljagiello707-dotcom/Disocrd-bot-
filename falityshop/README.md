# 🪙︲ZamieńGrosza™ – złoty bot Discord pod exchange

Złoty bot do wymiany kasy (BLIK, Przelew, PayPal, Revolut, Paysafecard, MyPSC, Litecoin, USDT). Każdy panel ma ten sam układ:
- duży nagłówek w ramce `🪙︲ZAMIƐŃGROSZA™  ×  PROWIZJƐ`;
- tekst w cytacie, szare wezwanie `» …` i wiersze danych w pigułkach;
- menu albo przyciski, baner i stopka `logo • ZamieńGrosza™ © 2026`.

Separator `︲` jest **bez spacji** – wszędzie: tekst, przyciski, menu, nazwy kanałów (`ǀǀ💸︲prowızjɛ`) i tickety (`💱︲wymiana-nick`).

Wszystko jest w **Components V2**. W tekstach są tylko **złote emotki** z folderu `emotki/`, bez zwykłych emoji.
Zwykłe emoji zostają tylko tam, gdzie Discord nie pokazuje własnych emotek:
- 🪙 w nagłówku (blok kodu);
- 💡 w podpowiedzi menu;
- nazwy kanałów.

## 🧩 Moduły

| Moduł | Co robi |
|---|---|
| 💸 **Prowizje** | **Tabela:** każda metoda z „od X%” i kwotą minimalną.<br>**Menu „Z czego wymieniasz?”** ➜ karta metody: na co wymienisz, % i ile dostajesz ze `100 PLN`.<br>**Oblicz Wymianę:** kwota + Z czego + Na co + tryb (**ile wysyłam** / **ile chcę dostać**) ➜ Wysyłasz / Prowizja / Otrzymasz.<br>**Stwórz Ticket Z Tą Wymianą** otwiera ticket z wpisaną kwotą i kierunkiem, bez okienka.<br>Za mała kwota, ta sama metoda albo para, której nie robicie ➜ luźny komunikat. |
| 🎫 **Tickety** | **Panel:** „Hejka! Chcesz wymienić szmal albo po prostu potrzebujesz pomocy? Stwórz ticket, a administracja się Tobą zajmie!”<br>**Menu:** Wymiana / Pomoc / Partnerstwo / Odbiór Nagrody. Do tego ukryty ticket *Odwołanie Od Blacklisty*.<br>Każdy typ ma **swoją kategorię kanałów** i swój formularz.<br>**Podsumowanie** jest przypięte:<br>• **Informacje O Kliencie:** Ping, Tag, Nick, ID + awatar;<br>• **Informacje O Wymianie:** ID Ticketa, Kwota Wymiany, Z Czego, Na Co, Prowizja (% i PLN), Otrzymasz, Status.<br>**Przyciski:** Zamknij (powód ➜ transkrypt HTML na PV i #transkrypty) / Ustawienia / Przejmij ↔ Oddaj / Zrealizuj.<br>**Ustawienia:** dodaj/usuń osobę, wezwij klienta, **Zmień Wymianę** (kwota i % – np. taniej dla stałego klienta), **Środki Otrzymane**, zmień nazwę.<br>**Nazwa kanału zmienia się ze statusem:** `💱︲wymiana-nick` ➜ 🔒 ➜ 💸 ➜ ✅.<br>**Automaty:**<br>• po 10 min bez exchangera: „Exchangerzy się obijają? Nikt Ci jeszcze nie odpisał?” + **Powiadom Exchangerów** (ping roli);<br>• karta na #nowe-wymiany + PV do exchangerów;<br>• cisza klienta: przypomnienie, potem ticket zamyka się sam. |
| ✅ **Legit Check (#opinie)** | **Zrealizuj** wysyła klientowi na PV „Wymiana Zrealizowana” z **gotowym LC**: `+rep @Exchanger Wymiana [Paysafecard ➜ BLIK] [200.00 PLN]`.<br>**Kanał:** zły wzór znika i bot pokazuje podpowiedź, dobry wpis dostaje złotą reakcję.<br>**Po LC ticket klienta zamyka się sam.**<br>**Dodatki:** panel zawsze na dole kanału, licznik w nazwie `⭐︲opınıɛ→N`, usunięty LC znika z liczników. |
| 💳 **Panel Klienta** | **Sprawdź Swoje Statystyki:** Wymieniłeś (kwota), Ranga, Potwierdzone Wymiany.<br>**Obczaj Swoje Wymiany:** historia ostatnich 10 wymian (znaczek przy potwierdzonych LC).<br>**Zobacz Topkę Klientów:** top 10 + Twoje miejsce. |
| 📅 **Dzienne LC** | Panel na żywo: Legit Checki, Wymieniona Kwota, Wymiany, Najlepszy Exchanger, Rekord Dnia.<br>**Po północy** bot sam wrzuca raport z poprzedniego dnia, a panel na żywo wraca pod raport. |
| ✨ **Exchangerzy** | Lista osób z rolą *Exchanger*.<br>**Karta:** awatar, Ilość Legitek, Wymieniona Kwota, Ocena Obsługi, Ostatnie 5 Legitek. |
| 📊 **Statystyki** | Zgromadzone legitki, Wymieniona kwota, Zaufało nam, Osoby na serwerze, Największa wymiana.<br>Odświeża się sama co `stats.every` min. |
| 🏴 **Blacklista** | Karta osoby: Użytkownik, ID, Data Dodania, Powód, awatar i „wystawione przez X”.<br>**Przyciski:** Usuń Blacklistę (administracja) i Odwołaj Się (ticket odwołania).<br>Osoba na blackliście nie otworzy ticketu (też z kalkulatora) ani nie wystawi LC. Po ponownym wejściu na serwer rola wraca sama. |
| 👋 **Powitalnia** | Karta „WITAMY” z awatarem, „Jesteś Naszym N. gościem”, datą założenia konta i linkami do regulaminu, prowizji i ticketów. |
| 🛡️ **Weryfikacja** | Przycisk + proste działanie (`4 + 7`), potem rola *Zweryfikowany*.<br>Bez weryfikacji widać tylko #weryfikacja.<br>Opcje: minimalny wiek konta, działanie wł./wył., cała weryfikacja wł./wył. |
| 📕 **Regulamin** | Krótki panel + **Przeczytaj Regulamin** (pełna treść z `config.rules`) + **Zgłoś Problem** (ticket pomocy). |
| 🔔 **Zaznacz Role** | Role za reakcję: **Kursy** (info o obniżkach prowizji), Promocje, Konkursy, Ogłoszenia, Partnerstwa.<br>Bot sam dodaje reakcje pod panelem. Kliknięcie reakcji daje rolę, odznaczenie ją zabiera. |
| 📨 **Zaproszenia** | **Licznik:** zaproszenia liczą się same, bez fałszywych kont i wyjść.<br>**Panel:** Moje Zaproszenia, Topka, Nagrody.<br>**Nagrody za progi:** 5 ➜ rola *Grosik*, 15 i 30 ➜ wymiana bez prowizji (odbiór na tickecie *Odbiór Nagrody*). |
| 🤝 **Partnerstwa** | Panel z wymaganiami i przyciskiem do ticketu partnerstwa.<br>Każdy link `discord.gg` wrzucony przez *Realizatora Partnerstw* liczy się jako 1 partnerstwo. Ten sam serwer liczy się raz na `cooldownDays` dni. |
| 💰 **Rozliczenia** | Dla każdego exchangera od ostatniego rozliczenia: Wymienione, **Zebrana Prowizja**, ile **zostaje u niego** (`rozliczenia.udzial` %), ile **oddaje serwerowi**, partnerstwa × stawka.<br>Przycisk **Rozlicz** zapisuje historię, wysyła PV i log. Działa **tylko dla administracji**. |
| ⚙️ **Panel Zarządzania** | **Na żywo:** exchange otwarty/zamknięty, tickety, dzisiejsze wymiany, LC, blacklista.<br>**Menu:**<br>• **Exchange:** otwórz / zamknij (otwarte tickety działają dalej);<br>• **Prowizje:** ustaw % dla pary (puste albo `-` = wyłączasz parę), ustaw minimum metody, lista wszystkich par, przywróć domyślne. **Obniżkę bot sam ogłasza** na #ogłoszenia z pingiem *Kursy*;<br>• **Blacklista:** dodaj / usuń;<br>• **Powiadomienia:** karta wymiany, ping, PV, PV klienta, ogłoszenie prowizji, dzienne LC;<br>• **Weryfikacja:** działanie, wiek konta;<br>• **Statystyki** (z zebranymi prowizjami i Top Exchangerów) i **Odśwież Panele**.<br>Wszystko z Discorda, bez grzebania w plikach. |
| 🤖 **Automaty** | **Rangi za wymiany:** Brązowy Grosz 100 zł / Srebrny Grosz 500 zł / Złoty Grosz 2000 zł. Rola *Klient* przychodzi po pierwszej wymianie, a za awans leci PV „Level up!”.<br>**Status bota** rotuje z żywymi liczbami. **Logi** wszystkiego.<br>**Restart:** bot nadrabia zaległe zamknięcia i zmiany nazw, sprząta tickety bez kanałów, a panele odświeżają się w miejscu. Przyciski działają dalej. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications ➜ **New Application** ➜ `ZamieńGrosza`.
2. Kliknij **Bot** ➜ **Reset Token** ➜ skopiuj token.
3. Włącz **Privileged Gateway Intents** (intent to zgoda na dostęp do danych):
   - ✅ **Server Members** – weryfikacja, powitalnia, rangi, zaproszenia, exchangerzy;
   - ✅ **Message Content** – legit check, partnerstwa, transkrypty.
4. W **General Information** ustaw ikonę bota: `assets/logo.png`.

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=8&scope=bot%20applications.commands
```
⚠️ Rola bota musi być **najwyżej**, ponad wszystkimi rolami: Administracja, Exchanger, Realizator Partnerstw, Klient, Zweryfikowany, Blacklista, rangi, role reakcji i role za zaproszenia. Inaczej bot ich nie nada.

### 3. Start
```
npm install
cp .env.example .env      # wpisz TOKEN= i GUILD_ID=
npm start
```
Na serwerze wpisz **/setup**. Bot zrobi sam:
- role, kategorie i kanały;
- uprawnienia;
- swój nick;
- wszystkie panele.

Odpalony drugi raz niczego nie dubluje.

Potem nadaj role ręcznie:
- **Exchanger** – osoby, które robią wymiany (dostają powiadomienia, są na liście Exchangerów, rozliczasz je z prowizji);
- **Realizator Partnerstw** – osoby, które robią partnerstwa.

> Hosting bez `npm`? Też zadziała, bo discord.js jest wbudowany w `vendor/discordjs.js`.
> Składnię wszystkich plików sprawdzisz przez `npm run check`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, uprawnienia, panele (bez dublowania) |
| `/panel typ` | admin | wysyła wybrany panel na ten kanał (14 typów) |
| `/lc top` / `/lc ustaw` | każdy / admin | topka exchangerów i licznik LC |
| `/zaproszenia sprawdz/top/bonus/reset` | każdy / admin | zaproszenia: podgląd, topka, ręczny bonus, reset |
| `/embed` | admin | własna wiadomość w stylu bota, opcjonalnie z pingiem roli |

## 🎨 Ustawienia w `src/config.js`
- **Nazwa i wygląd:**
  - `name`, `brandText` – nazwa w tekście i stopce;
  - `brandHeader` – nazwa w nagłówku (`ZAMIƐŃGROSZA`);
  - `botNick` – nick bota;
  - `color` (`0xf5b700`) i `brandEmoji` (`🪙`);
  - `sep` (`︲`) i `sepTight: true` – separator zawsze bez spacji.

  Zmień tutaj, a nazwa zmieni się wszędzie.
- **Kanały:** `setup.categories` (emotka i nazwa każdego kanału), `channelPrefix` (`ǀǀ`), `channelSep` (`︲`), `channelLetters` (e➜ɛ, i➜ı).
- **Exchange:** `exchange`:
  - `methods` – metody (id, nazwa, emotka);
  - `fees` – prowizja w % dla każdej pary `z ➜ na` (brak pary = tej wymiany nie robicie);
  - `min` / `minDefault` – kwota minimalna metody;
  - `example` – kwota przykładu na karcie metody.

  Najwygodniej zmieniać to w **Panelu Zarządzania ➜ Prowizje**. Zmiany z Discorda trafiają do `data/exchange.json` i mają pierwszeństwo. „Domyślne” wraca do configu.
- **Tickety:** `tickets.categories` (pytania z formularza, kto obsługuje), `tickets.status` i czasy automatów:
  - `noReplyMinutes`;
  - `idleHours`, `idleCloseHours`;
  - `autoCloseAfterLc`.
- **Legit check:** `legit.template` i `legit.example`.
- **Rangi:** `ranks`. **Zaproszenia:** `invites.rewards`. **Partnerstwa:** `partners`. **Rozliczenia:** `rozliczenia.udzial` (ile % prowizji zostaje u exchangera).
- **Role za reakcje:** `reactionRoles`. Dopisz kolejną, a `/setup` założy rolę i bot doda reakcję.
- **Regulamin:** `rules`. **Teksty paneli:** `texts`.

## 🖼️ Emotki, logo i banery
- **Emotki** leżą w `emotki/` (złote kafelki, m.in. bank dla Przelewu i „R” dla Revoluta). Bot przy starcie sam wgrywa je jako **emotki aplikacji** z prefiksem `zg_`, więc działają na każdym serwerze.
  - Chcesz swoje? Podmień plik w `emotki/` (ta sama nazwa) i zrestartuj bota.
  - Ręcznie: Developer Portal ➜ Twoja aplikacja ➜ **Emojis** ➜ Upload.
  - Emotkę z serwera wpiszesz w `emojis` jako `'<:nazwa:ID>'`.
- **Logo:** `assets/logo.png` – złota moneta z „Z” i strzałkami wymiany (też jako emotka `emotki/logo.png` w stopce).
- **Banery:** `assets/banner-*.png` (czarno-złote, 1200×400). Podmień plik na swój z tą samą nazwą i zrestartuj bota albo kliknij **Odśwież Panele**.
  Pusty wpis w `banners` = panel bez banera.

> 💡 **Reakcje w „Zaznacz Role”:** bot dodaje złote emotki aplikacji. Gdyby Discord nie pozwolił ich użyć, bot sam przejdzie na zwykłe emoji i role dalej działają.
