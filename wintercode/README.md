# ❄️ WinterCode™ – bot Discord

Bot dla **WinterCode™**: powitalnia, weryfikacja z captchą, cennik (Strony Internetowe + Boty Discord),
rozbudowane tickety (przejmowanie, zrealizowane, wezwania, Powiadom Developera, LC, transkrypty) i opinie.
Każdy panel ma ten sam układ: **nagłówek → separator → treść → separator → baner → separator → menu/przyciski → separator → stopka**.

---

## 🚀 Odpalenie w 5 krokach

1. **Node.js 18+** – pobierz z [nodejs.org](https://nodejs.org) (wersja LTS).
2. W folderze bota wpisz:
   ```
   npm install
   ```
3. Skopiuj `.env.example` jako `.env` i wpisz:
   - `TOKEN=` → Developer Portal → Twoja aplikacja → **Bot** → **Reset Token** → skopiuj,
   - `GUILD_ID=` → prawy klik na serwer → **Kopiuj ID serwera** (najpierw włącz *Tryb dewelopera* w ustawieniach Discorda → Zaawansowane).
4. W Developer Portal → **Bot** → włącz dwa „Privileged Gateway Intents” (intent = zgoda na odbieranie danego typu zdarzeń):
   - ✅ **Server Members Intent** – powitalnia,
   - ✅ **Message Content Intent** – legit check, wezwania (bot widzi, że klient odpisał), transkrypty.
5. Odpal:
   ```
   npm start
   ```
   i na serwerze wpisz **`/setup`**. Gotowe 🔥

> Bez tokenu bot nie wywali się ze ścianą błędów – napisze po ludzku, czego brakuje.

### Link do zaproszenia bota
Developer Portal → **OAuth2** → **URL Generator** → zaznacz `bot` + `applications.commands` →
w uprawnieniach najprościej **Administrator** → skopiuj link na dole i otwórz.

### Kolejność ról ⚠️
Rola bota musi być **wyżej** niż role `Developer`, `Klient` i `Zweryfikowany`
(Ustawienia serwera → Role → przeciągnij rolę bota na górę). Inaczej bot nie nada roli po weryfikacji ani po zakupie.

---

## 🧱 Co robi `/setup`

Zakłada wszystko sam – odpalony drugi raz **niczego nie dubluje**:

| Kategoria | Kanały |
|---|---|
| `❄️︲WinterCode` | `👋︲powitalnia`, `✅︲weryfikacja` (widzą wszyscy) |
| `🛒︲Sklep` *(widać dopiero po weryfikacji)* | `💸︲cennik`, `🎫︲stwórz-ticket`, `⭐︲opinie→0`, `✅︲legit-check→0` |
| `🤖︲Tickety Boty`, `🌐︲Tickety Strony`, `🎧︲Tickety Pomoc` | tu lądują tickety |
| `🔒︲Administracja` | `📁︲logi`, `📄︲transkrypty` |

Role: **Developer** (obsługa ticketów), **Klient** (dostaje się sama po zakupie), **Zweryfikowany** (po captchy).
Panele: weryfikacja, cennik, tickety, opinie, legit check.

---

## ⌨️ Komendy

| Komenda | Kto | Co robi |
|---|---|---|
| `/setup` | admin | kanały, role, panele (bez dublowania) |
| `/panel typ` | admin | wysyła / odświeża panel na tym kanale; `Powitanie` = podgląd karty powitalnej na Tobie |
| `/cennik ustaw paczka cena` | admin | zmienia cenę bez restartu (cennik + otwarte, nieopłacone tickety przeliczą się same); `0` = wycena |
| `/cennik reset paczka` | admin | wraca cena z `config.js` |
| `/licznik co liczba` | admin | ręcznie ustawia licznik legit checków albo opinii |
| `/wezwij [osoba]` | Developer | wzywa klienta (kanał + PV z terminem); bez osoby = właściciel ticketu, w którym jesteś |

---

## 🎫 Tickety – jak to śmiga

- Klient wybiera kategorię (Zakup Bota / Zakup Strony / Bot Custom / Pomoc / Inne) → formularz → kanał np. `🤖︲bot-kuba`.
- **Przypięte podsumowanie** (jak w AquaCode): klient + ile już u nas wydał, odpowiedzi z formularza, do zapłaty, status, kto obsługuje.
  Przyciski jeden pod drugim: **Zamknij Ticketa • Ustawienia Ticketa • Przejmij Ticketa**.
- Od razu pod spodem wiadomość **„Developer”** – klient klika **Powiadom Developera** i bot pinguje rolę Developer
  (albo osobę, która przejęła ticket). Cooldown 10 min, żeby nikt nie spamował.
- **Przejmij Ticketa** → kanał przenosi się do kategorii **`🔒︲Nick`** tej osoby i zmienia nazwę na **`🔒︲nick-klient`**.
  Odprzejęcie = kanał wraca na swoje miejsce, a pusta kategoria znika sama.
- **Ustawienia Ticketa** (tylko Developer, prywatnie): Oznacz Jako Zrealizowane • Ustaw Cenę • Oznacz Jako Opłacone •
  Wezwij Klienta • Dodaj / Usuń Osobę • Transkrypt • Zamknij Ticket.
- **Oznacz Jako Zrealizowane** → kanał zmienia nazwę na **`✅︲zrealizowane-klient`**, na kanale ląduje prośba o legit checka
  (z gotowym wzorem do skopiowania), klient dostaje PV z linkiem do plików i LC, rolę **Klient**,
  a zamówienie wpada do statystyk („Wydał U Nas”).
- Klient wrzuca LC na `✅︲legit-check` → ✅, licznik w nazwie kanału +1 → **ticket zamyka się sam** →
  transkrypt HTML na `📄︲transkrypty` i na PV klienta + prośba o ocenę obsługi (1–5 ⭐).
- **Wezwania:** Developer wzywa klienta → ping na kanale + PV z przyciskiem „Przejdź do ticketu”.
  Klient odpisze albo kliknie **Już jestem!** → Developer dostaje ping. Brak odpowiedzi przez 24 h → ticket zamyka się sam.
- Klient milczy 24 h po odpowiedzi ekipy → przypomnienie (kanał + PV), po kolejnych 12 h ticket się zamyka.

> Discord pozwala zmienić nazwę kanału tylko **2 razy na 10 minut**. Bot ma na to kolejkę – jak przejmiesz i oddasz ticket
> 5 razy pod rząd, nazwa na chwilę „poczeka”, ale nic się nie zgubi.

Wszystkie czasy liczą się od zapisanych dat, więc **restart bota niczego nie psuje** – zaległe zamknięcia nadrobi sam.

---

## ✏️ Co gdzie zmienić (`src/config.js`)

- **Ceny i paczki** → `products` (Bot Exchange 40, Bot Shop 30, Community / Auto MM / Pullki 40, Custom = wycena;
  strony = wycena). Opisy funkcji do „Wszystkie funkcje” → `features`.
- **Dane do płatności** → `payments[].details`, np. `'numer 123 456 789'` (bez tego bot pisze „poda Developer na tickecie”).
- **Portfolio** paczki → w produkcie `portfolio: [{ nazwa, opis, obraz: 'https://…', link: 'https://…' }]` – przycisk pojawi się sam.
- **Czasy ticketów** → `tickets` (wezwanie 24 h, przypomnienie 24 h, auto-zamknięcie po LC itd.).
- **Nazwy po przejęciu / realizacji** → `tickets.claim` (`🔒︲{staff}`, `🔒︲{staff}-{klient}`, `✅︲zrealizowane-{klient}`).
- **Weryfikacja** → `verify` (długość kodu, próby, blokada, min. wiek konta, `hideServer`).
- **Opinie** → `reviews` (cooldown, tylko klienci, reakcja 💙, 3 oceny).
- **Separator** → `sep: '︲'` (jak wolisz styl AquaCode – wpisz `'ˈ'`). **Kolor** → `color`.
- **Wszystkie teksty** → `texts` – luźne, po polsku, zmieniasz jak chcesz.

Po zmianie configu zrób restart – panele na serwerze **przemalują się same**.

---

## 🖼️ Emotki i banery

- Emotki w kolorach WinterCode są w folderze `emotki/`. Przy starcie bot **sam wgrywa je jako emotki aplikacji**
  (Developer Portal → Twoja aplikacja → **Emojis**) z prefiksem `wc_` – działają na każdym serwerze, nic nie musisz klikać.
  Chcesz podmienić ikonkę? Wrzuć nowy PNG o tej samej nazwie do `emotki/` (kwadrat, 128×128, przezroczyste tło),
  usuń starą emotkę w Developer Portal i zrób restart.
- Banery są w `assets/` (`banner-powitalnia`, `-weryfikacja`, `-cennik`, `-boty`, `-strony`, `-tickety`, `-opinie`, `-legit`).
  Zalecany rozmiar **1100×300 px**. Możesz też wpisać link `https://…` w `config.banners`. Pusty = sekcja bez banera.

---

## 🧪 Sprawdzenie składni

```
npm run check
```

## 📁 Dane

Wszystko zapisuje się w folderze `data/` (tickety, opinie, LC, zamówienia, weryfikacja). **Nie usuwaj go** przy aktualizacji –
podmieniaj tylko `src/`, `assets/` i `emotki/`.
