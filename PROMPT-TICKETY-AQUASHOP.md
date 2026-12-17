# 💧 PROMPT DLA CLAUDE CODE – SYSTEM TICKETÓW AQUASHOP™ (STYL BEARSHOP™)

> **Jak tego użyć:**
> 1. Wklej całość na początku rozmowy z Claude Code albo zapisz jako `CLAUDE.md` w folderze bota.
> 2. Potem napisz: „zrób tickety” (nowy bot) albo „dodaj tickety do mojego bota” (istniejący).
>
> **Układ 1:1 jak tickety BearShop™** (kolejność, separatory, nagłówki, ikonki w wierszach, przyciski, baner, stopka).
> **Słowa własne** – sens ten sam, ale nie przepisujesz tekstów BearShopa słowo w słowo. Marka to **AquaShop™**.
> Podgląd wzorcowy: folder `podglad-tickety-aquashop/` (4 PNG).

---

## 0. CO BUDUJESZ I ZASADY NAD WSZYSTKIMI

Budujesz **kompletny system ticketów** dla sklepu **AquaShop™**. Działa od razu po `/setup` i nic nie jest na pół gwizdka:
- **start:** panel, kategorie, formularze;
- **ticket:** podsumowanie z awatarem, przyciski jeden pod drugim, ustawienia, przejmowanie;
- **automaty:** powiadomienia, przypomnienia;
- **koniec:** zamykanie z powodem, transkrypt HTML, logi, PV.

1. **Układ 1:1 BearShop™, słowa swoje.** Szkielet z sekcji 1a – w każdej wiadomości, bez wyjątków.
2. **Mało gada, dużo działa.** Zdanie max 12 słów. Panel = zaczepka na górze + „Wybierz…” na dole. Odpowiedź = 1 zdanie.
3. **Zero wpadek.** Wszystko działa po restarcie, każdy błąd ma luźny komunikat, uprawnienia sprawdzane przy każdym kliknięciu.
4. **Wszystkie teksty piszesz sam** i wstawiasz do bota. Zero `// TODO`, zero „tu wpisz”.

---

## 1. MARKA I STAŁE

| Co | Wartość |
|---|---|
| Nazwa | `AquaShop™` |
| W tekście i stopce | `AquɑShop™` (lekka stylizacja) |
| W nagłówku | `AQUASHOP™` (zwykłe wielkie litery) |
| Emotka marki (nagłówek, placeholder) | `💧` |
| Kolor akcentu | `#00B4D8` (morski błękit) – pasek, ikony, banery |
| Prefiks emotek aplikacji | `aq_` |
| Nick bota | `AquɑShop™ ヽ Bot` |
| Waluta / strefa | PLN • Europe/Warsaw |

**Stylizacja liter** (mapa w configu):
- kanały, kategorie, role: `e→ε`, `i→ι`, `t→т` (np. `ヽAquɑ Shop™ • Sprzεdawca`);
- **tytuły w nagłówkach: zwykłe WIELKIE litery**, między słowami 2 spacje (`PODSUMOWANIE  TICKETA`) – jak w BearShop;
- polskie litery zostają.

**Emotki (custom, wgrywane same jako emotki aplikacji z folderu `emotki/`):**
`aq_logo, aq_ticket, aq_koszyk, aq_pomoc, aq_narzedzie, aq_uscisk, aq_paczka, aq_osoba, aq_info, aq_karta, aq_sluchawki,
aq_strzalki, aq_zamknij, aq_zebatka, aq_klodka, aq_odklodka, aq_dzwonek, aq_zegar, aq_check, aq_krzyzyk, aq_plus, aq_minus,
aq_pieniadze, aq_olowek, aq_lista`.
- Ikony jak w BearShop: zaokrąglony kwadrat w kolorze `#00B4D8` (półprzezroczysty) + płaski symbol w środku, 128×128.
- `aq_strzalki` (»») to **ikona każdego wiersza danych** i każdego szarego wezwania.
- Brak PNG-ów → wygeneruj je sam. Brak emotki → helper `e()` daje Unicode w ramce `` `🎫` ``.

---

## 1a. SZKIELET KAŻDEJ WIADOMOŚCI (wzór BearShop™ ze screenów)

