# 💧 PROMPT DLA CLAUDE CODE – SYSTEM TICKETÓW AQUASHOP™ (STYL BEARSHOP™)

> **Jak tego użyć:**
> 1. Wklej całość na początku rozmowy z Claude Code albo zapisz jako `CLAUDE.md` w folderze bota.
> 2. Potem napisz: „zrób tickety” (nowy bot) albo „dodaj tickety do mojego bota” (istniejący).
>
> Wygląd i teksty są 1:1 w stylu ticketów BearShop™, ale marka to **AquaShop™**.

---

## 0. CO BUDUJESZ I ZASADY NAD WSZYSTKIMI

Budujesz **kompletny system ticketów** dla sklepu **AquaShop™**. Działa od razu po `/setup` i nic nie jest na pół gwizdka:
- **start:** panel, kategorie, formularze;
- **ticket:** karta z awatarem, przyciski jeden pod drugim, ustawienia, przejmowanie;
- **automaty:** powiadomienia, przypomnienia;
- **koniec:** zamykanie z powodem, transkrypt HTML, logi, PV.

1. **Wygląd BearShop™ wszędzie.** Duży nagłówek w ramce, cytaty z `ˈ`, pigułki, szare wezwanie, baner, stopka.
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

**Stylizacja liter w nazwach** (mapa w configu):
- kanały, kategorie, role: `e→ε`, `i→ι`, `t→т`;
- tytuły w nagłówkach: `A→ɑ`, `E→Ɛ`, `I→ι`;
- polskie litery zostają.

**Emotki (custom, wgrywane same jako emotki aplikacji z folderu `emotki/`):**
`aq_logo, aq_ticket, aq_koszyk, aq_pomoc, aq_narzedzie, aq_uscisk, aq_paczka, aq_osoba, aq_info, aq_karta, aq_sluchawki,
aq_strzalki, aq_zamknij, aq_zebatka, aq_klodka, aq_odklodka, aq_dzwonek, aq_zegar, aq_check, aq_krzyzyk, aq_plus, aq_minus, aq_pieniadze`.
- Ikony są płaskie, w kolorze `#00B4D8`, 128×128, na przezroczystym tle.
- Brak PNG-ów → wygeneruj je sam. Brak emotki → helper `e()` daje Unicode w ramce `` `🎫` ``.

---

## 2. STACK I PLIKI

