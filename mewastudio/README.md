# ☁️︲MewaStudio

Bot Discord – Panel Klienta (Components V2), jeden plik `index.js`.

## Start
1. Token: w `.env` wpisz `TOKEN=...` albo wklej go w `token: ''` na górze `index.js`.
2. Bot musi być na serwerze, z którego są emotki (`emoji_3`, `emoji_12`, `emoji_22`, `emoji_29`).
3. Plik startowy: `index.js`.

## Komendy
- `/panel typ:Panel Klienta` – Panel Klienta (menu: **Sprawdź ile wydałeś** / **Historia zakupów**)
- `/panel typ:Metody Płatności` – lista metod płatności z prowizjami (zmienisz je w `payments` w configu)
- `/panel typ:Nasza Kadra` – panel kadry z menu twórców (karta twórcy z avatarem i statystykami)
- `/kadra dodaj osoba stanowisko [od:dd.mm.rrrr]` / `/kadra usun osoba` – zarządzanie kadrą (panel odświeża się sam)
- `/panel typ:Opinie` – panel opinii (klient wybiera twórcę, ocenę ⭐1–5, zamówienie, treść)
- `/opinia usun numer` – usuwa opinię (np. spam) – numer jest w stopce opinii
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
Ticket `🔒︲design-nick` z podsumowaniem (avatar, zlecenie, metoda płatności, budżet, **Do zapłaty**) i przyciskami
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
Folder `emotki/` – przy starcie bot sam wgrywa je jako swoje emotki aplikacji (`ms_gwiazda`, `ms_opinie`…),
nie zajmują miejsc na emotki serwera. Gdyby się nie udało – używa zwykłych emoji.
Kanał opinii ustaw w `channels.opinie` – panel z przyciskiem zawsze wraca tam na dół.
Banery: `banner-klient.jpg`, `banner-platnosci.jpg` – podmień na swoje (szeroki pasek ok. 1983×550).
Kanały paneli możesz ustawić w `channels` – wtedy `/panel` wyśle panel od razu na właściwy kanał.