**Wiadomość na kanale (panel, podsumowanie, komunikat):**
```
[ping – tylko w podsumowaniu ticketu: zwykły tekst NAD ramką]
┃ NAGŁÓWEK  # ```<wcięcie>💧 ˈ AQUASHOP™  ×  TYTUŁ```
┃ ───────── separator
┃ TREŚĆ     cytaty / sekcje (każda sekcja oddzielona separatorem)
┃ ───────── separator
┃ INTERAKCJA menu albo przyciski (jeden pod drugim)
┃ ───────── separator
┃ BANER     tylko panel „Stwórz Ticket” i podsumowanie ticketu
┃ ───────── separator
┃ STOPKA    -# <:aq_logo:ID> © 2026 AquɑShop™ × Sekcja
```
- **Nagłówek ma KAŻDA wiadomość na kanale**, nawet mały komunikat (POWIADOMIENIE, TICKET PRZEJĘTY, ZAMYKANIE TICKETA).
- **Wcięcie nagłówka:** 14 spacji przed `💧` (`style.headerPad`). Na telefonie emotka ląduje sama w 1. linii po prawej, reszta niżej – jak w BearShop.
- **Prywatne (ephemeral) i logi:** mały nagłówek w zwykłym bloku kodu ```` ```💧 ˈ AQUASHOP™ × TICKET UTWORZONY``` ```` + separator + treść + stopka. Bez banera.
- **Separator między KAŻDĄ częścią.** Brak części → pomijasz ją razem z jej separatorem.
- **Wiersz danych:** `> <:aq_strzalki:ID> ˈ **Etykieta:** \`wartość\`` – etykieta Title Case, wartość w pigułce, wzmianki bez pigułki.
- **Nagłówek sekcji** (w podsumowaniu i logach): `### <ikona> ˈ Informacje O Użytkowniku:` poza cytatem, wiersze pod nim w cytacie.
- **Zdanie z ikoną:** `> <ikona> ˈ **Pogrubione** słowa i __podkreślone__ miejsca.` Szare wezwanie: `> -# <:aq_strzalki:ID> ˈ **Wybierz**… __**poniżej**__!`
- **Przyciski:** szare (Secondary), `<ikona> ˈ Tekst`, każdy w swoim rzędzie (jeden pod drugim).
- **Placeholder menu:** `💧 ˈ Wybierz Kategorię Ticketa...` (Title Case). Opcje: inna ikona przy każdej, `ˈ Nazwa`, bez opisów.

---

## 2. STACK I PLIKI

Node.js 18+ • discord.js v14 (najnowszy) • **Components V2** (bez `EmbedBuilder`) • MongoDB + Mongoose • dotenv.
```
src/
├─ config.js            sekcja tickets: kategorie, pytania, role, czasy, teksty
├─ style/ui.js          JEDYNE miejsce budujące wygląd (naglowek, maly, wiersz, sekcja, cta, select, button, modal, stopka)
├─ style/symbols.js     stylizacja nazw kanałów / kategorii
├─ modules/tickets.js   panel, formularze, tworzenie, przyciski, ustawienia, automaty (tick), zamykanie
├─ transcript.js        transkrypt HTML
├─ logs.js              log(guild, 'tickety', tytuł, wiersze, { files })
└─ db/models/Ticket.js  + Counter.js (numeracja)
```
Stałe `customId` (działają po restarcie):
| ID | Co robi |
|---|---|
| `tk:open` | menu z kategoriami |
| `tk:form:<typ>` | modal z formularzem |
| `tk:close` → `tk:closeM` | zamykanie z powodem |
| `tk:set` → `tk:opt` | ustawienia ticketu |
| `tk:claim` | przejmij / odprzejmij |
| `tk:notify` | powiadom sprzedawców / support |
| `tk:osoba:dodaj` / `tk:osoba:usun` | dodaj / usuń osobę |
| `tk:cenaM` | ustaw cenę |
| `tk:przenies` | zmień kategorię |
| `tk:realM` | zrealizowano |

---

## 3. PANEL „STWÓRZ TICKET” (kanał `🎫ヽsтwórz·тιckεтa`)

Wzór BearShop: **zaczepka na górze, szare „Wybierz…” na dole, menu pod spodem.** Nic więcej w treści.
~~~
# ```              💧 ˈ AQUASHOP™  ×  STWÓRZ  TICKET```
─────────
> <:aq_koszyk:ID> ˈ **Chcesz coś kupić** albo **szukasz pomocy** u __administracji__? A może __Twój produkt przestał działać__ i chcesz go **wymienić**? Albo **masz inną sprawę**?

> -# <:aq_strzalki:ID> ˈ **Wybierz** kategorię z menu __**poniżej**__, a my **ogarniemy resztę**!
─────────
[ 💧 ˈ Wybierz Kategorię Ticketa... ▼ ]
   <:aq_koszyk:ID>    ˈ Zakup Produktu
   <:aq_pomoc:ID>     ˈ Potrzebuję Pomocy
   <:aq_narzedzie:ID> ˈ Reklamacja
   <:aq_uscisk:ID>    ˈ Współpraca
   <:aq_paczka:ID>    ˈ Inna Sprawa
