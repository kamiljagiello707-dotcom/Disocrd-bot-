# 🏴‍☠️ PiratShop™ – bot Discord sklepu Minecraft

**Funkcja 1: Panel Klienta.** Kolejne funkcje (tickety, legit check, cennik…) dojdą w tej samej strukturze.

Dane klientów i zamówień siedzą w **MongoDB**, nie w plikach. Bot przeżyje restart, przeniesienie na inny hosting i kilka zakupów dodanych w tej samej sekundzie.

---

## ✨ Co umie

### 👤 Panel Klienta (kanał publiczny)
Menu z 5 opcjami. Wszystko widzi tylko klient, który kliknął.

| Opcja | Co pokazuje |
|---|---|
| **Twój Profil** | wydane łącznie, liczba zamówień, miejsce w topce, ranga + pasek do następnej, nick MC, ulubiony serwer, „klient od” |
| **Historia Zakupów** | wszystkie zakupy od najnowszego, po 5 na stronę (◀ ▶) |
| **Topka Klientów** | top 10 + Twoje miejsce (bez pingowania) |
| **Twój Nick MC** | okienko z nickiem z gry (3–16 znaków: litery, cyfry, `_`) |
| **Przenieś Dane** | klucz do przeniesienia historii i rangi na nowe konto Discord |

### ⚙️ Panel Zarządzania (kanał obsługi)
Mogą go używać role **Administracja** i **Sprzedawca**.

- **Dodaj Zakup** – w okienku wybierasz klienta, kwotę, serwer, produkt i opcjonalnie nick MC. Profil, ranga i topka liczą się same, a klient dostaje PV z kodem zamówienia (`PS-0001`).
- **Anuluj Zakup** – po kodzie. Klient przelicza się od nowa, ranga może spaść. Zamówienie zostaje w bazie z dopiskiem, kto i kiedy je anulował.
- **Sprawdź Klienta** – karta klienta z ostatnimi zamówieniami (też anulowanymi).
- **Statystyki** – dziś / 7 dni / 30 dni / łącznie, średnie zamówienie, top serwery, top obsługa.
- **Odśwież Panele** – przemalowanie paneli.

Każda akcja ląduje na kanale **logi**.

### 🎖️ Rangi same (za wydaną kwotę)
`Majtek 50 zł` → `Bosman 200 zł` → `Kapitan 500 zł` → `Legenda Mórz 1000 zł`
- Klient ma zawsze tylko **najwyższą** rangę + rolę **Klient**.
- Po awansie dostaje PV „Level up!”.
- Po anulowaniu ranga sama spada.
- Gdy klient wyjdzie i wróci na serwer, rangi wracają bez drugiego „Level up”.

### 🔑 Przenoszenie danych
1. Na **starym** koncie: Panel Klienta → Przenieś Dane → **Wygeneruj Klucz** (ważny 24 h, działa raz).
2. Na **nowym** koncie: **Użyj Klucza** → wklej.
3. Zakupy, kwota, ranga i nick przechodzą na nowe konto. Stare konto traci rangi i dostaje PV z ostrzeżeniem („to nie Ty? pisz do administracji”).

W bazie jest tylko skrót SHA-256 klucza. Sam klucz widzi wyłącznie klient.

---

## 🚀 Odpalenie krok po kroku

### 1. Bot w Developer Portal
1. Wejdź na https://discord.com/developers/applications → **New Application** → nazwa `PiratShop`.
2. **Bot** → **Reset Token** → skopiuj token (to „hasło” bota, nikomu go nie dawaj).
3. Na tej samej stronie włącz **Server Members Intent** (bez niego rangi nie wrócą po ponownym wejściu na serwer).
4. **OAuth2 → URL Generator** → zaznacz `bot` + `applications.commands` → w uprawnieniach zaznacz **Administrator** (albo minimum: Manage Roles, Manage Channels, View Channels, Send Messages, Manage Messages, Embed Links, Attach Files, Read Message History, Change Nickname) → otwórz link i dodaj bota na serwer.

### 2. Baza MongoDB (wybierz jedną opcję)
**A) MongoDB Atlas – za darmo, w chmurze (polecam):**
1. https://www.mongodb.com/cloud/atlas → załóż konto → **Create** → plan **M0 (Free)**.
2. **Database Access** → Add New Database User → login + hasło (zapisz je).
3. **Network Access** → Add IP Address → IP serwera, na którym stoi bot (albo `0.0.0.0/0`, jeśli hosting zmienia IP).
4. **Connect** → **Drivers** → skopiuj link `mongodb+srv://…` i wpisz w nim swój login i hasło. Przed `?` dopisz nazwę bazy: `…mongodb.net/piratshop?retryWrites=true&w=majority`.

**B) Lokalnie / na VPS:** zainstaluj MongoDB Community Server. Adres: `mongodb://127.0.0.1:27017/piratshop`.