Node.js 18+ • discord.js v14 (najnowszy) • **Components V2** (bez `EmbedBuilder`) • MongoDB + Mongoose • dotenv.
```
src/
├─ config.js            sekcja tickets: kategorie, pytania, role, czasy, teksty
├─ style/ui.js          JEDYNE miejsce budujące wygląd (panel, quote, row, li, cta, sekcja, select, button, modal)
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
| `tk:notify` | powiadom zespół |
| `tk:osoba:dodaj` / `tk:osoba:usun` | dodaj / usuń osobę |
| `tk:cenaM` | ustaw cenę |
| `tk:przenies` | zmień kategorię |
| `tk:realM` | zrealizowano |

---

## 3. PANEL „STWÓRZ TICKETA” (kanał `🎫ヽsтwórz·тιckεтa`)

Wzór BearShop: **zaczepka na górze, „Wybierz…” na dole, menu = to samo zdanie.** Nic więcej w treści.
~~~
# ```💧 ˈ AQUASHOP™  ×  STWÓRZ  TιCKƐTɑ```
─────────
> <:aq_ticket:ID> ˈ **Chcesz** coś __kupić__? Albo **potrzebujesz** pomocy od **__naszej administracji__**?

> -# <:aq_strzalki:ID> ˈ **Wybierz** kategorię **którą __jesteś zainteresowany__**, poniżej!
─────────
[ 💧 ˈ Wybierz kategorię którą jesteś zainteresowany... ▼ ]
   <:aq_koszyk:ID>    ˈ Zakup          – Kup produkt lub usługę
   <:aq_pomoc:ID>     ˈ Pomoc          – Masz pytanie? Pomożemy!
   <:aq_narzedzie:ID> ˈ Reklamacja     – Coś nie działa?
   <:aq_uscisk:ID>    ˈ Współpraca     – Partnerstwo i propozycje
   <:aq_paczka:ID>    ˈ Inne           – Każda inna sprawa
─────────
[BANER: Stwórz Ticket]
─────────
-# <:aq_logo:ID> © 2026 AquɑShop™ × Tickety
~~~
- Każda opcja ma **inną ikonę** i opis 2–5 słów.
- Po wyborze bot od razu pokazuje modal, a potem **resetuje menu** na panelu (`i.message.edit` z tymi samymi komponentami).
  Dzięki temu da się wybrać tę samą kategorię jeszcze raz.
- Panel odświeża się sam po restarcie i zmianie configu (edycja wiadomości, bez dublowania).

---

## 4. FORMULARZE (modal, max 5 pól, pytania krótkie, placeholder = przykład)

| Kategoria | Pola |
|---|---|
| 🛒 Zakup | `Co chcesz kupić?` (np. Netflix Premium 1 msc) • `Ilość` (np. 1) • `Jaką metodą zapłacisz?` (**select** z metod płatności) • `Dodatkowe info` (opcjonalne) |
| ❓ Pomoc | `W czym pomóc?` (akapit) • `Numer zamówienia` (opcjonalne, np. H24PCOSD) |
| 🔧 Reklamacja | `Numer zamówienia` • `Co nie działa?` (akapit) • `Link do screena` (opcjonalne) |
| 🤝 Współpraca | `Link do serwera` • `Ile osób?` • `Co proponujesz?` (akapit) |
| 📦 Inne | `Opisz sprawę` (akapit) |

Szczegóły:
- **Modale budujesz przez `LabelBuilder`:**
  - tekst: `setTextInputComponent`;
  - wybór z listy: `setStringSelectMenuComponent`;
  - osoba: `setUserSelectMenuComponent`.

  Wartości odczytujesz jednym helperem `wartosc(i, id)`, który najpierw próbuje select, potem tekst.
- **Cena przy zakupie:**
  - produkt znaleziony w cenniku → cena × ilość + prowizja metody;
  - nie ma produktu → cena pusta, zespół ustawi ją w „Ustawieniach”.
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
- **nick:** małe litery, `a-z0-9_`, max 20 znaków;
- **typy:** 🛒 zakup • ❓ pomoc • 🔧 reklamacja • 🤝 współpraca • 📦 inne.

**3. Kategoria (każdy typ ma swoją):**
- nazwy: `💧 ヽ Aquɑ Shop™ • Zamówιεnιa!`, `• Pomoc!`, `• Rεklamacjε!`, `• Współpraca!`, `• Innε!`;
- limit Discorda to 50 kanałów na kategorię, więc bot sam zakłada kolejną (`• Zamówιεnιa! #2`).

**4. Uprawnienia:**
- `@everyone` nie widzi kanału;
- klient: widzi, pisze, wysyła pliki, czyta historię;
- role działu z configu: widzą i piszą;
- bot: zarządza kanałem.

| Typ | Role działu |
|---|---|
| Zakup | Administracja + Sprzedawca + Support |
| Pomoc / Inne | Administracja + Support |
| Reklamacja | Administracja + Support |
| Współpraca | Administracja |

**5. Kod i numer:**
- `kod` = 8 losowych znaków (`H24PCOSD`), unikalny indeks; przy kolizji losujesz jeszcze raz;
- `numer` z atomowego `Counter`.

**6. Karta ticketu** (sekcja 6): bot ją wysyła i **przypina**.

**7. Klient dostaje prywatnie:** „**Gotowe!** Twój ticket czeka __tutaj__ #kanał” (mały nagłówek `TICKET UTWORZONY`, bez banera).

**8. Log** `TICKET OTWARTY`.

---

## 6. KARTA TICKETU (pierwsza wiadomość w kanale, przypięta)

