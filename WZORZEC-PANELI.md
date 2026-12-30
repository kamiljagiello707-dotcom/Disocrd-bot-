# 🎬 WZORZEC PANELI – SPISANE Z FILMIKÓW

> Spisane z dwóch filmików (25.12.2026): **BearShop**, **Space Shop**, **AquaStore** i **WymieniajPLN**.
> Tak mają wyglądać panele, kanały i funkcje w każdym nowym bocie. Skrót zasad: `CLAUDE.md` → sekcja 19.
>
> **Układ i design 1:1, słowa własne.** Cytaty niżej pokazują długość i rytm zdania. W nowym bocie piszesz swoje,
> pod jego tematykę. Logo, maskotek i banerów z tych serwerów nie kopiujesz.

**Spis:** [**0. Najnowszy filmik – wygrywa**](#0-najnowszy-filmik-29122026--tak-robisz-od-teraz) • [1. Budowa panelu](#1-budowa-panelu) • [2. Trzy style nagłówka](#2-trzy-style-nagłówka) • [3. Pisanie tekstu](#3-pisanie-tekstu) •
[4. Menu, przyciski, formularze](#4-menu-przyciski-formularze) • [5. Tickety](#5-tickety) • [6. Produkty](#6-produkty) •
[7. Panele klienta](#7-panele-klienta) • [8. Zaufanie](#8-zaufanie-lc-opinie-statystyki) • [9. Wejście na serwer](#9-wejście-na-serwer) •
[10. Informacje](#10-informacje) • [11. Partnerstwa i ekipa](#11-partnerstwa-i-ekipa) • [12. Czat i market](#12-czat-i-market) •
[13. Kanały i kategorie](#13-kanały-i-kategorie) • [14. Komendy](#14-komendy) • [15. Co bot robi sam](#15-co-bot-robi-sam) • [16. Lista przed oddaniem](#16-lista-przed-oddaniem) •
[17. Skąd brać gotowy kod](#17-skąd-brać-gotowy-kod)

---

## 0. NAJNOWSZY FILMIK (29.12.2026) – TAK ROBISZ OD TERAZ

> Spisane z filmiku „Desktop_2026.12.29” (4 minuty, 7 serwerów: **BearShop, FoxShop, LeafShop, Przelej Szopa, FreshShop, LionShop, AquaStore**).
> Gdy coś kłóci się z punktami 1–17, **wygrywa ten punkt**. `PROMPT_bot_discord.md` nie obowiązuje.
> Gotowy bot zrobiony dokładnie tak: `sweetshop/`.

### Co jest inaczej niż wcześniej

| Rzecz | Teraz |
|---|---|
| Nagłówek | **mały, jedna linia, na środku ramki** – także na panelach z banerem. Kapitaliki: `🦊︲ꜰᴏxsʜᴏᴘ™ × ᴛɪᴄᴋᴇᴛʏ` |
| Stopka | krótka: `<logo>︲FoxShop™ © 2026`, bez nazwy panelu |
| Ticket | nad ramką ping `@klient @Sprzedawca`, w środku dwa działy z kreską, przyciski **w jednym rzędzie** |
| Baner | pod tekstem, a **menu i przyciski pod banerem** (zmiana z 30.12.2026), **każdy typ ticketa ma swój** |
| Pasek u góry | nie dajemy (ma go tylko Aqua) |

### Panele na kanałach

| Panel | Co jest w środku | Interakcja | Baner |
|---|---|---|---|
| Tickety | zaczepka (4 krótkie pytania) + szare „Skorzystaj z menu poniżej…” | menu, przy każdej opcji 2–4 słowa opisu | ✅ |
| Nasze produkty | 3 krótkie wiersze: co jest, ile kategorii, jak zamówić | menu kategorii | ✅ |
| Metody płatności | same wiersze `Blik︲0% Prowizji` | brak | ✅ |
| Regulamin | 2 wiersze: „bycie na serwerze = akceptacja”, „problem? ticket” | 2 przyciski: czytaj, zgłoś problem | ✅ |
| Panel klienta | zaczepka + szare „Wybierz opcję…” | menu: Statystyki, Historia, Topka, Przenieś Rangi, Klucz | ✅ |
| Zaznacz reakcje | ✔ i ✖ pod wiadomością + szare zdanie o karze za ✖ bez dowodu | prawdziwe reakcje ✔ ✖, licznik w nazwie kanału | ✅ |
| Dzienne LC | Data, Łącznie Wystawiono, Łączna Wartość ─ Rekord Dzienny, Do Rekordu Brakuje ─ „Dziękujemy…” | brak, codziennie nowa wiadomość | ✅ |
| Wystaw opinię | 3 wiersze, zawsze na dole kanału | 1 przycisk | ❌ |
| Wzór LC | Wzór i Przykład w pigułce, zawsze na dole kanału | brak | ✅ |
| Nasza kadra | 2 zdania | 1 przycisk → prywatna lista osób | ✅ |
| Rekrutacja | 2 zdania, a przy stanowisku **OTWARTA / ZAMKNIĘTA** i 2 wiersze wymagań | menu | ✅ |
| Wybierz pingi | zaczepka + nazwa i 1 zdanie przy każdym pingu | menu | ✅ |

### Regulamin
Przycisk otwiera prywatnie strony: nagłówek `× REGULAMIN - 1/6`, w środku `1. Zasady ogólne`, a pod tym punkty `1.1`, `1.2`, `1.3`, `1.4`
(po jednym zdaniu). Na dole `Poprzednia` i `Następna`, bez banera.

### Nasze produkty (wszystko prywatnie, bez banera)
1. **Kategoria** `× DISCORD`: „Kategoria: DISCORD”, „Dostępne: …”, lista podkategorii z ikonkami, szare „Wybierz podkategorię z listy poniżej”, menu, `Powrót do kategorii`.
2. **Oferta** `× MEMBERS`: „Ścieżka: Discord › Members”, „Oferta: 4 pozycje”, „Kliknij Kup teraz…”, a przy każdym produkcie nazwa, `Cena`, `Ilość` i przycisk `Kup teraz` **po prawej**.
   Niżej menu z innymi ofertami, `Wróć do oferty`, `Powrót do kategorii`.
3. **Okienko Zamówienie**: Produkt (wpisany), Ilość (domyślnie 1), Metoda płatności (lista z ikonkami).

### Ticket po kolei
1. Prywatnie jedno zdanie: „Ticket utworzony: #kanał”.
2. Na tickecie: ping, `× ZAMÓWIENIE`, **Informacje O Użytkowniku** (Ping, TAG, ID + awatar) ─ **Informacje O Zamówieniu** (ID, Kategoria, Produkt, Ilość, Płatność) ─ `Zamknij Ticketa` `Ustawienia Ticketa` `Przejmij Ticketa` ─ baner ─ stopka. Pomoc nie ma „Przejmij”.
3. Osobno mała wiadomość bez banera: „Żaden sprzedawca jeszcze Ci nie odpowiedział? Nadal czekasz na zamówienie?” + 1 przycisk. Po kliknięciu szarzeje i idzie ping do działu.
4. Przejęcie: ping klienta, mały nagłówek `× PRZEJĘCIE` i jedno zdanie. Kanał zmienia nazwę na `🔒ヽnick`.
5. Bez uprawnień: samo jedno zdanie.

### Karty
- **Legit check** (Fox, Fresh): Produkt, Ilość, Cena, Metoda Płatności ─ Kupujący, Sprzedający ─ szeroki wyłączony przycisk `Zakup został potwierdzony` ─ baner.
- **Opinia:** Twórca Opinii, Treść, Co Możemy Poprawić ─ Jakość Produktów, Czas Realizacji, Przebieg Transakcji (gwiazdki w pigułce), awatar, baner, reakcje bota.
- **Blacklista i Oszuści:** Użytkownik, ID, Data Dodania, Powód, awatar + przyciski „usuń” i „odwołaj się” (przy oszuście też „dowody”). W stopce „wystawione przez…”.
- **Konkurs:** Nagroda, Ile Osób Wygra ─ Koniec, Wymagania + `Kliknij, aby dołączyć` i wyłączony licznik osób.
- **Restock:** Dodał, Ping, 1 zdanie + `Złóż Zamówienie`, `Otrzymuj Pingi`.
- **Karta sprzedawcy:** Sprzedawca, Ilość Legitek, Kasa Przyjęta, awatar ─ „Ostatnie 5 Legitek” jako numerowana lista.
- **Twoje statystyki:** 3 osobne cytaty: Wydałeś U Nas, Twoja Aktualna Ranga, Do Następnej Potrzebujesz.
- **Partnerstwo:** kto, kto zawarł, ile razem zrobił, ile zarobił + awatar, bez banera.
- **Czat to nie rynek:** 1 pogrubione zdanie + 3 strzałki, bez banera.
- **Logi:** nagłówek `× LOGI`, pogrubiona nazwa zdarzenia, 3–5 wierszy, awatar.

### Baner
Logo albo maskotka z lewej, tytuł z prawej w 1–2 liniach i **dwóch kolorach**, za nimi rozmyty wzór z logo, w rogach drobne ikonki z tematyki.

### Serwer (kolejność od góry, z FoxShop)
Statystyki (Użytkownicy, Klienci, Wydano) → Lobby (powitalnia, zaproszenia) → Ważne (regulamin, ogłoszenia, konkursy, blacklista, oszuści, restock)
→ Zakupy (stwórz ticketa, nasze produkty, metody płatności, rekrutacja) → Legitki (legit checki, opinie, zaznacz reakcje, dzienne lc) → Strefa Klienta → Czat
→ tickety → Przejęte → strefa ekipy → logi. Emotka kanału pasuje do tematyki sklepu, a nie do słowa (`🦀ヽstwórz·ticketa`, `⛵ヽnasze·produkty`).

---

## 1. Budowa panelu

Kolejność jest zawsze ta sama. Między częściami stoi separator (kreska).

```
┃ [0] PASEK (opcja)    cienki baner na samej górze, nad nagłówkiem (AquaStore, WizardShop)
┃ [1] NAGŁÓWEK         duży napis w ramce:  🐻︲BEARSHOP™ × STWÓRZ TICKET
┃ ────────────
┃ [2] ZACZEPKA         > <ikona>︲**Pytanie** do klienta…            (biała)
┃     (pusta linia)
┃ [3] WEZWANIE         > -# <strzałki>︲**Wybierz** … __**poniżej**__!  (SZARE)
┃ ────────────
┃ [4] INTERAKCJA       1 menu albo 1–3 przyciski
┃ ────────────
┃ [5] BANER            logo z lewej, nazwa panelu z prawej
┃ ────────────
┃ [6] STOPKA           -# <logo> © 2026 Marka™ × Nazwa Panelu
```

| Rodzaj wiadomości | Nagłówek | Treść | Baner | Stopka |
|---|---|---|---|---|
| Stały panel na kanale | duży | zaczepka + szare wezwanie | ✅ | ✅ |
| Podsumowanie ticketa | duży | dane w dwóch blokach + awatar | ✅ | ✅ |
| Karta (LC, opinia, konkurs, restock, nowa osoba) | duży | wiersze danych | ✅ | ✅ |
| Odpowiedź prywatna, sukces, wynik | duży | 1 zdanie albo 3 wiersze | ❌ | ✅ |
| Oferta i lista produktów (prywatnie) | **mały, 1 linia** | lista / produkty | ❌ | ✅ |
| Powiadomienie, przejęcie, „Czat to nie rynek”, partnerstwo, stawka | duży | 1–3 zdania albo wiersze | ❌ | ✅ |

- **Jeden kolor** na cały bot: pasek z lewej, ikony, banery. Bear = ciemny pomarańcz, Space = fiolet, Aqua i Wymieniaj = niebieski.
- **Awatar osoby po prawej** (miniatura), gdy panel jest o kimś: nowa osoba, podsumowanie ticketa, opinia, karta sprzedawcy, partnerstwo.
  WymieniajPLN daje tam logo sklepu w panelu klienta i ticketów – to opcja.
- **Ikony** to custom emotki w kolorze marki: ciemny kwadracik z ikoną. Jedna ikona na początku linii, potem `︲`.

---

## 2. Trzy style nagłówka

Wybierasz jeden na cały bot i trzymasz się go wszędzie.

| Styl | Jak wygląda | Stopka | Kiedy |
|---|---|---|---|
| **Bear** | `🐻︲ʙᴇᴀʀsʜᴏᴘ™ × sᴛᴡóʀᴢ ᴛɪᴄᴋᴇᴛ` – małe kapitaliki | `© 2026 BɛarShop™ × Panel Ticketów` | domyślny |
| **Space** | `🪐︲Spɑcɛ Shop™ × Tɩckɛty` – zwykłe litery, podmienione tylko `ɑ ɛ ɩ` | `<logo> • SpaceShop™ © 2026` | spokojniejszy, czytelny |
| **Aqua** | cienki pasek z logo nad nagłówkiem + kapitaliki | `© 2026 AquaStore × Panel Ticketów` | gdy są ładne grafiki |

- Format: `# ` + ramka z kodem. Emotka marki jest odsunięta spacjami, więc na telefonie stoi sama w 1. linii po prawej,
  pod nią `MARKA™ ×`, a niżej tytuł.
- W ramce działają tylko zwykłe emoji. Własna `<:x:id>` pokaże się tam jako tekst.
- Mały nagłówek (oferta, lista produktów): ta sama ramka bez `# `, wszystko w jednej linii.
- WymieniajPLN ma mały nagłówek w całym bocie. Dobry wybór, gdy nazwa marki jest długa.

---

## 3. Pisanie tekstu

- **Zaczepka:** 1–2 pytania o to, czego klient chce. Bez tłumaczenia, jak działa bot.
- **Wezwanie:** 1 szare zdanie. Zaczyna się od „Wybierz”, „Kliknij” albo „Skorzystaj”, a na końcu jest „poniżej!”.
- **Pogrubienie** na słowa, które niosą sens. **Podkreślenie** na miejsce albo rzecz. Czasem oba naraz: **__poniżej__**.
- **Wartości w pigułkach:** `60.00 PLN`, `26 osób`, `24h`, `-10%`. Kwoty zawsze z dwoma miejscami po przecinku.
- **Wiersz danych:** `` > <ikona>︲**Etykieta:** `wartość` ``. Etykiety z wielkich liter: „Metoda Płatności”, „Czas Realizacji”.
- **Blok danych** to 2–4 wiersze. Następny temat = nowy cytat po pustej linii albo po separatorze.
- **Czas** jako znacznik Discorda („3 minuty temu”, „za 12 minut”). Data rekordu kursywą w nawiasie: *(z 15 grudnia 2026)*.
- **Długość:** panel do ok. 25 słów, odpowiedź prywatna 1 zdanie. Dłuższe są tylko: regulamin, rekrutacja, zarabianie na statusie i market.
- Na dłuższe teksty w WizardShop była odpowiedź „Zmniejsz do poprzedniej wersji”, więc **w razie wątpliwości krócej**.

**Wzór rytmu** (Panel Klienta z BearShop):
```
> <ikona>︲**Jesteś ciekaw** ile wydałeś **u nas** swojej __kaski__? Albo **__interesuje cię__** topka **naszych** __wspaniałych__ klientów?

> -# <strzałki>︲**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!
```

---

## 4. Menu, przyciski, formularze

**Menu**
- Placeholder: `🐻︲Wybierz Interesującą Cię Kategorię!` – emotka marki albo 💡, wielkie litery na początku słów.
- Opcja = ikona + `︲Nazwa` + **krótki opis, 3–6 słów** („Sprawdź ile wydałeś u nas!”). Opis mówi, co się stanie po kliknięciu.
- Bez powtarzania listy opcji w tekście panelu.
- Po wyborze menu wraca do placeholdera, żeby dało się kliknąć drugi raz to samo.

**Przyciski**
- Szare, ikona + `︲Tekst`. Na panelu publicznym pełne zdanie: „Kliknij, aby wystawić opinię!”.
- W tickecie, restocku i zarabianiu przyciski stoją **jeden pod drugim**.
- **Licznik jako wyłączony przycisk** pod głównym: „W konkursie wzięło udział 45 osób!”, „Super zniżki losowały: 86 osób!”,
  „Dzięki, że wbiłeś! Jesteś z nami jako 3168 osoba”. Liczba odświeża się sama.
- Przycisk obok tekstu (sekcja) tylko przy produkcie i przy „Sprawdź nasz regulamin”.

**Formularz „Zamówienie”**

| Pole | Wymagane | Szczegół |
|---|---|---|
| Produkt | ✅ | podpowiedź „np. Netflix Premium 1m”; z listy produktów wpisuje się samo: `Nazwa (18.00 PLN)` |
| Ilość | ✅ | domyślnie `1` |
| Jakiej Metody Płatności Użyjesz? | ✅ | lista z ikonkami, nie pole do pisania |
| Kod Zniżkowy (opcjonalnie) | ❌ | „Wpisz kod zniżkowy jeśli posiadasz...” |

Inne typy ticketa mają swoje pola. Pomoc to jedno pole: „Treść Pomocy”.

---

## 5. Tickety

**Panel „Stwórz Ticket”**
- Góra: „**Chcesz zakupić produkt** bądź **potrzebujesz pomocy** od __administracji__? Bądź __Twój produkt wygasł__ i chcesz go **wymienić**? Lub **coś innego**?”
- Dół: „**Skorzystaj** z menu **__poniżej__** i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!”
- Menu: Zamówienie • Potrzebuję Pomocy • Chcę Złożyć Reklamację • Zgłoś Oszusta (do tego, zależnie od sklepu: Middleman, Partnerstwo, Odbiór Nagrody).

**Przebieg**
1. Klient wybiera kategorię → formularz → prywatne **SUKCES**: „**Sukces!** Twój ticket **został utworzony**! Znajdziesz __go__ na #kanał.”
2. Powstaje kanał `🛒•nick` (zamówienie) albo `❓•nick` / `🆘︲pomoc-nick`, w kategorii swojego typu.
3. Bot wysyła i **przypina PODSUMOWANIE TICKETA** (awatar po prawej):
   - **Informacje O Użytkowniku:** Ping • TAG • ID Użytkownika
   - **Informacje O Zamówieniu** (w innych typach „O Tickecie”): ID Ticketa • Kategoria Ticketa • odpowiedzi z formularza
   - przyciski jeden pod drugim: `Zamknij Ticketa` • `Ustawienia Ticketa` • `Przejmij Ticketa` ↔ `Odprzejmij Ticketa` (przy pomocy: `Dodaj Sprzedawców`)
   - baner „Ticket zakup” / „Podsumowanie ticketa”, stopka „× Zamówienie”
4. Zaraz pod nim **POWIADOMIENIE** bez banera: „**Żaden sprzedawca** jeszcze Ci nie odpowiedział? Nadal czekasz na **zamówienie**? Kliknij przycisk poniżej, aby ich **powiadomić**.” + przycisk „Powiadom sprzedawców”.
5. Ktoś z ekipy klika „Przejmij” → **PRZEJĘCIE TICKETA**: „@sprzedawca **przejął** tego ticketa! **Teraz to On** zajmie się tym zamówieniem.”
   (w nowych botach neutralnie: „Od teraz **zajmie się** tym zamówieniem.”)
6. **Przejęty ticket przeskakuje do kategorii tego sprzedawcy:** `🐻︲BɛarShop™ × nick`. Po odprzejęciu wraca.
7. Zamknięcie → transkrypt na kanał swojego typu (osobno zamówienia, pomoc, reklamacje, middleman, oszust, partnerstwa).

> ⚠️ **Zamyka tylko ekipa.** Klient, który kliknie „Zamknij”, dostaje prywatną odmowę.
> ID zawsze w pigułce, żeby dało się je skopiować.

---

## 6. Produkty

**Nasze Produkty – trzy kroki, wszystko po pierwszym panelu jest prywatne:**
```
PANEL „Nasze Produkty”  →  OFERTA NITRO (mały nagłówek)  →  NITRO GIFT (mały nagłówek)  →  formularz  →  ticket
menu: kategorie             lista podkategorii + menu         produkty z przyciskami
```
- Góra: „**Masz ochotę** na film? Może wolisz __pograć w gry__? **A może szukasz** __v-bucksów__? U nas **__znajdziesz wszystko, czego potrzebujesz__**!”
- Dół: „**Wybierz** kategorię produktu, który Cię **interesuje**!”
- **Oferta kategorii:** punkty `• <ikona>︲**Nitro Gift**` i menu „Nitro - Wybierz Podkategorię”.
- **Produkt:** po lewej `[<ikona>] × **Nazwa**`, po prawej przycisk „Kliknij, a…”, pod spodem w cytacie `Czas Trwania: **1 Miesiąc**`, `Cena: **18.00 PLN**`, `Ilość: **1**`.
  Między produktami separator. Przycisk otwiera formularz z wpisanym już produktem.
- **Lista produktów (Space, nowszy filmik):** góra `Ścieżka: Nitro › Nitro Gift` • `Oferta: 5 produktów` + szare „Wybierz produkt i kliknij Kup Teraz!”,
  potem 4 produkty na stronę (nazwa z przyciskiem `Kup Teraz` obok, dane pod spodem), `Wstecz` `1/2` `Dalej`, menu z innymi ofertami tej kategorii i dwa powroty.
  W menu kategorii opis pod nazwą = co jest w środku.
- **Formularz „Zamówienie” ma dwa wejścia:** `Kup Teraz` → pole Produkt już wpisane; `Zakup` w menu ticketów → pole puste i klient pisze sam.
  Wpisane jest w ofercie → bot dobiera produkt i cenę; nie ma go → ticket bez ceny, a sprzedawca klika `Ustaw Cenę`.
- **Dopisek pod panelem** (osobna wiadomość, 3 linie): ceny się zmieniają, zapytaj sprzedawcę • nie widzisz produktu → #wyszukaj-produkt • promocje → #restock.
- **Wyszukaj Produkt:** osobny kanał, wpisujesz nazwę i dostajesz trafienia.

**Metody Płatności:** jeden blok, wiersz na metodę: `` <ikona>︲**Blik** - **`0% Prowizji`** ``. Minimum tylko tam, gdzie jest (`20% Prowizji, min. 30.00 PLN`). Bez menu.

**Restock** (karta na każdy towar): Dodał • Ping (rola) • Oferta + przyciski „Kup produkt” i „Otrzymuj Pingi” + baner „Nowości”.
Osobne kanały na restock, gry i przeceny, gdy sklep jest duży.

---

## 7. Panele klienta

**Panel Klienta** – menu:

| Opcja | Opis |
|---|---|
| Sprawdź Swoje Statystyki | Sprawdź ile wydałeś u nas! |
| Obczaj Swoją Historię Zakupów | Zobacz ostatnie transakcje! |
| Zobacz Topkę Klientów | Obczaj ranking najbogatszych klientów! |
| Zobacz Zniżki | Sprawdź swoje korzyści za wydaną kwotę! |
| Przenieś Rangi | Przenieś dane na nowe konto! |
| Wygeneruj / Usuń Klucz Przenoszenia | Wygeneruj nowy klucz do przenoszenia rang! |

**Statystyki klienta = zawsze 3 wiersze** (jak w WymieniajPLN), bez banera:
```
> »︲**Wydałeś __u nas__:** `0.00 PLN`
> »︲Twoja **__aktualna__** ranga: `Brak rangi`

> »︲Do **następnej __potrzebujesz__:** `250.00 PLN`
```

**Wylosuj Zniżkę**
- Góra: „**Witaj** w systemie **__dropów__**! Raz na `24h` możesz __wylosować__ zniżkę…”
- Przycisk „Kliknij, aby wylosować świetną okazję!” + wyłączony licznik „Super zniżki losowały: 86 osób!”.
- Wynik (prywatnie, 3 linie): „Gratulacje @x! … dostajesz `-10%` **na wszystko**.” • „Zniżka będzie **widoczna** przy następnym zamówieniu.” • „Kolejny rzut możliwy `za 24h`.”

**Zarabiaj / Odbierz Status**
- Blok 1: ustaw nasz status i odbieraj nagrody co `24h` • Wymagany status: `.gg/sklep`
- Blok 2: pierwszy odbiór po `12h` • Nagroda: losowo `0.25 PLN – 0.75 PLN` • Wypłata od `5.00 PLN`
- Szare: „**Uwaga!** Jeśli **zdejmiesz** status, licznik __startuje od zera__.”
- Przyciski: Odbierz nagrodę • Sprawdź balans • Wypłać środki. Kwoty ustawia owner.

**Wybierz Pingi** (AquaStore)
- Góra: „**Jeśli zależy Ci** na tym, by być __zawsze na bieżąco__ … odbierz swoje rangi **poniżej**!”
- 4 bloki: ikona + **nazwa roli**, pod spodem 1 szare zdanie. Konkursy („darmo to uczciwa cena”), Restocki, Promocje, Ogłoszenia.
- Menu wielokrotnego wyboru: „Wybierz Role Jakimi Jesteś Zainteresowany!”. Odznaczenie zabiera rolę.

---

## 8. Zaufanie (LC, opinie, statystyki)

**Legit Check – dwa warianty, wybierasz jeden:**
- **Wiadomości `+rep` od klientów** (Bear, Wymieniaj). Panel ze wzorem bot przesyła pod każdy nowy `+rep`, na kanale jest slowmode:
  - `**Wzór:**` `+rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda Płatności]`
  - `**Przykład:**` `+rep @sprzedawca 1x Netflix Premium 1m [15.00 PLN] [BLIK]`
  - przy wymianach: `+rep @realizator Exchanged (Z CZEGO) to (NA CO) [KWOTA PLN]`
- **Karta od bota** (Space): Produkt • Ilość • Cena • Metoda Płatności, potem Kupujący • Sprzedający, potem przycisk potwierdzenia i baner.

**Czy Jesteśmy Legit?** (kanał „zaznacz reakcje”)
- ✔ „Uważasz, że **jesteśmy __LEGIT__**? Zostaw reakcję ✔ __pod__ **tą wiadomością!**”
- ✖ „Twierdzisz, że __nie__ **jesteśmy __LEGIT__**? Zareaguj ✖ __pod__ **tą wiadomością!**”
- szare: „**Wystawienie** reakcji ✖ __bez dowodu__ skutkuje **natychmiastową przerwą na 7 dni**!”

**Opinia** (karta z awatarem)
- Blok 1: Twórca Opinii • Treść (pogrubiona pigułka) • Co Możemy Poprawić
- Blok 2: Jakość Produktów • Czas Realizacji • Przebieg Transakcji – każda jako `⭐⭐⭐⭐⭐`
- Bot sam dodaje reakcję. Mały panel „Wystaw Opinię” (3 zdania + przycisk, bez banera) zawsze wraca na dół kanału.

**Dzienne LC**
- Blok 1: Data • Łącznie wystawiono • Łączna wartość zamówień
- Blok 2: Rekord dzienny `10 LC` *(15.12.2026)* • Do rekordu brakuje `8 LC`
- szare: „__Dziękujemy__ za to, że **jesteście z nami!**”

**Dzienne Statystyki** (nowa wiadomość o 00:00, potem edytowana co 15 min)
- Statystyki __dotyczą__ **dnia**: `25.12.2026`
- Dzisiaj __wbiło__ do **nas** • Niestety, postanowiło **wyjść** • **Saldo** osób __wyniosło__
- Otworzyliście **dzisiejszego** __dnia__ `12 ticketów` • **Osiągnęliśmy** dzięki __wam__ `2 LC` • **Współczynnik** __realizacji__ `16.67%` • **Łączny dzisiejszy** obrót
- **Aktualny** rekord LC *(z datą)* • Oraz rekord __wydanej kaski__ *(z datą)*
- szare: Ostatnia aktualizacja: 3 minuty temu • Następna aktualizacja: za 12 minut

---

## 9. Wejście na serwer

**Nowa Osoba** (awatar po prawej)
- „**Hejka** @x! Miło **Cię** u __nas widzieć__!” • „**Jest** nam __mega mega__ miło, że **wpadłeś**. Rozgość się!”
- szare: „**Przypominamy**, że __nieprzestrzeganie__ **regulaminu** może wiązać się z __lotą__.”
- sekcja „**Sprawdź __nasz__ regulamin**” z przyciskiem-linkiem po prawej i szarym „Zanim __zrobisz__ ticketa, **prosimy** - obczaj __nasz__ **regulamin**.”
- wyłączony przycisk z numerem osoby, baner „Witamy”

**Zaproszenie**
- „@x **dołączył** na __serwer__ dzięki @y z **użyciem __kodu__**: `kod`” • „@y **posiada __aktualnie__**: **1** zaproszeń”
- gdy nie wiadomo, kto zaprosił: „…ale __nie udało__ mi się **ustalić**, kto **__zaprosił__**. Prawdopodobnie przez link serwera!”

**Weryfikacja** stoi w osobnej kategorii „Start!” i tylko ją widać przed weryfikacją.

---

## 10. Informacje

- **Regulamin:** 2 zdania („**Bycie** na __naszym serwerze__ oznacza **automatyczną** akceptację…”, „**W razie jakichkolwiek** problemów…”)
  + przyciski „Kliknij, aby zapoznać się z regulaminem” i „Kliknij, aby zgłosić problem”.
  Treść otwiera się prywatnie: „Regulamin – 1/6”, punkty 1.1–1.4, przyciski Poprzednia / Następna.
- **Konkurs:** Nagrodą W Konkursie Jest • Nagrodę Może Wygrać `5 osób` • separator • Koniec: za 19 dni (pełna data) • Wymagania.
  Przyciski: „Kliknij, aby dołączyć do konkursu!” + wyłączony licznik osób.
- **Nasza Kadra:** „**Poznaj** naszych **__sprzedawców__**! …” + przycisk → prywatna lista (nick z limitem, @tag w opisie) →
  karta z awatarem: Sprzedawca • Ilość Legitek • Kasa Przyjęta, a pod nią „Ostatnie 5 Legitek”: `Produkt` · `30.00 PLN` · data.
- **Limit sprzedawcy w nicku:** `Nick [LIMIT 40]`, bez limitu `[LIMIT NL]`.
- **Backup / Nie Strać Nas:** link na zapasowy serwer. **Blacklista** i **Oszuści:** karty z dowodem. **Nasza Strona:** link.
- **Boosty:** osobne kanały „co jest za boosty”, „benefity za level 1”, „benefity za level 2”.

---

## 11. Partnerstwa i ekipa

- **Zostań Realizatorem:** „**Chcesz __zarobić__** w pełni __legalną__ i szybką **kaskę**? Wystarczy **realizować** __partnerstwa__ na naszym serwerze!” + 1 przycisk.
- **Nowe Partnerstwo** (miniatura po prawej, bez banera): Kto __nawiązał__ • Kto został __partnerem__ • Członkowie serwera partnerskiego • Łączna liczba partnerstw • Dzisiejsze partnerstwa `1/6` • Łączny zarobek.
- **Zmieniono Stawkę:** Nowa stawka • Zmieniona przez • „**Udanego** robienia partnerstw **__kochani__**!”.
- **Rekrutacja:** 2 zdania wstępu, potem każde stanowisko osobno: „**Sprzedawca** — ✔︲**Otwarta**” i szare „Zapytamy o __budżet__, **dostawców** i liczbę LC.”
  Na dole szare „**Pamiętaj!** Jedna osoba = **jedna** otwarta __aplikacja__…” i menu ze stanowiskami. Po wysłaniu otwiera się prywatny ticket.
- **Sprzedawcy mają swoją strefę:** regulamin sprzedawcy, ogłoszenia, panel sprzedawcy, rozliczenia, zmiany, czat. **Realizatorzy** tak samo.
- **Rozliczenia:** sprzedawca oddaje prowizję, ekipa zatwierdza na kanale „akceptacja rozliczeń”. Są zwolnienia (whitelist) i zawieszenia.

---

## 12. Czat i market

**Czat To Nie Rynek!** (bot przypomina sam na #czat, bez banera)
- nagłówek w treści: ✖ „**Czat to __nie targowisko__ — handel tutaj jest zabroniony**”
- 3 strzałki: nie wystawiaj ofert (ani na czacie, ani na PV) • podkradanie klientów = **ostrzeżenie albo ban** • chcesz coś kupić? → #stwórz-ticketa

**Sprzedaj Konto / Sprzedaj Skiny**
- 4–5 krótkich kroków z ikonami: co wpisać, zdjęcia (max 5), kto sprawdza wniosek, gdzie trafi ogłoszenie, jak kupuje klient
- szare: „Wymagana ranga **Klient**. Nie podawaj loginu ani hasła — wniosek będzie widoczny publicznie.”
- wniosek → zarząd akceptuje → karta na #market z przyciskiem „Kup konto” → ticket

---

## 13. Kanały i kategorie

**Zapis**

| Co | Wzór | Uwagi |
|---|---|---|
| Serwer | `🐻ヽBɛar Shop™ × Sɛzon 1` | |
| Kategoria | `🐻ヽBɛar Shop™ • Zakupy!` / `🪐︲Spɑcɛ Shop • Zakupki` / `«· 🌊︲AquaStorɛ™ • Zakupki ·»` | jeden wzór na cały serwer |
| Kanał | `🎫ヽstwórz·ticketa` | słowa łączy `·`, podmienione tylko `ɛ ɩ` (czasem `ø`) |
| Licznik | `✅ヽlɛgit·chɛcks➔346` | sam się zmienia |
| Głosowe statystyki | `🔔ヽUżytkownicy: 5399`, `Klienci: 100`, `Wydano: 8396.50 PLN` | zamknięte, na samej górze |

**Emotki kanałów pasują do tematyki** (zwykłe emoji, każda inna). Space: 🛰️ produkty, 🚀 reakcje, ☄️ oszuści, 👾 blacklista, 🌘 zniżka.
Aqua: 🐬 legit checki, 🌴 produkty, 🧭 ogłoszenia, 🎣 zniżka. To robi klimat serwera, więc dobierasz je od nowa w każdym sklepie.

**Układ serwera (od góry)**

| Kategoria | Kanały |
|---|---|
| Statystyki | głosowe: użytkownicy, klienci, wydano |
| Start / Hejka | weryfikacja, witamy, zaproszenia, regulamin |
| Informacje | ogłoszenia, konkursy, wybierz pingi, blacklista, oszuści, nasza kadra, backup, nasza strona |
| Zakupy | stwórz ticketa, nasze produkty, wyszukaj produkt, metody płatności |
| Legitność | legit checki➔, opinie klientów➔, zaznacz reakcje➔, dzienne lc➔, dzienne statystyki |
| Restocki | restock, przeceny, dropy |
| Strefa Klienta | panel klienta, wylosuj zniżkę, zarabiaj |
| Społeczność | czat, komendy, propozycje, głosowy |
| Partnerstwa | partnerstwa, nasza reklama, zostań realizatorem, stawki |
| Nagrody | co jest za boosty, benefity |
| Market (opcja) | sprzedaj konto, sprzedaj skiny, market |
| Płatne Reklamy (opcja) | kanał dla klienta |
| Tickety | osobna kategoria na typ + kategoria każdego sprzedawcy |
| Strefa Sprzedawców / Realizatorów | regulamin, ogłoszenia, panel, rozliczenia, zmiany, czat |
| Administracja | czat zarząd, czat administracja, komendy bot, akceptacja rozliczeń, awanse, dowody, grafiki, zapiski |
| Transkrypty | osobny kanał na typ ticketa |
| Logi | ogólne, rozliczenia, wypłaty, zarobki, przejmowania, bezpieczeństwo, dropy, reklamy, antylink, sprzedawcy |

---

## 14. Komendy

Komendy BearShop jako punkt odniesienia. Klient klika w panele, komendy są dla ekipy.

- **Tickety:** `/przejmij` `/odprzejmij` `/zamknij` `/wezwij` `/dodaj-osobe` `/usun-osobe` `/autolc` (wystawia `+rep` za osobę, która nie odpisuje)
- **Rozliczenia:** `/dodaj-dane-rozliczenia` `/edytuj-…` `/usun-…` `/rozliczenie-sprawdz` `/rozliczenia-whitelist dodaj | lista | usun`
- **Partnerstwa:** `/sprawdz-partnerstwa` `/ustaw-partnerstwa` `/usun-partnerstwa` `/ustaw-stawke`
- **Ekipa:** `/zawieszenie-nadaj` `/zawieszenie-zdejmij`
- **Serwer:** `/panel` `/konkurs` `/reroll` `/blacklista` `/dodaj-oszusta` `/boosty check | panel | set | sync` `/verifyall` `/ghostping-test`

---

## 15. Co bot robi sam

- przypina podsumowanie ticketa i pokazuje „Powiadom sprzedawców”
- przenosi przejęty ticket do kategorii sprzedawcy, a po odprzejęciu z powrotem
- liczniki w nazwach kanałów (LC, opinie, reakcje, dzienne LC) i w kanałach głosowych
- panel ze wzorem LC i „Wystaw Opinię” zawsze na dole kanału
- nowa karta statystyk o 00:00, odświeżana co 15 min, rekordy z datą
- „Czat to nie rynek” co jakiś czas na #czat
- liczniki na wyłączonych przyciskach (konkurs, zniżki)
- powitanie z numerem osoby i kto zaprosił
- transkrypt na kanał swojego typu

---

## 16. Lista przed oddaniem

- [ ] Kolejność: nagłówek → zaczepka → szare wezwanie → baner → menu/przycisk → stopka
- [ ] Jeden styl nagłówka i stopki w całym bocie, separator `︲` bez spacji
- [ ] Zaczepki własne, pod tematykę. Panel do ok. 25 słów
- [ ] Szare wezwanie zaczyna się od „Wybierz / Kliknij / Skorzystaj”
- [ ] Opcje menu: ikona, nazwa, opis 3–6 słów
- [ ] Odpowiedzi prywatne bez banera, oferta z małym nagłówkiem
- [ ] Awatar po prawej tam, gdzie panel jest o osobie
- [ ] Statystyki klienta: 3 wiersze
- [ ] Ticket: sukces → podsumowanie przypięte → powiadomienie → przejęcie → kategoria sprzedawcy → transkrypt
- [ ] Ticket zamyka tylko ekipa
- [ ] Emotki kanałów pod tematykę, każda inna
- [ ] Liczniki, panele na dole kanału i dzienne statystyki działają też po restarcie
- [ ] Zero cudzych logo, maskotek, nicków i ID

---

## 17. Skąd brać gotowy kod

Nowego bota zaczynasz od `sweetshop/` (najnowszy wygląd, wszystkie moduły sklepu). Wygląd siedzi w `src/style/ui.js`, teksty w `src/config.js`.

| Funkcja | Gdzie jest |
|---|---|
| Pasek u góry, `︲`, nagłówki, stopki, produkty w trzech krokach, tickety, LC, statystyki, klucz przenoszenia | `wizardshop-bot/` |
| „Czat to nie rynek” co jakiś czas | `anarchiashop/src/modules/rynek.js` |
| Rekrutacja na Pomocnika i Sprzedawcę | `anarchiashop/` |
| Zarabianie na statusie | `wintercode/src/panels/earn.js` |

**W WizardShop inaczej niż na filmikach** (w nowym bocie zrób jak na filmikach):
- przejęte tickety idą do wspólnej kategorii „Przejęte”, a nie do kategorii każdego sprzedawcy;
- liczniki na wyłączonych przyciskach (konkurs, zniżki, numer osoby) i market z ogłoszeniami klientów trzeba dopisać.
