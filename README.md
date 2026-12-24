# ❄️ Exchange Shop – bot Discord (WinterCode × monkey)

Bot do serwera wymian: wymiany z automatycznym kursem i prowizją, kalkulator, panel klienta, tickety, middleman, rekrutacja, legit checki, opinie, eventy, zadania, polowanie, Happy Hour, wypłaty, kody rabatowe, blacklista, zgłoszenia oszustów, zaproszenia, poziomy i pełny panel administracyjny.

**Stack:** Node.js 20+, discord.js v14 (komendy slash, przyciski, menu, formularze), MongoDB (mongoose). Cała konfiguracja serwera jest w bazie, więc po restarcie nic nie ginie.

---

## ✦ Instalacja

1. **Bot w Developer Portal** – <https://discord.com/developers/applications> → *Bot*:
   - włącz **Server Members Intent** i **Message Content Intent**,
   - skopiuj token (*Reset Token*).
2. **Zaproszenie bota** (OAuth2 → URL Generator, zakresy `bot` + `applications.commands`) z uprawnieniami:
   - Manage Channels, Manage Roles, Manage Expressions (wgrywanie emotek logo),
   - Manage Server (śledzenie zaproszeń), Moderate Members (anty-spam), Manage Messages,
   - View Channels, Send Messages, Embed Links, Attach Files, Read Message History, Add Reactions.
   - Najprościej: zaznacz **Administrator**.
