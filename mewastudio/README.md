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
- `/zakup dodaj klient kwota [opis]` – dodaje zakup klienta (sprzedawca = osoba, która wpisała komendę)
- `/zakup usun numer` – usuwa zakup dodany przez pomyłkę

Zakupy dodają administratorzy albo role z `sellerRoleIds`. Dane w `zakupy.json` i `kadra.json` (tworzą się same) – nie usuwaj.
Realizacje twórcy = zakupy, które dodał przez `/zakup dodaj`. Opinie liczą się z `opinie.json` (pod system opinii).
Banery: `banner-klient.jpg`, `banner-platnosci.jpg` – podmień na swoje (szeroki pasek ok. 1983×550).
Kanały paneli możesz ustawić w `channels` – wtedy `/panel` wyśle panel od razu na właściwy kanał.
