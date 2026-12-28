# 🔮 Aurabot – publiczny bot, który projektuje serwery

Piszesz w kilku słowach, jaki serwer chcesz, np. `sklep z nitro i kontami, fioletowy, nazwa NitroLand`. Bot sam robi role, kategorie, kanały, uprawnienia, panele, teksty, ikonki i banery.
Działa na **każdym serwerze**, na który ktoś go doda. Każdy serwer ma swoje dane, swój wygląd i swoje limity AI.

---

## 🪄 Komendy

| Komenda | Co robi |
|---|---|
| `/caly_design` | cały serwer: role, kanały, panele, teksty, ikonki i banery |
| `/server_design` | same role, kategorie i kanały |
| `/panel_bota` | wszystkie funkcje w jednym miejscu |
| `/setup` | nazwa, kolor i emotka serwera + kanał `#panel-bota` |
| `/konkurs` `/ankieta` `/ogloszenie` | piszesz, o co chodzi, a bot robi gotową wiadomość |
| `/ranga` `/zapytaj` `/pomoc` | dla wszystkich na serwerze |
| `/warn` `/ostrzezenia` `/wycisz` `/wyrzuc` `/zbanuj` `/wyczysc` | dla ekipy (3 warny = godzina przerwy) |
| `/aura` | tylko dla Ciebie: statystyki, premium i blokady serwerów |

Projektować i zmieniać funkcje może tylko osoba z uprawnieniem **Zarządzanie serwerem**.

## 🎨 Jak leci projekt
1. Wpisujesz `/caly_design` i opis.
2. Bot pokazuje **podgląd**: role, kanały i styl nazw. Nic jeszcze nie rusza.
3. Klikasz jedno z tych:
   - `Postaw` – dokłada to do serwera, stare kanały zostają,
   - `Od Nowa` – najpierw usuwa stare kanały (tylko właściciel serwera, z wpisaniem słowa, a kopia robi się sama),
   - `Popraw Z AI` – piszesz, co zmienić, np. `mniej kanałów i dodaj strefę VIP`,
   - `Losuj Inny` albo `Zmień Styl Nazw!`.
4. Coś nie siadło? `Cofnij`.

**Uwaga:** kopia pamięta role, kanały i uprawnienia, ale **wiadomości z usuniętych kanałów nie wracają**.

## 🧩 Funkcje w `/panel_bota` (29)
Wybierasz funkcję, np. **Tickety**, i piszesz, pod co mają być. Dostajesz podgląd, a po `Postaw` działa.

- **Pomoc:** Tickety, FAQ, Rekrutacja, Partnerstwa, Asystent AI, Własny Panel
- **Zakupy:** Nasze Produkty, Metody Płatności, Opinie, Legit Check, Panel Klienta, Losowanie, Nasza Kadra
- **Społeczność:** Weryfikacja, Powitania, Regulamin, Role Do Wyboru, Ogłoszenia, Konkursy, Ankiety, Propozycje, Poziomy, Zaproszenia, Urodziny
- **Serwer:** Ochrona (reklamy, spam, scam, RAID), Logi, Statystyki, Własne Pokoje, Przypominajka

Do tego w `Projekt I Wygląd Serwera!`: dokładanie kanałów, zmiana koloru i wyglądu, odświeżenie nazw, logo, ekipa, kopie serwera (też na inny serwer, przez kod), cofanie i usunięcie danych.

**Tickety zamyka tylko ekipa.** Transkrypt leci na `#transkrypty` i na PV.

---

## 🚀 Odpalenie krok po kroku

### 1. Aplikacja na Discordzie
1. Wejdź na **discord.com/developers/applications** → `New Application` → nazwa `Aurabot`.
2. Zakładka `General Information`: wrzuć `assets/avatar.png` jako ikonę.
3. Zakładka `Bot`:
   - `Reset Token` → skopiuj token (nikomu go nie pokazuj),
   - włącz `Public Bot`, żeby inni mogli go dodać,
   - włącz `Server Members Intent` i `Message Content Intent` (bez nich nie ma powitań, zaproszeń i poziomów),
   - baner bota: `assets/baner.png`.

### 2. Baza MongoDB
Bierzesz link z MongoDB Atlas (`Connect` → `Drivers`). Może być ta sama baza co w innych botach, bo Aurabot trzyma wszystko osobno pod nazwą `aurabot`.
W Atlasie w `Network Access` musi być dodane `0.0.0.0/0`.

### 3. Klucz AI (możesz dodać później)
1. Wejdź na **console.anthropic.com** → `API Keys` → `Create Key`.
2. Doładuj tam konto, bo AI płaci się za użycie.

Bez klucza bot też działa, ale projektuje z wbudowanych wzorów dla 12 rodzajów serwerów.

