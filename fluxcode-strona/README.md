# FluxCode – strona (boty Discord + strony WWW)

Czarno-biała strona z animacjami 3D, cennikiem, **kreatorem bota** (klient sam składa bota i widzi go na żywo),
**portfolio**, interaktywnym demo, konfiguratorem zamówień, śledzeniem statusu i panelem admina.
Zamówienia, projekty z kreatora, emotki i portfolio lecą do MongoDB, a powiadomienie na Twój kanał na Discordzie.

## Co jest w środku

| Strona | Co robi |
|---|---|
| `/` | Loader z logo → hero 3D (logo FluxCode z chromu + cząsteczki, reaguje na myszkę i scroll) → usługi → cennik z zakładkami (Boty / Strony / Grafiki / Setup serwera / Dodatki, przełącznik ekspres, tabela porównania) → **zajawka kreatora** (mini-Discord sam zmienia kolor, moduły i nazwę) → **interaktywne demo** → **karuzela portfolio** (przeciąganie myszką, strzałki, pasek postępu) → proces → dlaczego my → FAQ |
| `/kreator` | **Kreator bota w 7 krokach**: start (szablon + nazwa) → wygląd (kolor, logo, styl nagłówka, separator `︲`, stopka, banery) → moduły (20 do wyboru) → teksty paneli → cennik i kategorie ticketów → emotki (paczki + własne PNG/GIF) → gotowe. Z prawej podgląd Discorda na żywo, cena i pakiet liczą się same. „Zamów tego bota” przenosi wszystko do konfiguratora |
| `/portfolio` | Projekty z bazy: liczniki, filtry kategorii (pigułka + płynne przesuwanie kart), karty 3D, okno projektu (strzałki ← →, Esc), „Zamów podobny” |
| `/zamow` | Konfigurator w 6 krokach: kategoria → pakiet → dodatki → projekt → kontakt → wysyłka. Cena liczy się na żywo, szkic zapisuje się w przeglądarce, kod rabatowy, kod zamówienia na koniec. Bot z kreatora dołącza się sam (za małe pakiety są zablokowane) |
| `/status` | Wpisujesz `FLX-XXXX-XXXX` → oś czasu (Przyjęte → Ustalenia → Opłacone → Kodowanie → Testy → Gotowe) + wiadomość od Was + info o bocie z kreatora |
| `/admin` | Logowanie hasłem → zamówienia (filtry, status, notatki, cena „Custom”, **bot z kreatora: moduły, emotki do pobrania, teksty paneli, `config.json`**), kody rabatowe, **portfolio**, statystyki |
| `/regulamin`, 404 | Regulamin (szablon – patrz niżej) i strona błędu |

Cennik botów: **Community 20 zł**, **Shop 30 zł**, **Exchange 50 zł**, **Custom do ustalenia**.
Nowe kategorie (ceny przykładowe – zmień w `oferta.json`): **Grafiki** (Emotki 15, Banery 15, Branding 35, Custom) i **Setup serwera** (Basic 20, Pro 40, Custom).

## Odpalenie (5 minut)