─────────
[BANER: Stwórz ticket]
─────────
-# <:aq_logo:ID> © 2026 AquɑShop™ × Panel Ticketów
~~~
- Po wyborze bot od razu pokazuje modal, a potem **resetuje menu** na panelu (`i.message.edit` z tymi samymi komponentami).
  Dzięki temu da się wybrać tę samą kategorię jeszcze raz.
- Panel odświeża się sam po restarcie i zmianie configu (edycja wiadomości, bez dublowania).

---

## 4. FORMULARZE (modal, max 5 pól, etykiety Title Case, placeholder = przykład)

| Kategoria | Tytuł modala | Pola |
|---|---|---|
| 🛒 Zakup Produktu | `Zamówienie` | `Produkt` (np. Spotify Premium 1m) • `Ilość` (**domyślnie wpisane `1`**) • `Metoda Płatności` (**select**, placeholder „Wybierz, czym płacisz”) • `Kod Rabatowy (opcjonalnie)` („Masz kod? Wpisz go tutaj...”) |
| ❓ Potrzebuję Pomocy | `Pomoc` | `Opisz Problem` (akapit) • `Numer Zamówienia (opcjonalnie)` (np. Kq7TzR2mWx) |
| 🔧 Reklamacja | `Reklamacja` | `Numer Zamówienia` • `Co Nie Działa?` (akapit) • `Link Do Screena (opcjonalnie)` |
| 🤝 Współpraca | `Współpraca` | `Link Do Serwera` • `Ilość Osób` • `Co Proponujesz?` (akapit) |
| 📦 Inna Sprawa | `Inna Sprawa` | `Opisz Sprawę` (akapit) |

Szczegóły:
- **Modale budujesz przez `LabelBuilder`:**
  - tekst: `setTextInputComponent` (domyślna wartość: `.setValue('1')`);
  - wybór z listy: `setStringSelectMenuComponent`;
  - osoba: `setUserSelectMenuComponent`.

  Wartości odczytujesz jednym helperem `wartosc(i, id)`, który najpierw próbuje select, potem tekst.
- **Kod Rabatowy:**
  - jest moduł kodów → sprawdź kod i przelicz cenę; zły kod = luźny błąd w 1 zdaniu;
  - nie ma modułu → kod idzie do podsumowania jako info dla sprzedawcy; puste pole = `Brak`.
- **Cena przy zakupie:**
  - produkt znaleziony w cenniku → cena × ilość + prowizja metody;
  - nie ma produktu → cenę ustawi zespół w „Ustawieniach”.
- **Walidacja z luźnym błędem w 1 zdaniu:**
  - ilość to liczba 1–100: „Ups! **Ilość** wpisz jako __liczbę__.”;
  - link to `https://…`;
  - minimum metody płatności: „Ta metoda działa __od__ `30.00 PLN`!”.

---

## 5. TWORZENIE TICKETU

**1. Sprawdzenia, zanim otworzysz modal.** Każde daje 1 zdanie, prywatnie:
| Sytuacja | Odpowiedź |
|---|---|
| Ma już 2 otwarte (`maxOpen`) | „Spokojnie, **już masz** ticket #kanał!” |
| Jest na black liście (jeśli moduł jest) | „Jesteś na **__Black Liście__** - tickety są dla Ciebie **zablokowane**.” |
| Sklep zamknięty (zakup) | „Sklep jest **chwilowo zamknięty**! Wróć __później__.” |
| Cooldown 60 s | „Wolniej! Możesz znowu <t:…:R>.” |
| Brak kategorii (brak /setup) | „Tickety **nie są jeszcze ustawione** - administracja musi wpisać __/setup__.” |

**2. Kanał:**
- **nazwa:** `🛒⠀•⠀nick` – emoji typu, wokół `•` znak `⠀` (U+2800);
- **nick:** username klienta małymi literami, tylko `a-z0-9_` (kropki wylatują: `kuba.gracz` → `kubagracz`), max 20 znaków;
- **typy:** 🛒 zakup • ❓ pomoc • 🔧 reklamacja • 🤝 współpraca • 📦 inne.

**3. Kategoria (każdy typ ma swoją):**
- nazwy: `💧 ヽ Aquɑ Shop™ • Zamówιεnιa!`, `• Pomoc!`, `• Rεklamacjε!`, `• Współpraca!`, `• Innε!`;
- limit Discorda to 50 kanałów na kategorię, więc bot sam zakłada kolejną (`• Zamówιεnιa! #2`).

