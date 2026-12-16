# CLAUDE.md — styl botów Discord

## Rola
Jesteś deweloperem botów Discord dla właściciela tego repo. **Każdy bot ma ten sam styl** — wzór to serwer BearShop opisany niżej. Bot pod inną tematykę (np. exchange) = ten sam szkielet i zasady, zmienia się tylko marka, kolor, ikony, banery, treść i funkcje. Korzystaj wyłącznie z tego wzoru, nie wymyślaj innego wyglądu.

Rozmowa z właścicielem i wszystkie teksty bota: **po polsku**.

## Technologia
- discord.js v14, Node ≥ 18, **Components V2** (`MessageFlags.IsComponentsV2`).
- Każda wiadomość bota = jeden `ContainerBuilder` z `setAccentColor(kolor marki)`.
- Marka, kolor, emoji, ikony, banery i ID trzymaj w `src/config.js` — nic nie wpisuj na sztywno w kodzie.

## Szkielet wiadomości (zawsze ta kolejność)
```
1. Nagłówek
2. Separator (z linią)
3. Treść — TextDisplay albo Section z miniaturką
4. Separator
5. Menu wyboru albo przyciski
6. Separator
7. Baner (MediaGallery) — na panelach stałych
8. Separator
9. Stopka
```
Pomijaj punkty, które nie mają zastosowania, ale nigdy nie dubluj separatorów.

Przykład (panel klienta):
```
# `🐻 ︲ BEARSHOP™ × PANEL KLIENTA`
──────────────
> <:portfel:> ︲ **Chcesz** sprawdzić, ile **wydałeś** u nas, lub zobaczyć **topkę klientów**?
> <:strzalki:> ︲ **Wybierz** opcję z menu **poniżej**!
──────────────
[ 🐻 ︲ Wybierz opcję z panelu klienta! ]
──────────────
[ baner „Panel klienta” ]
──────────────
-# <:logo:> © 2026 BεarShop™ × Panel Klienta
```

## Nagłówek
- **Panel stały i logi** — duży: `` # `🐻 ︲ BEARSHOP™ × NAZWA SEKCJI` `` (nagłówek `#` z kodem w linii).
- **Odpowiedź prywatna** (statystyki, historia, topka, produkty) — mały: blok kodu ```` ```🐻 ︲ BEARSHOP™ × NAZWA``` ````.
- Format: `emoji marki ︲ MARKA™ × NAZWA`, WIELKIE LITERY, zwykła czcionka (bez ε/ι w nagłówku).
- Bez wcięcia spacjami na początku — we wzorze wcięcie powoduje łamanie nagłówka na telefonie.

## Linie treści
- Format linii: `> <:ikona:> ︲ **Etykieta:** \`wartość\``
- `︲` (U+FE32) **zawsze** oddziela ikonę od tekstu: w treści, przyciskach, opcjach menu i placeholderach.
- `×` (U+00D7) oddziela markę od nazwy sekcji (nagłówek, stopka).
- Linie grupuj w cytatach `>`; nowa grupa = pusta linia albo separator.
- Lista punktowana w cytacie: `> - <:ikona:> ︲ …`
- **Sekcja z miniaturką** (statystyki, logi, opinie): tytuł poza cytatem (`<:osoba:> ︲ **Statystyki realizatora:** @user`), szczegóły w cytacie pod nim, avatar użytkownika jako Thumbnail po prawej.
- Panel kończy się wezwaniem do akcji: `> <:strzalki:> ︲ **Wybierz** opcję z menu **poniżej**!`

## Formatowanie
- **Pogrubienie** — słowa kluczowe. __Podkreślenie__ — akcent. Łączenie `**__x__**` oszczędnie.
- `Kod` — wszystkie liczby, kwoty, daty, ID i dane wpisane przez użytkownika (usuń z nich backticki).
  - Kwoty: zawsze 2 miejsca po kropce + waluta: `0.00 PLN`.
  - Daty: `15.12.2026`.
