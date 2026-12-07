# ❄️ WinterCode™ – bot Discord

Bot dla **WinterCode™**: powitalnia, weryfikacja jednym kliknięciem (captcha opcjonalnie), cennik (Strony Internetowe + Boty Discord + Grafiki),
rozbudowane tickety (przejmowanie, zrealizowane, wezwania, Powiadom Developera, LC, transkrypty), opinie
i **wysyłka plików / zamówień na PV klienta**, a dane do wpłat (BLIK, przelew, PayPal, PSC, LTC) ustawiasz w panelu **Dane Płatności**.
Każdy panel ma ten sam układ: **nagłówek → separator → treść → separator → baner → separator → menu/przyciski → separator → stopka**.
Treść to zawsze **1–2 krótkie zdania** pod daną funkcję (z liczbami, kwotami i nickami w środku) – bez ścian tekstu i bez zwykłych emotek.

---

## 🚀 Odpalenie w 5 krokach

1. **Node.js 18+** – pobierz z [nodejs.org](https://nodejs.org) (wersja LTS).
2. W folderze bota wpisz:
   ```
   npm install
   ```
3. Skopiuj `.env.example` jako `.env` i wpisz:
   - `TOKEN=` → Developer Portal → Twoja aplikacja → **Bot** → **Reset Token** → skopiuj,
   - `GUILD_ID=` → prawy klik na serwer → **Kopiuj ID serwera** (najpierw włącz *Tryb dewelopera* w ustawieniach Discorda → Zaawansowane).
4. W Developer Portal → **Bot** → włącz „Privileged Gateway Intents” (intent = zgoda na odbieranie danego typu zdarzeń):
   - ✅ **Server Members Intent** – powitalnia i Nasza Kadra,
   - ✅ **Message Content Intent** – legit check, wezwania (bot widzi, że klient odpisał), transkrypty,
   - ✅ **Presence Intent** – Zarabiaj Na Statusie (bot widzi statusy). Bez niego reszta bota działa normalnie.
5. Odpal:
   ```
   npm start
   ```
   i na serwerze wpisz **`/setup`**. Gotowe 🔥

> Bez tokenu bot nie wywali się ze ścianą błędów – napisze po ludzku, czego brakuje.

### Link do zaproszenia bota
Developer Portal → **OAuth2** → **URL Generator** → zaznacz `bot` + `applications.commands` →
w uprawnieniach najprościej **Administrator** → skopiuj link na dole i otwórz.

### 🔒 Bot tylko na Twoim serwerze
- W `config.allowedGuilds` siedzi ID serwera MixCode + `GUILD_ID` z `.env`. Ktoś doda bota gdzie indziej →
  bot **od razu wychodzi**, na kanał logów leci log **„Obcy Serwer”** (nazwa, ID, właściciel), a kliknięcia z obcego serwera są olewane.
- Drugi serwer? Dopisz w `.env`: `ALLOWED_GUILDS=id1,id2`.
- Dla pewności wyłącz też **Public Bot**: Developer Portal → Twoja aplikacja → **Bot** → odznacz **Public Bot** → **Save Changes**.
  Wtedy zaprosić bota możesz **tylko Ty** (tego Discord nie pozwala przestawić botowi samemu).

### Kolejność ról ⚠️
Rola bota musi być **na samej górze** – wyżej niż wszystkie rangi z `/setup` (Właściciel, Zarząd, Developer, Support, rangi klientów…)
(Ustawienia serwera → Role → przeciągnij rolę bota na górę). Inaczej bot nie nada roli po weryfikacji ani po zakupie
i nie poprawi uprawnień rang. Bot musi mieć **Administratora**, bo sam zakłada rangę `Właściciel` z adminem.

---

## 🧱 Co robi `/setup`

Zakłada wszystko sam – odpalony drugi raz **niczego nie dubluje**. Za każdym razem **stare panele same znikają**
(też kopie i panele z innych kanałów), a w ich miejsce wskakują nowe – nic nie usuwasz ręcznie. Inne wiadomości na kanale zostają.

| Kategoria | Kanały |
|---|---|
| `❄️ヽWıntεrCodε™ • Start` | `👋ヽpowıtalnıa`, `📨ヽzaproszεnıa`, `✅ヽwεryfıkacja`, `📜ヽrεgulamın` (widzą wszyscy) |
| `❄️ヽWıntεrCodε™ • Ważnε` | `📢ヽogłoszεnıa`, `🎉ヽkonkursy`, `🏷️ヽpromocjε`, `👑ヽnasza·kadra`, `💼ヽrεkrutacja` |
| `❄️ヽWıntεrCodε™ • Zakupy` | `💸ヽcεnnık`, `🎫ヽstwórz·tıckεt`, `🖼️ヽportfolıo`, `👤ヽpanεl·klıεnta` |
| `❄️ヽWıntεrCodε™ • Lεgıtkı` | `⭐ヽopınıε→0`, `✅ヽlεgıt·chεck→0` |
| `❄️ヽWıntεrCodε™ • Społεczność` | `💬ヽczat` (pisanie + reakcje), `💡ヽpropozycjε` (pomysły klientów przez przycisk, głosy Za / Przeciw), `🚀ヽboosty` (podziękowania za boosty), `💰ヽzarabıaj·na·statusıε` (punkty za link w statusie) |
| `❄️ヽWıntεrCodε™ • Głosowε` | `🔊ヽPogadanka`, `🎧ヽPomoc`, `🔒ヽƐkıpa` (tylko ekipa) |
| `❄️ヽWıntεrCodε™ • Tıckεty Boty` / `Strony` / `Bot Custom` / `Grafiki` / `Pomoc` / `Rekrutacja` | tu lądują tickety (każdy typ w swojej kategorii) |
| `❄️ヽWıntεrCodε™ • Admınıstracja` | `📁ヽlogı`, `📄ヽtranskrypty`, `📦ヽwysyłka`, `💳ヽdanε·płatnoścı`, `🗂️ヽdodaj·portfolıo`, `🎉ヽdodaj·konkurs`, `🏷️ヽdodaj·promocję`, `🎟️ヽkody·rabatowε`, `⚙️ヽustawıεnıa·bota`, `💵ヽrozlıczεnıa`, `📨ヽpodanıa`, `💬ヽczat·εkıpy` |

Rangi: `ヽWıntεrCodε™ • Developer` itd. Styl nazw zmienisz w `config.names` – `/setup` sam przemianuje stare kanały, kategorie i rangi.

Wszystko poza `Start` widać **dopiero po weryfikacji**.

**Rangi** (od najwyższej):

| Ranga | Kto | Co może |
|---|---|---|
| **Właściciel** | właściciel serwera (dostaje ją sam) | Administrator |
| **Zarząd** | prawa ręka | bany, kicki, kanały, rangi, emotki, logi serwera, @everyone – bez admina |
| **Developer** | robi zamówienia | tickety, wiadomości, wątki, wyciszanie, nicki, przenoszenie na głosowych |
| **Support** | pomoc klientom | tickety Pomoc/Inne, wiadomości, wyciszanie |
| **Grafik** | robi grafiki (z rekrutacji) | tickety **Zakup Grafiki**, z kanałów ekipy **tylko** `💬ヽczat·εkıpy` i `💵ヽrozlıczεnıa` |
| **Boty** | inne boty | nadaje się sama, jak bot wejdzie na serwer |
| **Klient** | po pierwszym zakupie | nadaje się sama |
| **Zweryfikowany** | po weryfikacji | zwykłe pisanie i głosowe |

Zarząd, Developer i Support to **ekipa** (`config.setup.staffRoles`): widzą `Admınıstracja` i panele ekipy.

**Ikony rang** (serwer z min. 7 boostami): `/setup` sam wstawia ikonki z folderu `ikony-rang/` – korona (Właściciel), tarcza (Zarząd),
`</>` (Developer), słuchawki (Support), robot (Boty), torba (Klient), odznaka (Zweryfikowany) i diament (Booster).
Twoja własna ikona na randze **zostaje** – bot jej nie nadpisze. Chcesz inną? Podmień PNG w `ikony-rang/` (kwadrat 256×256, przezroczyste tło)
albo wyłącz: `config.setup.roleIcons.enabled: false`.
Zarząd widzi wszystkie tickety, Support – tickety Pomoc i Inne.
Panele: weryfikacja, regulamin, zaproszenia, cennik, portfolio, tickety, panel klienta, opinie, legit check, nasza kadra, rekrutacja, propozycje + dla ekipy: wysyłka, dane płatności, dodaj portfolio, dodaj konkurs, dodaj promocję, kody rabatowe, ustawienia bota.

### 🔐 Uprawnienia i ukrywanie serwera
- **Nowa osoba widzi tylko kanały ze `Start`.** Po weryfikacji dostaje `Zweryfikowany` i widzi cały serwer.
- `/setup` chowa też **Twoje stare kanały** (np. `#czat`) przed niezweryfikowanymi – Zweryfikowany i Developer je widzą.
  Kanały, które już były **prywatne** (np. `#zarząd`), zostają prywatne – bot ich nie otwiera.
- Każda ranga ma swoje uprawnienia – pełna lista w `config.setup.roles[].perms` (tabela wyżej).
- Kanały: panele = wszyscy czytają, nikt nie pisze • `💬ヽczat` = piszą i reagują • `💡ヽpropozycjε` = tylko czytają (pomysły idą przez przycisk)
  • legit check = piszą, reagują tylko istniejącymi reakcjami • głosowe = zweryfikowani • `Admınıstracja` i `🔒ヽƐkıpa` = tylko ekipa.
- Ktoś grzebał w uprawnieniach? **Odpal `/setup` jeszcze raz** – brakujące uprawnienia rang i kanałów wrócą same
  (w odpowiedzi zobaczysz, ile poprawił). Nie chcesz, żeby ruszał rangi? `config.setup.syncRolePerms: false`.
  Nie chcesz chować starych kanałów? `config.verify.hideOther: false`.

---

## ⌨️ Komendy

| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | kanały, role, panele (stare panele usuwa sam, bez dublowania) |
| `/panel typ` | admin | wysyła / odświeża dowolny panel (też Regulamin, Panel Klienta, Kadra…) na tym kanale; `Powitanie` = podgląd karty powitalnej na Tobie |
| `/cennik ustaw paczka cena` | admin | zmienia cenę bez restartu (cennik + otwarte, nieopłacone tickety przeliczą się same); `0` = wycena |
| `/cennik reset paczka` | admin | wraca cena z `config.js` |
| `/licznik co liczba` | admin | ręcznie ustawia licznik legit checków albo opinii (w nazwie kanału) |
| `/wezwij [osoba]` | Developer | wzywa klienta (kanał + PV z terminem); bez osoby = właściciel ticketu, w którym jesteś |
| `/zaproszenia [osoba]` | wszyscy | ile ktoś zaprosił (prywatnie); bez osoby = Ty |

---

## 🎫 Tickety – jak to śmiga

- Klient wybiera kategorię (Zakup Bota / Zakup Strony / Bot Custom / Zakup Grafiki / Pomoc / Inne) → formularz → kanał np. `🤖ヽbot·kuba`.
- **Zakup Grafiki** (`🎨ヽgrafıka·nick` w `Tıckεty Grafıkı`) widzi i obsługuje **tylko Grafik + Zarząd** – w tickecie wszędzie jest „Grafik”
  zamiast „Developer” (Powiadom Grafika, Dopisz Funkcje…), a działka po realizacji wpada Grafikowi do rozliczeń.
  Każdy ticket obsługują tylko rangi jego kategorii (`roles` w `config.tickets.categories`) i Zarząd.
  **Bot Custom** ma swoją kategorię `Tıckεty Bot Custom`, więc zamówienia „na wymiar” nie mieszają się z gotowymi paczkami.
- **Przypięte podsumowanie** (jak w AquaCode): klient + ile już u nas wydał, odpowiedzi z formularza, do zapłaty, status, kto obsługuje.
  Przyciski jeden pod drugim: **Zamknij Ticketa • Ustawienia Ticketa • Przejmij Ticketa**.
- W ticketach zamówień wiadomość **„Płatność”**: 1 zdanie pod wybraną metodę (np. „Zapłać `30 zł` BLIKiem na numer poniżej…”),
  potem Metoda • Numer Telefonu / Numer Konta / E-mail • Kwota • Tytuł • Status i przycisk **Skopiuj Dane**
  (prywatnie wysyła sam numer – na telefonie przytrzymujesz i kopiujesz). Po opłaceniu przycisk znika sam.
- W ticketach zamówień (Bot / Strona / Bot Custom) jest też panel **„Dopisz Funkcje”** – klient zapomniał czegoś w formularzu?
  Klika **Dopisz Funkcje**, wpisuje i gotowe: dopisek ląduje w panelu (lista z godziną), na kanale (z pingiem osoby, która przejęła ticket),
  na PV Developera, w podsumowaniu („Dopisane Funkcje”) i w logach. Max 10 dopisków (`config.tickets.extrasMax`), po realizacji przycisk się blokuje.
- Od razu pod spodem wiadomość **„Developer”** – klient klika **Powiadom Developera** i bot pinguje rolę Developer
  (albo osobę, która przejęła ticket). Cooldown 10 min, żeby nikt nie spamował.
- **Przejmij Ticketa** → kanał przenosi się do kategorii **`❄️ヽWıntεrCodε™ • Nick`** tej osoby i zmienia nazwę na **`🔒ヽnick·klient`**.
  Odprzejęcie = kanał wraca na swoje miejsce, a pusta kategoria znika sama.
  Na kanale ląduje **karta Developera** z awatarem: ile zamówień zrealizował, średnia ocena, opinie, obsłużone tickety
  i ostatnia realizacja – klient od razu widzi, kto się nim zajmuje.
- **Ustawienia Ticketa** (tylko Developer, prywatnie): Oznacz Jako Zrealizowane • Ustaw Cenę • Oznacz Jako Opłacone •
  Wezwij Klienta • Dodaj / Usuń Osobę • Transkrypt • Zamknij Ticket.
- **Oznacz Jako Zrealizowane** → kanał zmienia nazwę na **`✅ヽzrεalızowanε·klient`**, na kanale ląduje prośba o legit checka
  (z gotowym wzorem jak w AquaCode: `+rep @nick Bot Shop [30 zł] [BLIK]` + ten sam wzór zwykłą wiadomością pod spodem,
  żeby na telefonie dało się go przytrzymać i skopiować), klient dostaje PV „Zamówienie Zrealizowane” (wzór LC, Pobierz Pliki, Przejdź do ticketa), rolę **Klient**,
  a zamówienie wpada do statystyk („Wydał U Nas”).
- Klient wrzuca LC na `✅ヽlεgıt·chεck` (realizator jako `@nick` albo oznaczenie – bot rozpozna oba) → ✅, licznik w nazwie kanału +1 → **ticket zamyka się sam** →
  transkrypt HTML na `📄ヽtranskrypty` i na PV klienta + prośba o ocenę obsługi (1–5 ⭐).
- **Wezwania:** Developer wzywa klienta → ping na kanale + PV z przyciskiem „Przejdź do ticketu”.
  Klient odpisze albo kliknie **Już jestem!** → Developer dostaje ping. Brak odpowiedzi przez 24 h → ticket zamyka się sam.
- Klient milczy 24 h po odpowiedzi ekipy → przypomnienie (kanał + PV), po kolejnych 12 h ticket się zamyka.

> Discord pozwala zmienić nazwę kanału tylko **2 razy na 10 minut**. Bot ma na to kolejkę – jak przejmiesz i oddasz ticket
> 5 razy pod rząd, nazwa na chwilę „poczeka”, ale nic się nie zgubi.

Wszystkie czasy liczą się od zapisanych dat, więc **restart bota niczego nie psuje** – zaległe zamknięcia nadrobi sam.

---

## 💳 Dane Płatności (BLIK, przelew, PayPal, PSC, LTC)

Kanał `💳ヽdanε·płatnoścı` widzi tylko ekipa. Panel pokazuje każdą metodę i jej dane, a w menu masz:

- **Dodaj Dane** → wybierasz metodę → formularz pod nią:
  - **BLIK**: numer telefonu, odbiorca (np. Kamil), tytuł, opis,
  - **Przelew**: numer konta, odbiorca, tytuł, opis,
  - **PayPal**: e-mail, odbiorca, tytuł, opis,
  - **Paysafecard**: co ma zrobić klient, opis,
  - **LTC**: adres portfela, sieć, opis.
- **Edytuj Dane** → ten sam formularz, już wypełniony.
- **Usuń Dane** → metoda wraca do „poda Developer na tickecie”.
- **Podgląd** → karta dokładnie tak, jak zobaczy ją klient.

Bot sam sprawdza dane: BLIK musi mieć 9 cyfr (`+48 600100200` → `600 100 200`), konto 26 cyfr formatuje się samo,
PayPal musi być e-mailem, a adres LTC musi zaczynać się od `L`, `M` albo `ltc1`. W tytule `{id}` zamienia się na ID ticketu.

**Na tickecie:** klient wybiera metodę w formularzu, a karta **Płatność** przychodzi z tymi danymi i przyciskiem
**Skopiuj Dane** (sam numer / adres). Zmienisz dane w panelu → karty w otwartych ticketach **podmienią się same**.
Ticket bez płatności w formularzu (np. Pomoc)? **Ustawienia Ticketa → Wyślij Dane Płatności** → wybierasz metodę i karta leci na kanał.

Nowa metoda (np. USDT)? Dopisz ją w `config.payments` z własnymi `fields` – panel i formularz zrobią się same.

---

## 📦 Wysyłka na PV (pliki botów i zamówienia)

Kanał `📦ヽwysyłka` widzi tylko ekipa. Klikasz **Wyślij Na PV** → w okienku:
**klient** (wybierasz osobę) → **co wysyłasz** (paczka z cennika albo *Inne*) → **pliki** (do 10 szt.) i/lub **link** → opcjonalnie **wiadomość**
(np. „Token wpisz w .env, potem /setup”).

Klient dostaje na PV kartę **Twoje Zamówienie**: nazwa paczki, ID jego ostatniego zamówienia (jeśli jest), Twoja wiadomość,
pliki do pobrania i przycisk **Pobierz** (jak dałeś link). Jak ma otwarty ticket – tam też wpada info, że paczka poszła.
Panel sam liczy wysłane paczki i pokazuje ostatnią, a każda wysyłka ląduje w logach.

- Limit plików to **10 MB na wysyłkę** (limit Discorda dla botów) – większe rzeczy wrzuć na dysk i daj **link**.
  Limit zmienisz w `config.shipping.maxMB`.
- Klient ma zablokowane PV? Bot powie Ci to od razu i niczego nie zapisze.
- W tym panelu są **tylko Twoje emotki** (wc_), zero zwykłych.

---

## 👤 Panel Klienta

Kanał `👤ヽpanεl·klıεnta`: **1 zdanie + menu** – cała rozpiska dopiero po wybraniu opcji (prywatnie):

- **Moje Statystyki** – Wydane U Nas, Zamówienia, Pierwsze i Ostatnie Zamówienie, Miejsce W Topce, Opinie, Tickety
  (każde w osobnym wierszu, z Twoim awatarem).
- **Historia Zamówień** – każde zamówienie osobno (numer, kwota, data, kto realizował), po 3 na stronę ze strzałkami.
- **Topka Klientów** – top 10 (korona / medal / gwiazdka dla podium) + Twoje miejsce.
- **Przenieś Dane** – zmiana konta: na starym **Wygeneruj Klucz** (`WC-XXXX-XXXX`, ważny 24 h, widać go tylko raz),
  na nowym **Użyj Klucza** → zamówienia i ranga Klient przechodzą same, stare konto zostaje czyste. Wszystko leci do logów.

Ranga **Klient** nadaje się sama po pierwszym **Oznacz Jako Zrealizowane**. Klient wyjdzie i wróci na serwer? Ranga **wraca sama**.

---

## 📜 Regulamin

- `📜ヽrεgulamın` widać **przed weryfikacją**. Każda zasada to 1 linijka z własną emotką – zmieniasz je w `config.rules`.

---

## 💡 Propozycje

- Na `💡ヽpropozycjε` jest panel z przyciskiem **Dodaj Propozycję** – kanał jest tylko do czytania, pomysły idą przez okienko (tytuł + opis).
- Dodają **tylko Klienci** (i ekipa). Ta sama osoba – raz na 30 min.
- Każdy pomysł to karta: tytuł, opis, autor z awatarem i przyciski **Za / Przeciw** (1 głos na osobę, drugi klik = cofnięcie).
- Ekipa klika **Zarządzaj** → **Przyjmij / Odrzuć / Wróć Do Głosowania / Usuń** + komentarz.
  Po decyzji głosowanie się zamyka, a autor dostaje PV ze statusem i przyciskiem do karty.
- Panel sam wraca na dół kanału. **Kto dodaje i co ile** zmienisz z Discorda: `⚙️ヽustawıεnıa·bota` → **Propozycje**. Teksty → `texts.ideas`.

---

## 📨 Zaproszenia

- Bot sam liczy, **kto kogo zaprosił**. Na `📨ヽzaproszεnıa` leci krótka info: kto wbił, kto zaprosił i ile ma zaproszeń.
- Liczą się **tylko prawdziwe** – konto młodsze niż 7 dni = fałszywe, a jak ktoś wyjdzie, zaproszenie spada.
  Powrót tej samej osoby nie liczy się drugi raz.
- Panel: **Moje Zaproszenia** (zaproszenia, ostatnie 24 h i 7 dni, wyszli, fałszywe, bonus, miejsce w topce + lista ostatnio zaproszonych ze statusem),
  **Mój Link** (bot robi Ci stały link) i **Topka Zaproszeń**.
- **Nagrody i bonusy z Discorda** – `⚙️ヽustawıεnıa·bota`:
  - **Dodaj / Usuń Nagrodę Za Zaproszenia** – np. ranga za 5 zaproszeń. Kto już ma tyle, dostaje ją od razu.
  - **Bonus Zaproszeń** – dodaj / odejmij komuś zaproszenia (np. za konkurs), `0` = zeruje.
  - **Zaproszenia** – od ilu dni konto jest „prawdziwe”, ile osób w topce.
- Bot potrzebuje uprawnienia **Zarządzanie serwerem** (ma Administratora, więc śmiga). Ustawienia → `config.invites`, teksty → `texts.invites`.

---

## 🖼️ Portfolio

- `🗂️ヽdodaj·portfolıo` (tylko ekipa) → menu **Dodaj / Edytuj / Usuń Realizację**.
  W okienku: **nazwa projektu**, **paczka** z cennika, **opis**, **link** (opcjonalnie) i **zdjęcie** (PNG / JPG / GIF / WebP, do 8 MB).
- Każda realizacja to osobna karta na `🖼️ヽportfolıo`: nazwa w nagłówku, opis, paczka, data, zdjęcie
  i przyciski **Zobacz** (link) + **Zamów Podobny** (od razu formularz ticketu na tę paczkę).
- Realizacja wpada też do cennika – karta paczki pokazuje **Portfolio (X)**.
- **Edycja** podmienia tę samą kartę (puste pole zdjęcia = zostaje stare), **usunięcie** kasuje kartę i zdjęcie.
- Zdjęcia bot trzyma u siebie w `data/portfolio/` – linki z Discorda wygasają, a tak portfolio nie zniknie.
  Limit zdjęcia zmienisz w `config.portfolio.maxImageMB`.

---

## 🎉 Konkursy

- `🎉ヽdodaj·konkurs` (tylko ekipa) → menu **Nowy Konkurs / Zakończ Teraz / Losuj Ponownie / Usuń Konkurs**.
- **Nowy Konkurs** → okienko: nagroda, czas (`30m`, `12h`, `3d`, `1tyg` – sama liczba = godziny), ilu zwycięzców,
  kto może dołączyć (**Wszyscy** albo **Tylko Klienci**) i opcjonalny opis.
- Karta ląduje na `🎉ヽkonkursy` + ping @everyone (znika po 3 s). Klient klika **Dołącz** – drugi klik = wypisanie.
  Licznik uczestników na karcie odświeża się sam.
- **Losowanie jest automatyczne** o czasie – też po restarcie (bot liczy od zapisanej daty). Kto wyszedł z serwera
  albo nie ma już rangi Klient, nie wygra.
- Wyniki: karta zmienia się na „zakończony” ze zwycięzcami, na kanale leci **„Mamy zwycięzców!”** z przyciskiem
  **Odbierz Nagrodę** (→ tickety), a zwycięzcy dostają PV.
- **Losuj Ponownie** – nowi zwycięzcy bez tych, co już wygrali (np. ktoś się nie zgłosił).
- **Konkurs Cykliczny** – np. „Rabat 20%” co `7d`, trwa `1d`. Pierwszy startuje od razu, kolejne **same** (też po restarcie).
  **Zatrzymaj Cykliczny** – kolejne już nie ruszą, trwający leci do końca.
- Ustawienia → `config.giveaways` (ping, max zwycięzców, max dni, PV do zwycięzców), teksty → `texts.giveaways`.

---

## 🏷️ Promocje

- `🏷️ヽdodaj·promocję` – promki dodaje i kończy **tylko Właściciel i Zarząd** (`config.promos.roles`).
- **Nowa Promocja** → okienko: nazwa, rabat w % (max 90), na co (**Wszystko**, cała kategoria albo jedna paczka),
  czas i opcjonalnie start później (np. `2h` = rusza za 2 godziny).
- Start i koniec **same o czasie** (też po restarcie). Na start: ogłoszenie na `🏷️ヽpromocjε` + ping,
  cennik i karty paczek pokazują `~~30 zł~~ 24 zł` z rabatem i czasem do końca.
- Otwarte, nieopłacone tickety **przeliczają się same**. Ticket założony w trakcie promki **trzyma niższą cenę**,
  nawet jak promka się skończy.
- Na koniec ogłoszenie zmienia się na **„zakończona”**, a ceny wracają same. **Zakończ Promocję** w menu kończy ją od razu
  (zaplanowana = odwołana).
- Kilka promek na jedną paczkę? Liczy się **najwyższy rabat**.
- **Promocja Cykliczna** – np. „Weekendowa Promka” `-15%` co `7d`, trwa `2d`. Wraca sama, **Zatrzymaj Cykliczną** ją wyłącza.
- Ustawienia → `config.promos`, teksty → `texts.promos`.

---

## 🎟️ Kody Rabatowe

- `🎟️ヽkody·rabatowε` – kody dodaje **Właściciel i Zarząd** (`config.codes.roles`) → **Nowy Kod / Lista Kodów / Kod Powitalny / Usuń Kod**.
- **Nowy Kod** → okienko: kod (np. `ZIMA10`), rabat (`10%` albo `15 zł`), na co (wszystko / kategoria / paczka),
  limit użyć i ważność (`7d`, `12h` – puste = bez końca).
- Klient w tickecie klika **Kod Rabatowy** (przy płatności) i wpisuje kod → **cena przelicza się sama** (też na promkę).
  Cena ustalana później? Rabat odejmie się sam, jak Developer ustawi kwotę.
- Jeden kod = jedno zamówienie na osobę. Użycie liczy się po **opłaceniu** – zamknięty nieopłacony ticket oddaje kod.
- **Kod Powitalny** – włączasz w panelu: po weryfikacji każdy nowy dostaje na PV jednorazowy kod (np. `-10%` na 48 h).
  Tylko raz i tylko ktoś, kto jeszcze nic nie zamówił.

---

## 🚀 Nagrody Za Boosty

- Ktoś zboostuje serwer → na `🚀ヽboosty` leci podziękowanie (boosty serwera, poziom, nagroda),
  a booster dostaje **rangę** i **kod rabatowy na PV** (jednorazowy, tylko dla niego).
- Koniec boosta → ranga znika sama (możesz to wyłączyć).
- Wszystko ustawiasz w `⚙️ヽustawıεnıa·bota` → **Nagrody Za Boosty**: tak / nie, ranga, % kodu, ile dni ważny.
- Restart nie dziękuje drugi raz – bot pamięta, kto już boostuje.

---

## 💰 Zarabiaj Na Statusie

- Ktoś wpisze link serwera w **status na Discordzie** → co minutę wpadają mu **punkty** (domyślnie `10 pkt / godz.`)
  i ranga **Promotor**. Link zniknie albo ktoś wyjdzie offline → punkty stoją, ranga znika sama.
- Link bierze się sam: Twój **vanity** (`.gg/nazwa`), a jak go nie ma – bot robi stałe zaproszenie. Chcesz inny tekst? Ustaw go w panelu.
- Panel `💰ヽzarabıaj·na·statusıε`: **Moje Punkty**, **Wymień Punkty** (punkty → jednorazowy **kod rabatowy** na PV,
  działa tylko u tej osoby, wpisuje go w tickecie), **Topka Promotorów**.
- Wymaga **Presence Intent**: Developer Portal → Twoja aplikacja → **Bot** → Privileged Gateway Intents → **Presence Intent** → Save.
  Bot sam sprawdza przy starcie, czy jest włączony – jak nie, pisze to w konsoli i działa dalej bez statusów.
- Ustawienia: `⚙️ヽustawıεnıa·bota` → **Zarabiaj Na Statusie**.

---

## 💵 Rozliczenia Ekipy (Developerzy i Graficy)

- **Oznacz Jako Zrealizowane** w tickecie → osoba, która **przejęła ticket**, dostaje swoją **działkę** (domyślnie `70%` kwoty)
  na saldo + PV „Wpadło X za zlecenie”. Ten sam ticket nigdy nie liczy się dwa razy.
- Panel `💵ヽrozlıczεnıa` (ekipa + Grafik – `config.devPay.workers`): **Moje Zarobki** (do wypłaty, ten miesiąc, łącznie, wypłacone, zlecenia),
  **Poproś O Wypłatę** (metoda + dane – widzi je tylko Zarząd), **Historia**, **Topka Ekipy**.
- **Panel Zarządu** (Właściciel i Zarząd): **Prośby O Wypłatę** (Wypłacono / Odrzuć → PV do developera),
  **Rozlicz Osobę** (Wypłać Całość, Korekta Salda +/-, Ustaw Działkę – np. `0%` dla właściciela), **Ustawienia Rozliczeń**
  (domyślna działka, minimalna wypłata). Wszystko leci też do logów.

---

## ⚙️ Ustawienia Bota (bez wchodzenia na hosting)

`⚙️ヽustawıεnıa·bota` (Właściciel i Zarząd) – zmiany działają **od razu**, bez restartu i bez edycji plików:

| Opcja | Co zmienia |
|---|---|
| **Nagrody Za Boosty** | podziękowania, ranga, kod na PV |
| **Dodaj / Usuń Nagrodę Za Zaproszenia** | ranga za X prawdziwych zaproszeń |
| **Bonus Zaproszeń** | dodaj / odejmij komuś zaproszenia |
| **Zaproszenia** | fałszywe konto (dni), ile osób w topce |
| **Propozycje** | tylko klienci czy wszyscy, co ile minut |
| **Zarabiaj Na Statusie** | tak / nie, co wpisać w status, punkty za godzinę, nagrody (`100=5, 250=10`), ranga |
| **Rekrutacja** | które stanowiska są otwarte (żadne = rekrutacja zamknięta), co ile dni można złożyć kolejne podanie |

Konkursy i promki (też cykliczne) ustawiasz na `🎉ヽdodaj·konkurs` i `🏷️ヽdodaj·promocję`, kody na `🎟️ヽkody·rabatowε`.
To, co zmienisz na Discordzie, zapisuje się w `data/settings.json` i wygrywa z `config.js`.

---

## 💼 Rekrutacja

- Panel na `💼ヽrεkrutacja`: klient wybiera stanowisko (**Developer / Pomocnik / Grafik**) → formularz (wiek, doświadczenie, portfolio, czas, dlaczego on).
- Otwiera się **prywatny ticket** `💼ヽrεkrutacja·nick` w kategorii `Tıckεty Rεkrutacja` – widzi go tylko kandydat i Zarząd (dostaje ping).
  W środku przypięte podanie: dane kandydata z awatarem, wszystkie odpowiedzi i przyciski **Przyjmij Do Zespołu / Odrzuć Podanie**.
- Na `📨ヽpodanıa` (ekipa) ląduje karta podania z tymi samymi przyciskami i linkiem do ticketa.
- **Przyjmij** → ranga sama (Developer → `Developer`, Pomocnik → `Support`, Grafik → `Grafik`), kanał zmienia się na `✅ヽprzyjęty·nick`, kandydat dostaje PV.
  **Odrzuć** → okienko z powodem, kanał `❌ヽodrzucony·nick`, powód leci na PV. Decyzje podejmuje tylko Właściciel i Zarząd.
- Jedno podanie naraz + odstęp między podaniami (domyślnie `7 dni`). Stanowiska otwierasz / zamykasz w **Ustawieniach Bota → Rekrutacja**,
  pytania i role zmienisz w `config.recruitment`.

---

## 👑 Nasza Kadra

- Panel na `👑ヽnasza·kadra` to **1 zdanie + menu** z ekipą – bot sam zbiera ją z rang **Właściciel**, **Zarząd**, **Developer**, **Support**
  (kolejność w `config.team.roles`).
- Dasz komuś rangę ekipy albo ją zabierzesz → menu **odświeża się samo** (po kilku sekundach).
- Rozpiska dopiero **po wybraniu osoby** (prywatnie): ranga, awatar, zrealizowane zamówienia, średnia ocena, oceny,
  opinie, obsłużone tickety i ostatnia realizacja. Wszystko liczy się samo z zamówień, opinii i ocen ticketów.
- Wymaga włączonego **Server Members Intent** (Developer Portal → Bot → Privileged Gateway Intents).

---

## ✏️ Co gdzie zmienić (`src/config.js`)

- **Ceny i paczki** → `products` (Bot Exchange 40, Bot Shop 30, Community / Auto MM / Pullki 40, Custom = wycena;
  strony = wycena). Opisy funkcji do „Wszystkie funkcje” → `features`.
- **Dane do płatności** → najprościej w panelu **Dane Płatności** na serwerze. W `payments` zmienisz pola formularza (`fields`),
  zdanie nad danymi (`info`, `{kwota}` wstawi się samo) i `copy: false` (chowa „Skopiuj Dane”).
- **Portfolio** paczki → w produkcie `portfolio: [{ nazwa, opis, obraz: 'https://…', link: 'https://…' }]` – przycisk pojawi się sam.
- **Rangi** → nazwy i kolory w `setup.roles`, kto jest ekipą → `setup.staffRoles`.
- **Regulamin** → `rules` (1 zasada = 1 linijka z własną emotką).
- **Ikonki wierszy danych** → `IKONY` w `src/style/ui.js` – każdy wiersz („Wydane U Nas”, „Zamówienia”, „Kwota”…) dostaje
  swoją emotkę po etykiecie. Zasada: **jedna wartość = jeden wiersz**, nic nie sklejamy w jednej linii.
- **Czasy ticketów** → `tickets` (wezwanie 24 h, przypomnienie 24 h, auto-zamknięcie po LC itd.).
- **Nazwy po przejęciu / realizacji** → `tickets.claim` (`{emoji}ヽ{marka} • {staff}`, `🔒ヽ{staff}·{klient}`, `✅ヽzrεalızowanε·{klient}`).
- **Weryfikacja** → `verify`: domyślnie jedno kliknięcie jak w AquaCode. `captcha: true` włącza kod z obrazka
  (długość kodu, próby, blokada), do tego min. wiek konta i `hideServer`.
- **Opinie** → `reviews` (cooldown, tylko klienci, reakcja 💙, 3 oceny).
- **Separator** → `sep: '︲'` (jak wolisz styl AquaCode – wpisz `'ˈ'`). **Kolor** → `color`.
- **Wszystkie teksty** → `texts` – po 1–2 zdania, luźno, po polsku. `{kwota}`, `{user}`, `{czas}` itd. bot podmienia sam.

Po zmianie configu zrób restart – panele na serwerze **przemalują się same**.

---

## 🖼️ Emotki i banery

- Emotki w kolorach WinterCode są w folderze `emotki/`. Przy starcie bot **sam wgrywa je jako emotki aplikacji**
  (Developer Portal → Twoja aplikacja → **Emojis**) z prefiksem `wc_` – działają na każdym serwerze, nic nie musisz klikać.
  Chcesz podmienić ikonkę? Wrzuć nowy PNG o tej samej nazwie do `emotki/` (kwadrat, 128×128, przezroczyste tło),
  usuń starą emotkę w Developer Portal i zrób restart.
- Banery są w `assets/` jako lekkie **WebP** (`banner-powitalnia`, `-weryfikacja`, `-cennik`, `-boty`, `-strony`, `-tickety`, `-opinie`, `-legit`, `-konkurs`, `-promocja`, `-propozycje`, `-zaproszenia`, `-rekrutacja` …).
  Zalecany rozmiar **1200×400 px**. Własny baner może być PNG, JPG albo WebP – wpisz ścieżkę w `config.banners`. Możesz też wpisać link `https://…` w `config.banners`. Pusty = sekcja bez banera.

- `assets/logo.jpg` (512×512) – logo do wgrania jako awatar bota (Developer Portal → **Bot** → ikonka).
- **Opis bota** („O mnie” na profilu) bot ustawia **sam** przy starcie – z Twoimi emotkami `wc_`. Zmienisz go w `config.about`
  (1 linijka = `[emotka, tekst]`, max 400 znaków). Bot rusza opis tylko wtedy, gdy tekst w configu się zmienił.

---

## 🪶 Wgrywanie na hosting

Paczka jest odchudzona (banery WebP, mniejsze logo, bez `node_modules`). Wgrywasz cały folder **bez** `node_modules` –
hosting sam zrobi `npm install` (albo wpisz to w konsoli). Nie ma jak zrobić `npm install`? Bot weźmie wbudowany
`vendor/discordjs.js` – wtedy wystarczy samo `npm start`.

---

## 🧪 Sprawdzenie składni

```
npm run check
```

## 📁 Dane

Wszystko zapisuje się w folderze `data/` (tickety, opinie, LC, zamówienia, weryfikacja, konkursy, promocje, propozycje, zaproszenia, kody, boosty, ustawienia, punkty za status, rozliczenia). **Nie usuwaj go** przy aktualizacji –
podmieniaj tylko `src/`, `assets/` i `emotki/`.