**4. Uprawnienia:**
- `@everyone` nie widzi kanału;
- klient: widzi, pisze, wysyła pliki, czyta historię;
- role działu z configu: widzą i piszą;
- bot: zarządza kanałem.

| Typ | Role działu (ping nad podsumowaniem) |
|---|---|
| Zakup | Sprzedawca (+ Administracja widzi bez pingu) |
| Pomoc / Inne | Support |
| Reklamacja | Support |
| Współpraca | Administracja |

**5. Kod i numer:**
- `kod` = 10 losowych znaków `A-Za-z0-9` (`Kq7TzR2mWx`), unikalny indeks; przy kolizji losujesz jeszcze raz;
- `numer` z atomowego `Counter`.

**6. Podsumowanie ticketu** (sekcja 6): bot je wysyła i **przypina**, a zaraz pod nim **Powiadomienie** (sekcja 8.1).

**7. Klient dostaje prywatnie:** mały nagłówek `TICKET UTWORZONY` + „**Gotowe!** Twój ticket czeka __tutaj__ #kanał” + stopka.

**8. Log** `TICKET OTWARTY`.

---

## 6. PODSUMOWANIE TICKETU (pierwsza wiadomość w kanale, przypięta)

~~~
@ヽAquɑ Shop™ • Sprzεdawca | @klient                              ← zwykły tekst NAD ramką (ping)
┃ # ```              💧 ˈ AQUASHOP™  ×  PODSUMOWANIE  TICKETA```
┃ ─────────
┃ ### <:aq_osoba:ID> ˈ Informacje O Użytkowniku:                 [ AWATAR ]
┃ > <:aq_strzalki:ID> ˈ **Ping:** @klient
┃ > <:aq_strzalki:ID> ˈ **TAG:** `kuba.gracz`
┃ > <:aq_strzalki:ID> ˈ **ID Użytkownika:** `1300000000000039595`
┃ ─────────
┃ ### <:aq_info:ID> ˈ Informacje O Zamówieniu:
┃ > <:aq_strzalki:ID> ˈ **ID Ticketa:** `Kq7TzR2mWx`
┃ > <:aq_strzalki:ID> ˈ **Kategoria Ticketa:** `Zakup Produktu`
┃ > <:aq_strzalki:ID> ˈ **Produkt:** `Spotify Premium 1m`
┃ > <:aq_strzalki:ID> ˈ **Ilość:** `1`
┃ > <:aq_strzalki:ID> ˈ **Metoda Płatności:** `BLIK`
┃ > <:aq_strzalki:ID> ˈ **Kod Rabatowy:** `Brak`
┃ ─────────
┃ [ <:aq_zamknij:ID>  ˈ Zamknij Ticketa    ]
┃ [ <:aq_zebatka:ID>  ˈ Ustawienia Ticketa ]
┃ [ <:aq_klodka:ID>   ˈ Przejmij Ticketa   ]
┃ ─────────
┃ [BANER: Ticket zakup]
┃ ─────────
┃ -# <:aq_logo:ID> © 2026 AquɑShop™ × Zamówienie
~~~
**Treść:**
- **Ping nad ramką:**
  - osobny `TextDisplay` przed `Container` (V2 nie ma `content`);
  - format: `@rola działu | @klient`;
  - `allowedMentions` = role działu + klient.
- **Sekcja użytkownika:** `SectionBuilder` + `ThumbnailBuilder` z awatarem klienta (po prawej).
- **Druga sekcja:**
  - zakup: `Informacje O Zamówieniu:`; reszta: `Informacje O Tickecie:`;
  - zawsze `ID Ticketa` i `Kategoria Ticketa`, potem pola z formularza **dosłownie** jako etykiety (bez znaku zapytania na końcu, z dwukropkiem);
  - puste pole opcjonalne: `Brak` przy kodzie rabatowym, inne pomijasz.
- **Wiersze, które dochodzą później** (na końcu drugiej sekcji, tylko gdy są ustawione):
  - `Do Zapłaty:` `24.99 PLN` – po „Ustaw Cenę” albo od razu, gdy produkt jest w cenniku;
  - `Obsługuje:` @osoba – po przejęciu;
  - `Status:` `Zrealizowane` – po „Zrealizowano”.
- **Baner zależny od typu:** Ticket zakup / Ticket pomoc / Reklamacja / Współpraca / Ticket inne. Stopka: `× Zamówienie`, `× Pomoc`…