### 3. Plik `.env`
Skopiuj `.env.example` jako `.env` i uzupełnij:
```
TOKEN=token_bota
GUILD_ID=id_serwera
MONGODB_URI=mongodb+srv://login:haslo@cluster0.xxxxx.mongodb.net/piratshop?retryWrites=true&w=majority
```
> ⚠️ `.env` to klucze do bota i bazy. Nie wrzucaj go nikomu, na GitHuba ani do paczki.

ID serwera: Ustawienia Discorda → Zaawansowane → **Tryb dewelopera** → prawy klik na serwer → **Kopiuj ID**.

### 4. Start
```
npm install
npm start
```
Wymagany **Node.js 18.17+** (polecam 20 albo 22).

### 5. Na serwerze
1. Wpisz **`/setup`**. Bot sam tworzy:
   - role: Administracja, Sprzedawca, Klient i 4 rangi;
   - kategorie i kanały: `ǀǀ👤︲panɛl·klıɛnta`, `ǀǀ⚙️︲panɛl·zarządzanıa`, `ǀǀ📁︲logı`;
   - oba panele;
   - nick bota.
2. W **Ustawienia serwera → Role** przeciągnij rolę bota **nad** rangi (Majtek…Legenda Mórz) i nad „Klient”. Bez tego bot nie nada rang.
3. Daj sprzedawcom rolę **Sprzedawca** i gotowe 🔥

`/setup` możesz odpalać ile chcesz – niczego nie zdubluje, a skasowane kanały odtworzy.
`/panel typ:…` wysyła wybrany panel na kanał, na którym jesteś. Stary panel z innego kanału znika.

---

## 🎨 Wygląd i ustawienia – `src/config.js`
- **Serwery do wyboru** przy zakupie: `serwery: [...]` (max 24 + „Inny serwer”).
- **Rangi**: `ranks` – nazwy, progi w zł, kolory.
- **Klienci**: `klienci.naStrone` (historia), `topka`, `kluczGodz` (ważność klucza), `powiadomKlienta` (PV po zakupie), `maxKwota`.
- **Teksty** wszystkich paneli i odpowiedzi: `texts`.
- **Kolor** paska: `color` (pirackie złoto `#F5A524`).
- **Banery**: `assets/banner-klient.png`, `assets/banner-admin.png` (1200×400).

### Emotki
Przy starcie bot **sam wgrywa** złote emotki z folderu `emotki/` jako emotki aplikacji (prefiks `ps_`). Działają wtedy na każdym serwerze i niczego nie musisz klikać. Podgląd i ręczne usuwanie: Developer Portal → Twoja aplikacja → **Emojis**.

---

## 🗄️ Baza danych – co gdzie leży
| Kolekcja | Co trzyma | Klucz |
|---|---|---|
| `guilds` | role, kanały i panele zapisane przez `/setup` | `guildId` |
| `customers` | klient: wydane (w groszach), liczba zamówień, ranga, nick MC, klucz przenoszenia (skrót) | `guildId + userId` |
| `orders` | każdy zakup: kod `PS-0001`, serwer, produkt, kwota (grosze), kto dodał, status | `guildId + code` |
| `counters` | licznik numerów zamówień | `guildId:orders` |

**Jak bot pilnuje, żeby dane się nie rozjechały:**
- Kwoty liczone są w **groszach**, więc nie ma błędów typu `0.1 + 0.2`.
- Numery zamówień biorą się z **atomowego licznika**: dwa zakupy naraz nigdy nie dostaną tego samego kodu.
- Zamówienia **nie są kasowane** – anulowanie zmienia status, więc historia zostaje.
- Przy każdym starcie bot **uzgadnia** liczniki klientów z zamówieniami. Jeśli coś przerwało zapis (np. padł hosting), naprawia to sam.
- Unikalne **indeksy** i **walidacja** w schematach (kwota > 0 i całkowita, poprawny nick MC, ID Discorda) blokują śmieci w bazie.
- Gdy baza chwilowo nie odpowiada, klient widzi luźny komunikat zamiast błędu, a Mongoose sam łączy się ponownie.

**Kopia zapasowa:**
```
mongodump --uri="TWOJ_MONGODB_URI" --out=kopia
```
Na Atlasie kopie robią się same (zakładka **Backup**).

---

## 🧪 Przetestowane
Na atrapie Discorda z **prawdziwym MongoDB 8**: **118/118** sprawdzeń OK. Sprawdzone m.in.:
- `/setup` dwa razy bez dubli;
- 10 zakupów naraz (unikalne kody, suma bez strat);
- klucz użyty dwa razy naraz (działa tylko raz);
- wygasły i zły klucz;
- spadek rangi po anulowaniu i rangi po ponownym wejściu;
- leżąca baza → komunikat, a po powrocie bazy wszystko działa dalej;
- restart (panele przemalowane, nie wysłane od nowa; liczniki naprawione);
- skasowany kanał (sprzątanie + `/setup` odtwarza);
- styl i limity Discorda we wszystkich wiadomościach.

`npm run check` – szybki test składni wszystkich plików.

---

-# 🏴‍☠️ PiratShop™ © 2026
