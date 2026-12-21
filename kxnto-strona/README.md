# kxnto™ – strona portfolio

Ciemna strona portfolio z płynnymi animacjami, modelami 3D (Three.js) i **panelem tylko dla admina**.
Owner dodaje projekty z panelu: okładka, galeria, model 3D `.glb`, opis case study, tagi, kolejność.
Wszystko leci do MongoDB (pliki też – w GridFS), więc nic ważnego nie siedzi w plikach JSON.

## Co jest w środku

| Strona | Co robi |
|---|---|
| `/` | Hero z animowaną sceną 3D (reaguje na myszkę i scroll) → liczniki → usługi → karuzela wyróżnionych projektów (przeciąganie) → **showroom 3D** (modele z portfolio, obracasz myszką) → proces → cennik → o mnie → opinie → FAQ → formularz kontaktowy |
| `/portfolio` | Wszystkie projekty: filtry kategorii, wyszukiwarka, filtr „tylko z modelem 3D”, sortowanie, doładowywanie kolejnych projektów, link z filtrem (`?kategoria=modele-3d`) |
| `/projekt/<slug>` | Case study: okładka, info (klient, rok, czas, rola), kontekst → zakres → funkcje → efekt, technologie, **przeglądarka modelu 3D** (obracanie, zoom, animacje, pełny ekran), galeria z lightboxem, następny/poprzedni projekt |
| `/polityka-prywatnosci` | Gotowa polityka prywatności pod formularz kontaktowy |
| `/admin` | Panel ownera i adminów (niżej) |

12 kategorii na start: Strony WWW, Sklepy serwerów, Boty Discord, Pluginy Minecraft, Modele 3D, Grafika i UI/UX,
Logo i branding, Banery i social media, Animacje i motion, Skiny i tekstury, Konfiguracje serwerów, Inne realizacje.
Możesz je zmieniać, dodawać i usuwać w panelu.

## Odpalenie (5 minut)