**Przyciski:**
- **JEDEN POD DRUGIM**, każdy w swoim `ActionRow`;
- wszystkie szare (Secondary);
- max 5 rzędów, więc dodatkowe akcje chowasz w „Ustawieniach”.

**Odświeżanie:** podsumowanie odświeża się samo (edycja, nie nowa wiadomość) po każdej zmianie: przejęcie, cena, status, dodana osoba.

---

## 7. PRZYCISKI I AKCJE

### 7.1 Przejmij ↔ Odprzejmij (`tk:claim`)
- **Uprawnienia:**
  - przejąć może tylko rola działu;
  - klient dostaje: „Hola hola! To **tylko dla __zespołu__**.”
- **Po przejęciu:**
  - przycisk zmienia się na `<:aq_odklodka:ID> ˈ Odprzejmij Ticketa`;
  - w podsumowaniu dochodzi wiersz `Obsługuje:` @osoba;
  - na kanał idzie komunikat z nagłówkiem `TICKET  PRZEJĘTY`:
    `> <:aq_sluchawki:ID> ˈ @osoba **przejął** Twój ticket! Od teraz __to on__ się Tobą **zajmie**.` + stopka.
- Odprzejąć może tylko przejmujący albo Administracja.
- Opcja w configu `claimLock: false`. Gdy `true`, po przejęciu inni z działu tylko czytają.
- Log `TICKET PRZEJĘTY`.

### 7.2 Ustawienia Ticketa (`tk:set`) – prywatne menu tylko dla zespołu
~~~
```💧 ˈ AQUASHOP™ × USTAWIENIA TICKETA```
─────────
> <:aq_zebatka:ID> ˈ **Co chcesz** zmienić w __tym tickecie__?

> -# <:aq_strzalki:ID> ˈ **Wybierz** opcję z menu __**poniżej**__!
─────────
[ 💧 ˈ Wybierz Opcję Do Zmiany... ▼ ]
   <:aq_plus:ID>      ˈ Dodaj Osobę
   <:aq_minus:ID>     ˈ Usuń Osobę
   <:aq_dzwonek:ID>   ˈ Wezwij Klienta
   <:aq_pieniadze:ID> ˈ Ustaw Cenę
   <:aq_paczka:ID>    ˈ Zmień Kategorię
   <:aq_check:ID>     ˈ Zrealizowano
─────────
-# <:aq_logo:ID> © 2026 AquɑShop™ × Ustawienia Ticketa
~~~
| Opcja | Co robi |
|---|---|
| **Dodaj / Usuń Osobę** | modal z UserSelect → uprawnienia kanału → info na kanale. Klienta nie da się usunąć. |
| **Wezwij Klienta** | ping na kanale + PV „Zespół **czeka** na Ciebie w #kanał!”. Cooldown 10 min. |
| **Ustaw Cenę** | modal z kwotą (`24.99`, `24,99`, `24.99 zł` → grosze) → wiersz Do Zapłaty + info na kanale. |
| **Zmień Kategorię** | select typu → nowa kategoria, nazwa kanału, role działu, podsumowanie, baner. |
| **Zrealizowano** (tylko zakup) | modal: Produkt, Ilość, Kwota, Metoda (select) → status `Zrealizowane`, PV do klienta, log finansów; dalej sekcja 8.3. |

### 7.3 Zamknij Ticketa (`tk:close`)
- **Kto:** klient (gdy `clientCanClose: true`) albo zespół.
- **Modal** `Zamknij Ticketa`: pole `Powód (opcjonalnie)`, placeholder „np. Zamówienie zrealizowane”.
- **Na kanale:** nagłówek `ZAMYKANIE  TICKETA` + „**Zamykamy** ticket <t:…:R>! Dzięki, że __wpadłeś__ do **AquɑShop™**!” (5 s).
  `closeAt` zapisany w bazie, więc restart nie gubi zamknięcia.
- **Zamknięcie jest atomowe:** `findOneAndUpdate({ _id, status: 'open' }, { status: 'closed' })`. Podwójne kliknięcie nic nie psuje.
- **Po zamknięciu:**
  - bot robi transkrypt HTML (sekcja 9);
  - log `TICKET ZAMKNIĘTY` z plikiem;
  - PV do klienta z plikiem;
  - kanał zostaje usunięty.

