# 🛍️ Vinted Shop™ – bot Discord sklepu

Sklep z ciuchami i butami z Vinted. Panele w **Components V2**, styl „clean”:
nagłówek `# ```Tytuł````, krótkie linie `` `🛒`︲Tekst ``, dane `**Cena**︲`249.99 PLN``, baner i stopka `Vinted Shop™︲© 2026`.

discord.js jest **wbudowany** (`src/core/discordjs.js`) – hosting nic nie instaluje, wrzucasz i klikasz Start.

## 🚀 Start (5 minut)
1. **discord.com/developers** → Twoja aplikacja → **Bot**:
   - skopiuj **token** („hasło” bota),
   - włącz **Server Members Intent** (bez tego nie ma powitań),
   - włącz **Message Content Intent** (bot czyta legit checki, żeby sprawdzić wzór).
2. Zaproś bota (ID aplikacji jest w zakładce General):
   `https://discord.com/oauth2/authorize?client_id=ID_APLIKACJI&permissions=8&scope=bot%20applications.commands`
3. Wgraj zip na hosting i rozpakuj go **w głównym folderze** (Unarchive). W Startup:
   - **MAIN_FILE = `index.js`**,
   - Node 18 albo nowszy,
   - „Additional Node packages” zostaw puste.
4. W pliku `.env` wpisz `TOKEN=twój_token` i kliknij **Start**.
5. Na serwerze wpisz **`/setup`** – bot sam zrobi role, kanały (z licznikami `→N`) i wszystkie panele.
6. Przeciągnij rolę bota **nad** role sklepu, daj ekipie rolę **🛠️ Obsługa** i dodaj ją do panelu **`/zespol dodaj`**.
7. Wrzuć pierwszy produkt na **#📦・panel-produktów** – katalog odświeży się sam 🔥

## 🧩 Moduły
| Moduł | Co robi |
|---|---|
| 📜 **Regulamin** | Zasady z `config.json` w jednym panelu |
| ✅ **Weryfikacja** | Przycisk daje rolę ✅ Zweryfikowany i odblokowuje sklep. Za świeże konto (`minAccountDays`) nie przejdzie |
| 👋 **Powitanie** | Karta z awatarem, numerem osoby na serwerze i skrótami do weryfikacji, katalogu i ticketów |
| 📦 **Panel produktów** (zespół) | Dodaj / edytuj / zmień status / usuń. Produkt: nazwa, cena, marka, rozmiar, stan, opis, do 10 zdjęć, link Vinted |
| 👕 **Karta produktu** | Galeria zdjęć, cena, szczegóły, przyciski **Kupuję** / **Zapytaj** / **Zobacz na Vinted**, ping roli 🔔 Dropy |
| 🛍️ **Katalog** | Menu produktów na stanie → podgląd ze zdjęciami. Odświeża się sam |
| 🎫 **Tickety** (jak AquaCode) | Formularz zależny od kategorii (patrz niżej). W tickecie: powitanie z awatarem, odpowiedzi z formularza, oś statusu, **Do zapłaty**, kto obsługuje. Przyciski **Zamknij** • **Ustawienia** • **Przejmij ↔ Odprzejmij** |
| ⚙️ **Ustawienia ticketu** | Zrealizowano, ustaw cenę, opłacone, wysłane (przewoźnik + numer), dodaj / usuń osobę, wezwij klienta, „Halo, jesteś tam?”, przypomnienie |
| ⏰ **Przypomnienia** | „Zespół nie odpisuje?” po `staffAfterMin` z przyciskiem **Powiadom zespół**. Klient milczy → PV i auto-zamknięcie. Przypomnienie o płatności. `/przypomnij` |
| ✅ **Legit check** | Po **Zrealizowano** klient dostaje na PV gotowy wzór. Bot pilnuje wzoru na #legit-check: dobry dostaje ✅, zły znika z podpowiedzią. Po `+rep` ticket zamyka się sam. Licznik `legit-check→N` |
| 🔒 **Zamknięcie** | Powód → transkrypt HTML na PV klienta i do logów + ocena obsługi ⭐1–5 |
| ⭐ **Opinie** | Ocena, produkt, treść i zdjęcia. Karta z awatarem, panel ze średnią zawsze na dole, licznik `opinie→N` |
| 👤 **Panel klienta** | Moje zamówienia, wydatki, poziom lojalności 🌱→💎, status paczek, topka klientów |
| 👥 **Nasz zespół** | Lista ekipy z menu → karta osoby: stanowisko, od kiedy, przejęte tickety, zrealizowane, obrót, średnia ocen |
| ⛔ **Blacklista** | Na zawsze albo na czas, dowody, PV. Blokuje tickety, opinie i konkursy. „Sprawdź osobę” |
| 🚨 **Oszuści** | Zgłoszenie z dowodami → zespół zatwierdza / odrzuca → ostrzeżenie na kanale |
| 🎉 **Konkursy** | Dołącz / wypisz, wymagania (rola, min. wydane), losowanie, reroll |