~~~
@ヽAquɑ Shop™ • Sprzεdawca @ヽAquɑ Shop™ • Support | @klient        ← zwykły tekst NAD ramką (ping)
┃ # ```💧 ˈ AQUASHOP™  ×  TιCKƐT  ZɑKUP```
┃ ─────────
┃ ### <:aq_osoba:ID> ˈ Informacje O Użytkowniku:                 [ AWATAR ]
┃ > - » ˈ **Ping:** @klient
┃ > - » ˈ **TAG:** `kuba_gracz`
┃ > - » ˈ **ID Użytkownika:** `1300000000000039595`
┃ ### <:aq_info:ID> ˈ Informacje O Zamówieniu:
┃ > - » ˈ **ID Ticketa:** `H24PCOSD`
┃ > - » ˈ **Kategoria Ticketa:** `Zakup`
┃ > - » ˈ **Co chcesz kupić?** `Netflix Premium 1 msc`
┃ > - » ˈ **Ilość:** `1`
┃ > - » ˈ **Jaką metodą zapłacisz?** `BLIK`
┃ ### <:aq_karta:ID> ˈ Płatność:
┃ > - » ˈ **Do Zapłaty:** `24.99 PLN`
┃ > - » ˈ **Status:** `Czeka na realizację`
┃ ### <:aq_sluchawki:ID> ˈ Obsługa:
┃ > - » ˈ **Obsługuje:** `Nikt jeszcze nie przejął`
┃ > -# <:aq_strzalki:ID> ˈ **Opisz dokładnie**, czego potrzebujesz - odpisujemy w __kilka minut__!
┃ ─────────
┃ [ <:aq_zamknij:ID>  ˈ Zamknij Ticketa    ]
┃ [ <:aq_zebatka:ID>  ˈ Ustawienia Ticketa ]
┃ [ <:aq_klodka:ID>   ˈ Przejmij Ticketa   ]
┃ ─────────
┃ [BANER: Twój Ticket]
┃ ─────────
┃ -# <:aq_logo:ID> © 2026 AquɑShop™ × Ticket Zakup
~~~
**Treść karty:**
- **Ping nad ramką:**
  - to osobny `TextDisplay` przed `Container`, a nie `content`, bo V2 go nie ma;
  - `allowedMentions` = role działu + klient.
- **Sekcja użytkownika:** `SectionBuilder` + `ThumbnailBuilder` z awatarem klienta (po prawej).
- **Pytania z formularza:** **dosłownie** jako etykiety, odpowiedzi w pigułkach. Puste pola opcjonalne pomijasz.
- **Płatność** tylko przy zakupie. Do Zapłaty z prowizją: `24.99 PLN` albo `Do ustalenia`.
- **Szare zdanie** na końcu zależy od typu:
  - Pomoc: „**Opisz** problem - __pomożemy__!”;
  - Reklamacja: „**Wrzuć** screena - __ogarniemy__ to!”.

**Przyciski:**
- **JEDEN POD DRUGIM**, każdy w swoim `ActionRow`;
- wszystkie szare (Secondary);
- max 5 rzędów, więc dodatkowe akcje chowasz w „Ustawieniach”.

**Odświeżanie:** karta odświeża się sama (edycja, nie nowa wiadomość) po każdej zmianie: przejęcie, cena, status, dodana osoba.

---

## 7. PRZYCISKI I AKCJE

### 7.1 Przejmij ↔ Odprzejmij (`tk:claim`)
- **Uprawnienia:**
  - przejąć może tylko rola działu;
  - klient dostaje: „Hola hola! To **tylko dla __zespołu__**.”
- **Po przejęciu:**
  - przycisk zmienia się na `<:aq_odklodka:ID> ˈ Odprzejmij Ticketa`;
  - wiersz `Obsługuje:` pokazuje @osobę;
  - na kanał idzie mały komunikat bez nagłówka: „@osoba **przejął** Twój ticket - __zajmie się Tobą__!”.
- Odprzejąć może tylko przejmujący albo Administracja.
- Opcja w configu `claimLock: false`. Gdy `true`, po przejęciu inni z działu tylko czytają.
- Log `TICKET PRZEJĘTY`.

### 7.2 Ustawienia Ticketa (`tk:set`) – prywatne menu tylko dla zespołu
~~~
```💧 ˈ AQUASHOP™ × USTAWIENIA TICKETA```
> -# <:aq_strzalki:ID> ˈ **Wybierz** opcję **którą __chcesz zmienić__**, poniżej!
[ 💧 ˈ Wybierz opcję którą chcesz zmienić... ▼ ]
   <:aq_plus:ID>      ˈ Dodaj Osobę       – Daj dostęp do ticketu
   <:aq_minus:ID>     ˈ Usuń Osobę        – Zabierz dostęp
   <:aq_dzwonek:ID>   ˈ Wezwij Klienta    – Ping i PV do klienta
   <:aq_pieniadze:ID> ˈ Ustaw Cenę        – Kwota do zapłaty
   <:aq_paczka:ID>    ˈ Zmień Kategorię   – Przenieś do innego działu
   <:aq_check:ID>     ˈ Zrealizowano      – Zamknij zamówienie