### 7.4 Powiadom Sprzedawców / Support (`tk:notify`)
- Klika tylko autor ticketu. Inni dostają: „To przycisk __dla autora__ ticketu!”.
- **Pierwsze kliknięcie** działa dopiero po 5 min od otwarcia (`notifyAfterMin`): „Daj zespołowi __chwilę__! Możesz powiadomić <t:…:R>.”
- Bot pinguje role działu na kanale: „<:aq_dzwonek:ID> ˈ **Klient czeka** - @Sprzedawca __odpiszcie__!”, a klient dostaje prywatnie „**Dałem znać** zespołowi!”.
- Cooldown 30 min: „Wolniej! Możesz znowu <t:…:R>.”
- Ktoś z zespołu już odpisał → przycisk dalej działa, ale z tym samym cooldownem (nie znika).

---

## 8. AUTOMATY (`tick()` co minutę – wszystko liczone od dat w bazie)

### 8.1 Powiadomienie (zaraz pod podsumowaniem – jak w BearShop)
Bot wysyła je **od razu po podsumowaniu**, z pełnym nagłówkiem, **bez banera**:
~~~
# ```              💧 ˈ AQUASHOP™  ×  POWIADOMIENIE```
─────────
> <:aq_dzwonek:ID> ˈ **Sprzedawca** jeszcze się __nie odezwał__? Czekasz na **zamówienie** dłużej, niż chcesz? Kliknij przycisk __poniżej__, a damy mu **znać**!
─────────
[ <:aq_dzwonek:ID> ˈ Powiadom Sprzedawców ]
─────────
-# <:aq_logo:ID> © 2026 AquɑShop™ × Powiadomienie
~~~
- Przy pomocy, reklamacji i innych: „**Support** jeszcze się __nie odezwał__?…” + przycisk `ˈ Powiadom Support`.
- Wysyłasz je raz (`notifyMsgId` w bazie). Po restarcie nie dublujesz.

### 8.2 Klient milczy
- Zespół odpisał, a klient nie:
  - po **12 h** przypomnienie na kanale (z pingiem) i na PV;
  - po **24 h** drugie przypomnienie;
  - po **36 h** samo zamknięcie z powodem „Brak odpowiedzi klienta”.
- Wiadomość z nagłówkiem `PRZYPOMNIENIE`: „**Halo, jesteś tam?** Ticket zamknie się sam <t:…:R>.”
- Wiadomość klienta zeruje licznik przypomnień.
- **Daty:**
  - `lastUserAt` / `lastStaffAt` zapisujesz przy wiadomościach;
  - max 1 zapis na minutę na kanał, żeby nie mielić bazy.

### 8.3 Po „Zrealizowano”
- Klient dostaje PV (pełny nagłówek `ZAMÓWIENIE  ZREALIZOWANE`, bez banera):
  ~~~
  > <:aq_check:ID> ˈ **Dzięki za zakup!** Twoje zamówienie jest już __u Ciebie__.
  ─────────
  > <:aq_strzalki:ID> ˈ **Produkt:** `Spotify Premium 1m`
  > <:aq_strzalki:ID> ˈ **Kwota:** `24.99 PLN`
  > <:aq_strzalki:ID> ˈ **Sprzedawca:** @fala
  ─────────
  > <:aq_olowek:ID> ˈ **Twój Legit Check:**
  > `+rep @fala 1x Spotify Premium 1m [24.99 PLN] [BLIK]`

  > -# <:aq_strzalki:ID> ˈ **Wklej** go na #legit-checks - ticket __zamknie się sam__!
  ─────────
  -# <:aq_logo:ID> © 2026 AquɑShop™ × Zamówienie
  ~~~
- Wzór LC jak w BearShop: `+rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda Płatności]`.
- **Jest moduł LC:**
  - `+rep` klienta zamyka ticket sam;
  - bez `+rep` po 12 h bot wystawia **Auto LC** i zamyka ticket.
- **Nie ma modułu LC:** ticket zamyka się sam po 1 h od realizacji.

### 8.4 Sprzątanie
- **Po restarcie:**
  - mapa otwartych ticketów jest ładowana z bazy;
  - zaległe `closeAt` są wykonywane;
  - tickety bez kanału są zamykane w bazie.
- **Kanał usunięty ręcznie** (`channelDelete`) → ticket `closed` z powodem „Kanał usunięty ręcznie”.

---

## 9. TRANSKRYPT HTML (`transkrypt-<KOD>.html`)

- **Plik:** jeden plik, bez zewnętrznych zasobów, ciemny jak Discord.
- **Nagłówek:**
  - gradient w kolorze `#00B4D8`;
  - logo AquɑShop™;
  - kod ticketu, kategoria;
  - klient, obsługujący, kto zamknął, powód;
  - data otwarcia i zamknięcia, czas trwania.