1. Zainstaluj [Node.js](https://nodejs.org) 18 albo nowszy.
2. W folderze `fluxcode-strona`:
   ```bash
   npm install
   cp .env.example .env
   ```
3. Uzupełnij `.env` (szczegóły niżej) i odpal:
   ```bash
   npm start
   ```
4. Wejdź na `http://localhost:3000` 🔥

### `.env` – co gdzie wkleić

| Zmienna | Skąd wziąć |
|---|---|
| `MONGODB_URI` | [MongoDB Atlas](https://www.mongodb.com/atlas) → załóż darmowy klaster (M0) → **Database Access** → dodaj użytkownika → **Network Access** → dodaj IP serwera → **Connect → Drivers** → skopiuj link i wpisz hasło. Na końcu linku dopisz nazwę bazy, np. `/fluxcode` |
| `ADMIN_PASSWORD` | Wymyśl hasło do `/admin` (min. 10 znaków) |
| `SESSION_SECRET` | Losowy ciąg, np. wynik `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `DISCORD_WEBHOOK_URL` | Kanał na Discordzie → ⚙️ **Edytuj kanał → Integracje → Webhooki → Nowy webhook → Kopiuj URL** |
| `DISCORD_PING` | ID roli do pingowania (opcjonalnie): **Ustawienia → Zaawansowane → Tryb dewelopera** → prawy klik na rolę → **Kopiuj ID** |
| `TRUST_PROXY` | `1`, jeśli strona stoi za Cloudflare / Nginx / Render / Railway |

Bez `MONGODB_URI` strona i tak działa – formularz pokazuje wtedy klientowi gotowe podsumowanie do skopiowania na Discorda („Plan B”).

## Rzeczy do zmiany PRZED startem ⚠️

1. **Link do Discorda** – w `public/assets/data/oferta.json` pole `"discord"` to na razie `https://discord.gg/fluxcode` (wymyślony). Wklej swój link z zaproszeniem.
2. **Regulamin** – w `public/regulamin.html` w §1 uzupełnij swoje dane (`[uzupełnij: …]`). To szablon – najlepiej, żeby ktoś ogarnięty w prawie rzucił na niego okiem.
3. **Ceny stron WWW, grafik, setupów i dodatków** (Wizytówka 40, Strona Serwera 60, Sklep 90, Emotki 15, Setup Pro 40, hosting 10/mies. itd.) są przykładowe – zmień je w `oferta.json`.
4. **Portfolio jest puste** – dodaj swoje projekty w `/admin` → Portfolio (bez projektów sekcja na stronie głównej się chowa, a `/portfolio` pokazuje „Portfolio wkrótce”).

## Zmiana cen i oferty

Wszystko jest w jednym pliku: `public/assets/data/oferta.json`. Serwer sam łapie zmiany (bez restartu).

- `kategorie[].pakiety[]` – pakiety: `nazwa`, `cena` (`null` = „Do ustalenia”), `popularny` (biała karta), `cechy`.
  Cecha `"Wszystko z Shop"` w tabeli porównania rozwija się w cechy pakietu Shop.
- `dodatki[]` – `cena`, `okres` (`"mies."` = płatność miesięczna), `dla` (`["boty"]`, `["strony"]` albo oba).
- `uslugi[]` – kafelki w sekcji „Usługi” (`kat` = do której zakładki cennika prowadzą, `link` = zamiast cennika otwiera stronę, np. `kreator.html`).
- `kreator` – moduły kreatora: `od` mówi, od którego pakietu jest moduł (`community` < `shop` < `exchange` < `custom`) – z tego kreator sam dobiera najmniejszy pakiet. `panel` = domyślny tytuł i teksty panelu (`**pogrubienie**`, `__podkreślenie__`, `{nazwa}`), `emoji` = domyślna ikonka. Do tego domyślne produkty, kategorie ticketów i kolory.
- `platnosci[]`, `statusy[]` – metody płatności i etapy zamówienia.

Cenę liczy **ten sam plik** (`public/assets/js/cena.js`) w przeglądarce i na serwerze – klient nie podmieni ceny w formularzu.

## Panel admina (`/admin`)

- **Zamówienia** – kliknij wiersz → szuflada ze wszystkim: zmiana statusu (klient widzi go od razu na `/status`), wiadomość dla klienta, notatka ekipy, cena dla pakietów Custom, historia zmian, usuwanie (2 kliknięcia).
- Lista odświeża się co 30 s i daje znać, gdy wpadnie nowe zamówienie.
- **Kody rabatowe** – kod, rabat %, limit użyć (0 = bez limitu), włącz/wyłącz, usuń.
- **Statystyki** – zamówienia z 14 dni, obrót z opłaconych, najczęściej zamawiane pakiety.
- **Bot z kreatora** (w szczegółach zamówienia) – logo, kolor, moduły, emotki klienta (klik = pobierz PNG/GIF), produkty z cenami, kategorie ticketów, teksty paneli, uwagi + przyciski **Pobierz config.json** / **Kopiuj config**.
- **Portfolio** – dodaj projekt (tytuł, kategoria, opis, wynik, link, tagi, okładka – zmniejsza się sama), strzałki ↑↓ = kolejność na stronie, ⭐ = wyróżniony (większa karta + strona główna), 👁 = widoczny/ukryty, usuwanie 2 kliknięciami. Bez okładki strona rysuje czarno-białą grafikę sama.

## Hosting

- **VPS / Render / Railway / Pterodactyl** (cokolwiek z Node.js): wrzuć folder, ustaw zmienne z `.env`, komenda startu `npm start`. Port bierze z `PORT`.
- **Sam hosting plików** (GitHub Pages, Netlify bez funkcji): wrzuć zawartość `public/`. Strona, cennik, demo i 3D działają; zamówienia przechodzą w „Plan B” (podsumowanie do skopiowania), a panelu admina nie ma.
- Stronę najlepiej trzymać w katalogu głównym domeny (np. `fluxcode.pl/`), bo strona 404 odwołuje się do `/`.

## Bezpieczeństwo (zrobione)

- Ceny liczone na serwerze, walidacja każdego pola. Zamówienie z kreatora max ~3,5 MB, pakiet sprawdzany na serwerze (nie da się zamówić Shopa jako Community).
- Obrazki (emotki, logo, okładki) sprawdzane bajt po bajcie – tylko PNG / JPG / GIF / WebP, **bez SVG**. Trzymane w MongoDB (kolekcja `pliki`), serwowane z `CSP: sandbox` i `nosniff`. Emotki i logo z zamówień widzi tylko zalogowany admin; okładki portfolio są publiczne. Usunięcie zamówienia/projektu kasuje jego pliki.
- Limity: 5 zamówień / 10 min, 6 prób logowania / 15 min na IP. Pułapka na boty w formularzu.
- Sesja admina w podpisanym ciasteczku `HttpOnly` + `SameSite=Strict`, hasło porównywane w stałym czasie.
- Nagłówki: CSP bez zewnętrznych skryptów, `X-Frame-Options`, `nosniff`, HSTS za HTTPS.
- Webhook nie pinguje `@everyone` (tylko wybraną rolę), tekst klienta jest czyszczony z formatowania.
- Strona nie ładuje nic z zewnątrz: fonty (Space Grotesk, Inter, JetBrains Mono – licencja OFL w `assets/fonts`) i Three.js są w paczce.

## Struktura

```
fluxcode-strona/
├─ server.js            ← serwer (node:http, bez Expressa)
├─ src/
│  ├─ api.js            ← zamówienia (+ kreator), status, kody, portfolio, pliki, panel admina
│  ├─ db.js             ← MongoDB (mongoose): zamówienia, kody rabatowe, portfolio, pliki (obrazki)
│  ├─ discord.js        ← powiadomienie na Discordzie (Components V2, zapas: embed)
│  ├─ auth.js           ← sesja admina
│  ├─ http.js           ← nagłówki, limity, JSON
│  ├─ statyczne.js      ← pliki z public/ (gzip, cache, ładne adresy)
│  └─ config.js         ← ustawienia z .env
└─ public/
   ├─ index.html, kreator.html, portfolio.html, zamow.html, status.html, admin.html, regulamin.html, 404.html
   └─ assets/
      ├─ data/oferta.json   ← CENY I OFERTA
      ├─ js/                ← core, home, demo, hero3d, kreator (+ kreator-wspolne, obrazy), portfolio, zamow, status, admin, cena
      ├─ css/style.css
      ├─ img/               ← logo, favicon, ikony (icons.svg)
      ├─ fonts/  vendor/    ← fonty i Three.js r170
```

## API (dla ciekawskich)

| Adres | Co robi |
|---|---|
| `POST /api/zamowienia` | nowe zamówienie (opcjonalnie z polem `kreator`) |
| `GET /api/zamowienia/:kod` | status dla klienta |
| `GET /api/portfolio` | widoczne projekty portfolio |
| `GET /api/pliki/:id` | obrazek (okładka publiczna; emotki z zamówień tylko z sesją admina) |
| `/api/admin/portfolio` | `GET` lista, `POST` dodaj, `PATCH /:id`, `DELETE /:id`, `POST /kolejnosc` |
