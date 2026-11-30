# 🌙︲Notharis Studio

Bot Discord Notharis Studio (dawniej MewaStudio), Components V2. Ma tickety, opinie, legit checki, blacklistę, rekrutację, konkursy, kadrę, Panel Klienta,
a od tego update’u także **portfolio**, **cennik z kolejką**, **Czy jesteśmy legit** i nową **powitalnię**.

## 🆕 Co nowego (update Notharis)
| Co | Jak działa |
|---|---|
| 🎨 Nowy wygląd | Logo, 23 banery i nagłówki `🌙︲NOTHARIS STUDIO™ × …`. Stopka: `<logo>︲© 2026 Notharis Studio™ × …` |
| 🔄 Samo się przemaluje | Przy pierwszym starcie bot sam znajduje stare panele MewaStudio (tickety, płatności, regulamin, legit…) i podmienia je na nowe. Nazwa bota zmienia się na `Notharis Studio ヽ Bot`, a avatar na nowe logo |
| 📁 Nowe kanały | Bot sam zakłada `📌︲zaznacz-reakcje→0`, `🖼️︲portfolio` i `💸︲cennik` (kategorie w `newChannels`) i wysyła na nie panele. Klienci je widzą, ale nie mogą tam pisać |
| 👋 Powitalnia | Układ jak AquaCode: powitanie z awatarem, przypomnienie o regulaminie, przyciski **Sprawdź Regulamin!** i **Nasze Portfolio** oraz szary przycisk „Jesteś naszym 1337. członkiem” |
| ✅ Czy jesteśmy legit | Bot sam dodaje reakcje ✅ i ❌. Liczba ✅ trafia do nazwy kanału, a inne emotki znikają. Każde ❌ to PV do tej osoby i wpis w logach z przyciskami **Przerwa 7 dni** / **Ma dowód – zostaw** (`czyLegit.autoPrzerwa: true` daje przerwę od razu) |
| 🖼️ Portfolio | `/portfolio dodaj` otwiera formularz: tytuł, usługa, opis, link i do 10 zdjęć. Praca ląduje na kanale, a panel z kategoriami zawsze wraca na dół. Klient przegląda prace ◀ ▶ i klika **Zamów podobne**, co otwiera ticket z wybraną usługą. Na karcie twórcy w kadrze widać liczbę prac i przycisk **Zobacz portfolio** |
| 💸 Cennik | Usługi z cenami i czasem realizacji (`price`, `time` w `tickets.services`) i kolejka zleceń, która odświeża się sama. Wybranie usługi otwiera formularz zamówienia |
| ⏸️ /studio | `/studio status:Przerwa info:Urlop do 10.12` blokuje zakupy (cennik, portfolio i tickety). `/studio status:Otwarte` je odblokowuje |


## Start (hosting Pterodactyl / NestHost)
1. Wgraj **zip** do głównego katalogu serwera i rozpakuj go tam (Unarchive). Paczek (`node_modules`) nie wgrywasz – hosting instaluje je sam z `package.json`.
2. Startup: **MAIN_FILE = `index.js`**, „Additional Node packages” – **puste**, Node 18 lub nowszy.
3. Token: plik `.env` obok `index.js` → `TOKEN=...` (albo `token: '...'` w `config.js`).
4. Plików `*.json` z danymi nie usuwaj – tam są tickety, opinie, zakupy itd.

Jeśli coś jest nie tak, bot pisze w konsoli dokładnie co (zły token, brak paczek, za stary Node, brak pliku, wyłączone intenty).

## Pliki
| Gdzie | Co |
|---|---|
| `index.js` | plik startowy – kontrola środowiska i ładowanie modułów po kolei |
| `config.js` | **ustawienia**: ID kanałów i ról, banery, płatności, usługi w ticketach, rekrutacja |
| `src/core/` | biblioteki, emotki bota, klient Discord, funkcje pomocnicze, zapis danych (`*.json`) |
| `src/systemy/` | wygląd i logika systemów: tickety, opinie, legit, blacklista, rekrutacja, konkursy, kadra… |
| `src/komendy/` | komendy slash i lista paneli dla `/panel` |
| `src/interakcje/` | przyciski / menu / formularze – każdy system ma swój plik, `router.js` je rozdziela |
| `src/zdarzenia/` | zdarzenia Discorda: start, nowa osoba, wiadomości, usunięty kanał, błędy |
| `src/start.js` | logowanie (sprawdza token, intenty, ponawia przy braku internetu) |
| `dane-startowe/` | (tylko w paczce na hosting) ID paneli – używane, gdy na hostingu nie ma jeszcze plików `*.json` |

Dane zapisują się atomowo (najpierw `.tmp`, potem podmiana), więc restart hostingu w trakcie zapisu ich nie psuje.

