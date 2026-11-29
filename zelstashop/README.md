# 💰︲ZelstaShop

Pełny bot sklepu z walutą MC (anarchia.gg / minestar.gg / Rapy.gg) – Components V2, jeden plik `index.js`.

## Start
1. Token w `.env` (`TOKEN=...`) albo w `token: ''` na górze `index.js`.
2. discord.com/developers → Bot: włącz **Server Members Intent** (powitania) i **Message Content Intent** (transkrypty).
3. Plik startowy: `index.js`. Potem na Discordzie: **`/setup`** – wysyła wszystkie panele na ich kanały.

## Komendy
| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | wysyła wszystkie panele na kanały z configu |
| `/panel typ:` | admin | wysyła wybrany panel na bieżący kanał |
| `/wystaw_bl` | administracja | formularz blacklisty → kanał blacklisty |
| `/konkurs` | administracja | formularz konkursu → kanał konkursów (losowanie automatyczne) |
| `/drop` | każdy | losowanie waluty, co 60 min, tylko na kanale drop |
| `/zakup dodaj/usun` | sprzedawcy | ręczne dodanie/usunięcie zakupu |

## Systemy
Weryfikacja (rola Użytkownik), powitania w lobby, regulamin, metody płatności, cennik, kalkulator,
tickety (Zakup / Reklamacja / Pomoc + odwołanie od BL) z transkryptem HTML, Panel Klienta,
blacklista z odwołaniem, opinie (panel zawsze na dole kanału), rekrutacja z akceptacją/odrzuceniem, konkursy, drop.

**Wszystko połączone:** zrealizowany ticket zakupu → zakup w Panelu Klienta + zarobek sprzedawcy + legit check
(licznik w nazwie kanału `legit-check-N` i `dzienne-lc-N`) + rola Klient. Osoba z blacklisty nie otworzy ticketu zakupu.

Dane: `zakupy.json`, `tickety.json`, `dane.json` – tworzą się same, nie usuwaj ich.