| `AI_MODEL` | Jakość | Szacunkowy koszt jednego `/caly_design` |
|---|---|---|
| `claude-opus-5-6` | najlepsza | ok. 0,40–0,50 $ |
| `claude-sonnet-5-6` | bardzo dobra | ok. połowa tego |
| `claude-haiku-5-5` | dobra, najtaniej | ok. 0,01 $ |

Bot jest publiczny, więc **za AI wszystkich serwerów płacisz Ty**. Pilnują tego limity:
- na serwer dziennie: 6 projektów, 30 tekstów i 40 pytań do asystenta,
- razem na wszystkie serwery: `AI_LIMIT_DZIENNY=300` zapytań.

Po limicie bot nie staje, tylko bierze gotowe wzory. Dodatkowo ustaw limit wydatków na stronie z kluczem.

### 4. Plik `.env`
Skopiuj `.env.example` jako `.env` i wpisz:

| Pole | Skąd |
|---|---|
| `TOKEN` | krok 1 |
| `MONGODB_URI` | krok 2 |
| `ANTHROPIC_API_KEY` | krok 3, może być puste |
| `OWNER_ID` | Twoje ID: Ustawienia Discorda → Zaawansowane → `Tryb dewelopera`, potem przytrzymaj swój profil → `Kopiuj ID` |
| `SUPPORT_GUILD_ID` | ID Twojego serwera, tylko tam działa `/aura` |
| `SUPPORT_URL` | zaproszenie na Twój serwer pomocy, może być puste |

### 5. Start (Node.js 20.19 albo nowszy)
**NestHost / Pterodactyl:**
1. Zatrzymaj serwer i wgraj zawartość folderu `aurabot` prosto do **głównego katalogu** (`index.js`, `package.json` i `.env` obok siebie).
2. **Startup:** `MAIN_FILE` = `index.js`, Node.js **22**.
3. **Start**. Paczki zainstalują się same.

**U siebie:** `npm install`, potem `npm start`. Jak czegoś brakuje, bot napisze czego.

### 6. Dodanie na serwer
1. W konsoli po starcie jest linijka `🔗 Dodaj bota na serwer: …`. To link dla wszystkich, ma go też przycisk w `/pomoc`.
2. Po dodaniu przeciągnij rolę **Aurabot na samą górę** listy ról.
3. Wpisz `/caly_design`.

Chcesz przycisk „Dodaj aplikację” w profilu bota? Developer Portal → `Installation` → `Discord Provided Link` → w `Guild Install` dodaj `bot` i te same uprawnienia co w linku.

---

## 📈 Jak bot urośnie
- **100 serwerów:** żeby wejść na więcej, trzeba przejść weryfikację: Developer Portal → `App Verification`, jest tam lista, co zrobić.
- **10 000 osób łącznie na serwerach:** Discord poprosi o wniosek o oba intenty. Masz na to 90 dni od powiadomienia, a bot przez ten czas działa normalnie.
- **Polityka prywatności i regulamin** leżą w `POLITYKA-PRYWATNOSCI.md` i `REGULAMIN.md`. Wpisz tam swój kontakt, wrzuć je w internet (np. GitHub Gist) i wklej linki w `General Information`.

Stan zasad Discorda: grudzień 2026 ([intenty](https://docs.discord.com/developers/gateway/getting-started-with-privileged-intent-review), [weryfikacja](https://support-dev.discord.com/hc/articles/23926564536471)).

## 💎 Premium
`/aura premium` → ID serwera i liczba dni. Serwer dostaje 20 projektów, 150 tekstów i 500 pytań dziennie oraz 10 kopii zamiast 3. Płatności bot nie obsługuje, włączasz to ręcznie.

## 🛠️ Gdy coś nie działa

| Co widzisz | Co zrobić |
|---|---|
| `❌ Brak tokena!` | uzupełnij `TOKEN` w `.env` |
| `Włącz w Developer Portal…` | włącz oba intenty z kroku 1 i zrestartuj |
| `Brakuje mi kilku uprawnień` | włącz je roli Aurabota w Ustawieniach serwera |
| `Discord przerwał w połowie` | rola Aurabota na samą górę, potem `Cofnij To, Co Stanęło` i jeszcze raz |
| `AI na dziś już odpoczywa` | limit dnia, wróci po północy |

## 📁 Co gdzie jest
- `src/config.js` – limity AI, kopie, status bota
- `src/modules/` – funkcje z panelu
- `src/design/` – stawianie serwera, cofanie, kopie, nazwy
- `src/ai/` – zapytania do AI i wbudowane wzory
- `src/grafika/` – ikonki, banery i logo w kolorze serwera

Ikonki: Phosphor (MIT). Czcionki: Sora i Unbounded (OFL). Licencje są w `assets/`.