3. **MongoDB** – darmowa baza na [MongoDB Atlas](https://www.mongodb.com/atlas) albo lokalny serwer. Transakcje działają na Atlasie (replica set). Na pojedynczym serwerze bot działa bez nich, a przed podwójnym zatwierdzeniem i tak chronią go warunkowe zapisy.
4. Instalacja:
   ```bash
   npm install
   cp .env.example .env   # uzupełnij TOKEN, CLIENT_ID, GUILD_ID, MONGODB_URI, DATA_ENCRYPTION_KEY
   npm start
   ```
   Komendy rejestrują się same przy starcie. Możesz to wyłączyć: `AUTO_DEPLOY_COMMANDS=false`, a potem rejestrować ręcznie przez `npm run deploy`.
5. Na serwerze wpisz **`/setup`**. Bot utworzy role, kategorie i kanały z uprawnieniami i wyśle wszystkie panele.
6. Przesuń rolę bota **nad** role rang i rolę „🚫 Blacklista” (inaczej nie nada ich klientom). Nadaj role obsłudze.
7. Skonfiguruj ofertę – bot **nie wymyśla** kursów ani metod płatności:
   ```
   /platforma dodaj klucz:serwer1 nazwa:Serwer Alfa waluta:PLN
   /metoda dodaj klucz:blik nazwa:BLIK
   /kurs ustaw platforma:serwer1 kierunek:Sprzedaż kurs:0.85
   /prowizja ustaw platforma:serwer1 kierunek:Sprzedaż procent:10 min:20 max:5000
   ```
   Lista prowizji, kalkulator i panel wymiany odświeżają się same.

### Plik `.env`

| Zmienna | Opis |
|---|---|
| `TOKEN` | token bota |
| `CLIENT_ID` | Application ID |
| `GUILD_ID` | ID serwera – komendy pojawiają się od razu (puste = globalnie, do 1 h) |
| `MONGODB_URI` | adres bazy MongoDB |
| `DATA_ENCRYPTION_KEY` | długi losowy tekst do szyfrowania danych klientów. Bez niego bot zapisze klucz w `data/encryption.key`. **Zrób kopię klucza**, bo bez niego danych nie da się odczytać. |
| `TIMEZONE` | strefa czasu (domyślnie `Europe/Warsaw`) |
| `AUTO_DEPLOY_COMMANDS` | `true` = rejestracja komend przy starcie |

Token i adres bazy są **tylko** w `.env`. Plik `.env` i folder `data/` są w `.gitignore`.

---

## ✦ Funkcje

| Moduł | Co robi |
|---|---|
| 💱 **Wymiana** | Panel: platforma → kierunek → metoda płatności → metoda wypłaty → kwota, platforma i kod rabatowy. Kurs, prowizja (procent + opłata stała, limity min/max, Happy Hour, zniżka) liczone automatycznie. Każda wymiana dostaje prywatny kanał i zgłoszenie w kolejce obsługi. Statusy: oczekuje → w realizacji → oczekuje na potwierdzenie → zrealizowana / anulowana. **Zrealizować może tylko pracownik** – po potwierdzeniu, jedną transakcją, bez ryzyka podwójnego zaliczenia. |
| 🧮 **Prowizje** | Lista prowizji (odświeżana sama) i kalkulator: ile klient zapłaci i ile dostanie. |
| 🚠 **Panel klienta** | Profil z rangą i postępem, historia wymian (strony), aktywne wymiany, ranking, dostępne zniżki. |
| ☃️ **Dane do wypłaty** | Formularz z walidacją (IBAN mod-97, telefon, e-mail), szyfrowanie AES-256-GCM. Klient widzi swoje dane zamaskowane, obsługa pełne – każdy podgląd jest logowany. Bot blokuje wpisanie haseł, tokenów i danych logowania. |
| 🎄 **Tickety** | Kategorie Wymiana / Pomoc / Inne, formularz, prywatny kanał, przejęcie, dodawanie i usuwanie osób, zamknięcie (z powodem), transkrypt HTML do logów i do klienta. |
| 🤝 **Middleman** | Zgłoszenie z drugą stroną, wybór dostępnego middlemana, start, potwierdzenie zakończenia przez **obie strony i middlemana**, historia, anulowanie. |
| 💼 **Rekrutacja** | Formularz kandydata → kolejka obsługi → przyjęcie / odrzucenie z wiadomością DM. |
| ✅ **Zaufanie** | Prośba o legit check w DM po wymianie (gdy DM są zamknięte – na kanale wymiany), jeden LC na wymianę. Opinie z oceną ⭐ i odstępem czasowym. Panel reakcji z licznikami. Dzienny raport LC o ustalonej godzinie (raz dziennie, także po restarcie). Kanał „wymiany klientów” bez danych prywatnych. |
| 🎉 **Eventy** | Tworzenie, edycja (termin, nagroda), automatyczny start i koniec, zapisy przyciskiem, losowanie zwycięzców. Nagroda pieniężna trafia do wypłat **do zatwierdzenia**. |
| 🎅 **Zadania** | Zaproszenia, aktywność na czacie, wymiany, zadania specjalne zaliczane przez obsługę. Postęp liczony automatycznie, nagroda dokładnie raz. |
| 🦌 **Polowanie** | Zwierzęta pojawiają się co X minut. Łapie pierwsza osoba (zapis atomowy). Punkty i ranking. |
| 🗓️ **Happy Hour** | Codzienny harmonogram albo start ręczny na X minut, obniżona prowizja dla wybranych platform. Po końcu standardowa prowizja wraca sama. |
| 💰 **Wypłaty** | Statusy oczekuje → zatwierdzona → zrealizowana / odrzucona, historia, DM do odbiorcy. Zrealizowaną oznacza tylko administrator po potwierdzeniu. Brak podwójnych wypłat. |
| 🚀 **Zniżki** | Kody procentowe lub kwotowe, limit użyć ogólny i na osobę, data ważności, wybrane platformy, kody prywatne dla jednej osoby. Historia użyć: zarezerwowany → wykorzystany / zwolniony po anulowaniu. |
| 🛡️ **Bezpieczeństwo** | Blacklista (blokuje wymiany, tickety, middlemana, rekrutację; rola wraca po ponownym wejściu na serwer). Zgłoszenia oszustów z linkami do dowodów: publikacja dopiero po weryfikacji moderatora i tylko z publicznym opisem. |
| 👋 **Lobby** | Powitania, regulamin z przyciskiem akceptacji (rola), śledzenie zaproszeń (nowe konta <7 dni nie są liczone), ranking zapraszających. |
| 💬 **Społeczność** | Poziomy za aktywność (opcjonalne), anty-spam (flood i masowe oznaczenia → wyciszenie), statystyki i informacje o serwerze. |
| ⚙️ **Panel admina** | `/admin panel`: przegląd, platformy, kursy, kanały, role i rangi, zniżki, eventy, wypłaty, logi, ustawienia. Wygląd (nazwa, emoji, kolor, stopka, baner), regulamin, panel reakcji i limity zmieniasz formularzami. Każda zmiana trafia do logów (`AuditLogs` + kanał logów). |

---

## ✦ Komendy

**Klienci:**
- `/wymiana start|lista|info`, `/profil`, `/dane moje|edytuj|usun`, `/opinia wystaw`, `/zadanie postep`
- `/ranking`, `/poziom`, `/zaproszenia`, `/oszust zglos`, `/blacklista sprawdz`, `/serwer`, `/statystyki`, `/pomoc`

**Obsługa:**
- `/wymiana lista|info`, `/ticket dodaj|usun|przejmij|zamknij`, `/middleman lista|info`
- `/legitcheck lista`, `/dane podglad`, `/blacklista lista|historia`, `/oszust lista`

**Administracja:**
- `/setup`, `/panel`, `/admin …` (panel, kanal, rola, branding, regulamin, ustawienia, reakcje, antyspam, poziomy, powitania, logi, ranga)
- `/platforma`, `/metoda`, `/kurs`, `/prowizja`, `/happyhour`, `/znizka`
- `/event`, `/zadanie`, `/polowanie`, `/wyplata`, `/raport`, `/legitcheck usun`, `/opinia ukryj`, `/blacklista dodaj|usun`

Komendy administracyjne są domyślnie widoczne dla osób z uprawnieniem *Zarządzanie serwerem*. Bot dodatkowo sprawdza uprawnienia przy każdej akcji (Administrator albo rola administracji z `/admin rola`). Widoczność komend możesz zmienić w *Ustawienia serwera → Integracje*.

---

## ✦ Opis bota (Dane o użytkowniku)

Przy starcie bot wgrywa na serwer emotki `:WinterCode_1:`, `:WinterCode_2:` i duże W `:WinterCode_W:` (pliki w `assets/emoji/`) i ustawia sobie opis:

```
<:WinterCode_1:ID> **WinterCode × monkey**
<:WinterCode_2:ID> **https://discord.gg/wintercode**
```

Nazwę i link zmienisz w `src/config/bot.js` → `profile`. Gotowy tekst z prawdziwymi ID emotek pojawia się w konsoli – jeśli opis się nie ustawi, wklej go w Developer Portal → *General Information → Description*.

---

## ✦ Struktura

```
src/
  commands/      komendy slash (jedna komenda = jeden plik)
  buttons/       przyciski     ─┐  customId: "prefiks:akcja:argumenty"
  selectMenus/   menu wyboru    ├─ jeden plik = jeden prefiks
  modals/        formularze    ─┘
  events/        zdarzenia Discorda
  interactions/  router interakcji + obsługa błędów
  systems/       logika modułów (wymiany, tickety, eventy, …)
  models/        modele MongoDB (Users, Exchanges, Tickets, MiddlemanRequests, Reviews, LegitChecks,
                 Commissions, Rates, Discounts, Events, Tasks, Payouts, Blacklist, Invites,
                 Transactions, GuildConfig, AuditLogs, ScamReports, Counters)
  database/      połączenie z ponawianiem, transakcje, konfiguracja serwera, liczniki
  handlers/      ładowanie komend, komponentów, zdarzeń, rejestracja komend
  utils/         wygląd embedów, formatowanie, czas, uprawnienia, szyfrowanie, transkrypty
  config/        motyw, struktura kanałów, ustawienia domyślne, opis bota
deploy-commands.js
```

**Nowy moduł:** dodaj plik w `systems/`, komendę w `commands/` i obsługę przycisków w `buttons/` z nowym prefiksem. Bot wczyta je sam.

---

## ✦ Testy i podgląd

```bash
npm test             # kontrole statyczne + 3 zestawy testów na MongoDB w pamięci i atrapie Discorda
npm run test:boot    # start prawdziwego src/index.js z bazą w pamięci i fałszywym tokenem
npm run preview      # podgląd wszystkich paneli do docs/podglad/ (wymaga Playwright + Chromium)
```

`STANDALONE=1 npm test` uruchamia te same testy na bazie bez replica set, czyli bez transakcji.

Gotowy podgląd paneli jest w `docs/podglad/`, oryginalne zlecenie w `docs/SPECYFIKACJA.md`, prompt do kontynuacji pracy w nowej rozmowie z Claude w `PRZEKAZANIE.md`, a uniwersalny prompt do robienia nowych botów w `PROMPT-BOTY.md`.