### 🎫 Formularze ticketów
| Kategoria | Pytania |
|---|---|
| 🛒 Zakup produktu | Produkt (lista z katalogu albo „Inny”), rozmiar, płatność, dostawa, uwagi |
| ❓ Pytanie o produkt | Produkt (opcjonalnie), pytanie |
| 👕 Sprzedaj nam | Co sprzedajesz, marka / rozmiar / stan, cena, zdjęcia |
| 📦 Reklamacja | Numer zamówienia, co się stało, zdjęcia |
| 🤝 Coś innego | Opis |

## ⌨️ Komendy
- `/setup` – stawia serwer (można powtórzyć, nic się nie dubluje).
- `/panel typ` – wysyła wybrany panel na bieżący kanał.
- `/produkt dodaj | edytuj | status | usun` (podpowiada produkty po nazwie).
- `/zakup dodaj | usun | historia`
- `/zespol dodaj | usun`
- `/blacklista dodaj | usun`, `/sprawdz osoba` (dla wszystkich)
- `/opinia usun`
- `/przypomnij za tresc [osoba]`
- `/konkurs start | zakoncz | reroll`

## 🎨 Własne emotki (żeby było jak na dużych shopach)
1. Wejdź na **discord.com/developers** → Twoja aplikacja → **Emojis**.
2. Kliknij **Upload Emoji** i wgraj kwadratowe ikonki w kolorze sklepu `#09B1BA` (np. koszyk, portfel, ludzik, zegar, gwiazdka).
3. Skopiuj ID z listy.
4. W `config.json` → `emojis` wpisz np. `"cart": "<:cart:123456789012345678>"` (animowane: `<a:nazwa:ID>`).

Emotki wgrane do **aplikacji bota** działają na każdym serwerze. Puste pole = zwykła emotka w szarej ramce `` `🛒` ``.

## ⚙️ config.json
- **shop** – nazwa, kolor, waluta, strefa czasu.
- **style**:
  - `headerMode`: `code` (nagłówek `# ```Tytuł````) albo stare `smallcaps` / `stylize` / `plain`,
  - `separator`: znak między emotką a tekstem (domyślnie `︲`),
  - `footerMode`: `simple` / `section`,
  - `emojiInCode`: `true` = zwykłe emotki w ramce,
  - `charMap`: podmiana liter, np. `e → ε` (puste = zwykła nazwa).
- **banners** – plik z folderu `banery/` albo link `https://…`. Rozmiar **1100×300 px**. Puste = brak banera.
- **roles / channels / categories** – zostaw puste, `/setup` uzupełni je sam (zapis w `dane/setup.json`).
- **tickets** – limit otwartych, godziny pracy, kategorie, czasy przypomnień.
- **payments / delivery** – metody płatności (z prowizją) i dostawy do formularza.
- **loyalty** – poziomy klienta i progi w PLN.
- **legit** – wzór i przykład legit checka.
- **verification.minAccountDays** – minimalny wiek konta do weryfikacji.
- **rules** – punkty regulaminu.

## 📁 Pliki
- `index.js` – start; `deploy.js` – ręczna rejestracja komend (normalnie robią się same).
- `src/core` – rdzeń; `src/ui` – wygląd (panel, emotki, stylizacja); `src/moduly` – jeden plik na moduł.
- `dane/` – zakupy, tickety, opinie itd. Tworzy się samo, zapis jest bezpieczny przy restarcie. **Nie usuwaj** tego folderu.