~~~
| Opcja | Co robi |
|---|---|
| **Dodaj / Usuń Osobę** | modal z UserSelect → uprawnienia kanału → info na kanale. Klienta nie da się usunąć. |
| **Wezwij Klienta** | ping na kanale + PV „Zespół **czeka** na Ciebie w #kanał!”. Cooldown 10 min. |
| **Ustaw Cenę** | modal z kwotą (`24.99`, `24,99`, `24.99 zł` → grosze) → wiersz Do Zapłaty + info na kanale. |
| **Zmień Kategorię** | select typu → nowa kategoria, nazwa kanału, role działu, karta. |
| **Zrealizowano** (tylko zakup) | modal: Produkt, Ilość, Kwota, Metoda (select) → status `Zrealizowane`, PV do klienta, log finansów; dalej sekcja 8.3. |

### 7.3 Zamknij Ticketa (`tk:close`)
- **Kto:** klient (gdy `clientCanClose: true`) albo zespół.
- **Modal:** `Powód zamknięcia` (opcjonalny, placeholder „np. Zamówienie zrealizowane”).
- **Na kanale:** „**Zamykamy** ticket <t:…:R>!” (5 s). `closeAt` zapisany w bazie, więc restart nie gubi zamknięcia.
- **Zamknięcie jest atomowe:** `findOneAndUpdate({ _id, status: 'open' }, { status: 'closed' })`. Podwójne kliknięcie nic nie psuje.
- **Po zamknięciu:**
  - bot robi transkrypt HTML (sekcja 9);
  - log `TICKET ZAMKNIĘTY` z plikiem;
  - PV do klienta z plikiem;
  - kanał zostaje usunięty.

### 7.4 Powiadom Zespół (`tk:notify`)
- Klika tylko autor ticketu. Inni dostają: „To przycisk __dla autora__ ticketu!”.
- Bot pinguje role działu na kanale: „<:aq_dzwonek:ID> ˈ **Klient czeka** - @Support __odpiszcie__!”.
- Cooldown 30 min: „Wolniej! Możesz znowu <t:…:R>.”

---

## 8. AUTOMATY (`tick()` co minutę – wszystko liczone od dat w bazie)

### 8.1 „Nikt z zespołu jeszcze Ci nie odpisał?”
Po 10 min bez odpowiedzi zespołu i bez przejęcia przychodzi mały komunikat: **bez nagłówka i bez banera**.
~~~
> <:aq_dzwonek:ID> ˈ **Nikt z zespołu** jeszcze Ci __nie odpisał__?
> -# <:aq_strzalki:ID> ˈ **Kliknij** przycisk __**poniżej**__ - powiadomimy zespół!
[ <:aq_dzwonek:ID> ˈ Powiadom Zespół ]
-# <:aq_logo:ID> © 2026 AquɑShop™ × Powiadomienie
~~~
Pokazuje się raz (`noReplyShown`).

### 8.2 Klient milczy
- Zespół odpisał, a klient nie:
  - po **12 h** przypomnienie na kanale (z pingiem) i na PV;
  - po **24 h** drugie przypomnienie;
  - po **36 h** samo zamknięcie z powodem „Brak odpowiedzi klienta”.
- Tekst: „**Halo, jesteś tam?** Ticket zamknie się sam <t:…:R>.”
- Wiadomość klienta zeruje licznik przypomnień.
- **Daty:**
  - `lastUserAt` / `lastStaffAt` zapisujesz przy wiadomościach;
  - max 1 zapis na minutę na kanał, żeby nie mielić bazy.

### 8.3 Po „Zrealizowano”
- Klient dostaje PV:
  - mały nagłówek `ZAMÓWIENIE ZREALIZOWANE`;
  - „**Gotowe!** Twoje zamówienie __czeka__.”;
  - wiersze: Produkt, Kwota, Zrealizował;
  - **gotowy wzór Legit Checka** w bloku kodu.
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
- mały nagłówek;
- same wiersze, **zero zdań**;
- awatar osoby jako miniatura;
- stopka z czasem.

