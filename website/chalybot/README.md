# ChalyBot: strona bota

Statyczna strona (HTML, CSS, JS, bez budowania) w kolorach logo: grafit `#17181C` i żółty `#F5C518`.
Otwórz `index.html` albo wrzuć cały folder na dowolny hosting (GitHub Pages, Netlify, Cloudflare Pages).

## Zakładki
Każda zakładka ma własny adres (`#panel-exchange`, `#docs-tickets`, `#zakup-premium`, `#konto-licencje`), więc linki prowadzą prosto do miejsca.

- **Start**: hero z maskotką, symulator Discorda, moduły, kreator, koszyk, motywy, licencje, FAQ
- **Moduły**: 21 modułów z wyszukiwarką i kategoriami. Okno modułu pokazuje funkcje, komendy i wszystkie ustawienia
- **Komendy**: wszystkie komendy z filtrem po module i uprawnieniach, kopiowanie kliknięciem
- **Dokumentacja**: 5 poradników (pierwsze kroki, uprawnienia, panel, licencje, kreator) i opis każdego modułu z tabelą ustawień i wartości domyślnych
- **Kreator wiadomości**: bloki (tekst z formatowaniem, separator, przyciski, menu wyboru, obraz, sekcja z przyciskiem), przeciąganie, cofnij/ponów, 7 szablonów, własne szablony, podgląd na komputerze i telefonie, kontrola limitów Discorda, JSON Components V2, import, wysyłka na kanał teraz albo o wybranej godzinie
- **Panel** (po zalogowaniu): serwery, przegląd ze statystykami i listą konfiguracji, włączanie modułów, ustawienia ogólne oraz osobna sekcja dla każdego z 21 modułów (211 ustawień: przełączniki, listy, suwaki, kolory, tabele, role i kanały), podgląd na żywo, wyszukiwarka ustawień, domyślne wartości, eksport i import JSON, historia zmian, pasek „niezapisane zmiany” (`Ctrl+S`)
- **Profil gracza**: karta z poziomem, odznakami, osiągnięciami, historią, rankingiem i personalizacją karty `/profil`
- **Licencje**: Darmowa / Premium / Business, okres miesięczny, roczny (−20%) i dożywotni, porównanie, benefity, metody płatności, aktywacja klucza
- **Koszyk** (`#zakup`): plan i okres, wybór serwera (Business: do 5), metoda płatności, e-mail, faktura z NIP, kod rabatowy, VAT, potwierdzenie z kluczem i paragonem do druku. Przedłużanie licencji
- **Konto** (po zalogowaniu): przegląd, licencje (pokaż/kopiuj klucz, autoodnawianie, przedłuż, przenieś na inny serwer), zamówienia z paragonami, wygląd strony, powiadomienia, bezpieczeństwo (sesje, pobranie danych, usunięcie danych)
- **Wsparcie**: tworzenie ticketa na stronie (kategoria, priorytet, załączniki, walidacja), lista ticketów, rozmowa, zamykanie i ocena

Na każdej stronie: wyszukiwarka `Ctrl+K` albo `/` (strony, moduły, ustawienia, komendy, poradniki; działa bez polskich znaków), powiadomienia z dzwonkiem, menu konta.

## Wygląd
Przycisk z księżycem w górnym pasku albo Konto → Wygląd:
- motyw: Grafit (domyślny), Czarny (OLED), Jasny, Systemowy
- kolor akcentu: 6 do wyboru (logo zostaje żółte)
- animacje: pełne albo ograniczone, gęstość: zwykła albo kompaktowa, rozmiar tekstu, poświata kart

Zmiana motywu i przejścia między stronami używają View Transitions API. Przeglądarki bez tego API dostają zwykłą animację wejścia.
Ustawienie „ogranicz ruch” w systemie wyłącza animacje.

## Konfiguracja
Wszystko jest w `js/data.js`:
- `CONFIG.apiUrl`: adres API bota (puste = tryb podglądu)
- `CONFIG.inviteUrl`: link zaproszenia bota (podmień `TWOJ_CLIENT_ID`)
- `CONFIG.supportUrl`: zaproszenie na serwer wsparcia
- `CONFIG.supportHours`: godziny obsługi
- `CONFIG.promoCodes`: kody rabatowe w koszyku, np. `{ START10: 10 }` (procent). W trybie podglądu działają `START10` i `CHALY20`
- `CONFIG.payMethods`: metody płatności pokazane w koszyku i na stronie licencji
- `PLANS`, `COMPARE`, `BENEFITS`: ceny i zawartość licencji (obecne ceny są przykładowe)
- `MODULES`, `CORE_COMMANDS`: moduły i komendy
- `GUIDES`: poradniki w dokumentacji
- `SAMPLE`: przykładowe serwery, licencje, role, kanały i profil

Ustawienia modułów (pola, opisy, wartości domyślne, limity darmowej licencji) są w `js/settings.js`.

## Pliki JS
Zwykłe skrypty bez bundlera, ładowane w tej kolejności: `theme.js` (w `<head>`, bez mignięcia motywu), `icons.js`, `data.js`, `settings.js`, `core.js` (pomocnicze funkcje, routing, motywy, logowanie, powiadomienia), `home.js`, `catalog.js` (moduły, komendy, dokumentacja), `panel.js`, `builder.js`, `billing.js` (licencje i koszyk), `account.js`, `profile.js`, `support.js`, `main.js` (start, paleta, skróty).

## Tryb podglądu i API
Gdy `CONFIG.apiUrl` jest puste, strona działa sama i zapisuje wszystko w `localStorage` przeglądarki (klucze z prefiksem `chaly.`):
- logowanie tworzy konto demo (bez hasła), płatność jest symulowana i nie pobiera pieniędzy
- przykładowe dane są oznaczone na stronie jako przykładowe

Po ustawieniu `CONFIG.apiUrl` strona wysyła dane do API bota (z ciasteczkami sesji, `credentials: 'include'`):

| Akcja | Endpoint |
| --- | --- |
| Logowanie przez Discorda | przekierowanie na `GET /auth/discord?next=<adres strony>` |
| Nowy ticket | `POST /tickets` |
| Aktywacja klucza | `POST /licenses/activate` → `{ plan, until }` |
| Zakup licencji | `POST /checkout` → `{ url }`, strona przekierowuje do operatora płatności |
| Zapis ustawień serwera | `PUT /guilds/:id/settings` |
| Wysłanie wiadomości z kreatora | `POST /guilds/:id/messages` |

Strona nigdy nie pyta o dane karty ani kod BLIK: płatność odbywa się na stronie operatora, a zakup „Przez ticket” otwiera ticket z zamówieniem.

Kod bota w `src/` obsługuje na razie tylko tickety. Pozostałe moduły z panelu trzeba dopisać po stronie bota.

## Film promocyjny
`promo/chalybot-promo.mp4`: 1920×1080, 30 kl./s, około 87 s, bez dźwięku. Pokazuje stronę startową, logowanie, panel (Ogólne i Exchange), kreator, zakup licencji i zmianę motywu. Kadr na miniaturkę: `promo/poster.jpg`.

Film nagrywa skrypt z prawdziwej strony, więc po zmianach na stronie można go nagrać od nowa (potrzebny Playwright z Chromium i ffmpeg):

```
cd website/chalybot
python3 -m http.server 8765
node promo/record.js        # w drugim terminalu
```

Napisy, plansze i scenariusz są w `promo/record.js`.

Ikony: [Lucide](https://lucide.dev) (licencja ISC), tylko potrzebne, w `js/icons.js`.
