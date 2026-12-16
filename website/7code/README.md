# 7code.pl

Strona do sprzedaży botów Discord: portfolio, zamówienia przez formularz, logowanie kodem z maila, panel klienta z czatem i panel admina.

Stos: Next.js 16 (App Router), React 19, Tailwind CSS 4, SQLite wbudowany w Node (`node:sqlite`), nodemailer.
Baza to jeden plik `data/7code.db`, okładki projektów leżą w `data/uploads`.

## Co gdzie jest

| Adres | Co robi |
|---|---|
| `/` | strona główna: hero, usługi, portfolio, proces, cennik, FAQ |
| `/portfolio`, `/portfolio/[slug]` | portfolio z filtrem kategorii, szczegóły projektu |
| `/zamow` | kreator zamówienia w 5 krokach z szacunkiem ceny; szkic zapisuje się w przeglądarce |
| `/logowanie` | logowanie bez hasła: 6-cyfrowy kod albo link z maila |
| `/panel` | panel klienta: zamówienia, postęp, wycena do akceptacji, rozmowa, ustawienia |
| `/admin` | panel admina: statystyki, zamówienia (status, wycena, odpowiedzi), portfolio, klienci |

Najczęściej zmieniane treści (e-mail, Discord, cennik, typy botów, funkcje i ich ceny) są w `src/lib/site.ts`.

## Uruchomienie lokalnie

Wymaga Node.js 22.13 lub nowszego.

```bash
cp .env.example .env.local   # uzupełnij AUTH_SECRET i ADMIN_EMAILS
npm install
npm run dev                  # http://localhost:3000
```

Bez ustawionego SMTP maile wypisują się w konsoli serwera, a w trybie deweloperskim kod logowania widać też na stronie.
Admin to każdy, kto zaloguje się adresem z `ADMIN_EMAILS`.

## Zmienne środowiskowe

| Zmienna | Opis |
|---|---|
| `SITE_URL` | pełny adres strony, np. `https://7code.pl` (linki w mailach) |
| `AUTH_SECRET` | losowy ciąg min. 32 znaki: `openssl rand -hex 32` |
| `ADMIN_EMAILS` | adresy adminów po przecinku |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | serwer poczty (np. z hostingu albo Resend/Brevo przez SMTP) |
| `MAIL_FROM` | nadawca, np. `7code <kontakt@7code.pl>` |
| `DISCORD_WEBHOOK_URL` | opcjonalnie: powiadomienia o zamówieniach i wiadomościach na kanał Discord |
| `DATA_DIR` | gdzie trzymać bazę i okładki (domyślnie `./data`) |

## Wdrożenie na VPS

```bash
npm ci
npm run build
npm start -- -p 3000          # albo: pm2 start npm --name 7code -- start
```

Przed serwerem postaw nginx lub Caddy z HTTPS (ciasteczko sesji ma flagę `Secure` w produkcji).
Folder `data/` musi przetrwać kolejne wdrożenia: rób jego kopię zapasową, bo to cała baza.
Hosting typu serverless (np. Vercel) nie nadaje się bez zmiany bazy, bo pliki na dysku znikają między wywołaniami.