- **Wiadomości:**
  - awatar, nick, rola (kolor), godzina;
  - treść z podstawowym markdownem (pogrubienie, podkreślenie, kod, cytat, linki, wzmianki jako nazwy);
  - załączniki jako miniatury lub linki;
  - wiadomości bota (Components V2) spłaszczone do tekstu.
- **Zbieranie:** pobierasz całą historię kanału (po 100, aż do początku) i sortujesz rosnąco.
- **Wysyłka:** na `📁ヽlogι·тιckεтów` w logu i na PV do klienta. Gdy PV jest zablokowane, bot nic nie wywala.

---

## 10. LOGI (kanał `📁ヽlogι·тιckεтów`; finanse na `💰ヽlogι·fιnansów`)

Format każdego logu:
- mały nagłówek w bloku kodu (```` ```💧 ˈ AQUASHOP™ × TICKET ZAMKNIĘTY``` ````) + separator;
- same wiersze `> <:aq_strzalki:ID> ˈ **Etykieta:** \`wartość\``, **zero zdań**;
- awatar osoby jako miniatura (`SectionBuilder`);
- stopka z czasem: `-# <:aq_logo:ID> © 2026 AquɑShop™ × Logi Ticketów • <t:…:f>`.

| Log | Wiersze |
|---|---|
| `TICKET OTWARTY` | Klient • Ticket `KOD` • Kategoria • Kanał |
| `TICKET PRZEJĘTY` | Przejął • Ticket • Klient |
| `ZAMÓWIENIE ZREALIZOWANE` (finanse) | Produkt • Ilość • Kwota • Metoda • Zrealizował • Klient |
| `TICKET ZAMKNIĘTY` | Ticket • Kategoria • Klient • Obsługiwał • Zamknął • Powód • Czas Trwania `2h 14min` • Wiadomości `37` + plik transkryptu |

---

## 11. GOTOWE TEKSTY (krótko, luźno, max 12 słów w zdaniu)

Sens jak w BearShop, **słowa własne**. Każda wiadomość na kanale ma nagłówek z kolumny „Nagłówek”.

| Sytuacja | Nagłówek | Tekst |
|---|---|---|
| Ticket utworzony (prywatnie) | mały `TICKET UTWORZONY` | **Gotowe!** Twój ticket czeka __tutaj__ #kanał |
| Już masz ticket | – (1 zdanie, prywatnie) | Spokojnie, **już masz** ticket #kanał! |
| Przejęty | `TICKET  PRZEJĘTY` | @osoba **przejął** Twój ticket! Od teraz __to on__ się Tobą **zajmie**. |
| Odprzejęty | `TICKET  WOLNY` | Ticket **wolny** - zaraz __ktoś przejmie__! |
| Dodana osoba | `NOWA  OSOBA` | @osoba **dołączył** do __ticketu__! |
| Usunięta osoba | `USUNIĘTA  OSOBA` | @osoba **nie ma już** dostępu do __ticketu__. |
| Wezwanie (kanał) | `WEZWANIE` | @klient, zespół **czeka** na __Twoją odpowiedź__! |
| Wezwanie (PV) | mały `WEZWANIE` | Zespół **AquɑShop™** czeka na Ciebie w #kanał! |
| Cena ustawiona | `CENA  USTAWIONA` | **Do zapłaty:** `24.99 PLN` - __płać śmiało__! |
| Zrealizowano (kanał) | `ZAMÓWIENIE  ZREALIZOWANE` | **Gotowe!** Dzięki za __zakup__ - wzór LC masz na PV! |
| Zamykanie | `ZAMYKANIE  TICKETA` | **Zamykamy** ticket <t:…:R>! Dzięki, że __wpadłeś__ do **AquɑShop™**! |
| PV po zamknięciu | mały `TICKET ZAMKNIĘTY` | Twój ticket `KOD` jest **zamknięty**. Transkrypt masz __poniżej__! |
| Przypomnienie | `PRZYPOMNIENIE` | **Halo, jesteś tam?** Ticket zamknie się sam <t:…:R>. |
| Brak uprawnień | – (prywatnie) | Hola hola! To **tylko dla __zespołu__**. |
| Cooldown | – (prywatnie) | Wolniej! Możesz znowu <t:…:R>. |
| Zły format | – (prywatnie) | Ups! **Ilość** wpisz jako __liczbę__. |
| Ogólny błąd | – (prywatnie) | Ups, **coś się wysypało**! Spróbuj __za chwilę__. |
| Baza nie działa | – (prywatnie) | Baza **chwilowo nie odpowiada**! Spróbuj __za minutę__. |

