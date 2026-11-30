# 💜 MissShop™ – bot Discord sklepu

Sklep: Nitro, Netflix, konta Fortnite, V-Bucks, Spotify, Disney+ / HBO. Panele w Components V2, styl z `CLAUDE.md`.

## 🚀 Start (5 minut)
1. **discord.com/developers** → Twoja aplikacja → **Bot**:
   - skopiuj **token**, czyli „hasło” bota,
   - włącz **Server Members Intent** (bot widzi wejścia i wyjścia ludzi do statystyk),
   - włącz **Message Content Intent** (bot czyta treść legit checków, żeby sprawdzić wzór).
2. Zaproś bota (wstaw ID aplikacji z zakładki General):
   `https://discord.com/oauth2/authorize?client_id=ID_APLIKACJI&permissions=8&scope=bot%20applications.commands`
3. Wgraj zip na hosting i rozpakuj go w głównym folderze. Ustaw **MAIN_FILE = `index.js`**.
4. W pliku `.env` wpisz `TOKEN=twój_token` i kliknij **Start**.
5. Na serwerze wpisz **`/setup`**. Bot sam zrobi role, kanały (z licznikami) i wszystkie panele.
6. Przeciągnij rolę bota **nad** role sklepu i daj ekipie rolę **🛠️ Support**.
7. Wrzuć kody do magazynu: **`/magazyn dodaj`**. Restock ogłosi się sam 🔥

## 🧩 Moduły
| Moduł | Co robi |
|---|---|
| 🛒 Cennik | Kategorie z `config.json`, ceny, stan z magazynu, **Kup teraz** otwiera ticket z tą kategorią |
| 🎫 Tickety | Zakup / Pomoc / Wymiana / Inne. Przy zakupie formularz od razu liczy kwotę. Przyciski: **Przejmij**, **Zrealizowano**, **Zamknij**. Transkrypt HTML na PV i do logów |
| 📦 Magazyn | Kody i konta na stanie. Po **Zrealizowano** bot sam wysyła je klientowi na PV (zablokowane PV = wrzuca do ticketu). Przy dostawie ogłasza restock z pingiem roli |
| ⭐ Opinie | Formularz z 3 ocenami ⭐☆, karta z awatarem, panel zawsze na dole, licznik `opinie→N` |
| ✅ Legit check | Pilnuje wzoru `+rep …`: zły wzór kasuje i podpowiada, dobry dostaje ✅. Licznik `legit-check→N`. Po LC ticket klienta zamyka się sam |
| ❓ Czy legit | Panel z reakcjami ✅ ❌, licznik w nazwie kanału, każde ❌ trafia do logów |
| 📊 Statystyki | Codzienny raport: wejścia, wyjścia, tickety, LC, % realizacji, obrót, reakcje, opinie, rekordy. Do tego `/staty` na żywo i „NOWY REKORD!” |
| 💳 Płatności | Lista metod z prowizjami |
| 👤 Panel klienta | Ile wydałem, historia zakupów, topka klientów 🥇. Rola Klient po pierwszym zakupie |
| 🎉 Konkursy | Dołącz / wypisz, wymagania (rola, min. wydane), automatyczne losowanie, reroll |

## ⌨️ Komendy
- `/setup`: stawia serwer (można powtórzyć, nic się nie dubluje).
- `/panel typ`: wysyła panel na kanał.
- `/magazyn dodaj | stan | wyczysc`
- `/zakup dodaj | usun`
- `/konkurs start | zakoncz | reroll`
- `/staty`
- `/opinia usun`

## ⚙️ config.json
- **shop**: nazwa, kolor (`#8B5CF6`), waluta, strefa czasu.
- **style**:
  - `headerMode`: `smallcaps` / `stylize` / `plain`,
  - `footerMode`: `simple` / `section`,
  - `charMap`: podmiana liter, np. `e → ε`.
- **emojis**: puste pole = zwykła emotka. Własne ikonki:
  - wejdź na discord.com/developers → aplikacja → **Emojis**,
  - kliknij **Upload Emoji** i wgraj kwadratowe ikonki w kolorze sklepu,
  - skopiuj ID z listy,
  - wpisz `"wallet": "<:wallet:123456789012345678>"` (animowane: `<a:nazwa:ID>`).
- **banners**: plik z folderu `banery/` albo link `https://…`. Zalecany rozmiar **1100×300 px**. Puste = brak banera.
- **roles / channels / categories**: zostaw puste, `/setup` uzupełni je sam (zapisuje w `dane/setup.json`).
- **products**: kategorie i produkty.
  - `"stock": true` = produkt z magazynem i auto-wysyłką,
  - `"stock": false` = wydajesz ręcznie.
- **payments**: metody i prowizje.
- **legit**: wzór i przykład legit checka.
- **reviews**: odstęp między opiniami jednej osoby.
- **stats.hour**: godzina dziennego raportu.
- **tickets**: limit otwartych, przypomnienie po X godzinach, zamknięcie po kolejnych Y godzinach.

Dane (zakupy, opinie, magazyn, tickety) są w folderze `dane/`. Zapisują się bezpiecznie, nie usuwaj tego folderu.