## Komendy
- `/panel typ:Panel Klienta` – Panel Klienta (menu: **Sprawdź ile wydałeś** / **Historia zakupów**)
- `/panel typ:Metody Płatności` – lista metod płatności z prowizjami (zmienisz je w `payments` w configu)
- `/panel typ:Nasza Kadra` – panel kadry z menu twórców (karta twórcy z avatarem i statystykami)
- `/kadra dodaj osoba stanowisko [od:dd.mm.rrrr]` / `/kadra usun osoba` – zarządzanie kadrą (panel odświeża się sam)
- `/panel typ:Opinie` – panel opinii (klient wybiera twórcę, ocenę ⭐1–5, zamówienie, treść)
- `/opinia usun numer` – usuwa opinię (np. spam) – numer jest w stopce opinii
- `/portfolio dodaj [tworca]` / `/portfolio usun numer` – prace w portfolio (kadra + administracja)
- `/studio status [info]` – przyjmujemy zamówienia / przerwa
- `/panel typ:Czy jesteśmy legit | Portfolio | Cennik` – ręczne wysłanie nowych paneli (normalnie bot robi to sam)
- `/panel typ:Dołącz do zespołu` – panel rekrutacji (wybór stanowisk, portfolio, doświadczenie, czas → ticket)
- `/panel typ:Tickety` – panel ticketów (Montaż, Grafika, Bot, Strona, Server Design, Pomoc, Rekrutacja)
- `/panel typ:Regulamin` – regulamin z przyciskami „zapoznaj się” / „zgłoś problem”
- `/panel typ:Legit Check` – wzór legit checka (sam wraca na dół kanału `channels.legit`)
- `/emotki wgraj plik:<ZIP albo obrazek> [gdzie: Na serwer / Do bota]` – bot sam wgrywa emotki z folderu (spakuj go do ZIP).
  Nazwa emotki = nazwa pliku. Na serwer: limit miejsc (bez boosta 50 statycznych + 50 animowanych). Do bota: do 2000 (używa ich tylko bot).
- `/konkurs` – nowy konkurs (nagroda, liczba zwycięzców, koniec: `1d 12h` / `30.11.2026 20:00`)
- `/wystaw_bl` – formularz blacklisty (użytkownik / ID, powód, dowody) → wpis na kanale blacklisty + PV do osoby
- `/sprawdz_bl osoba` – sprawdza, czy ktoś jest na blackliście
- `/zakup dodaj klient kwota [opis]` – dodaje zakup klienta (sprzedawca = osoba, która wpisała komendę)
- `/zakup usun numer` – usuwa zakup dodany przez pomyłkę

Zakupy dodają administratorzy albo role z `sellerRoleIds`. Dane w `zakupy.json` i `kadra.json` (tworzą się same) – nie usuwaj.
Realizacje twórcy = zakupy, które dodał przez `/zakup dodaj`. Opinie (liczba + średnia) pokazują się na karcie twórcy.

## Tickety
Ticket `🛒︲montaz-nick` / `⚠️︲reklamacja-nick` / `❓︲pomoc-nick` z podsumowaniem (avatar, zlecenie, metoda płatności, budżet, **Do zapłaty**) i przyciskami
**Zamknij** (powód → PV z transkryptem HTML + log) / **Ustawienia** / **Przejmij ↔ Odprzejmij**.
Ustawienia: dodaj / usuń osobę, wezwij klienta (PV), **ustaw cenę**, **oznacz jako zrealizowane** →
zakup trafia do Panelu Klienta i realizacji twórcy, klient dostaje PV z wzorem legit checka.
Gdy klient wystawi legit check (`+rep …`) na kanale `channels.legit`, ticket **zamyka się sam** po 10 s (transkrypt na PV + log).
Ping przy otwarciu: rola działu (`recruit.positions[].roleId` dla `dept` kategorii) + `tickets.staffRoleIds`.
Po `tickets.remindAfterMinutes` bez odpowiedzi zespołu pojawia się „Zespół nie odpisuje?” z przyciskiem **Powiadom zespół**.
Liczniki w nazwach: kanał legit checków i opinii – nazwa musi kończyć się liczbą, np. `legit-checki→0`.
**Włącz Message Content Intent** (discord.com/developers → Bot), inaczej transkrypty będą bez treści wiadomości.

## Rekrutacja
Podanie tworzy ticket `💼︲rekrutacja-nick` (kategoria `recruit.categoryId` albo auto „💼︲Rekrutacja”)
z podsumowaniem i przyciskami: **Zamknij** (z powodem → PV), **Ustawienia** (dodaj/usuń osobę), **Przejmij**,
**Przyjmij do zespołu** (wybór stanowiska → wpis do **Nasza Kadra**, opcjonalnie rola z `recruit.positions[].roleId`, gratulacje na PV).
Stanowiska i emotki zmienisz w `recruit.positions`. Role zarządu: `recruit.staffRoleIds`.

## Blacklista
Wpis z avatarem osoby obok danych i 3 przyciskami pod sobą: **Usuń z Blacklisty** (administracja),
**Sprawdź Dodane Dowody** (administracja – screeny z formularza w galerii) i **Odwołaj Się** (tylko ta osoba).
Screeny wgrane w `/wystaw_bl` bot kopiuje na prywatny kanał `📁︲dowody-bl` (albo `channels.dowody`), żeby nie wygasły.
Odwołania trafiają na `channels.odwolania` (albo bot tworzy prywatny `⚖️︲odwołania-bl`) z przyciskami
**Uwzględnij i usuń BL** / **Odrzuć** (z uzasadnieniem). Decyzja idzie do osoby na PV.
Osoba z blacklisty nie może wystawiać opinii. Opcjonalnie: `blacklist.roleId` – rola nadawana osobom z BL.

## Emotki
Folder `emotki/` albo plik `emotki.zip` (jeden plik zamiast 57) – przy starcie bot sam wgrywa brakujące jako swoje emotki aplikacji (`nh_logo`, `nh_gwiazda`, `nh_e30`…) – **fioletowy komplet Notharis**, razem z ikonkami płatności i kadry (dawniej emotki z serwera),
nie zajmują miejsc na emotki serwera. Gdyby się nie udało – używa zwykłych emoji.
Kanał opinii ustaw w `channels.opinie` – panel z przyciskiem zawsze wraca tam na dół.
Banery: `banner-*.jpg` – podmień na swoje (szeroki pasek 1800×500). Logo: `logo/logo.png` (bez tła) i `logo/logo-ikona.png` (ikona serwera / avatar).
Kanały paneli możesz ustawić w `channels` – wtedy `/panel` wyśle panel od razu na właściwy kanał.