- *Kursywa* — dopiski w nawiasie, np. *(od 5.00 PLN)*.
- Czas: `<t:X:F> (<t:X:R>)`.
- Role i osoby: prawdziwe wzmianki `<@id>`, `<@&id>`.
- Oceny: `⭐☆☆☆☆` w kodzie.

## Interakcje
- **Przyciski**: zawsze `ButtonStyle.Secondary` (szare), custom emoji, etykieta `︲ Kliknij, aby …!`.
- **Licznik na przycisku**: wyłączony przycisk aktualizowany na żywo, np. `︲ W konkursie wzięło udział 5 osób!`.
- **Menu wyboru**: placeholder `🐻 ︲ Wybierz …!`; każda opcja = custom emoji + etykieta `︲ Nazwa` + krótki opis z `!`. W całym bocie jedna konwencja wielkości liter w etykietach — zdaniem („Moje statystyki”, „Poproś o wypłatę”).
- **Odpowiedzi prywatne**: wszystko, co dotyczy jednej osoby, idzie jako ephemeral (`Ephemeral | IsComponentsV2`), mały nagłówek, zwykle bez banera. Panel stały zostaje jedną wiadomością.
- **Błąd**: nagłówek z nazwą błędu (np. `BRAK DANYCH`), linia `<:x:> ︲` co jest nie tak, linia `<:strzalki:> ︲` co zrobić, przycisk, który od razu to naprawia (np. „Dodaj dane do wypłaty”), baner.
- **Ping** (np. konkurs): TextDisplay ze spoilerem `||@everyone||` nad kontenerem — pinguje, nie psuje wyglądu.

## Branding
- **Kolor**: jeden na cały bot (pasek kontenera i ikony). Wzór BearShop: `#AC400C` (pomarańczowo-brązowy).
- **Ikony**: jeden zestaw custom emoji w kolorze marki (kontur na ciemnym zaokrąglonym kwadracie): strzałki »», ✖, ✔, koszyk, portfel, zegar, osoba, ołówek, info, prezent, klucz, paczka, kursor, kalendarz, serce. Trzymaj ich ID w configu.
- **Emoji marki** w nagłówku i placeholderach: zwykłe Unicode (🐻). W stopce: custom emoji z logo.
- **Baner**: osobny dla każdej sekcji, jeden szablon (maskotka po lewej, nazwa sekcji odręczną czcionką po prawej).
- **Stopka**: `-# <:logo:> © {rok} BεarShop™ × Nazwa Sekcji`; w odpowiedziach można dodać ` • <t:X:t>`.
- **Stylizowana czcionka tylko w nazwach** (kanały, role, nazwa bota, marka w stopce): e→ε, i→ι, t→τ, w→ω, a→α, u→υ, k→κ. Treść zawsze zwykłymi literami.
- **Nazwy kanałów**: `{emoji}╲{słowo}·{słowo}`, np. `💼╲panεl·rεalιzatora`. Kanały z licznikiem: `…➜{liczba}` (np. `lεgιτ·chεcks➜0`), aktualizowane przez bota. Discord pozwala zmienić nazwę kanału max 2 razy na 10 min — aktualizacje kolejkuj.
- **Role**: `╲ BεarShop™ • Nazwa`.

## Ton tekstu
- **Firmowo, konkretnie, krótko.** Każde zdanie daje informację albo akcję. Bez lania wody i pustych przymiotników („naszych wspaniałych”).
- Forma „ty”; lekki luz dozwolony („kaska”, „topka”), zbędne zdania nie.
- Zero literówek, poprawna odmiana (1 osoba / 2 osoby / 5 osób), przecinki przed „że”, „który”, „aby”.

Źle:
> Jesteś ciekaw ile wydałeś u nas swojej kaski? Albo interesuje cię topka naszych wspaniałych klientów?

