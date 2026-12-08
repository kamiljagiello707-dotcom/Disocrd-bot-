# 🎄 ˈ ChristasShop™ – świąteczny bot Discord dla sklepu

Czerwony, świąteczny bot sklepu. Każdy panel ma ten sam układ:
- duży nagłówek w ramce `🎄 ˈ CHRISTɑSSHOP™  ×  PANƐL KLIƐNTA`;
- tekst w cytacie, szare wezwanie `» ˈ …` i wiersze danych w pigułkach;
- menu albo przycisk, baner i stopka `logo • ChristasShop™ © 2026`.

Wszystko jest w **Components V2**. W tekstach są tylko **czerwone emotki** z folderu `emotki/`, bez zwykłych emoji.
Zwykłe emoji zostają tylko tam, gdzie Discord nie pokazuje własnych emotek:
- 🎄 w nagłówku (blok kodu);
- 💡 w podpowiedzi menu;
- nazwy kanałów.

Logo i banery w paczce są **zastępcze**. Podmień pliki w `assets/` na swoje, zostawiając te same nazwy.

## 🧩 Moduły

| Moduł | Co robi |
|---|---|
| 🏷️ **Nasze Produkty** | **Kategorie ➜ podkategorie ➜ produkty** z czasem trwania, ceną i stanem.<br>**Kliknij, aby zakupić!** otwiera ticket z produktem i ceną już wpisaną.<br>Stan zmniejsza się sam po realizacji. Przy `0 szt.` bot pokazuje „brak na stanie”, a przy powrocie produktu wrzuca ogłoszenie **Restock** z pingiem roli *Restocki*. |
| 🎫 **Tickety** | **Menu:** Zakup Produktu / Pomoc / Partnerstwo / Odbiór Nagrody. Do tego ukryty ticket *Odwołanie Od Blacklisty*.<br>Każdy typ ma **swoją kategorię kanałów** i swój formularz.<br>**Podsumowanie** jest przypięte: awatar, *Informacje O Użytkowniku*, odpowiedzi z formularza, Do Zapłaty, Status i kto obsługuje.<br>**Przyciski:** Zamknij (powód ➜ transkrypt HTML na PV i #transkrypty) / Ustawienia / Przejmij ↔ Oddaj / Zrealizuj.<br>**Nazwa kanału zmienia się ze statusem:** `🛒 ˈ zakup-nick` ➜ 🔒 ➜ 💸 ➜ ✅.<br>**Automaty:**<br>• po 10 min bez sprzedawcy: „Nikt Ci jeszcze nie odpisał?” + **Powiadom Sprzedawców**;<br>• cisza klienta: przypomnienie, potem ticket zamyka się sam. |
| ✅ **Legit Check (#opinie)** | **Zrealizuj** wysyła klientowi na PV **gotowy LC**: `+rep @Sprzedawca x2 Nitro Boost 1M [BLIK] [39.98 PLN]`.<br>**Kanał:** zły wzór znika i bot pokazuje podpowiedź, dobry wpis dostaje reakcję.<br>**Po LC ticket klienta zamyka się sam.**<br>**Dodatki:**<br>• panel zawsze na dole kanału;<br>• licznik w nazwie `🎁 ＼ opınıɛ→N`;<br>• usunięty LC znika z liczników. |
| 📅 **Dzienne LC** | Panel na żywo z dzisiejszymi danymi: Legit Checki, Obrót, Transakcje, Najlepszy Sprzedawca i Rekord Dnia.<br>**Po północy** bot sam wrzuca raport z poprzedniego dnia, a panel na żywo wraca pod raport. |
| ✨ **Nasza Kadra** | Lista sprzedawców (rola *Sprzedawca*).<br>**Karta sprzedawcy:** awatar, Ilość Legitek, Kasa Przyjęta, Ocena Obsługi, Ostatnie 5 Legitek. |
| 🔱 **Statystyki** | Zgromadzone legitki, Wartość zamówień, Zaufało nam, Osoby na serwerze, Największa transakcja.<br>Odświeża się sama co `stats.every` min. |
| 🧸 **Panel Klienta** | **Moje Statystyki:** zamówienia, wydatki, ranga i ile brakuje do następnej.<br>**Pozostałe opcje:** Historia Zakupów, Topka Klientów.<br>**Przenieś Rangi:** klucz `CS-XXXXXX-XXXXXX` (Wygeneruj / Usuń / Użyj) przenosi historię i rangi na nowe konto. |
| 🏴 **Blacklista** | Karta osoby: Użytkownik, ID, Data Dodania, Powód, awatar i „wystawione przez X”.<br>**Przyciski:** Usuń Blacklistę (administracja) i Odwołaj Się (ticket odwołania).<br>Osoba na blackliście nie otworzy ticketu ani nie wystawi LC. Po ponownym wejściu na serwer rola wraca sama. |
| 👋 **Powitalnia** | Karta „WITAMY” z awatarem, „Jesteś Naszym N. gościem”, datą założenia konta i linkami do regulaminu, produktów i ticketów. |
| 🛡️ **Weryfikacja** | Przycisk + proste działanie (`4 + 7`), potem rola *Zweryfikowany*.<br>Bez weryfikacji widać tylko #weryfikacja.<br>Opcje: minimalny wiek konta, działanie wł./wył., cała weryfikacja wł./wył. |
| 📕 **Regulamin** | Krótki panel + **Przeczytaj Regulamin** (pełna treść z `config.rules`) + **Zgłoś Problem** (ticket pomocy). |
| 💴 **Metody Płatności** | BLIK, Przelew, PayPal, Litecoin, Inne Krypto, Paysafecard, MyPSC, Revolut – każda z prowizją, a MyPSC z kwotą minimalną.<br>Prowizja liczy się sama w tickecie. |
| 🔔 **Zaznacz Role** | Role za reakcję: Restocki, Promocje, Konkursy, Ogłoszenia, Partnerstwa.<br>Bot sam dodaje reakcje pod panelem. Kliknięcie reakcji daje rolę, odznaczenie ją zabiera. |
| 📨 **Zaproszenia** | **Licznik:** zaproszenia liczą się same, bez fałszywych kont i wyjść.<br>**Panel:** Moje Zaproszenia, Topka, Nagrody.<br>**Nagrody za progi:** 5 ➜ rola *Mikołajek*, 15 i 30 ➜ kasa do wydania (odbiór na tickecie *Odbiór Nagrody*). |
| 🤝 **Partnerstwa** | Panel z wymaganiami i przyciskiem do ticketu partnerstwa.<br>Każdy link `discord.gg` wrzucony przez *Realizatora Partnerstw* liczy się jako 1 partnerstwo. Ten sam serwer liczy się raz na `cooldownDays` dni. |
| 💰 **Rozliczenia** | Dla każdego sprzedawcy od ostatniego rozliczenia: sprzedaż, jego prowizja (%), ile oddaje sklepowi, partnerstwa × stawka.<br>Przycisk **Rozlicz** zapisuje historię, wysyła PV i log. Działa **tylko dla administracji**. |
| ⚙️ **Panel Zarządzania** | **Na żywo:** sklep otwarty/zamknięty, tickety, dzisiejszy obrót, LC.<br>**Menu:**<br>• **Sklep:** otwórz / zamknij;<br>• **Produkty:** dodaj / edytuj / usuń kategorię, podkategorię i produkt, zmień cenę i stan;<br>• **Blacklista:** dodaj / usuń;<br>• **Powiadomienia:** karta, ping, PV, restock, dzienne LC;<br>• **Weryfikacja:** działanie, wiek konta;<br>• **Statystyki** i **Odśwież Panele**.<br>Wszystko z Discorda, bez grzebania w plikach. |
| 🤖 **Automaty** | **Rangi za wydatki:** Stały Klient 50 zł / VIP Klient 200 zł / Legenda Sklepu 500 zł. Rola *Klient* przychodzi po pierwszym zakupie.<br>**Status bota** rotuje z żywymi liczbami. **Logi** wszystkiego.<br>**Restart:** bot nadrabia zaległe zamknięcia i zmiany nazw, sprząta tickety bez kanałów, a panele odświeżają się w miejscu. Przyciski działają dalej. |

## 🚀 Uruchomienie

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications ➜ **New Application** ➜ `ChristasShop`.
2. Kliknij **Bot** ➜ **Reset Token** ➜ skopiuj token.
3. Włącz **Privileged Gateway Intents** (intent to zgoda na dostęp do danych):
   - ✅ **Server Members** – weryfikacja, powitalnia, rangi, zaproszenia, kadra;
   - ✅ **Message Content** – legit check, partnerstwa, transkrypty.
4. W **General Information** ustaw ikonę bota: `assets/logo.png` (albo swoje logo).

### 2. Zaproszenie bota
```
https://discord.com/oauth2/authorize?client_id=TWOJE_ID&permissions=8&scope=bot%20applications.commands
```
⚠️ Rola bota musi być **najwyżej**, ponad wszystkimi rolami sklepu: Administracja, Sprzedawca, Realizator Partnerstw, Klient, Zweryfikowany, Blacklista, rangi, role reakcji i role za zaproszenia. Inaczej bot ich nie nada.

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
- **Sprzedawca** – osoby, które obsługują zamówienia (dostają powiadomienia, pojawiają się w Naszej Kadrze);
- **Realizator Partnerstw** – osoby, które robią partnerstwa.

> Hosting bez `npm`? Też zadziała, bo discord.js jest wbudowany w `vendor/discordjs.js`.
> Składnię wszystkich plików sprawdzisz przez `npm run check`.

## 🧩 Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | role, kategorie, kanały, uprawnienia, panele (bez dublowania) |
| `/panel typ` | admin | wysyła wybrany panel na ten kanał (15 typów) |
| `/lc top` / `/lc ustaw` | każdy / admin | topka sprzedawców i licznik LC |
| `/zaproszenia sprawdz/top/bonus/reset` | każdy / admin | zaproszenia: podgląd, topka, ręczny bonus, reset |
| `/embed` | admin | własna wiadomość w stylu bota, opcjonalnie z pingiem roli |

## 🎨 Ustawienia w `src/config.js`
- **Nazwa i wygląd:**
  - `name`, `brandText` – nazwa w tekście i stopce;
  - `brandHeader` – nazwa w nagłówku (`CHRISTɑSSHOP`);
  - `botNick` – nick bota;
  - `color` (`0xe11d2e`) i `brandEmoji` (`🎄`).

  Zmień tutaj, a nazwa zmieni się wszędzie.
- **Kanały:**
  - `setup.categories`: emotka i nazwa każdego kanału;
  - `channelPrefix` (`ǀǀ`), `channelSep` (`＼`);
  - `channelLetters`: podmiana e➜ɛ, i➜ı.
- **Produkty:** `products` (kategorie ➜ podkategorie ➜ produkty, `stan: null` = bez limitu). Najwygodniej edytować je w **Panelu Zarządzania**. Zmiany z Discorda trafiają do `data/` i mają pierwszeństwo.
- **Płatności:** `shop.methods`: nazwa, prowizja `fee` w %, kwota minimalna `min`.
- **Tickety:** `tickets.categories` (pytania z formularza, kto obsługuje), `tickets.status` i czasy automatów:
  - `noReplyMinutes`;
  - `idleHours`, `idleCloseHours`;
  - `autoCloseAfterLc`.
- **Legit check:** `legit.template` i `legit.example`.
- **Rangi:** `ranks`. **Zaproszenia:** `invites.rewards`. **Partnerstwa:** `partners`. **Rozliczenia:** `rozliczenia.prowizja`.
- **Role za reakcje:** `reactionRoles`. Dopisz kolejną, a `/setup` założy rolę i bot doda reakcję.
- **Regulamin:** `rules`. **Teksty paneli:** `texts`.

## 🖼️ Emotki, logo i banery
- **Emotki** leżą w `emotki/`. Bot przy starcie sam wgrywa je jako **emotki aplikacji** z prefiksem `cs_`, więc działają na każdym serwerze.
  - Chcesz swoje? Podmień plik w `emotki/` (ta sama nazwa) i zrestartuj bota.
  - Ręcznie: Developer Portal ➜ Twoja aplikacja ➜ **Emojis** ➜ Upload.
  - Emotkę z serwera wpiszesz w `emojis` jako `'<:nazwa:ID>'`.
- **Logo:** `assets/logo.png` (też jako emotka `emotki/logo.png` w stopce).
- **Banery:** `assets/banner-*.png`, zalecany rozmiar **1200×400**. Podmień plik na swój z tą samą nazwą i zrestartuj bota albo kliknij **Odśwież Panele**.
  Pusty wpis w `banners` = panel bez banera.

> 💡 **Reakcje w „Zaznacz Role”:** bot dodaje czerwone emotki aplikacji. Gdyby Discord nie pozwolił ich użyć, bot sam przejdzie na zwykłe emoji i role dalej działają.