1. Zainstaluj [Node.js](https://nodejs.org) 18.17 albo nowszy.
2. W folderze `kxnto-strona`:
   ```bash
   npm install
   cp .env.example .env
   ```
3. Uzupełnij `.env` (tabelka niżej) i odpal:
   ```bash
   npm start
   ```
4. Strona: `http://localhost:3000`, panel: `http://localhost:3000/admin` 🔥

### `.env` – co gdzie wkleić

| Zmienna | Skąd wziąć |
|---|---|
| `MONGODB_URI` | [MongoDB Atlas](https://www.mongodb.com/atlas) → darmowy klaster (M0) → **Database Access** → dodaj użytkownika → **Network Access** → dodaj IP serwera → **Connect → Drivers** → skopiuj link, wpisz hasło i dopisz na końcu nazwę bazy, np. `/kxnto` |
| `OWNER_LOGIN` | Login ownera (domyślnie `owner`) |
| `OWNER_PASSWORD` | Hasło ownera, **minimum 10 znaków** |
| `SESSION_SECRET` | Losowy ciąg (min. 32 znaki): `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SITE_URL` | Pełny adres strony, np. `https://kxnto.pl` – do podglądów linków na Discordzie i `sitemap.xml` |
| `DISCORD_WEBHOOK_URL` | (opcjonalnie) kanał na Discordzie → ⚙️ **Edytuj kanał → Integracje → Webhooki → Nowy webhook → Kopiuj URL**. Tam wpadają wiadomości z formularza |
| `DISCORD_PING` | (opcjonalnie) ID roli do pingu: **Ustawienia → Zaawansowane → Tryb dewelopera** → prawy klik na rolę → **Kopiuj ID** |
| `MAX_MODEL_MB` | Max rozmiar modelu `.glb` (domyślnie 30 MB) |
| `TRUST_PROXY` | `1`, jeśli strona stoi za Cloudflare / Nginx / Render / Railway |

Bez bazy strona i tak się otworzy (pokaże puste portfolio), ale panel i formularz ruszą dopiero po podpięciu MongoDB.

## Panel `/admin`

**Logowanie:** owner wchodzi loginem i hasłem z `.env`. Po 8 złych próbach w 15 minut logowanie z tego IP blokuje się na kwadrans.

**Owner** ma wszystko + dwie sekcje tylko dla siebie:
- **Admini** – zakładasz konta (hasło wpisujesz albo klikasz „Generuj”; po zapisaniu dane logowania pokazują się raz do skopiowania), zaznaczasz uprawnienia,
  wyłączasz / włączasz, ustawiasz nowe hasło, usuwasz konto. Zmiana uprawnień albo blokada od razu wylogowuje danego admina.
- **Dziennik** – kto, co i kiedy zrobił w panelu (dodał projekt, zmienił treść, usunął opinię…).

**Uprawnienia adminów** (zaznaczasz dowolne):

| Uprawnienie | Co daje |
|---|---|
| Projekty – dodawanie i edycja | Dodawanie i edycja projektów, ukrywanie, kolejność |
| Projekty – usuwanie | Usuwanie projektów razem z plikami |
| Kategorie | Dodawanie, edycja, kolejność i usuwanie kategorii |
| Opinie | Dodawanie i edycja opinii klientów |
| Wiadomości z formularza | Czytanie wiadomości, oznaczanie, notatki |
| Treści strony | Teksty strony głównej, kolory, cennik, FAQ, kontakt, SEO |

**Pulpit** pokazuje: liczbę projektów (widoczne / ukryte), wyświetlenia, nowe wiadomości, opinie, miejsce zajęte przez pliki
i najpopularniejsze projekty.

### Jak dodać projekt do portfolio

1. **Projekty → Dodaj projekt.**
2. **Podstawy:** tytuł (adres `/projekt/...` zrobi się sam, możesz go zmienić), kategoria, krótki opis (lead), klient, rok,
   czas realizacji, Twoja rola, tagi, link do projektu.
3. **Media:**
   - **Okładka** – najlepiej 1600×1000 px (16:10), JPG/PNG/WebP/GIF, max 8 MB.
   - **Galeria** – przeciągnij kilka obrazków naraz, ustaw kolejność przeciąganiem, dopisz podpisy.
   - **Model 3D** – plik `.glb` (patrz niżej). Podgląd pojawia się od razu w panelu; ustawiasz autoobrót i tło.
4. **Case study:** Kontekst → Zakres → Funkcje (każda w nowej linii) → Efekt + technologie.
   W tekstach działa prosty Markdown: `**pogrubienie**`, `*kursywa*`, `` `kod` ``, `[link](https://...)`, listy `- punkt`.
5. **Widoczność:** „Widoczny” (ukryty projekt widzą tylko admini), „Wyróżniony” (trafia do karuzeli na stronie głównej),
   własny kolor akcentu projektu.
6. **Zapisz** (albo `Ctrl + S`). Panel pilnuje niezapisanych zmian – nie wyjdziesz przypadkiem z edytora.

Kolejność projektów zmieniasz przeciąganiem na liście. Pliki, których nikt nie zapisał (wgrane i porzucone),
serwer kasuje sam po kilku godzinach.

### Model 3D – jak wyeksportować `.glb`

- **Blender:** `Plik → Eksport → glTF 2.0` → format **glTF Binary (.glb)**.
- Zaznacz **Apply Modifiers**, tekstury mają być **wbudowane** w plik (domyślnie przy `.glb` są).
- **Nie włączaj** kompresji Draco / Meshopt ani tekstur KTX2 – przeglądarka na stronie ich nie czyta.
- Animacje (np. otwieranie skrzynki) są obsługiwane – w podglądzie pojawi się przycisk do ich odtwarzania.
- Trzymaj się max ~30 MB (limit z `MAX_MODEL_MB`). Tekstury 2048 px zwykle w zupełności wystarczą.
- Model może być w dowolnej skali – strona sama go wyśrodkuje i dopasuje kamerę.

### Treści strony

**Treści** w panelu to wszystkie teksty strony głównej: hero, kolory akcentu (cała strona przemaluje się sama),
status „Przyjmuję zlecenia”, liczniki, usługi, proces, cennik, o mnie, FAQ, kontakt (Discord, e-mail, social media),
SEO i stopka. Zmiany są widoczne na stronie po kilkudziesięciu sekundach, bez restartu.

### Opinie i wiadomości

- **Opinie** – dodajesz opinie klientów (gwiazdki, treść, rola, powiązany projekt). Widoczne lecą na stronę główną, a powiązany projekt staje się klikalnym linkiem.
- **Wiadomości** – wszystko z formularza kontaktowego: statusy (nowa / przeczytana / odpisana / archiwum), notatki, filtr.
  Jak ustawisz `DISCORD_WEBHOOK_URL`, każda wiadomość od razu wpada też na Twój kanał.

## Dane demo (żeby portfolio nie było puste)

```bash
npm run demo           # dodaje 13 przykładowych projektów (3 z modelami 3D) + 6 opinii
npm run demo -- --usun # usuwa TYLKO dane demo (Twoje projekty zostają)
```

Projekty demo mają pełne opisy po polsku, okładki, galerie i modele 3D – dobre do podglądu i testów.
⚠️ **Przed startem strony usuń dane demo** (`npm run demo -- --usun`) – opinie demo są przykładowe, nie od prawdziwych klientów.

## Rzeczy do zrobienia PRZED startem ⚠️

1. **Usuń dane demo** (patrz wyżej) i dodaj swoje projekty.
2. **Treści → Kontakt** – wpisz swój Discord, e-mail i social media (domyślnie puste, więc nic się nie wyświetla).
3. **Treści → Cennik i O mnie** – ceny i opis są przykładowe, zmień je na swoje.
4. **Polityka prywatności** (`public/polityka-prywatnosci.html`) – to szablon pod formularz kontaktowy. Najlepiej, żeby ktoś ogarnięty w prawie rzucił na nią okiem.
5. **`SITE_URL`** w `.env` – bez tego podglądy linków i `sitemap.xml` używają adresu z zapytania.

## Wrzucenie na serwer

- Każdy hosting z Node.js (VPS, Render, Railway, Pterodactyl). Komenda startu: `npm start`.
- Za Cloudflare / Nginx / Render / Railway ustaw `TRUST_PROXY=1` (inaczej limit prób logowania liczy wszystkich jako jedną osobę).
- HTTPS jest wymagany do logowania na produkcji (ciasteczko sesji ma flagę `Secure`, gdy strona chodzi po HTTPS).
- `npm run check` – sprawdza składnię wszystkich plików JS (serwer + przeglądarka).

## Bezpieczeństwo w skrócie

- Hasła adminów hashowane (scrypt), sesja w podpisanym ciasteczku HttpOnly (12 h), ochrona przed CSRF.
- Limity prób logowania i wysyłania formularza.
- Pliki sprawdzane po zawartości (prawdziwy obrazek / prawdziwy `.glb`), nie po nazwie.
- Nagłówki bezpieczeństwa (CSP bez skryptów inline, `X-Frame-Options`, `nosniff`…).
- Dane dostępowe tylko w `.env` – **nie wrzucaj go nigdzie publicznie**.

## Struktura

```
kxnto-strona/
├─ server.js              serwer (node:http) – pliki + API
├─ src/                   backend: baza, pliki (GridFS), logowanie, API publiczne i panelu, treści
├─ public/                strony HTML, CSS, JS, ikony, fonty, Three.js (lokalnie, bez CDN)
│  └─ assets/js/admin/    panel admina
└─ scripts/               check.js, demo.js + pliki demo
```

Zależności: tylko `dotenv` i `mongoose`. Three.js leży lokalnie w `public/assets/vendor/`.