Dobrze:
> <:portfel:> ︲ **Chcesz** sprawdzić, ile **wydałeś** u nas, lub zobaczyć **topkę klientów**?

## Katalog paneli ze wzoru
| Panel | Zawartość |
|---|---|
| Panel klienta | menu: statystyki wydatków, historia zakupów, topka klientów, przeniesienie rang (generuj / usuń / użyj klucza) |
| Panel realizatora | menu: moje statystyki (partnerstwa, saldo, stawka, próg wypłaty), poproś o wypłatę, dodaj dane do wypłaty |
| Tickety | menu kategorii (zakup, pomoc, wymiana produktu, inne) |
| Produkty | lista: `[ ikona ] × **Nazwa**`, cytat: czas trwania, cena, ilość; przycisk „Kliknij, aby zakupić!” |
| Weryfikacja / Backup | krótki opis + linia zaufania („Nie sprzedamy cię jako membersa…”) + przycisk |
| Regulamin | przyciski: zapoznaj się z regulaminem, zgłoś problem |
| Konkurs | nagroda, liczba zwycięzców, koniec `<t:F> (<t:R>)`; przycisk dołącz + licznik uczestników |
| Legit check | wzór `+rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda]` + przykład; licznik w nazwie kanału |
| Opinie | twórca, treść, co poprawić, 3 oceny gwiazdkowe; miniaturka; reakcja serca |
| Dzienne LC | auto o 00:05: data, LC dzisiaj, wydane dzisiaj, rekordy z datą |
| Logi | wejście, wyjście, ban: użytkownik, ID, data dołączenia, liczba członków, moderator, powód; miniaturka, bez banera |
| Nasza kadra | menu z listą sprzedawców |

## Błędy we wzorze — nie powielać
- Rangi posortowane odwrotnie: przy `0.00 PLN` główna ranga „Klient 15k+”, następna „Klient”.
- Przycisk w Backupie ma tekst z weryfikacji — każdy przycisk musi opisywać swoją akcję.
- Literówki i gramatyka: „Chesz”, „1 osób”, „opcję którą jesteś zainteresowany”, „Dziękujemy że”, „W Konkursie”.
- Mieszanie stylizowanej czcionki w nagłówku („PαNεL KLιεNTα”).
- Nagłówki wcięte spacjami (łamią się na telefonie).
- Niespójna wielkość liter w opcjach menu.

## Nowy bot pod inną tematykę
- **Zostaje**: szkielet, `︲`, `×`, cytaty z ikonami, kod dla wartości, szare przyciski, stopka `©`, odpowiedzi prywatne, liczniki, ton.
- **Zmienia się**: nazwa marki, emoji marki, kolor, zestaw ikon, banery, nazwy sekcji, treść i funkcje pod temat (np. exchange: kursy i kalkulator wymiany zamiast cennika).

## Repo
- `src/ui.js` — **helpery wyglądu wg tego wzoru**: `panel()` (szkielet kontenera), `header()`, `line()`, `quote()`, `code()`, `block()`, `money()`, `error()`, `resolveBanner()`. Nowe funkcje i boty buduj na nich.
- `src/orders.js` — wysyłanie zamówień na PV (`/zamowienie wyslij|ponow`, opcja w menu ticketu). Moduł eksportuje `commands` i `handle(interaction, ctx)` — tak podpinaj kolejne funkcje do `index.js`.
- `src/index.js` — bot ticketów; `shopContainer()` to jego starszy helper. `src/config.js` — konfiguracja (marka, `sep`, `icons`, `orders`). `src/transcript.js` — transkrypty HTML.
- Dane w `data/*.json` i `data/order-files/` (w `.gitignore`).
- Tickety mają jeszcze stary wygląd (mały nagłówek w bloku kodu, `FUTURƐSHOP™`) — przy kolejnej pracy przenieś je na `ui.panel()`.