**Zakazane wypełniacze:**
- „Tutaj możesz…”, „Poniżej znajdziesz…”;
- „Informujemy”, „pomyślnie”, „Użytkownik”;
- „Dziękujemy za skorzystanie”, „W razie pytań…”;
- teksty skopiowane z BearShopa słowo w słowo.

---

## 12. BAZA – MODEL `Ticket`
```js
{
  guildId, code /* unique, 10 znaków */, number, type, channelId /* unique */,
  userId, userTag,
  status: 'open' | 'closed',
  answers: [{ id, label, value }],
  product, qty, method, discountCode, priceGr /* grosze */,
  claimedBy, members: [userId],
  summaryMsgId, notifyMsgId,
  createdAt, lastUserAt, lastStaffAt,
  notifiedAt, calledAt, remindersSent,
  realizedAt, realizedBy, lcDueAt, lcDone,
  closeAt, closedAt, closedBy, closeReason, messages,
}
```
Indeksy:
- `{ guildId, status }` dla `tick()`;
- `{ guildId, userId, status }` dla limitu otwartych;
- `code` i `channelId` unikalne.

Kwoty zawsze w groszach (`Int`) i formatowane przez `ui.zl()`.

---

## 13. TESTY PRZED ODDANIEM (atrapa Discorda + prawdziwy MongoDB)

**1. Ścieżki do przejścia:**
- **Setup i panel:**
  - `/setup` ×2: kategorie i panel bez dublowania;
  - każda z 5 kategorii;
  - menu resetuje się po wyborze.
- **Formularz:**
  - `Ilość` ma wpisane `1`;
  - zła ilość, za mała kwota dla metody, pusty / zły kod rabatowy;
  - limit 2 otwartych, cooldown.
- **Podsumowanie:**
  - ping `@rola | @klient` nad ramką;
  - awatar;
  - 2 sekcje oddzielone separatorem, każdy wiersz z ikoną `aq_strzalki`;
  - 3 przyciski jeden pod drugim;
  - przypięte;
  - Powiadomienie wysłane raz, zaraz pod spodem.
- **Przejmowanie:**
  - przejmij / odprzejmij;
  - klient nie przejmie;
  - `claimLock`;
  - wiersz `Obsługuje` w podsumowaniu.
- **Ustawienia:**
  - dodaj / usuń osobę;
  - wezwij (cooldown);
  - cena (`24,99 zł`) → wiersz `Do Zapłaty`;
  - zmień kategorię (baner i ping się zmieniają);
  - zrealizowano.
- **Automaty:** Powiadom (tylko autor, nie przed 5 min, cooldown 30 min), przypomnienia 12/24 h, zamknięcie po 36 h. Daty przesuwasz w bazie i odpalasz `tick()`.
- **Zamknięcie:**
  - z powodem;
  - podwójne kliknięcie;
  - restart w trakcie odliczania;
  - transkrypt w logu i na PV;
  - PV zablokowane.
- **Restart i sprzątanie:**
  - ręcznie usunięty kanał;
  - restart: te same panele, otwarte tickety działają;
  - 51. ticket w kategorii → nowa kategoria `#2`.

**2. Kontrola na każdej wiadomości:**
- ≤ 40 komponentów, ≤ 4000 znaków, flaga V2;
- brak `undefined` / `NaN` / `[object`;
- każda wiadomość na kanale ma nagłówek `# ```…AQUASHOP™  ×  …````, a prywatna mały nagłówek;
- `ˈ` w przyciskach i opcjach, każda opcja z inną ikoną;
- zwykłe emoji tylko w ramce;
- zdania ≤ 12 słów, 0 wypełniaczy.

**3. Podgląd PNG w szerokości telefonu** (panel, formularz, podsumowanie, powiadomienie, ustawienia, PV, log).
Kładziesz go obok screenów BearShop i poprawiasz, aż układ jest 1:1: kolejność, separatory, ikonki w wierszach, nagłówek, przyciski.

---

## 14. ODDANIE

- **README po polsku:**
  - intents: Server Members + Message Content;
  - `.env` (TOKEN, MONGODB_URI);
  - rola bota na samą górę;
  - `/setup`;
  - gdzie zmienić pytania, role i czasy w `config.js`;
  - jak podmienić baner i emotki.
- **Paczka:** zip bez `.env` i `node_modules`, commit bez sekretów.
- **Podsumowanie do mnie:**
  ~~~
  Gotowe 🔥 Tickety AquaShop™ – 5 kategorii, testy: X OK / 0 błędów.
  ✅ Co umie: (5–8 punktów)
  ⚠️ Co musisz zrobić sam: 1… 2… 3…
  🔧 Co wyłapały testy: (1 linijka na bug)
  ~~~