| Log | Wiersze |
|---|---|
| `TICKET OTWARTY` | Klient • Ticket `KOD` • Kategoria • Kanał |
| `TICKET PRZEJĘTY` | Przejął • Ticket • Klient |
| `ZAMÓWIENIE ZREALIZOWANE` (finanse) | Produkt • Ilość • Kwota • Metoda • Zrealizował • Klient |
| `TICKET ZAMKNIĘTY` | Ticket • Kategoria • Klient • Obsługiwał • Zamknął • Powód • Otwarty `<t:R>` • Czas Trwania `2 h 14 min` • Wiadomości `37` + plik transkryptu |

---

## 11. GOTOWE TEKSTY (krótko, luźno, max 12 słów w zdaniu)

| Sytuacja | Tekst |
|---|---|
| Ticket utworzony | **Gotowe!** Twój ticket czeka __tutaj__ #kanał |
| Już masz ticket | Spokojnie, **już masz** ticket #kanał! |
| Przejęty | @osoba **przejął** Twój ticket - __zajmie się Tobą__! |
| Odprzejęty | Ticket **wolny** - zaraz __ktoś przejmie__! |
| Dodana osoba | @osoba **dołączył** do __ticketu__! |
| Usunięta osoba | @osoba **nie ma już** dostępu do __ticketu__. |
| Wezwanie (kanał) | @klient, zespół **czeka** na __Twoją odpowiedź__! |
| Wezwanie (PV) | Zespół **AquɑShop™** czeka na Ciebie w #kanał! |
| Cena ustawiona | **Do zapłaty:** `24.99 PLN` - __płać śmiało__! |
| Zrealizowano (kanał) | **Zamówienie zrealizowane!** Dzięki za __zakup__! |
| Zamykanie | **Zamykamy** ticket <t:…:R>! |
| PV po zamknięciu | Ticket `KOD` **zamknięty**. Transkrypt masz __poniżej__! |
| Przypomnienie | **Halo, jesteś tam?** Ticket zamknie się sam <t:…:R>. |
| Brak uprawnień | Hola hola! To **tylko dla __zespołu__**. |
| Cooldown | Wolniej! Możesz znowu <t:…:R>. |
| Zły format | Ups! **Ilość** wpisz jako __liczbę__. |
| Ogólny błąd | Ups, **coś się wysypało**! Spróbuj __za chwilę__. |
| Baza nie działa | Baza **chwilowo nie odpowiada**! Spróbuj __za minutę__. |

**Zakazane wypełniacze:**
- „Tutaj możesz…”, „Poniżej znajdziesz…”;
- „Informujemy”, „pomyślnie”, „Użytkownik”;
- „Dziękujemy za skorzystanie”, „W razie pytań…”.

---

## 12. BAZA – MODEL `Ticket`
```js
{
  guildId, code /* unique */, number, type, channelId /* unique */,
  userId, userTag,
  status: 'open' | 'closed',
  answers: [{ id, label, value }],
  product, qty, method, priceGr /* grosze */,
  claimedBy, members: [userId],
  createdAt, lastUserAt, lastStaffAt,
  noReplyShown, notifiedAt, calledAt, remindersSent,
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
  - zła ilość, za mała kwota dla metody;
  - limit 2 otwartych, cooldown.
- **Karta ticketu:**
  - ping nad ramką;
  - awatar;
  - pytania dosłownie;
  - 3 przyciski jeden pod drugim;
  - przypięta.
- **Przejmowanie:**
  - przejmij / odprzejmij;
  - klient nie przejmie;
  - `claimLock`.
- **Ustawienia:**
  - dodaj / usuń osobę;
  - wezwij (cooldown);
  - cena (`24,99 zł`);
  - zmień kategorię;
  - zrealizowano.
- **Automaty:** „Nikt nie odpisał” po 10 min, Powiadom Zespół (tylko autor + cooldown), przypomnienia 12/24 h, zamknięcie po 36 h. Daty przesuwasz w bazie i odpalasz `tick()`.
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
- `ˈ` w przyciskach i opcjach, każda opcja z inną ikoną;
- zwykłe emoji tylko w ramce;
- zdania ≤ 12 słów, 0 wypełniaczy.

**3. Podgląd PNG** panelu, karty ticketu, ustawień, małego komunikatu, logu i PV. Oglądasz je i poprawiasz, aż wyglądają jak BearShop™.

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
