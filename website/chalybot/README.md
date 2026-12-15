# ChalyBot: strona bota

Statyczna strona (HTML, CSS, JS, bez budowania) w kolorach logo: grafit `#17181C` i żółty `#F5C518`.
Otwórz `index.html` albo wrzuć cały folder na dowolny hosting (GitHub Pages, Netlify, Cloudflare Pages).

## Zakładki
- **Start**: hero z maskotką (oczy śledzą kursor), dla kogo jest bot, symulator Discorda (ticket, exchange, weryfikacja, profil), moduły, kroki, licencje, FAQ
- **Moduły**: 21 modułów z wyszukiwarką, kategoriami i oknem szczegółów (funkcje, komendy, limity)
- **Komendy**: wszystkie komendy z filtrem po module i uprawnieniach, kopiowanie kliknięciem
- **Panel**: wybór serwera, przegląd, włączanie modułów, ustawienia moderacji, AutoMod, ticketów, exchange, powitań, poziomów, logów, kanałów, kreator przycisków (podgląd + JSON Components V2), licencja, pasek „niezapisane zmiany”
- **Profil**: karta gracza z poziomem, odznakami, osiągnięciami, historią, rankingiem i personalizacją karty `/profil`
- **Licencje**: Darmowa / Premium / Business, okres miesięczny, roczny (−20%) i dożywotni, kategorie licencji, porównanie, benefity, aktywacja klucza, zakup przez ticket
- **Wsparcie**: tworzenie ticketa na stronie (kategoria, priorytet, załączniki, walidacja), lista ticketów, rozmowa, zamykanie i ocena

Wyszukiwarka całej strony: `Ctrl+K` albo `/`.

## Konfiguracja
Wszystko jest w `js/data.js`:
- `CONFIG.inviteUrl`: link zaproszenia bota (podmień `TWOJ_CLIENT_ID`)
- `CONFIG.supportUrl`: zaproszenie na serwer wsparcia
- `CONFIG.supportHours`: godziny obsługi
- `PLANS`, `COMPARE`, `BENEFITS`: ceny i zawartość licencji (obecne ceny są przykładowe)
- `MODULES`, `CORE_COMMANDS`: moduły i komendy
- `SAMPLE`: przykładowe dane panelu i profilu

## Tryb podglądu i API
Gdy `CONFIG.apiUrl` jest puste, strona działa sama: tickety, ustawienia panelu, licencje i wygląd profilu zapisują się w `localStorage` przeglądarki.
Po ustawieniu `CONFIG.apiUrl` strona wysyła dane do API bota:

| Akcja | Endpoint |
| --- | --- |
| Nowy ticket | `POST /tickets` |
| Aktywacja klucza | `POST /licenses/activate` → `{ plan, until }` |
| Zapis ustawień serwera | `PUT /guilds/:id/settings` |
| Wysłanie wiadomości z kreatora | `POST /guilds/:id/messages` |
| Logowanie przez Discorda | przekierowanie na `GET /auth/discord` |

Ikony: [Lucide](https://lucide.dev) (licencja ISC), tylko potrzebne, w `js/icons.js`.
