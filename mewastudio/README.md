# ☁️︲MewaStudio

Bot Discord – Panel Klienta (Components V2), jeden plik `index.js`.

## Start
1. Token: w `.env` wpisz `TOKEN=...` albo wklej go w `token: ''` na górze `index.js`.
2. Bot musi być na serwerze, z którego są emotki (`emoji_3`, `emoji_12`, `emoji_22`, `emoji_29`).
3. Plik startowy: `index.js`.

## Komendy
- `/panel-klienta` – wysyła Panel Klienta (menu: **Sprawdź ile wydałeś** / **Historia zakupów**)
- `/zakup dodaj klient kwota [opis]` – dodaje zakup klienta (sprzedawca = osoba, która wpisała komendę)
- `/zakup usun numer` – usuwa zakup dodany przez pomyłkę

Zakupy dodają administratorzy albo role z `sellerRoleIds`. Dane w `zakupy.json` (tworzy się sam) – nie usuwaj.
Baner: `banner-klient.jpg` – podmień na swój (najlepiej szeroki pasek ok. 1983×550).
